package handlers

import (
	"context"
	cryptorand "crypto/rand"
	"encoding/hex"
	"net/http"
	"strings"
	"time"

	"rentchain_go/internal/config"
	"rentchain_go/internal/services"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo"
	"golang.org/x/crypto/bcrypt"
)

func getDB(c *gin.Context) *mongo.Database {
	client := c.MustGet("dbClient").(*mongo.Client)
	dbName := c.MustGet("dbName").(string)
	return client.Database(dbName)
}

func getCfg(c *gin.Context) *config.Config {
	return c.MustGet("cfg").(*config.Config)
}

func hashPassword(password string) (string, error) {
	bytes, err := bcrypt.GenerateFromPassword([]byte(password), 10)
	return string(bytes), err
}

func verifyPassword(password, hash string) bool {
	return bcrypt.CompareHashAndPassword([]byte(hash), []byte(password)) == nil
}

func createAccessToken(userID, email, role, secret string) (string, error) {
	claims := jwt.MapClaims{
		"sub":   userID,
		"email": email,
		"role":  role,
		"type":  "access",
		"exp":   time.Now().Add(24 * time.Hour).Unix(),
	}
	t := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return t.SignedString([]byte(secret))
}

func createRefreshToken(userID, secret string) (string, error) {
	claims := jwt.MapClaims{
		"sub":  userID,
		"type": "refresh",
		"exp":  time.Now().Add(7 * 24 * time.Hour).Unix(),
	}
	t := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return t.SignedString([]byte(secret))
}

func setAuthCookies(c *gin.Context, access, refresh string) {
	c.SetCookie("access_token", access, 86400, "/", "", false, true)
	c.SetCookie("refresh_token", refresh, 604800, "/", "", false, true)
}

func getString(m bson.M, key string) string {
	v, _ := m[key].(string)
	return v
}

func getBool(m bson.M, key string) bool {
	v, _ := m[key].(bool)
	return v
}

func contains(slice []string, s string) bool {
	for _, v := range slice {
		if v == s {
			return true
		}
	}
	return false
}

