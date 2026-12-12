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

// CreateTransaction creates a new transaction (billing) record
func CreateTransaction(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userID, _ := c.Get("userID")
	userComp, _ := c.Get("userCompanyID")
	userEmail, _ := c.Get("userEmail")

	var body struct {
		PropertyID      string      `json:"property_id" binding:"required"`
		TenantID        string      `json:"tenant_id" binding:"required"`
		Amount          float64     `json:"amount" binding:"required"`
		PaymentMethod   string      `json:"payment_method"`
		TransactionType string      `json:"transaction_type"`
		Breakdown       []bson.M    `json:"breakdown"`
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

	var t bson.M
	tenantQuery := bson.M{"tenant_id": body.TenantID, "property_id": body.PropertyID}
	if userRole != "superadmin" {
		tenantQuery["company_id"] = userComp
	}
	db.Collection("tenants").FindOne(ctx, tenantQuery).Decode(&t)
	if t == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Tenant not found"})
		return
	}

	txnID := services.GenerateUUID("txn")
	txn := bson.M{
		"transaction_id":   txnID,
		"company_id":       userComp,
		"property_id":      body.PropertyID,
		"tenant_id":        body.TenantID,
		"amount":           body.Amount,
		"payment_method":   body.PaymentMethod,
		"transaction_type": body.TransactionType,
		"breakdown":        body.Breakdown,
		"status":           "pending",
		"receipt_number":   services.GenerateReceiptNumber(),
		"processed_by":     userID,
		"created_at":       time.Now(),
	}
	db.Collection("transactions").InsertOne(ctx, txn)

	// Send notification
	db.Collection("notifications").InsertOne(ctx, bson.M{
		"notification_id": services.GenerateUUID("notif"),
		"user_id":         t["user_id"],
		"tenant_id":       body.TenantID,
		"type":            "payment_request",
		"title":           "New Bill Issued",
		"message":         "A new bill has been issued for your unit. Please pay via the portal.",
		"amount":          body.Amount,
		"transaction_id":  txnID,
		"status":          "unread",
		"created_at":      time.Now(),
	})

	// SMS tenant
	if phone, _ := t["phone"].(string); phone != "" {
		name, _ := t["name"].(string)
		go services.SendSMS(getCfg(c), phone, "Hi "+name+", a new bill of KES "+formatFloat(body.Amount)+" has been issued. Pay via the portal or M-Pesa.")
	}

	// Update tenant payment history
	db.Collection("tenants").UpdateOne(ctx, bson.M{"tenant_id": body.TenantID}, bson.M{
		"$push": bson.M{"payment_history": bson.M{
			"transaction_id": txnID,
			"amount":         body.Amount,
			"type":           body.TransactionType,
			"date":           time.Now().Format(time.RFC3339),
			"on_time":        true,
		}},
	})

	services.LogAudit(db, userID.(string), userEmail.(string), "create_transaction", "transaction", txnID, nil, c.ClientIP())
	delete(txn, "_id")
	c.JSON(http.StatusOK, txn)
}

// ListTransactions returns all transactions visible to the caller
func ListTransactions(c *gin.Context) {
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

	for _, k := range []string{"property_id", "tenant_id", "status", "transaction_type", "payment_method"} {
		if v := c.Query(k); v != "" {
			query[k] = v
		}
	}

	opts := options.Find().SetProjection(bson.M{"_id": 0})
	cursor, _ := db.Collection("transactions").Find(ctx, query, opts)
	var txns []bson.M
	cursor.All(ctx, &txns)
	if txns == nil {
		txns = []bson.M{}
	}

	for i, txn := range txns {
		var p bson.M
		db.Collection("properties").FindOne(ctx, bson.M{"property_id": txn["property_id"]}).Decode(&p)
		if p != nil {
			txns[i]["property_title"] = p["title"]
		}
		var t bson.M
		db.Collection("tenants").FindOne(ctx, bson.M{"tenant_id": txn["tenant_id"]}).Decode(&t)
		if t != nil {
			txns[i]["tenant_name"] = t["name"]
		}
	}
	c.JSON(http.StatusOK, txns)
}

// VerifyTransaction marks a transaction as completed
func VerifyTransaction(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userID, _ := c.Get("userID")
	userComp, _ := c.Get("userCompanyID")

	query := bson.M{"transaction_id": c.Param("id")}
	if userRole != "superadmin" {
		query["company_id"] = userComp
	}
	var txn bson.M
	db.Collection("transactions").FindOne(ctx, query).Decode(&txn)
	if txn == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Transaction not found"})
		return
	}
	if userRole == "agent" {
		propIDs, _ := services.GetAgentPropertyIDs(ctx, db, userID.(string))
		found := false
		for _, id := range propIDs {
			if id == txn["property_id"] {
				found = true
				break
			}
		}
		if !found {
			c.JSON(http.StatusForbidden, gin.H{"detail": "Unauthorized"})
			return
		}
	}

	now := time.Now()
	db.Collection("transactions").UpdateOne(ctx, bson.M{"transaction_id": c.Param("id")}, bson.M{
		"$set": bson.M{"status": "completed", "verified_by": userID, "verified_at": now},
	})

	c.JSON(http.StatusOK, gin.H{"message": "Transaction verified and completed"})
}

