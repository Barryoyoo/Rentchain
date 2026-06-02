# RentChain Kenya: Platform Overview & Technical Proposal

## 1. Executive Summary
**RentChain Kenya** is a next-generation, multi-tenant SaaS (Software as a Service) platform designed to modernize the Kenyan real estate ecosystem. By bridging the gap between landlords, property agents, and tenants, RentChain provides a secure, transparent, and highly automated environment for managing property portfolios, lease agreements, and financial transactions.

The platform's unique value proposition lies in its **blockchain-backed verification system**, ensuring that every lease and property record is immutable and trusted, alongside a deep integration with local payment systems like **M-Pesa**.

---

## 2. Platform Architecture
### Multi-Tenant Core
RentChain is built with a sophisticated multi-tenant architecture that allows multiple real estate agencies to operate on the same platform while maintaining absolute data isolation.
- **Dynamic Subdomains**: Each agency (e.g., `realstar.rentchain.co.ke`) receives a dedicated white-label portal.
- **Data Vaulting**: All data (properties, tenants, finances) is logically isolated using a `company_id` vaulting system.
- **Global SuperAdmin Hub**: A master control center allows platform owners to manage agencies, track global growth, and automate billing.

### Technical Stack
- **Frontend**: React 18 with Vite (High performance, SPA).
- **Styling**: Tailwind CSS + Custom CSS Variables for dynamic agency branding.
- **Backend**: Node.js & Express.js (Native performance, scalable).
- **Database**: MongoDB (Flexible schema for complex property data).
- **Security**: JWT (JSON Web Tokens) with HTTP-only cookies, Bcrypt hashing.
- **Integrations**: 
    - **Africa's Talking**: Automated SMS billing reminders and alerts.
    - **Safaricom Daraja API**: Real-time M-Pesa STK push for rent collection.

---

## 3. Key Feature Modules

### A. Agency Management (SuperAdmin)
- **Agency Registry**: Approve, freeze, or activate agencies in real-time.
- **Automated Invoicing**: Platform-wide revenue tracking based on the "10k setup + 2k/month per property" model.
- **Platform Analytics**: Global metrics on property acquisition and agency growth.

### B. Property Portfolio (Admin/Agent)
- **Unit-Level Tracking**: Manage multi-unit buildings with room-by-room occupancy status.
- **Dynamic Listings**: Automatic generation of public-facing property pages with SEO optimization.
- **Verification Engine**: Properties undergo a verification process where verified records are hashed on a simulated blockchain for trust.

### C. Tenant Lifecycle (Tenant/Agent)
- **Digital Onboarding**: Agents pre-register tenants; tenants securely link their accounts via a 2-step verification process.
- **Automated Lease Agreements**: Generation of professional, standardized lease documents.
- **Rent Management**: Real-time payment tracking, STK push triggers, and digital receipt generation.

### D. Automated Billing (Reliability)
- **Cron Job Reminders**: Automated system that sends SMS reminders to tenants 2 days before their rent is due.
- **Payment Verification**: Manual and automated verification of transaction references against bank/M-Pesa records.

---

## 4. Financial & Revenue Model
RentChain operates on a high-margin SaaS model tailored for the Kenyan market:
- **Onboarding Fee**: KES 10,000 for configuration and registration.
- **Recurring Revenue**: KES 2,000 per property per month.
- **Target Market**: Individual landlords, registered real estate agencies, and property management firms.

---

## 5. Security & Trust
- **Audit Logging**: Every sensitive action (password changes, rent approvals, agency status updates) is logged with IP tracking for security audits.
- **Blockchain Hashes**: Verified properties and leases receive a unique cryptographic hash, providing a "seal of trust" for all stakeholders.
- **Transparent Communication**: Direct SMS and Email integration ensures all parties are notified of important events immediately.

---

## 6. Vision for the Future
RentChain aims to become the definitive "Truth Layer" for Kenyan real estate, reducing fraud (e.g., double-leasing) and improving the ease of doing business for property owners while providing a premium, digital-first experience for tenants.

---
**Status**: Development - Phase 4 (Multi-Tenant Scale)
**Contact**: RentChain Kenya Tech Team
**Date**: April 2025