// Register handles agent/tenant/guest registration
func Register(c *gin.Context) {
	db := getDB(c)
	cfg := getCfg(c)
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	var body struct {
		Email       string `json:"email" binding:"required,email"`
		Password    string `json:"password" binding:"required,min=6"`
		Name        string `json:"name" binding:"required"`
		PhoneNumber string `json:"phone_number"`
		Role        string `json:"role"`
		PropertyID  string `json:"property_id"`
		RoomNumber  string `json:"room_number"`
		AgencyName  string `json:"agency_name"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": err.Error()})
		return
	}

	normalizedEmail := strings.ToLower(body.Email)
	var companyID string
	subdomain := c.GetHeader("x-subdomain")
	if subdomain != "" {
		var comp bson.M
		db.Collection("companies").FindOne(ctx, bson.M{"subdomain": strings.ToLower(subdomain)}).Decode(&comp)
		if comp != nil {
			companyID, _ = comp["company_id"].(string)
		}
	} else if body.AgencyName != "" {
		var comp bson.M
		db.Collection("companies").FindOne(ctx, bson.M{"name": bson.M{"$regex": "^" + body.AgencyName + "$", "$options": "i"}}).Decode(&comp)
		if comp != nil {
			companyID, _ = comp["company_id"].(string)
		} else {
			c.JSON(http.StatusNotFound, gin.H{"detail": "Agency not found"})
			return
		}
	}

	if companyID == "" && body.Role != "admin" {
		c.JSON(http.StatusBadRequest, gin.H{"detail": "Agency context required"})
		return
	}

	var existing bson.M
	db.Collection("users").FindOne(ctx, bson.M{"email": normalizedEmail, "company_id": companyID}).Decode(&existing)
	if existing != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": "Email already registered with this agency"})
		return
	}

	if body.Role == "tenant" {
		if body.PropertyID == "" || body.RoomNumber == "" {
			c.JSON(http.StatusBadRequest, gin.H{"detail": "Property ID and Room Number required"})
			return
		}
		var preReg bson.M
		db.Collection("tenants").FindOne(ctx, bson.M{
			"property_id": body.PropertyID,
			"company_id":  companyID,
			"room_number": bson.M{"$regex": "^" + body.RoomNumber + "$", "$options": "i"},
		}).Decode(&preReg)
		if preReg == nil {
			c.JSON(http.StatusForbidden, gin.H{"detail": "No pre-registration record found. Contact your Landlord."})
			return
		}
		regName := strings.ToLower(strings.TrimSpace(body.Name))
		tenantName := ""
		if fn, ok := preReg["full_name"].(string); ok && fn != "" {
			tenantName = strings.ToLower(strings.TrimSpace(fn))
		} else if n, ok := preReg["name"].(string); ok {
			tenantName = strings.ToLower(strings.TrimSpace(n))
		}
		if regName != tenantName {
			c.JSON(http.StatusForbidden, gin.H{"detail": "Registration name does not match official name."})
			return
		}
	}

	role := body.Role
	if role == "" || !contains([]string{"guest", "agent", "tenant"}, role) {
		role = "guest"
	}
	status := "active"
	if role == "agent" {
		status = "pending"
	}

	hash, err := hashPassword(body.Password)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"detail": "Failed to hash password"})
		return
	}

	userID := services.GenerateUUID("user")
	db.Collection("users").InsertOne(ctx, bson.M{
		"user_id":       userID,
		"company_id":    companyID,
		"email":         normalizedEmail,
		"password_hash": hash,
		"name":          body.Name,
		"phone_number":  body.PhoneNumber,
		"role":          role,
		"status":        status,
		"has_2fa":       false,
		"totp_secret":   nil,
		"created_at":    time.Now(),
		"updated_at":    time.Now(),
	})

	if body.Role == "tenant" {
		var preReg bson.M
		db.Collection("tenants").FindOne(ctx, bson.M{
			"property_id": body.PropertyID,
			"company_id":  companyID,
			"room_number": bson.M{"$regex": "^" + body.RoomNumber + "$", "$options": "i"},
		}).Decode(&preReg)
		if preReg != nil {
			tenantID, _ := preReg["tenant_id"].(string)
			db.Collection("tenant_accounts").InsertOne(ctx, bson.M{
				"account_id":    services.GenerateUUID("tact"),
				"user_id":       userID,
				"tenant_id":     tenantID,
				"property_id":   body.PropertyID,
				"unit_number":   body.RoomNumber,
				"registered_at": time.Now(),
			})
			db.Collection("tenants").UpdateOne(ctx,
				bson.M{"property_id": body.PropertyID, "room_number": bson.M{"$regex": "^" + body.RoomNumber + "$", "$options": "i"}},
				bson.M{"$set": bson.M{"user_id": userID, "email": normalizedEmail, "status": "active"}},
			)
			db.Collection("properties").UpdateOne(ctx,
				bson.M{"property_id": body.PropertyID, "rooms.room_number": body.RoomNumber},
				bson.M{"$set": bson.M{"rooms.$.status": "occupied", "rooms.$.tenant_id": tenantID, "updated_at": time.Now()}},
			)
			services.UpdatePropertyStatus(ctx, db, body.PropertyID)
		}
	}

	access, _ := createAccessToken(userID, normalizedEmail, role, cfg.JWTSecret)
	refresh, _ := createRefreshToken(userID, cfg.JWTSecret)
	setAuthCookies(c, access, refresh)
	c.JSON(http.StatusOK, gin.H{
		"user_id": userID, "email": normalizedEmail, "name": body.Name,
		"role": role, "status": status, "has_2fa": false,
	})
}

// RegisterLandlord handles new agency/landlord registration
func RegisterLandlord(c *gin.Context) {
	db := getDB(c)
	cfg := getCfg(c)
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	var body struct {
		Email       string `json:"email" binding:"required,email"`
		Password    string `json:"password" binding:"required"`
		Name        string `json:"name"`
		PhoneNumber string `json:"phone_number"`
		CompanyName string `json:"company_name" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": err.Error()})
		return
	}

	normalizedEmail := strings.ToLower(body.Email)
	subdomain := services.GenerateSubdomain(body.CompanyName)

	var existing, existComp bson.M
	db.Collection("users").FindOne(ctx, bson.M{"email": normalizedEmail}).Decode(&existing)
	if existing != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": "Email already registered"})
		return
	}
	db.Collection("companies").FindOne(ctx, bson.M{"subdomain": subdomain}).Decode(&existComp)
	if existComp != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": "Subdomain taken. Try a different company name."})
		return
	}

	companyID := services.GenerateUUID("comp")
	db.Collection("companies").InsertOne(ctx, bson.M{
		"company_id": companyID, "name": body.CompanyName,
		"subdomain": subdomain, "status": "pending",
		"created_at": time.Now(), "updated_at": time.Now(),
	})
	hash, _ := hashPassword(body.Password)
	userID := services.GenerateUUID("user")
	db.Collection("users").InsertOne(ctx, bson.M{
		"user_id":       userID,
		"company_id":    companyID,
		"email":         normalizedEmail,
		"password_hash": hash,
		"name":          body.Name,
		"phone_number":  body.PhoneNumber,
		"role":          "admin",
		"status":        "pending",
		"has_2fa":       false,
		"created_at":    time.Now(),
		"updated_at":    time.Now(),
	})

	go services.SendEmail(cfg, normalizedEmail, "Welcome to RentChain!",
		"<h3>Hello "+body.Name+",</h3><p>Your registration for <b>"+body.CompanyName+"</b> is received. We will verify and activate your account soon.</p>")

	access, _ := createAccessToken(userID, normalizedEmail, "admin", cfg.JWTSecret)
	c.SetCookie("access_token", access, 86400, "/", "", false, true)
	c.JSON(http.StatusOK, gin.H{
		"user_id": userID, "email": normalizedEmail, "name": body.Name,
		"role": "admin", "status": "pending", "company_id": companyID,
	})
}

