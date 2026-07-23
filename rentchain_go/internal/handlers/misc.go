package handlers

import (
	"context"
	"net/http"
	"time"

	"rentchain_go/internal/services"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo/options"
)

// CreateCommunity creates a new community for a property
func CreateCommunity(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userID, _ := c.Get("userID")
	userComp, _ := c.Get("userCompanyID")

	var body struct {
		PropertyID string `json:"property_id" binding:"required"`
		Name       string `json:"name"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": err.Error()})
		return
	}

	propQuery := bson.M{"property_id": body.PropertyID}
	if userRole != "superadmin" {
		propQuery["company_id"] = userComp
	}
	var p bson.M
	db.Collection("properties").FindOne(ctx, propQuery).Decode(&p)
	if p == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Property not found"})
		return
	}
	if userRole == "agent" && p["owner_id"] != userID.(string) {
		c.JSON(http.StatusForbidden, gin.H{"detail": "Unauthorized"})
		return
	}

	var existing bson.M
	db.Collection("communities").FindOne(ctx, bson.M{"property_id": body.PropertyID}).Decode(&existing)
	if existing != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": "Community already exists for this property"})
		return
	}

	commID := services.GenerateUUID("com")
	comm := bson.M{
		"community_id":         commID,
		"property_id":          body.PropertyID,
		"name":                 body.Name,
		"company_id":           userComp,
		"maintenance_requests": []bson.M{},
		"created_at":           time.Now(),
	}
	db.Collection("communities").InsertOne(ctx, comm)
	delete(comm, "_id")
	c.JSON(http.StatusOK, comm)
}

// ListCommunities returns communities visible to the caller
func ListCommunities(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userID, _ := c.Get("userID")
	userComp, _ := c.Get("userCompanyID")

	query := bson.M{}
	if userRole != "superadmin" {
		query["company_id"] = userComp
		if userRole == "agent" {
			propIDs, _ := services.GetAgentPropertyIDs(ctx, db, userID.(string))
			query["property_id"] = bson.M{"$in": propIDs}
		}
	}

	opts := options.Find().SetProjection(bson.M{"_id": 0})
	cursor, _ := db.Collection("communities").Find(ctx, query, opts)
	var comms []bson.M
	cursor.All(ctx, &comms)
	if comms == nil {
		comms = []bson.M{}
	}
	c.JSON(http.StatusOK, comms)
}

// AddCommunityMaintenance adds a maintenance request to a community
func AddCommunityMaintenance(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userID, _ := c.Get("userID")
	userComp, _ := c.Get("userCompanyID")

	query := bson.M{"community_id": c.Param("id")}
	if userRole != "superadmin" {
		query["company_id"] = userComp
	}
	var comm bson.M
	db.Collection("communities").FindOne(ctx, query).Decode(&comm)
	if comm == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Community not found"})
		return
	}

	if userRole == "agent" {
		propIDs, _ := services.GetAgentPropertyIDs(ctx, db, userID.(string))
		found := false
		for _, id := range propIDs {
			if id == comm["property_id"] {
				found = true
				break
			}
		}
		if !found {
			c.JSON(http.StatusForbidden, gin.H{"detail": "Unauthorized"})
			return
		}
	}

	var body bson.M
	c.ShouldBindJSON(&body)
	body["request_id"] = "mnt_" + services.GenerateUUID("")
	if body["priority"] == nil {
		body["priority"] = "medium"
	}
	body["status"] = "open"
	body["created_by"] = userID
	body["created_at"] = time.Now().Format(time.RFC3339)

	db.Collection("communities").UpdateOne(ctx, bson.M{"community_id": c.Param("id")},
		bson.M{"$push": bson.M{"maintenance_requests": body}})
	c.JSON(http.StatusOK, body)
}

// ListAuditLogs returns audit logs for the company
func ListAuditLogs(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userComp, _ := c.Get("userCompanyID")

	query := bson.M{}
	if userRole != "superadmin" {
		query["company_id"] = userComp
	}
	for _, k := range []string{"user_id", "action", "resource_type"} {
		if v := c.Query(k); v != "" {
			query[k] = v
		}
	}

	limit := int64(100)
	opts := options.Find().SetSort(bson.M{"created_at": -1}).SetLimit(limit).SetProjection(bson.M{"_id": 0})
	cursor, _ := db.Collection("audit_logs").Find(ctx, query, opts)
	var logs []bson.M
	cursor.All(ctx, &logs)
	if logs == nil {
		logs = []bson.M{}
	}
	c.JSON(http.StatusOK, logs)
}

// GetNotifications returns notifications for the authenticated user
func GetNotifications(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userID, _ := c.Get("userID")

	var acc bson.M
	db.Collection("tenant_accounts").FindOne(ctx, bson.M{"user_id": userID}).Decode(&acc)

	orConds := bson.A{bson.M{"user_id": userID}}
	if acc != nil {
		orConds = append(orConds, bson.M{"tenant_id": acc["tenant_id"]})
	}

	opts := options.Find().SetSort(bson.M{"created_at": -1})
	cursor, _ := db.Collection("notifications").Find(ctx, bson.M{"$or": orConds}, opts)
	var notifs []bson.M
	cursor.All(ctx, &notifs)
	if notifs == nil {
		notifs = []bson.M{}
	}
	c.JSON(http.StatusOK, notifs)
}

// MarkNotificationRead marks a notification as read
func MarkNotificationRead(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userID, _ := c.Get("userID")

	var notif bson.M
	db.Collection("notifications").FindOne(ctx, bson.M{"notification_id": c.Param("id")}).Decode(&notif)
	if notif == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Notification not found"})
		return
	}

	notifUserID, _ := notif["user_id"].(string)
	if notifUserID != userID.(string) {
		c.JSON(http.StatusForbidden, gin.H{"detail": "Unauthorized"})
		return
	}

	db.Collection("notifications").UpdateOne(ctx, bson.M{"notification_id": c.Param("id")},
		bson.M{"$set": bson.M{"status": "read"}})
	c.JSON(http.StatusOK, gin.H{"message": "Marked as read"})
}

// GetMaintenanceRequests returns maintenance requests for agents/admins
func GetMaintenanceRequests(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userID, _ := c.Get("userID")
	userComp, _ := c.Get("userCompanyID")

	query := bson.M{}
	if userRole != "superadmin" {
		query["company_id"] = userComp
		if userRole == "agent" {
			propIDs, _ := services.GetAgentPropertyIDs(ctx, db, userID.(string))
			query["property_id"] = bson.M{"$in": propIDs}
		}
	}

	opts := options.Find().SetSort(bson.M{"created_at": -1})
	cursor, _ := db.Collection("maintenance_requests").Find(ctx, query, opts)
	var reqs []bson.M
	cursor.All(ctx, &reqs)
	if reqs == nil {
		reqs = []bson.M{}
	}
	c.JSON(http.StatusOK, reqs)
}

// GetMyMaintenance returns the tenant's own maintenance requests
func GetMyMaintenance(c *gin.Context) {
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

	opts := options.Find().SetSort(bson.M{"created_at": -1})
	cursor, _ := db.Collection("maintenance_requests").Find(ctx, bson.M{"tenant_id": tenant.TenantID}, opts)
	var reqs []bson.M
	cursor.All(ctx, &reqs)
	if reqs == nil {
		reqs = []bson.M{}
	}
	c.JSON(http.StatusOK, reqs)
}

// CreateMaintenanceRequest allows tenants to submit a maintenance request
func CreateMaintenanceRequest(c *gin.Context) {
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

	var body struct {
		Title       string `json:"title" binding:"required"`
		Description string `json:"description" binding:"required"`
		Priority    string `json:"priority"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": err.Error()})
		return
	}
	if body.Priority == "" {
		body.Priority = "medium"
	}

	req := bson.M{
		"request_id":  "mnt_" + services.GenerateUUID(""),
		"tenant_id":   tenant.TenantID,
		"property_id": tenant.PropertyID,
		"company_id":  tenant.CompanyID,
		"title":       body.Title,
		"description": body.Description,
		"priority":    body.Priority,
		"status":      "open",
		"created_at":  time.Now(),
	}
	db.Collection("maintenance_requests").InsertOne(ctx, req)
	delete(req, "_id")
	c.JSON(http.StatusOK, req)
}
