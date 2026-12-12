package main

import (
	"context"
	"log"
	"os"
	"time"

	"rentchain_go/internal/api"
	"rentchain_go/internal/config"
	"rentchain_go/internal/db"
	"rentchain_go/internal/services"

	"github.com/robfig/cron/v3"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
	"golang.org/x/crypto/bcrypt"
)

func main() {
	cfg := config.LoadConfig()

	client, err := db.ConnectMongoDB(cfg.MongoURI)
	if err != nil {
		log.Fatalf("Failed to connect to MongoDB: %v", err)
	}
	defer db.Disconnect(client)

	database := client.Database(cfg.DBName)
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	// ── Create Indexes ────────────────────────────────────────
	database.Collection("users").Indexes().CreateMany(ctx, []mongo.IndexModel{
		{Keys: bson.D{bson.E{Key: "email", Value: 1}}, Options: options.Index().SetUnique(true).SetSparse(true)},
		{Keys: bson.D{bson.E{Key: "user_id", Value: 1}}, Options: options.Index().SetUnique(true)},
	})
	database.Collection("properties").Indexes().CreateMany(ctx, []mongo.IndexModel{
		{Keys: bson.D{bson.E{Key: "property_id", Value: 1}}, Options: options.Index().SetUnique(true)},
		{Keys: bson.D{bson.E{Key: "title_deed_number", Value: 1}}, Options: options.Index().SetUnique(true).SetSparse(true)},
	})
	database.Collection("tenants").Indexes().CreateMany(ctx, []mongo.IndexModel{
		{Keys: bson.D{bson.E{Key: "tenant_id", Value: 1}}, Options: options.Index().SetUnique(true)},
	})
	database.Collection("transactions").Indexes().CreateMany(ctx, []mongo.IndexModel{
		{Keys: bson.D{bson.E{Key: "transaction_id", Value: 1}}, Options: options.Index().SetUnique(true)},
	})

	// ── Seed SuperAdmin ───────────────────────────────────────
	adminEmail := cfg.AdminEmail
	var existingAdmin bson.M
	database.Collection("users").FindOne(ctx, bson.M{"email": adminEmail}).Decode(&existingAdmin)
	if existingAdmin == nil {
		hash, _ := bcrypt.GenerateFromPassword([]byte(cfg.AdminPassword), 10)
		database.Collection("users").InsertOne(ctx, bson.M{
			"user_id":       services.GenerateUUID("user"),
			"email":         adminEmail,
			"password_hash": string(hash),
			"name":          "RentChain Master Admin",
			"phone_number":  cfg.SupportPhone,
			"role":          "superadmin",
			"status":        "active",
			"has_2fa":       false,
			"totp_secret":   nil,
			"created_at":    time.Now(),
			"updated_at":    time.Now(),
		})
		log.Printf("SuperAdmin created: %s", adminEmail)
	} else {
		database.Collection("users").UpdateOne(ctx,
			bson.M{"email": adminEmail},
			bson.M{"$set": bson.M{"role": "superadmin", "updated_at": time.Now()}},
		)
		log.Printf("SuperAdmin confirmed: %s", adminEmail)
	}

	// ── Billing Cron (Optional: disabled by default to prevent duplicate SMS with Node.js) ──
	if os.Getenv("ENABLE_GO_BILLING_CRON") == "true" {
		c2 := cron.New()
		c2.AddFunc("0 8 * * *", func() {
			log.Println("[CRON] Running daily billing reminder check...")
			cronCtx, cronCancel := context.WithTimeout(context.Background(), 2*time.Minute)
			defer cronCancel()

			targetDate := time.Now().AddDate(0, 0, 2)
			targetDay := targetDate.Day()

			cursor, err := database.Collection("properties").Find(cronCtx, bson.M{"billing_date": targetDay})
			if err != nil {
				log.Printf("[CRON] Error fetching properties: %v", err)
				return
			}
			var properties []bson.M
			cursor.All(cronCtx, &properties)

			for _, prop := range properties {
				propID, _ := prop["property_id"].(string)
				var owner bson.M
				if ownerID, ok := prop["owner_id"].(string); ok {
					database.Collection("users").FindOne(cronCtx, bson.M{"user_id": ownerID}).Decode(&owner)
				}

				tcursor, _ := database.Collection("tenants").Find(cronCtx, bson.M{"property_id": propID})
				var tenants []bson.M
				tcursor.All(cronCtx, &tenants)

				for _, t := range tenants {
					phone, _ := t["phone_number"].(string)
					if phone == "" {
						phone, _ = t["phone"].(string)
					}
					if phone != "" {
						name, _ := t["name"].(string)
						propTitle, _ := prop["title"].(string)
						roomNum, _ := t["room_number"].(string)
						paybill, _ := prop["paybill_number"].(string)
						msg := "Dear " + name + ", rent for unit " + roomNum + " at " + propTitle + " is due on the " + targetDate.Format("2006-01-02") + ". Pay via Paybill " + paybill + ", Acc: " + roomNum + "."
						if err := services.SendSMS(cfg, phone, msg); err != nil {
							log.Printf("[CRON] SMS failed: %v", err)
						}
					}
				}
			}
		})
		c2.Start()
		defer c2.Stop()
		log.Println("[CRON] Go billing reminder cron job registered.")
	} else {
		log.Println("[CRON] Go billing reminder cron disabled (Node.js API manages automated billing).")
	}

	// ── Start Server ──────────────────────────────────────────
	router := api.SetupRouter(client, cfg)
	log.Printf("RentChain Go API running on :%s", cfg.Port)
	if err := router.Run(":" + cfg.Port); err != nil {
		log.Fatalf("Failed to run server: %v", err)
	}
}
