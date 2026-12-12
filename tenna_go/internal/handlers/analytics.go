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

// GetDashboardAnalytics returns role-specific dashboard analytics
func GetDashboardAnalytics(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userID, _ := c.Get("userID")
	userEmail, _ := c.Get("userEmail")
	userComp, _ := c.Get("userCompanyID")

	sixMonthsAgo := time.Now().AddDate(0, -6, 0)

	switch userRole {
	case "agent":
		query := bson.M{"owner_id": userID, "company_id": userComp}
		propIDs, _ := services.GetAgentPropertyIDs(ctx, db, userID.(string))
		propIDQuery := bson.M{"property_id": bson.M{"$in": propIDs}, "company_id": userComp}

		totalProps, _ := db.Collection("properties").CountDocuments(ctx, query)
		totalTenants, _ := db.Collection("tenants").CountDocuments(ctx, propIDQuery)
		totalTxns, _ := db.Collection("transactions").CountDocuments(ctx, propIDQuery)
		verifiedProps, _ := db.Collection("properties").CountDocuments(ctx, bson.M{"owner_id": userID, "company_id": userComp, "verification_status": "verified"})
		pendingVers, _ := db.Collection("verifications").CountDocuments(ctx, bson.M{"property_id": bson.M{"$in": propIDs}, "verification_status": "pending"})

		cursor, _ := db.Collection("transactions").Find(ctx, bson.M{"company_id": userComp, "property_id": bson.M{"$in": propIDs}, "status": "completed"})
		var txns []bson.M
		cursor.All(ctx, &txns)
		var totalRev float64
		for _, t := range txns {
			totalRev += toFloat64(t["amount"])
		}

		cursor2, _ := db.Collection("transactions").Aggregate(ctx, bson.A{
			bson.M{"$match": bson.M{"property_id": bson.M{"$in": propIDs}, "status": "completed", "created_at": bson.M{"$gte": sixMonthsAgo}}},
			bson.M{"$group": bson.M{"_id": bson.M{"$dateToString": bson.M{"format": "%Y-%m", "date": "$created_at"}}, "revenue": bson.M{"$sum": "$amount"}, "count": bson.M{"$sum": 1}}},
			bson.M{"$sort": bson.M{"_id": 1}},
		})
		var monthly []bson.M
		cursor2.All(ctx, &monthly)

		c.JSON(http.StatusOK, gin.H{
			"overview": gin.H{
				"total_properties": totalProps, "total_tenants": totalTenants,
				"total_transactions": totalTxns, "total_revenue": totalRev,
				"verified_properties": verifiedProps, "pending_verifications": pendingVers,
			},
			"monthly_revenue": monthly,
		})

	case "tenant":
		tenant, _ := services.GetTenantForUser(ctx, db, userID.(string), userEmail.(string))
		if tenant == nil {
			c.JSON(http.StatusOK, gin.H{
				"overview":         gin.H{"status": "unlinked", "current_rent_due": 0, "total_paid": 0},
				"property_details": nil,
				"monthly_revenue":  []bson.M{},
			})
			return
		}

		var property bson.M
		db.Collection("properties").FindOne(ctx, bson.M{"property_id": tenant.PropertyID}).Decode(&property)

		cursor, _ := db.Collection("transactions").Find(ctx, bson.M{"tenant_id": tenant.TenantID, "status": "completed"})
		var txns []bson.M
		cursor.All(ctx, &txns)
		var totalPaid float64
		for _, t := range txns {
			totalPaid += toFloat64(t["amount"])
		}

		cursor2, _ := db.Collection("transactions").Aggregate(ctx, bson.A{
			bson.M{"$match": bson.M{"tenant_id": tenant.TenantID, "status": "completed", "created_at": bson.M{"$gte": sixMonthsAgo}}},
			bson.M{"$group": bson.M{"_id": bson.M{"$dateToString": bson.M{"format": "%Y-%m", "date": "$created_at"}}, "revenue": bson.M{"$sum": "$amount"}}},
			bson.M{"$sort": bson.M{"_id": 1}},
		})
		var monthly []bson.M
		cursor2.All(ctx, &monthly)

		propertyDetails := bson.M{}
		if property != nil {
			propertyDetails = bson.M{"title": property["title"], "location": property["location"], "type": property["property_type"]}
		}

		c.JSON(http.StatusOK, gin.H{
			"overview": gin.H{
				"current_rent_due": tenant.RentAmount,
				"total_paid":       totalPaid,
				"status":           tenant.Status,
				"lease_end":        tenant.LeaseEndDate,
			},
			"property_details": propertyDetails,
			"monthly_revenue":  monthly,
		})

	default: // admin, superadmin
		isSuper := userRole == "superadmin"
		query := bson.M{}
		if !isSuper {
			query["company_id"] = userComp
		}

		totalProps, _ := db.Collection("properties").CountDocuments(ctx, query)
		totalTenants, _ := db.Collection("tenants").CountDocuments(ctx, query)
		totalTxns, _ := db.Collection("transactions").CountDocuments(ctx, query)
		totalUsers, _ := db.Collection("users").CountDocuments(ctx, query)
		verifiedProps, _ := db.Collection("properties").CountDocuments(ctx, mergeQuery(query, "verification_status", "verified"))
		pendingVers, _ := db.Collection("verifications").CountDocuments(ctx, bson.M{"verification_status": "pending"})
		pendingUsers, _ := db.Collection("users").CountDocuments(ctx, mergeQuery(query, "status", "pending"))

		var totalRev float64
		monthly := []bson.M{}
		propDist := []bson.M{}

		if !isSuper {
			cursor, _ := db.Collection("transactions").Find(ctx, mergeQuery(query, "status", "completed"))
			var txns []bson.M
			cursor.All(ctx, &txns)
			for _, t := range txns {
				totalRev += toFloat64(t["amount"])
			}

			cursor2, _ := db.Collection("transactions").Aggregate(ctx, bson.A{
				bson.M{"$match": bson.M{"company_id": userComp, "status": "completed", "created_at": bson.M{"$gte": sixMonthsAgo}}},
				bson.M{"$group": bson.M{"_id": bson.M{"$dateToString": bson.M{"format": "%Y-%m", "date": "$created_at"}}, "revenue": bson.M{"$sum": "$amount"}, "count": bson.M{"$sum": 1}}},
				bson.M{"$sort": bson.M{"_id": 1}},
			})
			cursor2.All(ctx, &monthly)

			cursor3, _ := db.Collection("properties").Aggregate(ctx, bson.A{
				bson.M{"$match": query},
				bson.M{"$group": bson.M{"_id": "$property_type", "count": bson.M{"$sum": 1}}},
			})
			var raw []bson.M
			cursor3.All(ctx, &raw)
			for _, p := range raw {
				propDist = append(propDist, bson.M{"type": p["_id"], "count": p["count"]})
			}
		}

		// Pending verifications list
		opts := options.Find().SetSort(bson.M{"created_at": -1}).SetLimit(5)
		cursor4, _ := db.Collection("verifications").Find(ctx, bson.M{"verification_status": "pending"}, opts)
		var pendingVerList []bson.M
		cursor4.All(ctx, &pendingVerList)
		for i, v := range pendingVerList {
			var p bson.M
			db.Collection("properties").FindOne(ctx, bson.M{"property_id": v["property_id"]}).Decode(&p)
			if p != nil {
				pendingVerList[i]["property_title"] = p["title"]
			}
		}

		companiesGrowth := []bson.M{}
		if isSuper {
			cursor5, _ := db.Collection("companies").Aggregate(ctx, bson.A{
				bson.M{"$match": bson.M{"created_at": bson.M{"$gte": sixMonthsAgo}}},
				bson.M{"$group": bson.M{"_id": bson.M{"$dateToString": bson.M{"format": "%Y-%m", "date": "$created_at"}}, "count": bson.M{"$sum": 1}}},
				bson.M{"$sort": bson.M{"_id": 1}},
			})
			cursor5.All(ctx, &companiesGrowth)
		}

		c.JSON(http.StatusOK, gin.H{
			"overview": gin.H{
				"total_properties": totalProps, "total_tenants": totalTenants,
				"total_transactions": totalTxns, "total_users": totalUsers, "total_revenue": totalRev,
				"verified_properties": verifiedProps, "pending_verifications": pendingVers, "pending_users": pendingUsers,
			},
			"property_distribution":      propDist,
			"monthly_revenue":            monthly,
			"companies_growth":           companiesGrowth,
			"pending_verifications_list": pendingVerList,
		})
	}
}

