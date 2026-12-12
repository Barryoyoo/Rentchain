package config

import (
	"os"

	"github.com/joho/godotenv"
)

type Config struct {
	Port               string
	MongoURI           string
	DBName             string
	JWTSecret          string
	FrontendURL        string
	AdminEmail         string
	AdminPassword      string
	SupportEmail       string
	SupportPhone       string
	SMTPHost           string
	SMTPPort           string
	EmailUser          string
	EmailPass          string
	ATUsername         string
	ATAPIKey           string
	MpesaConsumerKey   string
	MpesaConsumerSec   string
	MpesaShortcode     string
	MpesaPasskey       string
	MpesaCallbackURL   string
}

func LoadConfig() *Config {
	_ = godotenv.Load()
	return &Config{
		Port:             getEnv("PORT", "8000"),
		MongoURI:         getEnv("MONGO_URL", "mongodb://127.0.0.1:27017"),
		DBName:           getEnv("DB_NAME", "rentchain_go"),
		JWTSecret:        getEnv("JWT_SECRET", "default-secret-change-in-production"),
		FrontendURL:      getEnv("FRONTEND_URL", "http://localhost:3000"),
		AdminEmail:       getEnv("SUPERADMIN_EMAIL", "admin@rentchain.co.ke"),
		AdminPassword:    getEnv("ADMIN_PASSWORD", "admin123"),
		SupportEmail:     getEnv("SUPPORT_EMAIL", "support@rentchain.co.ke"),
		SupportPhone:     getEnv("SUPPORT_PHONE", "+254 700 000 000"),
		SMTPHost:         getEnv("SMTP_HOST", "smtp.gmail.com"),
		SMTPPort:         getEnv("SMTP_PORT", "587"),
		EmailUser:        getEnv("EMAIL_USER", ""),
		EmailPass:        getEnv("EMAIL_PASS", ""),
		ATUsername:       getEnv("AT_USERNAME", "sandbox"),
		ATAPIKey:         getEnv("AT_API_KEY", ""),
		MpesaConsumerKey: getEnv("MPESA_CONSUMER_KEY", ""),
		MpesaConsumerSec: getEnv("MPESA_CONSUMER_SECRET", ""),
		MpesaShortcode:   getEnv("MPESA_SHORTCODE", "174379"),
		MpesaPasskey:     getEnv("MPESA_PASSKEY", "bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919"),
		MpesaCallbackURL: getEnv("MPESA_CALLBACK_URL", "https://example.com/api/mpesa/callback"),
	}
}

func getEnv(key, fallback string) string {
	if value, exists := os.LookupEnv(key); exists {
		return value
	}
	return fallback
}
