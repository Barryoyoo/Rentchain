package handlers

import (
	"context"
	"fmt"
	"net/http"
	"time"

	"rentchain_go/internal/services"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson"
)

// ListCompanies returns all companies (superadmin only)
func ListCompanies(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	cursor, _ := db.Collection("companies").Find(ctx, bson.M{}, nil)
	var companies []bson.M
	cursor.All(ctx, &companies)
	if companies == nil {
		companies = []bson.M{}
	}

	for i, comp := range companies {
		propCount, _ := db.Collection("properties").CountDocuments(ctx, bson.M{"company_id": comp["company_id"]})
		tenantCount, _ := db.Collection("tenants").CountDocuments(ctx, bson.M{"company_id": comp["company_id"]})
		delete(companies[i], "_id")
		companies[i]["property_count"] = propCount
		companies[i]["tenant_count"] = tenantCount
	}
	c.JSON(http.StatusOK, companies)
}

// UpdateCompanyStatus changes a company's status (superadmin)
func UpdateCompanyStatus(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var body struct {
		Status string `json:"status" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": err.Error()})
		return
	}
	if !contains([]string{"active", "pending", "frozen", "deleted"}, body.Status) {
		c.JSON(http.StatusBadRequest, gin.H{"detail": "Invalid status"})
		return
	}

	db.Collection("companies").UpdateOne(ctx, bson.M{"company_id": c.Param("id")},
		bson.M{"$set": bson.M{"status": body.Status, "updated_at": time.Now()}})

	if body.Status == "active" {
		db.Collection("users").UpdateMany(ctx,
			bson.M{"company_id": c.Param("id"), "role": "admin"},
			bson.M{"$set": bson.M{"status": "active", "updated_at": time.Now()}},
		)
	}
	c.JSON(http.StatusOK, gin.H{"message": "Company " + body.Status})
}

// GetBillingReport returns the billing report for all active companies (superadmin)
func GetBillingReport(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	cursor, _ := db.Collection("companies").Find(ctx, bson.M{"status": "active"}, nil)
	var companies []bson.M
	cursor.All(ctx, &companies)

	var report []bson.M
	for _, comp := range companies {
		compID, _ := comp["company_id"].(string)
		propCount, _ := db.Collection("properties").CountDocuments(ctx, bson.M{"company_id": compID})
		due := propCount * 2000
		setupPaid, _ := comp["setup_fee_paid"].(bool)
		report = append(report, bson.M{
			"company_id":     compID,
			"name":           comp["name"],
			"subdomain":      comp["subdomain"],
			"property_count": propCount,
			"monthly_due":    due,
			"setup_fee_paid": setupPaid,
		})
	}
	if report == nil {
		report = []bson.M{}
	}
	c.JSON(http.StatusOK, report)
}

// ApproveSetupFee marks a company's setup fee as paid
func ApproveSetupFee(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var company bson.M
	db.Collection("companies").FindOne(ctx, bson.M{"company_id": c.Param("id")}).Decode(&company)
	if company == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Agency not found"})
		return
	}
	db.Collection("companies").UpdateOne(ctx, bson.M{"company_id": c.Param("id")},
		bson.M{"$set": bson.M{"setup_fee_paid": true, "updated_at": time.Now()}})
	c.JSON(http.StatusOK, gin.H{"message": "Agency setup fee marked as Paid"})
}

// SendInvoice sends a billing invoice email to a company's admin
func SendInvoice(c *gin.Context) {
	db := getDB(c)
	cfg := getCfg(c)
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	var company bson.M
	db.Collection("companies").FindOne(ctx, bson.M{"company_id": c.Param("id")}).Decode(&company)
	if company == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Agency not found"})
		return
	}

	var owner bson.M
	db.Collection("users").FindOne(ctx, bson.M{"company_id": c.Param("id"), "role": "admin", "status": "active"}).Decode(&owner)
	if owner == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "No active administrator found"})
		return
	}

	propCount, _ := db.Collection("properties").CountDocuments(ctx, bson.M{"company_id": c.Param("id")})
	due := propCount * 2000
	receiptNo := services.GenerateReceiptNumber()

	html := `<div style="font-family: sans-serif; max-width: 600px; margin: auto; border: 1px solid #eee; padding: 20px;">
		<h2 style="color: #22C55E;">RentChain Service Receipt</h2>
		<p>Dear <b>` + getString(owner, "name") + `</b>,</p>
		<p>Billing statement for <b>` + getString(company, "name") + `</b></p>
		<div style="background: #F9FAFB; padding: 15px; border-radius: 8px; margin: 20px 0;">
			<ul style="list-style: none; padding: 0;">
				<li><b>Service:</b> Platform Subscription</li>
				<li><b>Receipt No:</b> ` + receiptNo + `</li>
				<li><b>Properties:</b> ` + formatInt(propCount) + `</li>
				<li style="font-size: 1.2em; margin-top: 10px;"><b>Total Due: KES ` + formatInt(due) + `</b></li>
			</ul>
		</div>
	</div>`

	go services.SendEmail(cfg, getString(owner, "email"), "Official Receipt: RentChain Service - "+getString(company, "name"), html)
	c.JSON(http.StatusOK, gin.H{"message": "Receipt dispatched."})
}

// GetAgencySettings returns the agency configuration
func GetAgencySettings(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userComp, _ := c.Get("userCompanyID")

	companyID := userComp.(string)
	if userRole == "superadmin" {
		companyID = c.Query("company_id")
	}
	if companyID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"detail": "Company ID required"})
		return
	}

	var company bson.M
	db.Collection("companies").FindOne(ctx, bson.M{"company_id": companyID}, nil).Decode(&company)
	if company == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Agency configuration not found"})
		return
	}
	delete(company, "_id")
	c.JSON(http.StatusOK, company)
}

// UpdateAgencySettings updates the agency configuration
func UpdateAgencySettings(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userComp, _ := c.Get("userCompanyID")
	userID, _ := c.Get("userID")
	userEmail, _ := c.Get("userEmail")

	var body bson.M
	c.ShouldBindJSON(&body)

	companyID := userComp.(string)
	if userRole == "superadmin" {
		if cid, ok := body["company_id"].(string); ok {
			companyID = cid
		}
	}
	if companyID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"detail": "Company ID required"})
		return
	}

	delete(body, "company_id")
	delete(body, "subdomain")
	delete(body, "_id")
	body["updated_at"] = time.Now()

	db.Collection("companies").UpdateOne(ctx, bson.M{"company_id": companyID}, bson.M{"$set": body})
	services.LogAudit(db, userID.(string), userEmail.(string), "update_agency_settings", "company", companyID, nil, c.ClientIP())
	c.JSON(http.StatusOK, gin.H{"message": "Agency settings updated"})
}

// GetSystemSettings returns global system settings (superadmin)
func GetSystemSettings(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	cfg := getCfg(c)
	var settings bson.M
	db.Collection("system_settings").FindOne(ctx, bson.M{}, nil).Decode(&settings)
	if settings == nil {
		settings = bson.M{
			"site_name":     "RentChain",
			"support_email": cfg.SupportEmail,
			"support_phone": cfg.SupportPhone,
			"platform_fee":  0,
			"sms_enabled":   true,
			"updated_at":    time.Now(),
		}
		db.Collection("system_settings").InsertOne(ctx, settings)
	}
	delete(settings, "_id")
	c.JSON(http.StatusOK, settings)
}

// UpdateSystemSettings updates global system settings (superadmin)
func UpdateSystemSettings(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userID, _ := c.Get("userID")
	userEmail, _ := c.Get("userEmail")

	var body bson.M
	c.ShouldBindJSON(&body)
	body["updated_at"] = time.Now()
	delete(body, "_id")

	db.Collection("system_settings").UpdateOne(ctx, bson.M{}, bson.M{"$set": body}, nil)
	services.LogAudit(db, userID.(string), userEmail.(string), "update_system_settings", "system", "global", nil, c.ClientIP())
	c.JSON(http.StatusOK, gin.H{"message": "System settings updated"})
}

// GetPublicSubdomain resolves a company's subdomain to its info
func GetPublicSubdomain(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var company bson.M
	db.Collection("companies").FindOne(ctx, bson.M{"subdomain": c.Param("subdomain")}, nil).Decode(&company)
	if company == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Subdomain not found"})
		return
	}
	delete(company, "_id")
	c.JSON(http.StatusOK, company)
}

// Subscribe handles newsletter subscription
func Subscribe(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var body struct {
		Email string `json:"email" binding:"required,email"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": err.Error()})
		return
	}

	db.Collection("newsletter_subscribers").UpdateOne(ctx,
		bson.M{"email": body.Email},
		bson.M{"$set": bson.M{"subscribed_at": time.Now(), "status": "active", "agency_context": c.GetHeader("x-subdomain")}},
		nil,
	)
	c.JSON(http.StatusOK, gin.H{"message": "Successfully subscribed!"})
}

