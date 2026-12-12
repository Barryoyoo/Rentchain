# 🏛️ Tenna Kenya

> Next-generation, multi-tenant SaaS real estate and property management ecosystem built for the Kenyan market. Features secure, verified transactions with simulated blockchain immutability and seamless local integrations (M-Pesa STK Push, Africa's Talking SMS).

---

## 🗺️ Monorepo Directory Map

Tenna is organized as a clean, modular monorepo:

```
Rent-chain-main/
├── tenna_api/          # Node.js Express Backend REST API
├── tenna_web/          # React 18 / Vite / Tailwind Web Frontend
├── tenna_app/          # React Native / Expo Mobile Client Application
├── tenna_go/           # High-performance Go Backend Microservices
└── .github/workflows/      # Automated GitHub Actions CI Pipeline
```

---

## ⚙️ Core Architecture & Flow

```mermaid
graph TD
    Client[Web Frontend / Mobile App] -->|HTTPS Requests| API[Node.js Express Backend / Go Service]
    API -->|Data Storage| DB[(MongoDB Database)]
    API -->|SMS Notifications| AT[Africa's Talking API]
    API -->|Rent Collection| Daraja[Safaricom M-Pesa API]
    API -->|Immutability Log| BC[Simulated Blockchain Engine]
```

---

## 🌟 Key Features

### 🏢 Multi-Tenant Agency Hub
- **Dynamic Portals:** Automatic routing for agency-specific white-labeled subdomains (e.g., `agencyname.tenna.co.ke`).
- **Isolation Vault:** Strict logical data boundaries per landlord/agency with isolated settings, branding, and color themes.
- **SuperAdmin Hub:** Absolute control center for platform billing reports, agency approval, audit logs, and global analytics.

### 💰 Secure Rent Collection & Billing
- **Daraja Integration:** Direct Safaricom M-Pesa STK push checkout for instant rent payments.
- **Smart SMS Billing:** Cron-powered automated SMS reminder notifications sent to tenants 2 days before due dates.
- **Digital Receipts:** Cryptographically verified lease and payment records to prevent double-leasing or alterations.

### 🛡️ Secure-by-Design Infrastructure
- **PII Protection:** Auto-masks sensitive user details (emails, phone numbers) in system logs to prevent console-level leaks.
- **Security Framework:** Rate limiting, JWT state storage inside HTTP-Only secure cookies, CSRF protection, and audit logs.
- **Brand Aesthetic Theme:** Built around Tenna's official green and slate visual identity with modern clean glassmorphism.

---

## 🚀 Quick Setup & Installation

### 1. Prerequisites
Ensure you have the following installed on your system:
- **Node.js** (v18 or higher)
- **Go** (v1.22 or higher)
- **MongoDB** (Local instance or Mongo Atlas URL)
- **Expo CLI** (for mobile application)

---

### 2. Node.js API Backend (`tenna_api`)
Runs the main Express application.

1. Navigate to the api directory:
   ```bash
   cd tenna_api
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables in a `.env` file:
   ```env
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/rentchain
   JWT_SECRET=your_jwt_secret_key
   SUPPORT_EMAIL=support@tenna.co.ke
   SUPPORT_PHONE=+254791087502
   # Daraja API & Africa's Talking Credentials
   AT_USERNAME=your_username
   AT_API_KEY=your_api_key
   ```
4. Run in development mode:
   ```bash
   npm run dev
   ```

---

### 3. Vite React Web App (`tenna_web`)
The public portal and landlord dashboard.

1. Navigate to the web directory:
   ```bash
   cd tenna_web
   ```
2. Install packages:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```

---

### 4. Go Services Backend (`tenna_go`)
For high-performance calculations and microservices.

1. Navigate to the directory:
   ```bash
   cd tenna_go
   ```
2. Install Go modules:
   ```bash
   go mod download
   ```
3. Run test suites:
   ```bash
   go test ./...
   ```
4. Build and run:
   ```bash
   go build -o api ./cmd/...
   ./api
   ```

---

### 5. Expo Mobile Client (`tenna_app`)
The cross-platform React Native app for tenants and agents.

1. Navigate to the mobile app directory:
   ```bash
   cd tenna_app
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Expo development server:
   ```bash
   npx expo start
   ```

---

## 🛠️ Automated CI/CD
Continuous Integration is configured via **GitHub Actions** in `.github/workflows/ci.yml`. On every push or pull request to `main`, the runner automatically:
- Executes Go unit tests and builds the Go binary.
- Compiles the React Web project bundle.
- Checks the Node.js Express server syntax.
- Performs TypeScript compilation checks on the Expo mobile app to maintain strict type safety.

---

## 📜 Regulatory & Compliance
Tenna Kenya is built to align with the **Kenya Data Protection Act, 2019**:
- Users hold complete control over personal data logs.
- Automatic logs masking in the console protects PII from unauthorized process views.
- Secure escrow deposit flows align with local tenant-landlord laws.
