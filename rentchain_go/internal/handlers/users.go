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

// ListUsers returns all users for the company (admin only)
func ListUsers(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userComp, _ := c.Get("userCompanyID")

	query := bson.M{}
	if userRole != "superadmin" {
		query["company_id"] = userComp
	}
	if s := c.Query("status"); s != "" {
		query["status"] = s
	}
	if r := c.Query("role"); r != "" {
		query["role"] = r
	}

	opts := options.Find().SetProjection(bson.M{"password_hash": 0, "totp_secret": 0, "_id": 0})
	cursor, err := db.Collection("users").Find(ctx, query, opts)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"detail": err.Error()})
		return
	}
	var users []bson.M
	cursor.All(ctx, &users)
	if users == nil {
		users = []bson.M{}
	}
	c.JSON(http.StatusOK, users)
}

// GetUser returns a single user by ID
func GetUser(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userComp, _ := c.Get("userCompanyID")

	query := bson.M{"user_id": c.Param("user_id")}
	if userRole != "superadmin" {
		query["company_id"] = userComp
	}

	opts := options.FindOne().SetProjection(bson.M{"_id": 0, "password_hash": 0, "totp_secret": 0})
	var user bson.M
	if err := db.Collection("users").FindOne(ctx, query, opts).Decode(&user); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "User not found"})
		return
	}
	c.JSON(http.StatusOK, user)
}

// ApproveUser activates a pending user
func ApproveUser(c *gin.Context) {
	db := getDB(c)
	cfg := getCfg(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userComp, _ := c.Get("userCompanyID")
	callerID, _ := c.Get("userID")
	callerEmail, _ := c.Get("userEmail")

	query := bson.M{"user_id": c.Param("user_id")}
	if userRole != "superadmin" {
		query["company_id"] = userComp
	}
	var user bson.M
	if err := db.Collection("users").FindOne(ctx, query).Decode(&user); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "User not found"})
		return
	}
	db.Collection("users").UpdateOne(ctx, query, bson.M{"$set": bson.M{"status": "active", "updated_at": time.Now()}})
	go services.SendEmail(cfg, getString(user, "email"), "Account Approved - RentChain",
		"<h3>Welcome to RentChain, "+getString(user, "name")+"!</h3><p>Your account has been approved. You can now log in.</p>")
	services.LogAudit(db, callerID.(string), callerEmail.(string), "approve_user", "user", c.Param("user_id"), nil, c.ClientIP())
	c.JSON(http.StatusOK, gin.H{"message": "User approved"})
}

// FreezeUser freezes a user account
func FreezeUser(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userComp, _ := c.Get("userCompanyID")
	callerID, _ := c.Get("userID")
	callerEmail, _ := c.Get("userEmail")

	query := bson.M{"user_id": c.Param("user_id")}
	if userRole != "superadmin" {
		query["company_id"] = userComp
	}
	var user bson.M
	db.Collection("users").FindOne(ctx, query).Decode(&user)
	if user == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "User not found"})
		return
	}
	if getString(user, "role") == "admin" && userRole != "superadmin" {
		c.JSON(http.StatusForbidden, gin.H{"detail": "Cannot freeze an admin"})
		return
	}
	db.Collection("users").UpdateOne(ctx, query, bson.M{"$set": bson.M{"status": "frozen", "updated_at": time.Now()}})
	services.LogAudit(db, callerID.(string), callerEmail.(string), "freeze_user", "user", c.Param("user_id"), nil, c.ClientIP())
	c.JSON(http.StatusOK, gin.H{"message": "User frozen"})
}

// UnfreezeUser reactivates a frozen account
func UnfreezeUser(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userComp, _ := c.Get("userCompanyID")
	callerID, _ := c.Get("userID")
	callerEmail, _ := c.Get("userEmail")

	query := bson.M{"user_id": c.Param("user_id")}
	if userRole != "superadmin" {
		query["company_id"] = userComp
	}
	var user bson.M
	db.Collection("users").FindOne(ctx, query).Decode(&user)
	if user == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "User not found"})
		return
	}
	db.Collection("users").UpdateOne(ctx, query, bson.M{"$set": bson.M{"status": "active", "updated_at": time.Now()}})
	services.LogAudit(db, callerID.(string), callerEmail.(string), "unfreeze_user", "user", c.Param("user_id"), nil, c.ClientIP())
	c.JSON(http.StatusOK, gin.H{"message": "User unfrozen"})
}

// DeleteUser soft-deletes a user
func DeleteUser(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	userRole, _ := c.Get("userRole")
	userComp, _ := c.Get("userCompanyID")
	callerID, _ := c.Get("userID")
	callerEmail, _ := c.Get("userEmail")

	query := bson.M{"user_id": c.Param("user_id")}
	if userRole != "superadmin" {
		query["company_id"] = userComp
	}
	var user bson.M
	db.Collection("users").FindOne(ctx, query).Decode(&user)
	if user == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "User not found"})
		return
	}
	if getString(user, "role") == "admin" && userRole != "superadmin" {
		c.JSON(http.StatusForbidden, gin.H{"detail": "Cannot delete an admin"})
		return
	}
	db.Collection("users").UpdateOne(ctx, query, bson.M{"$set": bson.M{"status": "deleted", "updated_at": time.Now()}})
	services.LogAudit(db, callerID.(string), callerEmail.(string), "delete_user", "user", c.Param("user_id"), nil, c.ClientIP())
	c.JSON(http.StatusOK, gin.H{"message": "User deleted"})
}

// UpdateUserRole changes a user's role
func UpdateUserRole(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	newRole := c.Query("role")
	if !contains([]string{"guest", "agent", "admin"}, newRole) {
		c.JSON(http.StatusBadRequest, gin.H{"detail": "Invalid role"})
		return
	}

	userRole, _ := c.Get("userRole")
	userComp, _ := c.Get("userCompanyID")

	query := bson.M{"user_id": c.Param("user_id")}
	if userRole != "superadmin" {
		query["company_id"] = userComp
	}
	var user bson.M
	db.Collection("users").FindOne(ctx, query).Decode(&user)
	if user == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "User not found"})
		return
	}
	db.Collection("users").UpdateOne(ctx, query, bson.M{"$set": bson.M{"role": newRole, "updated_at": time.Now()}})
	c.JSON(http.StatusOK, gin.H{"message": "Role updated to " + newRole})
}

// ForcePasswordReset allows superadmins to reset any user's password
func ForcePasswordReset(c *gin.Context) {
	db := getDB(c)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	callerID, _ := c.Get("userID")
	callerEmail, _ := c.Get("userEmail")

	var body struct {
		Password string `json:"password" binding:"required,min=6"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": err.Error()})
		return
	}
	var user bson.M
	db.Collection("users").FindOne(ctx, bson.M{"user_id": c.Param("user_id")}).Decode(&user)
	if user == nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "User not found"})
		return
	}
	hash, _ := hashPassword(body.Password)
	db.Collection("users").UpdateOne(ctx, bson.M{"user_id": c.Param("user_id")},
		bson.M{"$set": bson.M{"password_hash": hash, "updated_at": time.Now()}})
	services.LogAudit(db, callerID.(string), callerEmail.(string), "force_password_reset", "user", c.Param("user_id"), nil, c.ClientIP())
	c.JSON(http.StatusOK, gin.H{"message": "Password forcefully reset"})
}
