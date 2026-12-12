package models

import (
	"time"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

type User struct {
	ID        primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	UserID    string             `bson:"user_id" json:"user_id"`
	CompanyID string             `bson:"company_id,omitempty" json:"company_id,omitempty"`
	Name      string             `bson:"name" json:"name"`
	Email     string             `bson:"email" json:"email"`
	Phone     string             `bson:"phone,omitempty" json:"phone,omitempty"`
	Password  string             `bson:"password" json:"-"`
	Role      string             `bson:"role" json:"role"` // superadmin, admin, agent, tenant, guest
	Status    string             `bson:"status" json:"status"` // active, pending, frozen, deleted
	Has2FA    bool               `bson:"has_2fa" json:"has_2fa"`
	TwoFA     *TwoFAConfig       `bson:"two_fa,omitempty" json:"-"`
	CreatedAt time.Time          `bson:"created_at" json:"created_at"`
	UpdatedAt time.Time          `bson:"updated_at" json:"updated_at"`
}

type TwoFAConfig struct {
	Secret    string `bson:"secret"`
	IsActive  bool   `bson:"is_active"`
}

type AuthResponse struct {
	AccessToken  string `json:"access_token"`
	RefreshToken string `json:"refresh_token"`
	User         User   `json:"user"`
	Require2FA   bool   `json:"require_2fa,omitempty"`
}

type LoginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

type RegisterRequest struct {
	Name      string `json:"name" binding:"required"`
	Email     string `json:"email" binding:"required,email"`
	Password  string `json:"password" binding:"required,min=6"`
	Phone     string `json:"phone"`
	CompanyID string `json:"company_id"`
	Role      string `json:"role"`
}
