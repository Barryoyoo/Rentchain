package api

import (
	"net/http"

	"rentchain_go/internal/config"
	"rentchain_go/internal/handlers"
	"rentchain_go/internal/middleware"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/mongo"
)

// SetupRouter configures all API routes
func SetupRouter(client *mongo.Client, cfg *config.Config) *gin.Engine {
	router := gin.Default()

	// CORS
	router.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"*"},
		AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Content-Type", "Authorization", "x-subdomain"},
		AllowCredentials: true,
	}))

	// Inject shared dependencies
	router.Use(func(c *gin.Context) {
		c.Set("dbClient", client)
		c.Set("dbName", cfg.DBName)
		c.Set("cfg", cfg)
		c.Next()
	})

	// Health check
	router.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "healthy"})
	})

	api := router.Group("/api")

	// ── Public (no auth) ──────────────────────────────────────
	api.GET("/health", func(c *gin.Context) { c.JSON(200, gin.H{"status": "healthy"}) })
	api.GET("/public/subdomain/:subdomain", handlers.GetPublicSubdomain)
	api.GET("/public/properties", handlers.GetPublicProperties)
	api.POST("/public/subscribe", handlers.Subscribe)
	api.POST("/public/inquiries", handlers.CreateInquiry)

	// Auth routes
	api.POST("/auth/register", handlers.Register)
	api.POST("/auth/register-landlord", handlers.RegisterLandlord)
	api.POST("/auth/login", handlers.Login)
	api.POST("/auth/login-2fa", handlers.Login) // handled same - 2FA check in Login
	api.POST("/auth/logout", handlers.Logout)
	api.POST("/auth/refresh", handlers.RefreshToken)
	api.POST("/auth/forgot-password", handlers.ForgotPassword)
	api.POST("/auth/reset-password", handlers.ResetPassword)

	// ── Authenticated Routes ──────────────────────────────────
	auth := api.Group("/")
	auth.Use(middleware.RequireAuth())
	{
		auth.GET("/auth/me", handlers.GetMe)
		auth.POST("/auth/password", handlers.ChangePassword)
		auth.PUT("/auth/password", handlers.ChangePassword)

		// Properties
		auth.GET("/properties", handlers.ListProperties)
		auth.GET("/properties/:token", handlers.GetProperty)
		auth.POST("/properties", middleware.RequireRole("agent", "admin"), handlers.CreateProperty)
		auth.PUT("/properties/:id", middleware.RequireRole("agent", "admin"), handlers.UpdateProperty)
		auth.DELETE("/properties/:id", middleware.RequireRole("agent", "admin"), handlers.DeleteProperty)

		// Tenants
		auth.GET("/tenants/me", handlers.GetTenantMe)
		auth.GET("/tenants", middleware.RequireRole("agent", "admin"), handlers.ListTenants)
		auth.POST("/tenants", middleware.RequireRole("agent", "admin"), handlers.CreateTenant)
		auth.GET("/tenants/:id", middleware.RequireRole("agent", "admin"), handlers.GetTenant)
		auth.PUT("/tenants/:id", middleware.RequireRole("agent", "admin"), handlers.UpdateTenant)
		auth.DELETE("/tenants/:id", middleware.RequireRole("agent", "admin"), handlers.DeleteTenant)
		auth.POST("/tenants/:id/send-bill", middleware.RequireRole("agent", "admin"), handlers.SendBill)

		// Transactions
		auth.GET("/transactions/me", handlers.GetMyTransactions)
		auth.POST("/transactions/me", handlers.CreateMyTransaction)
		auth.POST("/tenants/me/pay", handlers.InitiateMpesaPay)
		api.POST("/mpesa/callback", handlers.MpesaCallback) // public - no auth
		auth.GET("/transactions", middleware.RequireRole("agent", "admin"), handlers.ListTransactions)
		auth.POST("/transactions", middleware.RequireRole("agent", "admin"), handlers.CreateTransaction)
		auth.PUT("/transactions/:id/verify", middleware.RequireRole("agent", "admin"), handlers.VerifyTransaction)

		// Verifications
		auth.GET("/verifications", middleware.RequireRole("agent", "admin"), handlers.ListVerifications)
		auth.POST("/verifications", middleware.RequireRole("agent", "admin"), handlers.CreateVerification)
		auth.PUT("/verifications/:id/approve", middleware.RequireRole("admin"), handlers.ApproveVerification)
		auth.PUT("/verifications/:id/reject", middleware.RequireRole("admin"), handlers.RejectVerification)

		// Users (admin)
		auth.GET("/users", middleware.RequireRole("admin"), handlers.ListUsers)
		auth.GET("/users/:user_id", middleware.RequireRole("admin"), handlers.GetUser)
		auth.PUT("/users/:user_id/approve", middleware.RequireRole("admin"), handlers.ApproveUser)
		auth.PUT("/users/:user_id/unfreeze", middleware.RequireRole("admin"), handlers.UnfreezeUser)
		auth.PUT("/users/:user_id/freeze", middleware.RequireRole("admin"), handlers.FreezeUser)
		auth.DELETE("/users/:user_id", middleware.RequireRole("admin"), handlers.DeleteUser)
		auth.PUT("/users/:user_id/role", middleware.RequireRole("admin"), handlers.UpdateUserRole)
		auth.PUT("/users/:user_id/force-password", middleware.RequireRole("superadmin"), handlers.ForcePasswordReset)

		// Analytics
		auth.GET("/analytics/dashboard", handlers.GetDashboardAnalytics)
		auth.GET("/analytics/properties/:id", handlers.GetPropertyAnalytics)

		// Communities
		auth.GET("/communities", middleware.RequireRole("agent", "admin"), handlers.ListCommunities)
		auth.POST("/communities", middleware.RequireRole("agent", "admin"), handlers.CreateCommunity)
		auth.POST("/communities/:id/maintenance", middleware.RequireRole("agent", "admin"), handlers.AddCommunityMaintenance)

		// Audit Logs
		auth.GET("/audit-logs", middleware.RequireRole("admin"), handlers.ListAuditLogs)

		// Notifications
		auth.GET("/notifications", handlers.GetNotifications)
		auth.PUT("/notifications/:id/read", handlers.MarkNotificationRead)

		// Maintenance
		auth.GET("/maintenance/me", handlers.GetMyMaintenance)
		auth.POST("/maintenance", handlers.CreateMaintenanceRequest)
		auth.GET("/maintenance", middleware.RequireRole("agent", "admin"), handlers.GetMaintenanceRequests)

		// Inquiries
		auth.GET("/inquiries", handlers.ListInquiries)
		auth.PUT("/inquiries/:id/status", handlers.UpdateInquiryStatus)

		// Settings
		auth.GET("/settings/agency", middleware.RequireRole("admin"), handlers.GetAgencySettings)
		auth.PUT("/settings/agency", middleware.RequireRole("admin"), handlers.UpdateAgencySettings)
		auth.GET("/settings/system", middleware.RequireRole("superadmin"), handlers.GetSystemSettings)
		auth.PUT("/settings/system", middleware.RequireRole("superadmin"), handlers.UpdateSystemSettings)

		// Superadmin
		auth.GET("/superadmin/companies", middleware.RequireRole("superadmin"), handlers.ListCompanies)
		auth.PUT("/superadmin/companies/:id/status", middleware.RequireRole("superadmin"), handlers.UpdateCompanyStatus)
		auth.GET("/superadmin/billing", middleware.RequireRole("superadmin"), handlers.GetBillingReport)
		auth.POST("/superadmin/billing/:id/invoice", middleware.RequireRole("superadmin"), handlers.SendInvoice)
		auth.PUT("/superadmin/billing/:id/approve-setup", middleware.RequireRole("superadmin"), handlers.ApproveSetupFee)
	}

	return router
}
