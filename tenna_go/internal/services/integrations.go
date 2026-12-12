package services

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"regexp"
	"rentchain_go/internal/config"
	"strings"
	"time"
)

// SendSMS sends an SMS via Africa's Talking
func SendSMS(cfg *config.Config, phone, message string) error {
	normalizedPhone := NormalizePhone(phone)
	apiKey := cfg.ATAPIKey
	username := cfg.ATUsername
	if username == "" {
		username = "sandbox"
	}
	if apiKey == "" {
		return fmt.Errorf("AT API key not configured")
	}

	payload := fmt.Sprintf("username=%s&to=%s&message=%s", username, normalizedPhone, strings.ReplaceAll(message, " ", "+"))

	req, err := http.NewRequest("POST", "https://api.africastalking.com/version1/messaging", bytes.NewBufferString(payload))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	req.Header.Set("apiKey", apiKey)
	req.Header.Set("Accept", "application/json")

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	body, _ := io.ReadAll(resp.Body)
	fmt.Printf("[SMS] AT Response: %s\n", string(body))
	return nil
}

// MpesaTokenResponse holds the M-Pesa OAuth token
type MpesaTokenResponse struct {
	AccessToken string `json:"access_token"`
}

// InitiateSTKPush initiates M-Pesa STK push
func InitiateSTKPush(cfg *config.Config, phone string, amount float64, reference string) (map[string]interface{}, error) {
	// Get OAuth token
	authURL := "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials"
	tokenReq, _ := http.NewRequest("GET", authURL, nil)
	tokenReq.SetBasicAuth(cfg.MpesaConsumerKey, cfg.MpesaConsumerSec)

	client := &http.Client{Timeout: 10 * time.Second}
	tokenResp, err := client.Do(tokenReq)
	if err != nil {
		return nil, fmt.Errorf("failed to get M-Pesa token: %v", err)
	}
	defer tokenResp.Body.Close()

	var tokenData MpesaTokenResponse
	json.NewDecoder(tokenResp.Body).Decode(&tokenData)
	if tokenData.AccessToken == "" {
		return nil, fmt.Errorf("empty M-Pesa access token")
	}

	// Build STK push
	shortcode := cfg.MpesaShortcode
	passkey := cfg.MpesaPasskey
	timestamp := time.Now().Format("20060102150405")
	password := encodeBase64(shortcode + passkey + timestamp)

	cleanPhone := regexp.MustCompile(`[^0-9]`).ReplaceAllString(NormalizePhone(phone), "")

	payload := map[string]interface{}{
		"BusinessShortCode": shortcode,
		"Password":          password,
		"Timestamp":         timestamp,
		"TransactionType":   "CustomerPayBillOnline",
		"Amount":            int(amount),
		"PartyA":            cleanPhone,
		"PartyB":            shortcode,
		"PhoneNumber":       cleanPhone,
		"CallBackURL":       cfg.MpesaCallbackURL,
		"AccountReference":  reference,
		"TransactionDesc":   "Rent Payment",
	}

	payloadBytes, _ := json.Marshal(payload)
	stkReq, _ := http.NewRequest("POST", "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest", bytes.NewBuffer(payloadBytes))
	stkReq.Header.Set("Content-Type", "application/json")
	stkReq.Header.Set("Authorization", "Bearer "+tokenData.AccessToken)

	stkResp, err := client.Do(stkReq)
	if err != nil {
		return nil, fmt.Errorf("STK Push request failed: %v", err)
	}
	defer stkResp.Body.Close()

	var result map[string]interface{}
	json.NewDecoder(stkResp.Body).Decode(&result)
	return result, nil
}

func encodeBase64(s string) string {
	b := []byte(s)
	const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
	var result strings.Builder
	for i := 0; i < len(b); i += 3 {
		remaining := len(b) - i
		var chunk [3]byte
		for j := 0; j < remaining && j < 3; j++ {
			chunk[j] = b[i+j]
		}
		result.WriteByte(chars[chunk[0]>>2])
		result.WriteByte(chars[((chunk[0]&3)<<4)|(chunk[1]>>4)])
		if remaining > 1 {
			result.WriteByte(chars[((chunk[1]&15)<<2)|(chunk[2]>>6)])
		} else {
			result.WriteByte('=')
		}
		if remaining > 2 {
			result.WriteByte(chars[chunk[2]&63])
		} else {
			result.WriteByte('=')
		}
	}
	return result.String()
}
