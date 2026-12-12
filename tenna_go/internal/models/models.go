package models

import "time"

// Property model
type Room struct {
	RoomNumber string  `bson:"room_number" json:"room_number"`
	RoomName   string  `bson:"room_name" json:"room_name"`
	RoomType   string  `bson:"room_type" json:"room_type"`
	Floor      int     `bson:"floor" json:"floor"`
	Status     string  `bson:"status" json:"status"`
	TenantID   *string `bson:"tenant_id" json:"tenant_id"`
	Price      float64 `bson:"price" json:"price"`
	Bedrooms   *int    `bson:"bedrooms" json:"bedrooms"`
	Bathrooms  *int    `bson:"bathrooms" json:"bathrooms"`
	SizeSqft   *float64 `bson:"size_sqft" json:"size_sqft"`
}

type Property struct {
	PropertyID         string      `bson:"property_id" json:"property_id"`
	CompanyID          string      `bson:"company_id" json:"company_id"`
	OwnerID            string      `bson:"owner_id" json:"owner_id"`
	OwnerName          string      `bson:"owner_name,omitempty" json:"owner_name,omitempty"`
	Token              string      `bson:"token" json:"token"`
	Title              string      `bson:"title" json:"title"`
	Description        string      `bson:"description,omitempty" json:"description,omitempty"`
	Location           string      `bson:"location" json:"location"`
	PropertyType       string      `bson:"property_type" json:"property_type"`
	Price              float64     `bson:"price" json:"price"`
	TitleDeedNumber    string      `bson:"title_deed_number,omitempty" json:"title_deed_number,omitempty"`
	Status             string      `bson:"status" json:"status"`
	VerificationStatus string      `bson:"verification_status" json:"verification_status"`
	Rooms              []Room      `bson:"rooms" json:"rooms"`
	Images             []string    `bson:"images,omitempty" json:"images,omitempty"`
	Amenities          []string    `bson:"amenities,omitempty" json:"amenities,omitempty"`
	PaybillNumber      string      `bson:"paybill_number,omitempty" json:"paybill_number,omitempty"`
	AccountNumber      string      `bson:"account_number,omitempty" json:"account_number,omitempty"`
	BillingFrequency   int         `bson:"billing_frequency,omitempty" json:"billing_frequency,omitempty"`
	BillingDate        int         `bson:"billing_date,omitempty" json:"billing_date,omitempty"`
	DefaultCharges     map[string]float64 `bson:"default_charges,omitempty" json:"default_charges,omitempty"`
	CreatedAt          time.Time   `bson:"created_at" json:"created_at"`
	UpdatedAt          time.Time   `bson:"updated_at" json:"updated_at"`
}

// Tenant model
type PaymentHistoryEntry struct {
	TransactionID string  `bson:"transaction_id" json:"transaction_id"`
	Amount        float64 `bson:"amount" json:"amount"`
	Type          string  `bson:"type" json:"type"`
	Date          string  `bson:"date" json:"date"`
	OnTime        bool    `bson:"on_time" json:"on_time"`
}

type Tenant struct {
	TenantID        string                `bson:"tenant_id" json:"tenant_id"`
	CompanyID       string                `bson:"company_id" json:"company_id"`
	PropertyID      string                `bson:"property_id" json:"property_id"`
	PropertyTitle   string                `bson:"property_title,omitempty" json:"property_title,omitempty"`
	Name            string                `bson:"name" json:"name"`
	FullName        string                `bson:"full_name,omitempty" json:"full_name,omitempty"`
	Email           string                `bson:"email,omitempty" json:"email,omitempty"`
	Phone           string                `bson:"phone,omitempty" json:"phone,omitempty"`
	PhoneNumber     string                `bson:"phone_number,omitempty" json:"phone_number,omitempty"`
	RoomNumber      string                `bson:"room_number,omitempty" json:"room_number,omitempty"`
	UnitNumber      string                `bson:"unit_number,omitempty" json:"unit_number,omitempty"`
	Occupation      string                `bson:"occupation,omitempty" json:"occupation,omitempty"`
	Employer        string                `bson:"employer,omitempty" json:"employer,omitempty"`
	RentAmount      float64               `bson:"rent_amount,omitempty" json:"rent_amount,omitempty"`
	LeaseStartDate  string                `bson:"lease_start_date,omitempty" json:"lease_start_date,omitempty"`
	LeaseEndDate    string                `bson:"lease_end_date,omitempty" json:"lease_end_date,omitempty"`
	Status          string                `bson:"status,omitempty" json:"status,omitempty"`
	ScreeningScore  int                   `bson:"screening_score,omitempty" json:"screening_score,omitempty"`
	PaymentHistory  []PaymentHistoryEntry `bson:"payment_history,omitempty" json:"payment_history,omitempty"`
	UserID          string                `bson:"user_id,omitempty" json:"user_id,omitempty"`
	CreatedAt       time.Time             `bson:"created_at" json:"created_at"`
}

