# FoodLoop – Smart Food Donation Platform

> **Reduce Food Waste. Share Food. Help Communities.**

**Candidate:** ARE LIKHITHA  
**GitHub Repository:** https://github.com/2300033542/FoodLoop  

---

## 1. Project Description & Problem Statement
Surplus food from restaurants, caterers, events, and households frequently goes to waste because local NGOs and volunteer riders lack a coordinated, time-bound system to discover available food, claim it without double-booking, and verify collection before spoilage deadlines.

**FoodLoop** provides a role-based coordination platform connecting **Food Donors**, **NGOs**, **Volunteer Riders**, and **Administrators** with transparent donor-declared food safety metadata, atomic reservation concurrency controls, live pickup tracking, and database-derived analytics.

---

## 2. Core Features
- **Authentication & Security**: Registration (donor/NGO/volunteer only), login/logout, `bcryptjs` password hashing, HTTP-only JWT cookies, `tokenVersion` session invalidation on password change/logout, double-submit CSRF protection, rate limiting, Zod validation, and payload sanitization.
- **Food Donation Management**: Full listing creation/editing/cancellation with preparation time, collection deadline, storage type, allergen declaration (`known`, `none_declared`, `unknown`), private pickup address/phone masking, optional Leaflet + OpenStreetMap coordinates, and mandatory donor safety declaration.
- **Donation Discovery**: Search by food name or pickup area, filter by category and availability status, sort by deadline or creation date, pagination, and automatic expiry handling.
- **NGO Request & Concurrency Workflow**: Prevents duplicate active NGO requests; donor approval atomically reserves the donation (`Available` → `Reserved`) and automatically rejects competing pending requests.
- **Pickup & Delivery Lifecycle**: Strict backend state machine (`Available` → `Reserved` → `Assigned` → `Collected` → `Delivered` → `Completed`, plus `Cancelled` / `Expired`) with atomic volunteer acceptance and NGO receipt confirmation.
- **Real-Time In-App Notifications**: Stored in MongoDB and pushed via Socket.IO for requests, approvals, rejections, pickups, deliveries, cancellations, and deadlines.
- **Impact Analytics Dashboard**: Real database aggregations (status totals, pending requests, completed pickups, food quantity distributed grouped by compatible units, trends, and category distribution) rendered with Recharts.

---

## 3. User Roles
1. **Food Donor (`donor`)**: Create, edit, and cancel eligible food listings; review and approve/reject NGO requests; monitor pickups and personal donation metrics.
2. **NGO (`ngo`)**: Search and filter available donations, submit requests, assign or coordinate with volunteers, confirm food delivery receipt, and report issues.
3. **Volunteer (`volunteer`)**: View open pickup assignments, accept tasks atomically, view authorized pickup details, and update statuses (`Collected`, `Delivered`).
4. **Administrator (`admin`)**: Provisioned exclusively via local seed script (`npm run seed:admin`); views platform overview, manages user roles/activation, reviews reported listings, and inspects `ActivityLog` records.

---

## 4. Technology Stack
- **Frontend**: React 18, Vite, JavaScript, Tailwind CSS, React Router, Axios, Recharts, Lucide React, Leaflet & React-Leaflet, Socket.IO Client, Vitest + React Testing Library.
- **Backend**: Node.js (v22+), Express.js, MongoDB, Mongoose, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Zod, Helmet, CORS, Express Rate Limit, Socket.IO, Vitest + Supertest, ESLint.

---

## 5. Architecture Overview

```mermaid
flowchart LR
  UI["React SPA (Vite + Tailwind)"] -->|/api & /socket.io| API["Express API + Socket.IO"]
  API --> MW["JWT Cookie + CSRF + Rate Limit + Zod"]
  MW --> SVC["Domain Services & State Machine"]
  SVC --> DB[("MongoDB")]
```

