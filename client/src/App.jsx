import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { MainLayout } from './layouts/MainLayout.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';

import { LandingPage } from './pages/LandingPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { DonationsListPage } from './pages/DonationsListPage.jsx';
import { DonationFormPage } from './pages/DonationFormPage.jsx';
import { DonationDetailsPage } from './pages/DonationDetailsPage.jsx';
import { MyDonationsPage } from './pages/MyDonationsPage.jsx';
import { RequestsPage } from './pages/RequestsPage.jsx';
import { PickupsPage } from './pages/PickupsPage.jsx';
import { NotificationsPage } from './pages/NotificationsPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { AnalyticsPage } from './pages/AnalyticsPage.jsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.jsx';
import { AccessDeniedPage } from './pages/AccessDeniedPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/donations" element={<DonationsListPage />} />
            <Route path="/donations/:id" element={<DonationDetailsPage />} />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/donations/new"
              element={
                <ProtectedRoute allowedRoles={['donor', 'admin']}>
                  <DonationFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/donations/:id/edit"
              element={
                <ProtectedRoute allowedRoles={['donor', 'admin']}>
                  <DonationFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-donations"
              element={
                <ProtectedRoute allowedRoles={['donor', 'admin']}>
                  <MyDonationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/requests"
              element={
                <ProtectedRoute allowedRoles={['donor', 'ngo', 'admin']}>
                  <RequestsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pickups"
              element={
                <ProtectedRoute allowedRoles={['volunteer', 'ngo', 'donor', 'admin']}>
                  <PickupsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/analytics"
              element={
                <ProtectedRoute>
                  <AnalyticsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />

            <Route path="/access-denied" element={<AccessDeniedPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
