package handlers

import (
	"context"
	"fmt"
	"net/http"
	"time"

	"rentchain_go/internal/services"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo/options"
)

// CreateTenant adds a new tenant to a property
func CreateTenant(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userID, _ := c.Get("userID")
	userComp, _ := c.Get("userCompanyID")
	userEmail, _ := c.Get("userEmail")

	var body bson.M
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": err.Error()})
		return
	}

	propQuery := bson.M{"property_id": body["property_id"]}
	if userRole != "superadmin" {
		propQuery["company_id"] = userComp
	}
	var property bson.M
	db.Collection("properties").FindOne(ctx, propQuery).Decode(&property)
	if property == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Property not found"})
		return
	}
	if userRole == "agent" && property["owner_id"] != userID.(string) {
		c.JSON(http.StatusForbidden, gin.H{"detail": "Unauthorized"})
		return
	}

	roomNum, _ := body["room_number"].(string)
	if roomNum == "" {
		c.JSON(http.StatusBadRequest, gin.H{"detail": "Room number is required"})
		return
	}

	// Check room availability from within the property's rooms array
	rooms, _ := property["rooms"].(bson.A)
	for _, r := range rooms {
		if room, ok := r.(bson.M); ok {
			if rn, _ := room["room_number"].(string); rn == roomNum {
				if room["status"] == "occupied" {
					c.JSON(http.StatusBadRequest, gin.H{"detail": "Room is already occupied"})
					return
				}
				break
			}
		}
	}

	propertyID, _ := body["property_id"].(string)
	tenantID := propertyID + "_" + roomNum

	body["tenant_id"] = tenantID
	body["company_id"] = userComp
	body["payment_history"] = []interface{}{}
	score := 70
	if _, ok := body["employer"]; ok {
		score += 10
	}
	if _, ok := body["occupation"]; ok {
		score += 5
	}
	body["screening_score"] = score
	body["created_at"] = time.Now()

	db.Collection("tenants").InsertOne(ctx, body)

	// Update room status inside property
	db.Collection("properties").UpdateOne(ctx,
		bson.M{"property_id": propertyID, "rooms.room_number": roomNum},
		bson.M{"$set": bson.M{"rooms.$.status": "occupied", "rooms.$.tenant_id": tenantID, "updated_at": time.Now()}},
	)
	services.UpdatePropertyStatus(ctx, db, propertyID)

	// Send welcome SMS (non-blocking)
	phone, _ := body["phone_number"].(string)
	if phone == "" {
		phone, _ = body["phone"].(string)
	}
	if phone != "" {
		paybill := ""
		if pb, ok := property["paybill_number"].(string); ok {
			paybill = pb
		}
		name, _ := body["name"].(string)
		propTitle, _ := property["title"].(string)
		msg := "Congratulations " + name + "! Welcome to " + propTitle + ". Your unit " + roomNum + " is now registered. Pay via Paybill " + paybill + ", Acc: " + roomNum + "."
		go services.SendSMS(getCfg(c), phone, msg)
	}

	services.LogAudit(db, userID.(string), userEmail.(string), "create_tenant", "tenant", tenantID, nil, c.ClientIP())
	delete(body, "_id")
	c.JSON(http.StatusOK, body)
}

// ListTenants returns all tenants visible to the caller
func ListTenants(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userID, _ := c.Get("userID")
	userComp, _ := c.Get("userCompanyID")

	query := bson.M{}
	if userRole != "superadmin" {
		query["company_id"] = userComp
		if userRole == "agent" {
			propIDs, _ := services.GetAgentPropertyIDs(ctx, db, userID.(string))
			if len(propIDs) == 0 {
				c.JSON(http.StatusOK, []bson.M{})
				return
			}
			query["property_id"] = bson.M{"$in": propIDs}
		}
	}
	if pid := c.Query("property_id"); pid != "" {
		query["property_id"] = pid
	}

	opts := options.Find().SetProjection(bson.M{"_id": 0})
	cursor, _ := db.Collection("tenants").Find(ctx, query, opts)
	var tenants []bson.M
	cursor.All(ctx, &tenants)
	if tenants == nil {
		tenants = []bson.M{}
	}

	for i, t := range tenants {
		var p bson.M
		db.Collection("properties").FindOne(ctx, bson.M{"property_id": t["property_id"]}).Decode(&p)
		if p != nil {
			tenants[i]["property_title"] = p["title"]
		}
	}
	c.JSON(http.StatusOK, tenants)
}

// GetTenantMe returns the authenticated tenant's own record
func GetTenantMe(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userID, _ := c.Get("userID")
	userEmail, _ := c.Get("userEmail")

	tenant, _ := services.GetTenantForUser(ctx, db, userID.(string), userEmail.(string))
	if tenant == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Tenant record not found"})
		return
	}
	c.JSON(http.StatusOK, tenant)
}