// Login handles user authentication
func Login(c *gin.Context) {
	db := getDB(c)
	cfg := getCfg(c)
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	var body struct {
		Email      string `json:"email" binding:"required"`
		Password   string `json:"password" binding:"required"`
		AgencyName string `json:"agency_name"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": err.Error()})
		return
	}

	normalizedEmail := strings.ToLower(body.Email)
	query := bson.M{"email": normalizedEmail}

	subdomain := c.GetHeader("x-subdomain")
	if subdomain != "" {
		var comp bson.M
		db.Collection("companies").FindOne(ctx, bson.M{"subdomain": strings.ToLower(subdomain)}).Decode(&comp)
		if comp != nil {
			query["company_id"] = comp["company_id"]
		}
	} else if body.AgencyName != "" {
		var comp bson.M
		db.Collection("companies").FindOne(ctx, bson.M{"name": bson.M{"$regex": "^" + body.AgencyName + "$", "$options": "i"}}).Decode(&comp)
		if comp != nil {
			query["company_id"] = comp["company_id"]
		} else {
			c.JSON(http.StatusNotFound, gin.H{"detail": `Agency "` + body.AgencyName + `" not found.`})
			return
		}
	}

	var user bson.M
	db.Collection("users").FindOne(ctx, query).Decode(&user)

	// Superadmin fallback
	if user == nil && subdomain == "" && body.AgencyName == "" {
		var su bson.M
		db.Collection("users").FindOne(ctx, bson.M{"email": normalizedEmail, "role": "superadmin"}).Decode(&su)
		if su != nil && verifyPassword(body.Password, getString(su, "password_hash")) {
			access, _ := createAccessToken(getString(su, "user_id"), normalizedEmail, "superadmin", cfg.JWTSecret)
			refresh, _ := createRefreshToken(getString(su, "user_id"), cfg.JWTSecret)
			setAuthCookies(c, access, refresh)
			c.JSON(http.StatusOK, gin.H{"user_id": su["user_id"], "email": normalizedEmail, "name": su["name"], "role": "superadmin", "status": "active"})
			return
		}
	}

	if user == nil || !verifyPassword(body.Password, getString(user, "password_hash")) {
		c.JSON(http.StatusUnauthorized, gin.H{"detail": "Invalid email or password"})
		return
	}
	if getString(user, "status") == "frozen" {
		c.JSON(http.StatusForbidden, gin.H{"detail": "Account is frozen"})
		return
	}
	if getString(user, "status") == "deleted" {
		c.JSON(http.StatusForbidden, gin.H{"detail": "Account has been deleted"})
		return
	}
	if getBool(user, "has_2fa") && getString(user, "totp_secret") != "" {
		c.JSON(http.StatusOK, gin.H{"requires_2fa": true, "email": normalizedEmail})
		return
	}

	services.LogAudit(db, getString(user, "user_id"), normalizedEmail, "login", "auth", "", nil, c.ClientIP())
	access, _ := createAccessToken(getString(user, "user_id"), normalizedEmail, getString(user, "role"), cfg.JWTSecret)
	refresh, _ := createRefreshToken(getString(user, "user_id"), cfg.JWTSecret)
	setAuthCookies(c, access, refresh)
	c.JSON(http.StatusOK, gin.H{
		"user_id": user["user_id"], "email": normalizedEmail, "name": user["name"],
		"role": user["role"], "status": user["status"], "has_2fa": user["has_2fa"],
	})
}

// Logout clears auth cookies
func Logout(c *gin.Context) {
	c.SetCookie("access_token", "", -1, "/", "", false, true)
	c.SetCookie("refresh_token", "", -1, "/", "", false, true)
	c.JSON(http.StatusOK, gin.H{"message": "Logged out successfully"})
}

// GetMe returns the current user's profile
func GetMe(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	userID, _ := c.Get("userID")
	var user bson.M
	db.Collection("users").FindOne(ctx, bson.M{"user_id": userID}).Decode(&user)
	if user == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "User not found"})
		return
	}
	delete(user, "password_hash")
	delete(user, "totp_secret")
	delete(user, "_id")
	c.JSON(http.StatusOK, user)
}

// ChangePassword allows an authenticated user to change their password
func ChangePassword(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	userID, _ := c.Get("userID")
	userEmail, _ := c.Get("userEmail")

	var body struct {
		CurrentPassword string `json:"currentPassword" binding:"required"`
		NewPassword     string `json:"newPassword" binding:"required,min=6"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": err.Error()})
		return
	}
	var user bson.M
	db.Collection("users").FindOne(ctx, bson.M{"user_id": userID}).Decode(&user)
	if user == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "User not found"})
		return
	}
	if !verifyPassword(body.CurrentPassword, getString(user, "password_hash")) {
		c.JSON(http.StatusUnauthorized, gin.H{"detail": "Current password is incorrect"})
		return
	}
	hash, _ := hashPassword(body.NewPassword)
	db.Collection("users").UpdateOne(ctx, bson.M{"user_id": userID}, bson.M{"$set": bson.M{"password_hash": hash, "updated_at": time.Now()}})
	services.LogAudit(db, userID.(string), userEmail.(string), "password_change", "auth", "", nil, c.ClientIP())
	c.JSON(http.StatusOK, gin.H{"message": "Password updated successfully"})
}

