package handlers

import (
	"context"
	"net/http"
	"strings"
	"time"

	"rentchain_go/internal/services"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo/options"
)

// CreateProperty creates a new property
func CreateProperty(c *gin.Context) {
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

	// Duplicate title deed check
	if td, ok := body["title_deed_number"].(string); ok && td != "" {
		var existing bson.M
		db.Collection("properties").FindOne(ctx, bson.M{"title_deed_number": td}).Decode(&existing)
		if existing != nil {
			c.JSON(http.StatusBadRequest, gin.H{"detail": "Duplicate title deed"})
			return
		}
	}

	// Format rooms
	rooms := []bson.M{}
	if rawRooms, ok := body["rooms"].([]interface{}); ok {
		for _, r := range rawRooms {
			if roomMap, ok := r.(map[string]interface{}); ok {
				room := bson.M{
					"room_number": roomMap["room_number"],
					"room_name":   stringOrEmpty(roomMap["room_name"]),
					"room_type":   stringOrDefault(roomMap["room_type"], "single"),
					"status":      stringOrDefault(roomMap["status"], "vacant"),
					"tenant_id":   nil,
					"price":       toFloat64(roomMap["price"]),
				}
				rooms = append(rooms, room)
			}
		}
	}
	body["rooms"] = rooms

	isSuperAdmin := userRole == "superadmin"
	propertyID := services.GenerateUUID("prop")
	propertyToken := uuid.New().String()

	body["property_id"] = propertyID
	body["token"] = propertyToken
	body["company_id"] = userComp
	body["owner_id"] = userID
	body["verification_status"] = "unverified"
	if isSuperAdmin {
		body["verification_status"] = "verified"
	}

	// Determine initial status
	allOccupied := len(rooms) > 0
	for _, r := range rooms {
		if r["status"] != "occupied" {
			allOccupied = false
			break
		}
	}
	if allOccupied {
		body["status"] = "occupied"
	} else {
		body["status"] = "available"
	}
	body["created_at"] = time.Now()
	body["updated_at"] = time.Now()

	db.Collection("properties").InsertOne(ctx, body)

	if !isSuperAdmin {
		db.Collection("verifications").InsertOne(ctx, bson.M{
			"verification_id":     services.GenerateUUID("ver"),
			"property_id":         propertyID,
			"title_deed_number":   body["title_deed_number"],
			"verification_status": "pending",
			"created_at":          time.Now(),
		})
	}

	services.LogAudit(db, userID.(string), userEmail.(string), "create_property", "property", propertyID, nil, c.ClientIP())
	delete(body, "_id")
	c.JSON(http.StatusOK, body)
}

// ListProperties returns all properties the user can see
func ListProperties(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userID, _ := c.Get("userID")
	userEmail, _ := c.Get("userEmail")
	userComp, _ := c.Get("userCompanyID")

	query := bson.M{}
	if userRole != "superadmin" {
		query["company_id"] = userComp
		switch userRole {
		case "agent":
			query["owner_id"] = userID
		case "tenant":
			tenant, _ := services.GetTenantForUser(ctx, db, userID.(string), userEmail.(string))
			if tenant != nil {
				query["property_id"] = tenant.PropertyID
			} else {
				query["property_id"] = "none"
			}
		}
	}

	if pt := c.Query("property_type"); pt != "" {
		query["property_type"] = pt
	}
	if vs := c.Query("verification_status"); vs != "" {
		query["verification_status"] = vs
	}
	if s := c.Query("status"); s != "" {
		query["status"] = s
	}

	opts := options.Find().SetProjection(bson.M{"_id": 0})
	cursor, _ := db.Collection("properties").Find(ctx, query, opts)
	var props []bson.M
	cursor.All(ctx, &props)
	if props == nil {
		props = []bson.M{}
	}

	// Enrich with owner name
	for i, p := range props {
		if ownerID, ok := p["owner_id"].(string); ok && ownerID != "" {
			var owner bson.M
			db.Collection("users").FindOne(ctx, bson.M{"user_id": ownerID}).Decode(&owner)
			if owner != nil {
				props[i]["owner_name"] = owner["name"]
			}
		}
	}
	c.JSON(http.StatusOK, props)
}