// GetPropertyAnalytics returns analytics for a specific property
func GetPropertyAnalytics(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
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

	cursor, _ := db.Collection("transactions").Find(ctx, bson.M{"property_id": c.Param("id"), "status": "completed"})
	var txns []bson.M
	cursor.All(ctx, &txns)
	var rev float64
	for _, t := range txns {
		rev += toFloat64(t["amount"])
	}

	price := toFloat64(p["price"])
	yieldPct := 0.0
	if price > 0 {
		yieldPct = (rev / price) * 100
	}
	location, _ := p["location"].(string)
	demandIdx := 75
	if p["property_type"] == "residential" {
		demandIdx += 10
	}
	if len(location) > 0 && containsInsensitive(location, "nairobi") {
		demandIdx += 15
	}
	if demandIdx > 100 {
		demandIdx = 100
	}

	c.JSON(http.StatusOK, gin.H{
		"analytics_id":      "ana_" + c.Param("id"),
		"property_id":       c.Param("id"),
		"rental_yield":      yieldPct,
		"demand_index":      demandIdx,
		"region":            location,
		"total_revenue":     rev,
		"transaction_count": len(txns),
		"updated_at":        time.Now(),
	})
}

func mergeQuery(base bson.M, key, value string) bson.M {
	result := bson.M{}
	for k, v := range base {
		result[k] = v
	}
	result[key] = value
	return result
}

func containsInsensitive(s, substr string) bool {
	return len(s) >= len(substr) &&
		(s == substr ||
			len(s) > 0 && func() bool {
				for i := 0; i <= len(s)-len(substr); i++ {
					match := true
					for j := 0; j < len(substr); j++ {
						cs := s[i+j]
						ct := substr[j]
						if cs >= 'A' && cs <= 'Z' {
							cs += 32
						}
						if ct >= 'A' && ct <= 'Z' {
							ct += 32
						}
						if cs != ct {
							match = false
							break
						}
					}
					if match {
						return true
					}
				}
				return false
			}())
}
