# FoodLoop REST API Documentation

Base URL (local development): `http://localhost:5000/api` (proxied via `/api` on `http://localhost:5173`).

## Authentication & CSRF Rules
- Authenticated sessions use an HTTP-only cookie (`foodloop_token`).
- Mutating requests (`POST`, `PATCH`, `PUT`, `DELETE`) made with a session cookie require the `x-csrf-token` header matching the `foodloop_csrf` cookie.
- Standard JSON success response: `{ "success": true, "data": { ... } }`
- Standard JSON error response: `{ "success": false, "error": { "code": "...", "message": "...", "details": [...] } }`

## Endpoints

### Health
- `GET /api/health` (Public) — Service health check.

### Authentication & Profile (`/api/auth`)
- `GET /api/auth/csrf-token` (Public) — Issues a fresh `foodloop_csrf` cookie and token.
- `POST /api/auth/register` (Public, rate-limited) — Register as `donor`, `ngo`, or `volunteer`. Rejects `admin`.
- `POST /api/auth/login` (Public, rate-limited) — Authenticates email/password and sets session cookies.
- `POST /api/auth/logout` (Authenticated/Optional) — Increments `tokenVersion` and clears `foodloop_token`.
- `GET /api/auth/me` (Authenticated) — Returns current user profile and fresh CSRF token.
- `PATCH /api/auth/profile` (Authenticated) — Updates `name`, `organizationName`, `phone`, `address`, `city`.
- `PATCH /api/auth/password` (Authenticated) — Verifies `currentPassword`, updates password hash, increments `tokenVersion`.

### Food Donations (`/api/donations`)
- `GET /api/donations` (Public/Optional Auth) — Query params: `search`, `category`, `availability` (`available`, `all`, `expired`, `reserved`, `completed`), `sortBy` (`deadline`, `newest`, `oldest`), `page`, `limit`. Private pickup fields are masked for unauthorized viewers.
- `GET /api/donations/mine` (Donor, Admin) — Lists donations owned by the logged-in donor.
- `POST /api/donations` (Donor, Admin) — Creates a new food donation listing (requires `safetyDeclarationAccepted: true` and valid timestamps).
- `GET /api/donations/:id` (Public/Optional Auth) — Returns donation details with privacy filtering.
- `PATCH /api/donations/:id` (Owning Donor, Admin) — Edits a listing while status is `Available`.
- `POST /api/donations/:id/cancel` (Owning Donor, Admin) — Cancels an eligible listing (`{ "reason": "..." }`), rejecting open requests and cancelling awaiting deliveries.
- `POST /api/donations/:id/report` (Authenticated) — Submits an issue report (`{ "reason": "...", "details": "..." }`).
- `POST /api/donations/:id/requests` (NGO) — Submits a food request (`{ "requestedQuantity": 10, "message": "..." }`). Prevents duplicate active requests and expired listings.

### Donation Requests (`/api/requests`)
- `GET /api/requests` (Donor, NGO, Admin) — Lists requests relevant to the user.
- `POST /api/requests/:id/approve` (Owning Donor, Admin) — Atomically reserves the donation (`Available` → `Reserved`), rejects competing pending requests, and creates a `Delivery` record. Returns `409 Conflict` on concurrent race.
- `POST /api/requests/:id/reject` (Owning Donor, Admin) — Declines a pending request (`{ "rejectionReason": "..." }`).

### Pickups & Deliveries (`/api/deliveries`)
- `GET /api/deliveries` (Volunteer, NGO, Donor, Admin) — Lists deliveries relevant to the role.
- `GET /api/deliveries/volunteers` (NGO, Donor, Admin) — Lists active volunteers for assignment.
- `POST /api/deliveries/:id/accept` (Volunteer) — Atomically assigns volunteer (`AwaitingVolunteer` → `Assigned`) and transitions donation (`Reserved` → `Assigned`).
- `POST /api/deliveries/:id/assign` (NGO, Donor, Admin) — Assigns a specific volunteer (`{ "volunteerId": "..." }`).
- `PATCH /api/deliveries/:id/status` (Assigned Volunteer, Admin) — Transitions `Assigned` → `Collected` or `Collected` → `Delivered`.
- `POST /api/deliveries/:id/confirm` (Receiving NGO, Admin) — Confirms receipt (`Delivered` → `Completed`).

### Notifications (`/api/notifications`)
- `GET /api/notifications` (Authenticated) — Returns latest 50 notifications and `unreadCount`.
- `PATCH /api/notifications/:id/read` (Authenticated) — Marks one notification as read.
- `PATCH /api/notifications/read-all` (Authenticated) — Marks all notifications for the current user as read.

### Analytics (`/api/analytics`)
- `GET /api/analytics` (Authenticated) — Optional `?scope=mine` for donors. Returns status counts, quantity distributed grouped by compatible `quantityUnit`, category distribution, and daily trends.

### Administration (`/api/admin`) — Admin Only
- `GET /api/admin/overview` — Platform totals and recent `ActivityLog` entries.
- `GET /api/admin/users` — Lists all user accounts (safe fields only).
- `PATCH /api/admin/users/:id` — Updates user `role` or `isActive`.
- `GET /api/admin/reports` — Lists donations with user reports.
- `PATCH /api/admin/reports/:donationId/:reportId` — Marks report `Reviewed` or `Dismissed`.