Further documentation:
- [Architecture](file:///c:/Users/kilar/Desktop/Foodloop/docs/ARCHITECTURE.md)
- [API Documentation](file:///c:/Users/kilar/Desktop/Foodloop/docs/API_DOCUMENTATION.md)
- [Database Schema](file:///c:/Users/kilar/Desktop/Foodloop/docs/DATABASE_SCHEMA.md)
- [Testing Report](file:///c:/Users/kilar/Desktop/Foodloop/docs/TESTING.md)
- [Known Limitations](file:///c:/Users/kilar/Desktop/Foodloop/docs/KNOWN_LIMITATIONS.md)
- [Repository Exploration Guide](file:///c:/Users/kilar/Desktop/Foodloop/docs/REPOSITORY_EXPLORATION.md)

---

## 6. Folder Structure

```text
Foodloop/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── tests/
│   │   └── utils/
│   ├── eslint.config.js
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── seed/
│   │   ├── services/
│   │   ├── utils/
│   │   └── validators/
│   ├── tests/
│   ├── eslint.config.js
│   ├── package.json
│   └── vitest.config.js
├── docs/
├── screenshots/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 7. Installation & Setup Instructions

### Prerequisites
- Node.js v20+ (verified with Node v22.12.0 and npm 10.9.0)
- MongoDB Community Server running locally on `127.0.0.1:27017`

### Step 1: Install Dependencies
```powershell
npm run install:all
```

### Step 2: Configure Environment Variables
Copy the example environment files (never commit `.env` files):
```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```
Update `server/.env` with a strong `JWT_SECRET` and your desired `ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD` before seeding an administrator.

### Step 3: Seed Data (Optional Local Development)
```powershell
# Seed local admin using ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD from server/.env
npm run seed:admin

# Seed clearly labelled [Sample] demo listings and accounts
# Demo accounts: donor@foodloop.demo / ngo@foodloop.demo / volunteer@foodloop.demo (default password: FoodLoopDemo123!)
npm run seed:demo
```

### Step 4: Run in Development
Open two terminals in the `Foodloop` directory:
```powershell
# Terminal 1: Start Express API + Socket.IO server (http://localhost:5000)
npm run dev:server

# Terminal 2: Start Vite React dev server (http://localhost:5173)
npm run dev:client
```

### Step 5: Run Tests, Lint, and Production Build
```powershell
npm run test:server
npm run test:client
npm run lint
npm run build
```

---

## 8. Screenshots
All screenshots below were captured from the live running FoodLoop application at `http://localhost:5173` using the local MongoDB database and demonstration accounts.

| Screen | Preview |
| :--- | :--- |
| Landing Page | ![Landing Page](screenshots/01_Landing_Page.png) |
| Login Page | ![Login Page](screenshots/02_Login_Page.png) |
| Donor Dashboard | ![Donor Dashboard](screenshots/03_Donor_Dashboard.png) |
| Create Food Donation | ![Create Donation](screenshots/04_Create_Donation.png) |
| Browse Donations | ![Browse Donations](screenshots/05_Browse_Donations.png) |
| NGO Dashboard | ![NGO Dashboard](screenshots/06_NGO_Dashboard.png) |
| Donation Requests | ![Donation Requests](screenshots/07_Donation_Requests.png) |
| Volunteer Dashboard | ![Volunteer Dashboard](screenshots/08_Volunteer_Dashboard.png) |
| Pickup Management | ![Pickup Management](screenshots/09_Pickup_Management.png) |
| Impact Analytics | ![Impact Analytics](screenshots/10_Impact_Analytics.png) |
| Notifications | ![Notifications](screenshots/11_Notifications.png) |
| Mobile Responsive View | ![Mobile Responsive View](screenshots/12_Mobile_Responsive_View.png) |

---

## 9. Known Limitations
- Donor-provided food descriptions, storage conditions, allergens, and deadlines are not independently certified by FoodLoop.
- See [KNOWN_LIMITATIONS.md](file:///c:/Users/kilar/Desktop/Foodloop/docs/KNOWN_LIMITATIONS.md) for full details.
