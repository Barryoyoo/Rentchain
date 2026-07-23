package services

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"net/smtp"
	"strings"
	"time"

	"rentchain_go/internal/config"
	"rentchain_go/internal/models"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo"
)

// GenerateUUID creates a prefixed short unique ID
func GenerateUUID(prefix string) string {
	b := make([]byte, 6)
	rand.Read(b)
	id := hex.EncodeToString(b)
	if prefix != "" {
		return prefix + "_" + id
	}
	return id
}

// GenerateBlockchainHash creates a mock 66-char hex hash
func GenerateBlockchainHash() string {
	b := make([]byte, 32)
	rand.Read(b)
	return "0x" + hex.EncodeToString(b)
}

// GenerateReceiptNumber creates a unique receipt number
func GenerateReceiptNumber() string {
	dateStr := time.Now().Format("20060102")
	b := make([]byte, 4)
	rand.Read(b)
	return fmt.Sprintf("RC-%s-%s", dateStr, strings.ToUpper(hex.EncodeToString(b)))
}

// GenerateSubdomain converts company name to a safe subdomain
func GenerateSubdomain(name string) string {
	result := strings.ToLower(name)
	var sb strings.Builder
	for _, c := range result {
		if (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') {
			sb.WriteRune(c)
		}
	}
	s := sb.String()
	if len(s) > 20 {
		return s[:20]
	}
	return s
}

// NormalizePhone normalizes a phone number to E.164 (+2547XXXXXXXX)
func NormalizePhone(phone string) string {
	clean := strings.ReplaceAll(phone, " ", "")
	clean = strings.Map(func(r rune) rune {
		if (r >= '0' && r <= '9') || r == '+' {
			return r
		}
		return -1
	}, clean)
	if strings.HasPrefix(clean, "+") {
		return clean
	}
	if strings.HasPrefix(clean, "0") {
		return "+254" + clean[1:]
	}
	if strings.HasPrefix(clean, "254") && len(clean) > 9 {
		return "+" + clean
	}
	return "+254" + clean
}

// LogAudit records an action in the audit_logs collection
func LogAudit(db *mongo.Database, userID, userEmail, action, resourceType, resourceID string, details map[string]interface{}, ip string) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	companyID := ""
	var u bson.M
	db.Collection("users").FindOne(ctx, bson.M{"user_id": userID}).Decode(&u)
	if u != nil {
		companyID, _ = u["company_id"].(string)
	}

	log := models.AuditLog{
		LogID:        "log_" + GenerateUUID(""),
		UserID:       userID,
		CompanyID:    companyID,
		UserEmail:    userEmail,
		Action:       action,
		ResourceType: resourceType,
		ResourceID:   resourceID,
		Details:      details,
		IPAddress:    ip,
		CreatedAt:    time.Now(),
	}
	db.Collection("audit_logs").InsertOne(ctx, log)
}

// SendEmail sends via SMTP
func SendEmail(cfg *config.Config, to, subject, htmlBody string) error {
	if cfg.EmailUser == "" || cfg.EmailPass == "" {
		return nil
	}

	from := cfg.EmailUser
	auth := smtp.PlainAuth("", cfg.EmailUser, cfg.EmailPass, cfg.SMTPHost)

	msg := fmt.Sprintf("From: RentChain Kenya <%s>\r\nTo: %s\r\nSubject: %s\r\nMIME-Version: 1.0\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n%s", from, to, subject, htmlBody)

	addr := cfg.SMTPHost + ":" + cfg.SMTPPort
	return smtp.SendMail(addr, auth, from, []string{to}, []byte(msg))
}

// GetTenantForUser finds a tenant record for a user
func GetTenantForUser(ctx context.Context, db *mongo.Database, userID, email string) (*models.Tenant, error) {
	// Try via tenant_accounts first
	var acc bson.M
	db.Collection("tenant_accounts").FindOne(ctx, bson.M{"user_id": userID}).Decode(&acc)
	if acc != nil {
		tenantID, _ := acc["tenant_id"].(string)
		var t models.Tenant
		if err := db.Collection("tenants").FindOne(ctx, bson.M{"tenant_id": tenantID}).Decode(&t); err == nil {
			return &t, nil
		}
	}
	// Fallback by email
	var t models.Tenant
	if err := db.Collection("tenants").FindOne(ctx, bson.M{"email": email}).Decode(&t); err == nil {
		return &t, nil
	}
	return nil, nil
}

// UpdatePropertyStatus refreshes the property's available/occupied status
func UpdatePropertyStatus(ctx context.Context, db *mongo.Database, propertyID string) {
	var prop models.Property
	if err := db.Collection("properties").FindOne(ctx, bson.M{"property_id": propertyID}).Decode(&prop); err != nil {
		return
	}
	newStatus := "available"
	if len(prop.Rooms) > 0 {
		hasVacant := false
		for _, r := range prop.Rooms {
			if r.Status == "vacant" {
				hasVacant = true
				break
			}
		}
		if !hasVacant {
			newStatus = "occupied"
		}
	} else {
		count, _ := db.Collection("tenants").CountDocuments(ctx, bson.M{"property_id": propertyID})
		if count > 0 {
			newStatus = "occupied"
		}
	}
	if prop.Status != newStatus {
		db.Collection("properties").UpdateOne(ctx, bson.M{"property_id": propertyID}, bson.M{"$set": bson.M{"status": newStatus, "updated_at": time.Now()}})
	}
}

// GetAgentPropertyIDs returns property IDs owned by an agent
func GetAgentPropertyIDs(ctx context.Context, db *mongo.Database, userID string) ([]string, error) {
	cursor, err := db.Collection("properties").Find(ctx, bson.M{"owner_id": userID})
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)
	var ids []string
	for cursor.Next(ctx) {
		var p bson.M
		cursor.Decode(&p)
		if id, ok := p["property_id"].(string); ok {
			ids = append(ids, id)
		}
	}
	return ids, nil
}