// GetProperty retrieves a single property by token
func GetProperty(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userID, _ := c.Get("userID")
	userComp, _ := c.Get("userCompanyID")

	query := bson.M{"token": c.Param("token")}
	if userRole != "superadmin" {
		query["company_id"] = userComp
	}
	var p bson.M
	db.Collection("properties").FindOne(ctx, query, options.FindOne().SetProjection(bson.M{"_id": 0})).Decode(&p)
	if p == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Not found"})
		return
	}
	if userRole == "agent" && p["owner_id"] != userID.(string) {
		c.JSON(http.StatusForbidden, gin.H{"detail": "Unauthorized"})
		return
	}

	var owner bson.M
	db.Collection("users").FindOne(ctx, bson.M{"user_id": p["owner_id"]}).Decode(&owner)
	if owner != nil {
		p["owner_name"] = owner["name"]
	}
	c.JSON(http.StatusOK, p)
}

// UpdateProperty updates property details
func UpdateProperty(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userID, _ := c.Get("userID")
	userComp, _ := c.Get("userCompanyID")

	query := bson.M{"property_id": c.Param("id")}
	if userRole != "superadmin" {
		query["company_id"] = userComp
	}
	var p bson.M
	db.Collection("properties").FindOne(ctx, query).Decode(&p)
	if p == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Not found"})
		return
	}
	if userRole == "agent" && p["owner_id"] != userID.(string) {
		c.JSON(http.StatusForbidden, gin.H{"detail": "Unauthorized"})
		return
	}

	var updateData bson.M
	c.ShouldBindJSON(&updateData)
	delete(updateData, "property_id")
	delete(updateData, "owner_id")
	delete(updateData, "_id")
	updateData["updated_at"] = time.Now()

	db.Collection("properties").UpdateOne(ctx, bson.M{"property_id": c.Param("id")}, bson.M{"$set": updateData})
	services.UpdatePropertyStatus(ctx, db, c.Param("id"))
	c.JSON(http.StatusOK, gin.H{"message": "Updated"})
}

// DeleteProperty removes a property and all related data
func DeleteProperty(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userID, _ := c.Get("userID")
	userComp, _ := c.Get("userCompanyID")

	query := bson.M{"property_id": c.Param("id")}
	if userRole != "superadmin" {
		query["company_id"] = userComp
	}
	var p bson.M
	db.Collection("properties").FindOne(ctx, query).Decode(&p)
	if p == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Not found"})
		return
	}
	if userRole == "agent" && p["owner_id"] != userID.(string) {
		c.JSON(http.StatusForbidden, gin.H{"detail": "Unauthorized"})
		return
	}

	propID := c.Param("id")
	for _, coll := range []string{"tenants", "transactions", "verifications", "analytics", "communities"} {
		db.Collection(coll).DeleteMany(ctx, bson.M{"property_id": propID})
	}
	db.Collection("properties").DeleteOne(ctx, bson.M{"property_id": propID})
	c.JSON(http.StatusOK, gin.H{"message": "Deleted"})
}

// GetPublicProperties returns publicly visible available/verified properties
func GetPublicProperties(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	query := bson.M{"status": "available", "verification_status": "verified"}

	subdomain := c.GetHeader("x-subdomain")
	if subdomain != "" {
		var comp bson.M
		db.Collection("companies").FindOne(ctx, bson.M{"subdomain": strings.ToLower(subdomain)}).Decode(&comp)
		if comp == nil {
			c.JSON(http.StatusNotFound, gin.H{"detail": "Agency not found"})
			return
		}
		query["company_id"] = comp["company_id"]
	}

	if search := c.Query("search"); search != "" {
		query["$or"] = bson.A{
			bson.M{"title": bson.M{"$regex": search, "$options": "i"}},
			bson.M{"description": bson.M{"$regex": search, "$options": "i"}},
			bson.M{"location": bson.M{"$regex": search, "$options": "i"}},
		}
	}
	if loc := c.Query("location"); loc != "" {
		query["location"] = bson.M{"$regex": loc, "$options": "i"}
	}
	if propType := c.Query("type"); propType != "" && propType != "all" {
		query["property_type"] = propType
	}

	opts := options.Find().SetProjection(bson.M{"_id": 0})
	cursor, _ := db.Collection("properties").Find(ctx, query, opts)
	var props []bson.M
	cursor.All(ctx, &props)
	if props == nil {
		props = []bson.M{}
	}
	c.JSON(http.StatusOK, props)
}

func stringOrEmpty(v interface{}) string {
	if s, ok := v.(string); ok {
		return s
	}
	return ""
}

func stringOrDefault(v interface{}, def string) string {
	if s, ok := v.(string); ok && s != "" {
		return s
	}
	return def
}

func toFloat64(v interface{}) float64 {
	switch val := v.(type) {
	case float64:
		return val
	case int:
		return float64(val)
	case int64:
		return float64(val)
	}
	return 0
}