// Transaction model
type BreakdownItem struct {
	Type   string  `bson:"type" json:"type"`
	Amount float64 `bson:"amount" json:"amount"`
}

type Transaction struct {
	TransactionID   string          `bson:"transaction_id" json:"transaction_id"`
	CompanyID       string          `bson:"company_id" json:"company_id"`
	PropertyID      string          `bson:"property_id" json:"property_id"`
	PropertyTitle   string          `bson:"property_title,omitempty" json:"property_title,omitempty"`
	TenantID        string          `bson:"tenant_id" json:"tenant_id"`
	TenantName      string          `bson:"tenant_name,omitempty" json:"tenant_name,omitempty"`
	Amount          float64         `bson:"amount" json:"amount"`
	PaymentMethod   string          `bson:"payment_method" json:"payment_method"`
	TransactionType string          `bson:"transaction_type" json:"transaction_type"`
	Breakdown       []BreakdownItem `bson:"breakdown,omitempty" json:"breakdown,omitempty"`
	Status          string          `bson:"status" json:"status"`
	ReceiptNumber   string          `bson:"receipt_number" json:"receipt_number"`
	ProcessedBy     string          `bson:"processed_by,omitempty" json:"processed_by,omitempty"`
	VerifiedBy      string          `bson:"verified_by,omitempty" json:"verified_by,omitempty"`
	VerifiedAt      *time.Time      `bson:"verified_at,omitempty" json:"verified_at,omitempty"`
	PhoneNumber     string          `bson:"phone_number,omitempty" json:"phone_number,omitempty"`
	MpesaCheckoutID string          `bson:"mpesa_checkout_id,omitempty" json:"mpesa_checkout_id,omitempty"`
	MpesaReceipt    string          `bson:"mpesa_receipt,omitempty" json:"mpesa_receipt,omitempty"`
	CreatedAt       time.Time       `bson:"created_at" json:"created_at"`
}

// Verification model
type Verification struct {
	VerificationID     string     `bson:"verification_id" json:"verification_id"`
	PropertyID         string     `bson:"property_id" json:"property_id"`
	PropertyTitle      string     `bson:"property_title,omitempty" json:"property_title,omitempty"`
	TitleDeedNumber    string     `bson:"title_deed_number,omitempty" json:"title_deed_number,omitempty"`
	VerificationStatus string     `bson:"verification_status" json:"verification_status"`
	BlockchainHash     string     `bson:"blockchain_hash,omitempty" json:"blockchain_hash,omitempty"`
	VerifiedBy         string     `bson:"verified_by,omitempty" json:"verified_by,omitempty"`
	VerifiedAt         *time.Time `bson:"verified_at,omitempty" json:"verified_at,omitempty"`
	CreatedAt          time.Time  `bson:"created_at" json:"created_at"`
}

// Company model
type Company struct {
	CompanyID      string    `bson:"company_id" json:"company_id"`
	Name           string    `bson:"name" json:"name"`
	Subdomain      string    `bson:"subdomain" json:"subdomain"`
	Status         string    `bson:"status" json:"status"`
	ContactEmail   string    `bson:"contact_email,omitempty" json:"contact_email,omitempty"`
	ContactPhone   string    `bson:"contact_phone,omitempty" json:"contact_phone,omitempty"`
	Address        string    `bson:"address,omitempty" json:"address,omitempty"`
	MpesaTill      string    `bson:"mpesa_till,omitempty" json:"mpesa_till,omitempty"`
	MpesaPaybill   string    `bson:"mpesa_paybill,omitempty" json:"mpesa_paybill,omitempty"`
	SetupFeePaid   bool      `bson:"setup_fee_paid" json:"setup_fee_paid"`
	PropertyCount  int       `bson:"property_count,omitempty" json:"property_count,omitempty"`
	TenantCount    int       `bson:"tenant_count,omitempty" json:"tenant_count,omitempty"`
	CreatedAt      time.Time `bson:"created_at" json:"created_at"`
	UpdatedAt      time.Time `bson:"updated_at" json:"updated_at"`
}

