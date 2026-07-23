package middleware

import (
	"context"
	"fmt"
	"net/http"
	"strings"
	"time"

	"rentchain_go/internal/config"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo"
)

// RequireAuth validates the JWT from Authorization header or cookie
func RequireAuth() gin.HandlerFunc {
	return func(c *gin.Context) {
		cfg := c.MustGet("cfg").(*config.Config)
		client := c.MustGet("dbClient").(*mongo.Client)
		dbName := c.MustGet("dbName").(string)
		db := client.Database(dbName)

		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			cookie, err := c.Cookie("access_token")
			if err != nil {
				c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"detail": "Missing authorization token"})
				return
			}
			authHeader = "Bearer " + cookie
		}

		parts := strings.SplitN(authHeader, " ", 2)
		if len(parts) != 2 || parts[0] != "Bearer" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"detail": "Invalid authorization format"})
			return
		}

		token, err := jwt.Parse(parts[1], func(t *jwt.Token) (interface{}, error) {
			if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, fmt.Errorf("unexpected signing method")
			}
			return []byte(cfg.JWTSecret), nil
		})
		if err != nil || !token.Valid {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"detail": "Invalid or expired token"})
			return
		}

		claims, ok := token.Claims.(jwt.MapClaims)
		if !ok {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"detail": "Invalid token claims"})
			return
		}

		userID, _ := claims["sub"].(string)
		userEmail, _ := claims["email"].(string)
		userRole, _ := claims["role"].(string)

		// Verify user exists and is active
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		var user bson.M
		db.Collection("users").FindOne(ctx, bson.M{"user_id": userID}).Decode(&user)
		if user == nil {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"detail": "User not found"})
			return
		}
		status, _ := user["status"].(string)
		if status == "frozen" {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"detail": "Account is frozen"})
			return
		}
		if status == "deleted" {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"detail": "Account has been deleted"})
			return
		}

		companyID, _ := user["company_id"].(string)

		c.Set("userID", userID)
		c.Set("userEmail", userEmail)
		c.Set("userRole", userRole)
		c.Set("userCompanyID", companyID)
		c.Next()
	}
}

// RequireRole creates a middleware that only allows certain roles
func RequireRole(roles ...string) gin.HandlerFunc {
	return func(c *gin.Context) {
		// First run auth check
		RequireAuth()(c)
		if c.IsAborted() {
			return
		}

		role, _ := c.Get("userRole")
		roleStr := role.(string)

		// Superadmin always passes
		if roleStr == "superadmin" {
			c.Next()
			return
		}

		for _, r := range roles {
			if r == roleStr {
				c.Next()
				return
			}
		}

		c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"detail": "Insufficient permissions"})
	}
}
