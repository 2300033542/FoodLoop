# FoodLoop System Architecture

## 1. Overview
FoodLoop is a full-stack web application built with React (Vite + Tailwind CSS) on the frontend and Node.js / Express / Mongoose (MongoDB) on the backend, supplemented by Socket.IO for real-time in-app notifications.

## 2. High-Level Architecture Diagram

```mermaid
flowchart LR
  Browser["React SPA (Vite + Tailwind + Recharts + Leaflet)"]
  Proxy["Vite Dev Proxy / Reverse Proxy (/api, /socket.io)"]
  API["Express.js REST API + Socket.IO Server"]
  Middleware["Auth JWT Cookie + CSRF + Rate Limiter + Zod + Sanitizer"]
  Services["Domain Services (Donation, Request, Delivery, Expiry, Analytics, Notification)"]
  DB[("MongoDB (Users, Donations, Requests, Deliveries, Notifications, ActivityLogs)")]

  Browser -->|HTTP + Cookies + CSRF Header| Proxy
  Proxy --> API
  API --> Middleware
  Middleware --> Services
  Services --> DB
```

## 3. Layered Backend Structure
- **Routes (`server/src/routes/`)**: Define REST endpoints, attach authentication, role-based access control (`requireRole`), rate limiting, and Zod validation middleware.
- **Controllers (`server/src/controllers/`)**: Parse HTTP parameters, call domain services, and return standardized JSON envelopes (`{ success: true, data }` or `{ success: false, error }`).
- **Services (`server/src/services/`)**: Encapsulate business logic, atomic Mongoose queries (`findOneAndUpdate`), state-machine transitions (`donationStateMachine.js`), privacy masking (`serializeDonationForViewer`), and notification dispatch.
- **Models (`server/src/models/`)**: Define MongoDB schemas, validation constraints, and indexes.
- **Middleware (`server/src/middleware/`)**:
  - `authMiddleware.js`: Verifies HTTP-only JWT cookie (`foodloop_token`) and validates `tokenVersion` against the `User` collection for instant session invalidation.
  - `csrfMiddleware.js`: Double-submit CSRF cookie (`foodloop_csrf`) verified against `x-csrf-token` on mutating requests.
  - `rateLimitMiddleware.js`: Protects authentication and API endpoints from brute-force requests.
  - `validateMiddleware.js`: Runs Zod schemas before controllers execute.
  - `errorMiddleware.js`: Centralized error normalization for Zod, Mongoose, duplicate key, and `AppError` errors.

## 4. Donation Lifecycle State Machine
Donations progress strictly through validated transitions:
`Available` → `Reserved` → `Assigned` → `Collected` → `Delivered` → `Completed`

Terminal branches:
- `Available` / `Reserved` / `Assigned` → `Cancelled` (donor or admin cancellation)
- `Available` / `Reserved` → `Expired` (when `collectionDeadline <= now`)

## 5. Security & Privacy Controls
- Self-registration is restricted to `donor`, `ngo`, and `volunteer` roles; `admin` accounts are provisioned exclusively via `server/src/seed/seedAdmin.js`.
- Passwords are hashed with `bcryptjs` (10 salt rounds).
- Exact `pickupAddress`, `pickupInstructions`, and `contactPhone` are masked from public/unauthorized viewers and exposed only to the owning donor, approved NGO, assigned volunteer, or administrator.