// GetMyTransactions returns the tenant's own transaction history
func GetMyTransactions(c *gin.Context) {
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
	cursor, _ := db.Collection("transactions").Find(ctx, bson.M{"tenant_id": tenant.TenantID}, opts)
	var txns []bson.M
	cursor.All(ctx, &txns)
	if txns == nil {
		txns = []bson.M{}
	}
	c.JSON(http.StatusOK, txns)
}

// CreateMyTransaction allows tenants to record their own payment
func CreateMyTransaction(c *gin.Context) {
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
		Amount float64 `json:"amount" binding:"required"`
		Phone  string  `json:"phone"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": err.Error()})
		return
	}

	txnID := services.GenerateUUID("txn")
	txn := bson.M{
		"transaction_id":   txnID,
		"company_id":       tenant.CompanyID,
		"property_id":      tenant.PropertyID,
		"tenant_id":        tenant.TenantID,
		"amount":           body.Amount,
		"payment_method":   "mpesa",
		"transaction_type": "rent",
		"breakdown":        []bson.M{{"type": "rent", "amount": body.Amount}},
		"status":           "completed",
		"receipt_number":   services.GenerateReceiptNumber(),
		"processed_by":     userID,
		"phone_number":     body.Phone,
		"created_at":       time.Now(),
	}
	db.Collection("transactions").InsertOne(ctx, txn)

	db.Collection("tenants").UpdateOne(ctx, bson.M{"tenant_id": tenant.TenantID}, bson.M{
		"$push": bson.M{"payment_history": bson.M{
			"transaction_id": txnID,
			"amount":         body.Amount,
			"type":           "rent",
			"date":           time.Now().Format(time.RFC3339),
			"on_time":        true,
		}},
	})
	delete(txn, "_id")
	c.JSON(http.StatusOK, txn)
}

// InitiateMpesaPay initiates an M-Pesa STK push for a tenant
func InitiateMpesaPay(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()

	userID, _ := c.Get("userID")
	userEmail, _ := c.Get("userEmail")

	tenant, _ := services.GetTenantForUser(ctx, db, userID.(string), userEmail.(string))
	if tenant == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Tenant record not found"})
		return
	}

	var body struct {
		Amount float64 `json:"amount" binding:"required"`
		Phone  string  `json:"phone" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": err.Error()})
		return
	}

	checkout, err := services.InitiateSTKPush(getCfg(c), body.Phone, body.Amount, tenant.TenantID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"detail": err.Error()})
		return
	}

	txnID := services.GenerateUUID("txn")
	checkoutID := ""
	if id, ok := checkout["CheckoutRequestID"].(string); ok {
		checkoutID = id
	}

	db.Collection("transactions").InsertOne(ctx, bson.M{
		"transaction_id":   txnID,
		"property_id":      tenant.PropertyID,
		"tenant_id":        tenant.TenantID,
		"amount":           body.Amount,
		"payment_method":   "mpesa",
		"transaction_type": "rent",
		"status":           "pending",
		"mpesa_checkout_id": checkoutID,
		"receipt_number":   services.GenerateReceiptNumber(),
		"created_at":       time.Now(),
	})

	c.JSON(http.StatusOK, gin.H{"message": "STK Push initiated", "checkoutID": checkoutID})
}

// MpesaCallback handles Safaricom M-Pesa payment callbacks
func MpesaCallback(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var payload bson.M
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": err.Error()})
		return
	}

	body, _ := payload["Body"].(map[string]interface{})
	if body == nil {
		c.JSON(http.StatusOK, gin.H{"ResultCode": 0, "ResultDesc": "OK"})
		return
	}
	cb, _ := body["stkCallback"].(map[string]interface{})
	if cb == nil {
		c.JSON(http.StatusOK, gin.H{"ResultCode": 0, "ResultDesc": "OK"})
		return
	}

	checkoutID, _ := cb["CheckoutRequestID"].(string)
	resultCode, _ := cb["ResultCode"].(float64)

	if int(resultCode) == 0 {
		db.Collection("transactions").UpdateOne(ctx,
			bson.M{"mpesa_checkout_id": checkoutID},
			bson.M{"$set": bson.M{"status": "pending_verification", "mpesa_receipt": "REC" + time.Now().Format("20060102150405")}},
		)
	} else {
		db.Collection("transactions").UpdateOne(ctx,
			bson.M{"mpesa_checkout_id": checkoutID},
			bson.M{"$set": bson.M{"status": "failed"}},
		)
	}
	c.JSON(http.StatusOK, gin.H{"ResultCode": 0, "ResultDesc": "Success"})
}

func formatFloat(f float64) string {
	return fmt.Sprintf("%.0f", f)
}
