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

// CreateVerification creates a verification request for a property
func CreateVerification(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userID, _ := c.Get("userID")
	userComp, _ := c.Get("userCompanyID")
	userEmail, _ := c.Get("userEmail")

	var body struct {
		PropertyID string `json:"property_id" binding:"required"`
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
	db.Collection("verifications").FindOne(ctx, bson.M{"property_id": body.PropertyID}).Decode(&existing)
	if existing != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": "Verification already requested"})
		return
	}

	verID := services.GenerateUUID("ver")
	v := bson.M{
		"verification_id":     verID,
		"property_id":         body.PropertyID,
		"title_deed_number":   p["title_deed_number"],
		"verification_status": "pending",
		"created_at":          time.Now(),
	}
	db.Collection("verifications").InsertOne(ctx, v)
	db.Collection("properties").UpdateOne(ctx, bson.M{"property_id": body.PropertyID},
		bson.M{"$set": bson.M{"verification_status": "pending"}})

	services.LogAudit(db, userID.(string), userEmail.(string), "request_verification", "verification", verID, nil, c.ClientIP())
	delete(v, "_id")
	c.JSON(http.StatusOK, v)
}

// ListVerifications returns verifications visible to the caller
func ListVerifications(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userID, _ := c.Get("userID")
	userComp, _ := c.Get("userCompanyID")

	query := bson.M{}
	if s := c.Query("status"); s != "" && s != "all" {
		query["verification_status"] = s
	}

	if userRole != "superadmin" {
		propQuery := bson.M{"company_id": userComp}
		if userRole == "agent" {
			propQuery["owner_id"] = userID
		}
		cursor, _ := db.Collection("properties").Find(ctx, propQuery)
		var props []bson.M
		cursor.All(ctx, &props)
		ids := []string{}
		for _, p := range props {
			if id, ok := p["property_id"].(string); ok {
				ids = append(ids, id)
			}
		}
		query["property_id"] = bson.M{"$in": ids}
	}

	opts := options.Find().SetProjection(bson.M{"_id": 0})
	cursor, _ := db.Collection("verifications").Find(ctx, query, opts)
	var vers []bson.M
	cursor.All(ctx, &vers)
	if vers == nil {
		vers = []bson.M{}
	}
	c.JSON(http.StatusOK, vers)
}

// ApproveVerification approves a title deed verification
func ApproveVerification(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userID, _ := c.Get("userID")
	userComp, _ := c.Get("userCompanyID")
	userEmail, _ := c.Get("userEmail")

	var v bson.M
	db.Collection("verifications").FindOne(ctx, bson.M{"verification_id": c.Param("id")}).Decode(&v)
	if v == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Not found"})
		return
	}
	if userRole != "superadmin" {
		var p bson.M
		db.Collection("properties").FindOne(ctx, bson.M{"property_id": v["property_id"], "company_id": userComp}).Decode(&p)
		if p == nil {
			c.JSON(http.StatusForbidden, gin.H{"detail": "Unauthorized"})
			return
		}
	}

	hash := services.GenerateBlockchainHash()
	now := time.Now()
	db.Collection("verifications").UpdateOne(ctx, bson.M{"verification_id": c.Param("id")}, bson.M{
		"$set": bson.M{"verification_status": "verified", "blockchain_hash": hash, "verified_by": userID, "verified_at": now},
	})
	db.Collection("properties").UpdateOne(ctx, bson.M{"property_id": v["property_id"]}, bson.M{
		"$set": bson.M{"verification_status": "verified", "updated_at": now},
	})

	services.LogAudit(db, userID.(string), userEmail.(string), "approve_verification", "verification", c.Param("id"), nil, c.ClientIP())
	c.JSON(http.StatusOK, gin.H{"message": "Approved", "blockchain_hash": hash})
}

// RejectVerification rejects a title deed verification
func RejectVerification(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userID, _ := c.Get("userID")
	userComp, _ := c.Get("userCompanyID")
	userEmail, _ := c.Get("userEmail")

	var v bson.M
	db.Collection("verifications").FindOne(ctx, bson.M{"verification_id": c.Param("id")}).Decode(&v)
	if v == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Not found"})
		return
	}
	if userRole != "superadmin" {
		var p bson.M
		db.Collection("properties").FindOne(ctx, bson.M{"property_id": v["property_id"], "company_id": userComp}).Decode(&p)
		if p == nil {
			c.JSON(http.StatusForbidden, gin.H{"detail": "Unauthorized"})
			return
		}
	}

	now := time.Now()
	db.Collection("verifications").UpdateOne(ctx, bson.M{"verification_id": c.Param("id")}, bson.M{
		"$set": bson.M{"verification_status": "rejected", "verified_by": userID, "verified_at": now},
	})
	db.Collection("properties").UpdateOne(ctx, bson.M{"property_id": v["property_id"]}, bson.M{
		"$set": bson.M{"verification_status": "rejected", "updated_at": now},
	})

	services.LogAudit(db, userID.(string), userEmail.(string), "reject_verification", "verification", c.Param("id"), nil, c.ClientIP())
	c.JSON(http.StatusOK, gin.H{"message": "Rejected"})
}