// CreateInquiry handles public property inquiries
func CreateInquiry(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var body struct {
		PropertyID    string `json:"property_id" binding:"required"`
		Name          string `json:"name" binding:"required"`
		Email         string `json:"email" binding:"required,email"`
		Phone         string `json:"phone"`
		Message       string `json:"message"`
		PreferredDate string `json:"preferred_date"`
		RoomNumber    string `json:"room_number"`
		InquiryType   string `json:"inquiry_type"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": err.Error()})
		return
	}

	var property bson.M
	db.Collection("properties").FindOne(ctx, bson.M{"property_id": body.PropertyID}).Decode(&property)
	if property == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Property not found"})
		return
	}

	inquiryID := services.GenerateUUID("inq")
	inquiryType := body.InquiryType
	if inquiryType == "" {
		inquiryType = "general"
	}

	doc := bson.M{
		"inquiry_id":        inquiryID,
		"property_id":       body.PropertyID,
		"property_title":    property["title"],
		"property_location": property["location"],
		"name":              body.Name,
		"email":             body.Email,
		"phone":             body.Phone,
		"message":           body.Message,
		"preferred_date":    body.PreferredDate,
		"room_number":       body.RoomNumber,
		"inquiry_type":      inquiryType,
		"status":            "new",
		"agent_id":          property["owner_id"],
		"company_id":        property["company_id"],
		"created_at":        time.Now(),
	}
	db.Collection("inquiries").InsertOne(ctx, doc)

	// Email notification to agent (async)
	if ownerID, ok := property["owner_id"].(string); ok && ownerID != "" {
		var agent bson.M
		db.Collection("users").FindOne(ctx, bson.M{"user_id": ownerID}).Decode(&agent)
		if agent != nil {
			agentEmail, _ := agent["email"].(string)
			propTitle, _ := property["title"].(string)
			html := "<h3>New inquiry from " + body.Name + "</h3><p>About: <b>" + propTitle + "</b></p><p>Email: " + body.Email + "</p><p>Message: " + body.Message + "</p>"
			go services.SendEmail(getCfg(c), agentEmail, "New Inquiry: "+propTitle, html)
		}
	}

	c.JSON(http.StatusOK, gin.H{"message": "Inquiry submitted", "inquiry_id": inquiryID})
}

// ListInquiries returns inquiries visible to the caller
func ListInquiries(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userID, _ := c.Get("userID")
	userComp, _ := c.Get("userCompanyID")

	query := bson.M{}
	switch userRole {
	case "superadmin":
		// all
	case "admin":
		query["company_id"] = userComp
	case "agent":
		query["agent_id"] = userID
	default:
		c.JSON(http.StatusForbidden, gin.H{"detail": "Unauthorized"})
		return
	}

	cursor, _ := db.Collection("inquiries").Find(ctx, query, nil)
	var inquiries []bson.M
	cursor.All(ctx, &inquiries)
	if inquiries == nil {
		inquiries = []bson.M{}
	}
	c.JSON(http.StatusOK, inquiries)
}

// UpdateInquiryStatus updates the status of an inquiry
func UpdateInquiryStatus(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var body struct {
		Status string `json:"status"`
	}
	c.ShouldBindJSON(&body)
	db.Collection("inquiries").UpdateOne(ctx, bson.M{"inquiry_id": c.Param("id")},
		bson.M{"$set": bson.M{"status": body.Status, "updated_at": time.Now()}})
	c.JSON(http.StatusOK, gin.H{"message": "Inquiry status updated"})
}

func formatInt(n int64) string {
	return fmt.Sprintf("%d", n)
}
