# Repository Exploration Guide (For Code0 Evaluation)

FoodLoop was intentionally structured with clear separation of concerns and realistic full-stack workflows to serve as a representative target codebase for evaluating the **Code0 VS Code Extension**.

## Recommended Exploration Entry Points
1. **Backend Bootstrap**: [server.js](file:///c:/Users/kilar/Desktop/Foodloop/server/src/server.js) and [app.js](file:///c:/Users/kilar/Desktop/Foodloop/server/src/app.js)
2. **Frontend Routing & Auth Context**: [App.jsx](file:///c:/Users/kilar/Desktop/Foodloop/client/src/App.jsx) and [AuthContext.jsx](file:///c:/Users/kilar/Desktop/Foodloop/client/src/context/AuthContext.jsx)
3. **End-to-End Feature Trace (Donation Creation)**:
   - UI Form: [DonationFormPage.jsx](file:///c:/Users/kilar/Desktop/Foodloop/client/src/pages/DonationFormPage.jsx)
   - API Client: [api.js](file:///c:/Users/kilar/Desktop/Foodloop/client/src/services/api.js)
   - Route & Auth/Validation Middleware: [donationRoutes.js](file:///c:/Users/kilar/Desktop/Foodloop/server/src/routes/donationRoutes.js), [authMiddleware.js](file:///c:/Users/kilar/Desktop/Foodloop/server/src/middleware/authMiddleware.js), [donationValidators.js](file:///c:/Users/kilar/Desktop/Foodloop/server/src/validators/donationValidators.js)
   - Controller & Service: [donationController.js](file:///c:/Users/kilar/Desktop/Foodloop/server/src/controllers/donationController.js), [donationService.js](file:///c:/Users/kilar/Desktop/Foodloop/server/src/services/donationService.js)
   - Model: [Donation.js](file:///c:/Users/kilar/Desktop/Foodloop/server/src/models/Donation.js)
4. **Concurrency & State Machine Logic (Change Impact Analysis)**:
   - [requestService.js](file:///c:/Users/kilar/Desktop/Foodloop/server/src/services/requestService.js) (atomic reservation)
   - [deliveryService.js](file:///c:/Users/kilar/Desktop/Foodloop/server/src/services/deliveryService.js) (volunteer assignment & transitions)
   - [expiryService.js](file:///c:/Users/kilar/Desktop/Foodloop/server/src/services/expiryService.js) (deadline expiration)
   - [donationStateMachine.js](file:///c:/Users/kilar/Desktop/Foodloop/server/src/utils/donationStateMachine.js)
5. **Automated Test Suites**:
   - Backend: `server/tests/auth.test.js`, `server/tests/donationsAndWorkflow.test.js`
   - Frontend: `client/src/tests/App.test.jsx`