// Community model
type MaintenanceEntry struct {
	RequestID   string `bson:"request_id" json:"request_id"`
	Title       string `bson:"title" json:"title"`
	Description string `bson:"description" json:"description"`
	Priority    string `bson:"priority" json:"priority"`
	Status      string `bson:"status" json:"status"`
	CreatedBy   string `bson:"created_by,omitempty" json:"created_by,omitempty"`
	CreatedAt   string `bson:"created_at" json:"created_at"`
}

type Community struct {
	CommunityID         string             `bson:"community_id" json:"community_id"`
	PropertyID          string             `bson:"property_id" json:"property_id"`
	CompanyID           string             `bson:"company_id" json:"company_id"`
	Name                string             `bson:"name,omitempty" json:"name,omitempty"`
	ServiceCharge       float64            `bson:"service_charge,omitempty" json:"service_charge,omitempty"`
	SaccoID             string             `bson:"sacco_id,omitempty" json:"sacco_id,omitempty"`
	CommitteeMembers    []string           `bson:"committee_members,omitempty" json:"committee_members,omitempty"`
	MaintenanceRequests []MaintenanceEntry `bson:"maintenance_requests,omitempty" json:"maintenance_requests,omitempty"`
	CreatedAt           time.Time          `bson:"created_at" json:"created_at"`
}

// Audit log model
type AuditLog struct {
	LogID        string                 `bson:"log_id" json:"log_id"`
	UserID       string                 `bson:"user_id" json:"user_id"`
	CompanyID    string                 `bson:"company_id,omitempty" json:"company_id,omitempty"`
	UserEmail    string                 `bson:"user_email" json:"user_email"`
	Action       string                 `bson:"action" json:"action"`
	ResourceType string                 `bson:"resource_type" json:"resource_type"`
	ResourceID   string                 `bson:"resource_id,omitempty" json:"resource_id,omitempty"`
	Details      map[string]interface{} `bson:"details" json:"details"`
	IPAddress    string                 `bson:"ip_address,omitempty" json:"ip_address,omitempty"`
	CreatedAt    time.Time              `bson:"created_at" json:"created_at"`
}

// Notification model
type Notification struct {
	NotificationID string    `bson:"notification_id" json:"notification_id"`
	UserID         string    `bson:"user_id,omitempty" json:"user_id,omitempty"`
	TenantID       string    `bson:"tenant_id,omitempty" json:"tenant_id,omitempty"`
	Type           string    `bson:"type" json:"type"`
	Title          string    `bson:"title" json:"title"`
	Message        string    `bson:"message" json:"message"`
	Amount         float64   `bson:"amount,omitempty" json:"amount,omitempty"`
	TransactionID  string    `bson:"transaction_id,omitempty" json:"transaction_id,omitempty"`
	Status         string    `bson:"status" json:"status"`
	CreatedAt      time.Time `bson:"created_at" json:"created_at"`
}

// Maintenance request model
type MaintenanceRequest struct {
	RequestID   string    `bson:"request_id" json:"request_id"`
	TenantID    string    `bson:"tenant_id" json:"tenant_id"`
	PropertyID  string    `bson:"property_id" json:"property_id"`
	CompanyID   string    `bson:"company_id" json:"company_id"`
	Title       string    `bson:"title" json:"title"`
	Description string    `bson:"description" json:"description"`
	Priority    string    `bson:"priority" json:"priority"`
	Status      string    `bson:"status" json:"status"`
	CreatedAt   time.Time `bson:"created_at" json:"created_at"`
}

// Inquiry model
type Inquiry struct {
	InquiryID       string    `bson:"inquiry_id" json:"inquiry_id"`
	PropertyID      string    `bson:"property_id" json:"property_id"`
	PropertyTitle   string    `bson:"property_title,omitempty" json:"property_title,omitempty"`
	PropertyLocation string   `bson:"property_location,omitempty" json:"property_location,omitempty"`
	Name            string    `bson:"name" json:"name"`
	Email           string    `bson:"email" json:"email"`
	Phone           string    `bson:"phone,omitempty" json:"phone,omitempty"`
	Message         string    `bson:"message,omitempty" json:"message,omitempty"`
	PreferredDate   string    `bson:"preferred_date,omitempty" json:"preferred_date,omitempty"`
	RoomNumber      string    `bson:"room_number,omitempty" json:"room_number,omitempty"`
	InquiryType     string    `bson:"inquiry_type" json:"inquiry_type"`
	Status          string    `bson:"status" json:"status"`
	AgentID         string    `bson:"agent_id,omitempty" json:"agent_id,omitempty"`
	CompanyID       string    `bson:"company_id,omitempty" json:"company_id,omitempty"`
	CreatedAt       time.Time `bson:"created_at" json:"created_at"`
}