// GetTenant retrieves a single tenant by ID
func GetTenant(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userID, _ := c.Get("userID")
	userComp, _ := c.Get("userCompanyID")

	query := bson.M{"tenant_id": c.Param("id")}
	if userRole != "superadmin" {
		query["company_id"] = userComp
	}

	opts := options.FindOne().SetProjection(bson.M{"_id": 0})
	var t bson.M
	db.Collection("tenants").FindOne(ctx, query, opts).Decode(&t)
	if t == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Not found"})
		return
	}
	if userRole == "agent" {
		propIDs, _ := services.GetAgentPropertyIDs(ctx, db, userID.(string))
		found := false
		for _, id := range propIDs {
			if id == t["property_id"] {
				found = true
				break
			}
		}
		if !found {
			c.JSON(http.StatusForbidden, gin.H{"detail": "Unauthorized"})
			return
		}
	}
	var p bson.M
	db.Collection("properties").FindOne(ctx, bson.M{"property_id": t["property_id"]}).Decode(&p)
	if p != nil {
		t["property_title"] = p["title"]
	}
	c.JSON(http.StatusOK, t)
}

// UpdateTenant updates a tenant record
func UpdateTenant(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userID, _ := c.Get("userID")
	userComp, _ := c.Get("userCompanyID")

	query := bson.M{"tenant_id": c.Param("id")}
	if userRole != "superadmin" {
		query["company_id"] = userComp
	}
	var t bson.M
	db.Collection("tenants").FindOne(ctx, query).Decode(&t)
	if t == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Not found"})
		return
	}
	if userRole == "agent" {
		propIDs, _ := services.GetAgentPropertyIDs(ctx, db, userID.(string))
		found := false
		for _, id := range propIDs {
			if id == t["property_id"] {
				found = true
				break
			}
		}
		if !found {
			c.JSON(http.StatusForbidden, gin.H{"detail": "Unauthorized"})
			return
		}
	}

	var updateData bson.M
	c.ShouldBindJSON(&updateData)
	delete(updateData, "tenant_id")
	delete(updateData, "company_id")
	delete(updateData, "property_id")
	delete(updateData, "_id")

	db.Collection("tenants").UpdateOne(ctx, bson.M{"tenant_id": c.Param("id")}, bson.M{"$set": updateData})
	c.JSON(http.StatusOK, gin.H{"message": "Updated"})
}

// DeleteTenant removes a tenant and vacates the room
func DeleteTenant(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userID, _ := c.Get("userID")
	userComp, _ := c.Get("userCompanyID")

	query := bson.M{"tenant_id": c.Param("id")}
	if userRole != "superadmin" {
		query["company_id"] = userComp
	}
	var t bson.M
	db.Collection("tenants").FindOne(ctx, query).Decode(&t)
	if t == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Not found"})
		return
	}
	if userRole == "agent" {
		propIDs, _ := services.GetAgentPropertyIDs(ctx, db, userID.(string))
		found := false
		for _, id := range propIDs {
			if id == t["property_id"] {
				found = true
				break
			}
		}
		if !found {
			c.JSON(http.StatusForbidden, gin.H{"detail": "Unauthorized"})
			return
		}
	}

	roomNum, _ := t["room_number"].(string)
	propID, _ := t["property_id"].(string)
	if roomNum != "" {
		db.Collection("properties").UpdateOne(ctx,
			bson.M{"property_id": propID, "rooms.room_number": roomNum},
			bson.M{"$set": bson.M{"rooms.$.status": "vacant", "rooms.$.tenant_id": nil, "updated_at": time.Now()}},
		)
	}
	db.Collection("tenants").DeleteOne(ctx, bson.M{"tenant_id": c.Param("id")})
	services.UpdatePropertyStatus(ctx, db, propID)
	c.JSON(http.StatusOK, gin.H{"message": "Deleted"})
}

// SendBill sends a billing SMS to a tenant
func SendBill(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userComp, _ := c.Get("userCompanyID")

	query := bson.M{"tenant_id": c.Param("id")}
	if userRole != "superadmin" {
		query["company_id"] = userComp
	}
	var tenant bson.M
	db.Collection("tenants").FindOne(ctx, query).Decode(&tenant)
	if tenant == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Tenant not found"})
		return
	}

	var property bson.M
	db.Collection("properties").FindOne(ctx, bson.M{"property_id": tenant["property_id"]}).Decode(&property)
	if property == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Property not found"})
		return
	}

	phone, _ := tenant["phone_number"].(string)
	if phone == "" {
		phone, _ = tenant["phone"].(string)
	}
	if phone == "" {
		c.JSON(http.StatusBadRequest, gin.H{"detail": "Tenant has no phone number on record"})
		return
	}

	name, _ := tenant["name"].(string)
	propTitle, _ := property["title"].(string)
	roomNum, _ := tenant["room_number"].(string)
	paybill, _ := property["paybill_number"].(string)
	rent := toFloat64(tenant["rent_amount"])
	if rent == 0 {
		rent = toFloat64(property["price"])
	}

	msg := "Dear " + name + ", your rent of KES " + formatAmountStr(rent) + " for unit " + roomNum + " at " + propTitle + " is due. Pay via Paybill " + paybill + ", Acc: " + roomNum + "."
	go services.SendSMS(getCfg(c), phone, msg)

	c.JSON(http.StatusOK, gin.H{"message": "Bill sent successfully"})
}

func formatAmountStr(f float64) string {
	return fmt.Sprintf("%.0f", f)
}