// ForgotPassword sends a password reset link to the user's email
func ForgotPassword(c *gin.Context) {
	db := getDB(c)
	cfg := getCfg(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var body struct {
		Email string `json:"email" binding:"required,email"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": err.Error()})
		return
	}
	var user bson.M
	db.Collection("users").FindOne(ctx, bson.M{"email": strings.ToLower(body.Email)}).Decode(&user)
	if user == nil {
		c.JSON(http.StatusOK, gin.H{"message": "If an account exists, a reset link has been sent"})
		return
	}

	tokenBytes := make([]byte, 32)
	cryptorand.Read(tokenBytes)
	token := hex.EncodeToString(tokenBytes)
	expires := time.Now().Add(15 * time.Minute)

	db.Collection("users").UpdateOne(ctx, bson.M{"_id": user["_id"]},
		bson.M{"$set": bson.M{"reset_token": token, "reset_token_expires": expires}})

	resetURL := cfg.FrontendURL + "/reset-password?token=" + token
	go services.SendEmail(cfg, getString(user, "email"), "Password Reset - RentChain",
		"<h2>Reset your password</h2><p>Hello "+getString(user, "name")+",</p><p><a href='"+resetURL+"'>Click here to reset your password</a>. Expires in 15 minutes.</p>")

	c.JSON(http.StatusOK, gin.H{"message": "If an account exists, a reset link has been sent"})
}

// ResetPassword applies a new password using a reset token
func ResetPassword(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var body struct {
		Token       string `json:"token" binding:"required"`
		NewPassword string `json:"newPassword" binding:"required,min=6"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": err.Error()})
		return
	}
	var user bson.M
	db.Collection("users").FindOne(ctx, bson.M{
		"reset_token":         body.Token,
		"reset_token_expires": bson.M{"$gt": time.Now()},
	}).Decode(&user)
	if user == nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": "Invalid or expired reset token"})
		return
	}
	hash, _ := hashPassword(body.NewPassword)
	db.Collection("users").UpdateOne(ctx, bson.M{"_id": user["_id"]}, bson.M{
		"$set":   bson.M{"password_hash": hash, "updated_at": time.Now()},
		"$unset": bson.M{"reset_token": "", "reset_token_expires": ""},
	})
	services.LogAudit(db, getString(user, "user_id"), getString(user, "email"), "password_reset_via_email", "auth", "", nil, c.ClientIP())
	c.JSON(http.StatusOK, gin.H{"message": "Password successfully reset"})
}

// RefreshToken issues a new access token using a valid refresh token cookie
func RefreshToken(c *gin.Context) {
	db := getDB(c)
	cfg := getCfg(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	rt, err := c.Cookie("refresh_token")
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"detail": "Missing refresh token"})
		return
	}
	token, err := jwt.Parse(rt, func(t *jwt.Token) (interface{}, error) {
		return []byte(cfg.JWTSecret), nil
	})
	if err != nil || !token.Valid {
		c.JSON(http.StatusUnauthorized, gin.H{"detail": "Invalid refresh token"})
		return
	}
	claims, _ := token.Claims.(jwt.MapClaims)
	userID, _ := claims["sub"].(string)

	var user bson.M
	db.Collection("users").FindOne(ctx, bson.M{"user_id": userID}).Decode(&user)
	if user == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"detail": "User not found"})
		return
	}
	access, _ := createAccessToken(userID, getString(user, "email"), getString(user, "role"), cfg.JWTSecret)
	c.SetCookie("access_token", access, 86400, "/", "", false, true)
	c.JSON(http.StatusOK, gin.H{"message": "Token refreshed"})
}
