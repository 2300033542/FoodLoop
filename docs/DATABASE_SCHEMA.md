# FoodLoop Database Schema Documentation

FoodLoop uses MongoDB with Mongoose ODM. Six collections coordinate users, donations, requests, deliveries, notifications, and audit logs.

## 1. Entity Relationships
- **User (1) → (N) Donation**: A donor creates zero or more donation listings (`donor` ref).
- **Donation (1) → (N) DonationRequest**: NGOs submit requests referencing a donation (`donation` ref) and the requesting NGO (`ngo` ref).
- **Donation (1) → (0..1) Delivery**: Approving one `DonationRequest` creates a single `Delivery` linking `donation`, `request`, `donor`, `ngo`, and optional `volunteer`.
- **User (1) → (N) Notification**: In-app notifications belong to a `recipient` user and optionally reference a `relatedDonation`.
- **ActivityLog**: Records actor, role, action, `entityType`, `entityId`, and metadata for platform auditing.

## 2. Collections & Key Fields

### `users` (`User`)
- `name` (String, required)
- `email` (String, unique, lowercase, required)
- `passwordHash` (String, `select: false`, required)
- `role` (Enum: `donor`, `ngo`, `volunteer`, `admin`)
- `organizationName`, `phone`, `address`, `city` (Strings)
- `isActive` (Boolean, default `true`)
- `tokenVersion` (Number, default `0` — incremented on logout/password change/deactivation)
- Indexes: `{ email: 1 }` (unique), `{ role: 1, isActive: 1 }`.

### `donations` (`Donation`)
- `donor` (ObjectId → `User`, indexed)
- `foodName`, `category`, `description`, `quantity`, `quantityUnit`
- `preparationTime` (Date), `collectionDeadline` (Date)
- `pickupArea` (public), `pickupAddress` (restricted), `pickupInstructions` (restricted), `coordinates` (`{ lat, lng }`)
- `storageInfo` (`room_temp`, `refrigerated`, `frozen`, `hot_hold`)
- `allergenStatus` (`known`, `none_declared`, `unknown`), `allergens` (`[String]`)
- `contactName`, `contactPhone` (restricted)
- `safetyDeclarationAccepted` (Boolean, must be `true`)
- `status` (`Available`, `Reserved`, `Assigned`, `Collected`, `Delivered`, `Completed`, `Cancelled`, `Expired`)
- `reservedForNgo`, `approvedRequest`, `assignedVolunteer`
- `reports` (`[{ reportedBy, reason, details, status, createdAt }]`)
- Indexes: `{ status: 1, collectionDeadline: 1 }`, `{ category: 1, status: 1 }`, `{ donor: 1, createdAt: -1 }`, text index on `foodName`, `pickupArea`, `description`.

### `donationrequests` (`DonationRequest`)
- `donation` (ObjectId → `Donation`), `ngo` (ObjectId → `User`)
- `requestedQuantity` (Number), `message` (String)
- `status` (`Pending`, `Approved`, `Rejected`, `Cancelled`)
- `reviewedBy`, `reviewedAt`, `rejectionReason`
- Indexes: Unique partial index on `{ donation: 1, ngo: 1 }` where `status: { $in: ['Pending', 'Approved'] }` to enforce at most one active request per NGO per donation.

### `deliveries` (`Delivery`)
- `donation` (ObjectId → `Donation`, unique), `request` (ObjectId → `DonationRequest`)
- `donor`, `ngo`, `volunteer` (ObjectId → `User`)
- `status` (`AwaitingVolunteer`, `Assigned`, `Collected`, `Delivered`, `Completed`, `Cancelled`)
- Timestamps: `assignedAt`, `collectedAt`, `deliveredAt`, `completedAt`, `cancelledAt`
- Indexes: `{ donation: 1 }` (unique), `{ status: 1, volunteer: 1 }`, `{ ngo: 1, status: 1 }`.

### `notifications` (`Notification`)
- `recipient` (ObjectId → `User`), `type`, `title`, `message`, `relatedDonation`, `isRead`
- Indexes: `{ recipient: 1, isRead: 1, createdAt: -1 }`.

### `activitylogs` (`ActivityLog`)
- `actor` (ObjectId → `User`), `actorRole`, `action`, `entityType`, `entityId`, `metadata`
- Indexes: `{ createdAt: -1 }`, `{ entityType: 1, entityId: 1 }`.
