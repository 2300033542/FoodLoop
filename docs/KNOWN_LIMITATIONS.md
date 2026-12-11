# Known Limitations & Scope Boundaries

1. **Food Safety Verification**: FoodLoop records donor-declared preparation times, storage types, allergens, and collection deadlines, but does not perform physical food safety inspections, laboratory testing, or regulatory certification.
2. **Image Hosting**: Food listings support optional external `http://`/`https://` image URLs rather than binary file uploads/cloud object storage to avoid paid third-party storage services.
3. **Geolocation & Routing**: Optional pickup map display uses donor-supplied latitude/longitude coordinates rendered with Leaflet and OpenStreetMap tiles; automated address geocoding and turn-by-turn routing are out of scope for the MVP.
4. **Partial Quantity Splitting**: Approving one NGO request reserves the full donation listing for that NGO (`Available` → `Reserved`) to keep pickup coordination atomic and prevent split-pickup conflicts.
5. **Email / SMS Delivery**: Notifications are delivered in-app (stored in MongoDB and pushed via Socket.IO when connected) rather than via paid SMTP/SMS gateways.
6. **Dark Mode**: Intentionally deferred in favor of completing and testing all core workflows in the accessible light theme (`#F8FAF5` / `#15803D`).
