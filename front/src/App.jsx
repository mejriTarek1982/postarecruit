import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { LanguageProvider } from './contexts/LanguageContext';
import Navigation from './components/Navigation';
import ProtectedRoute, {
  CandidateRoute,
  RecruiterRoute,
  AdminRoute,
  GuestRoute
} from './components/ProtectedRoute';

// Pages communes
import HomePage from './pages/common/HomePage';
import JobsPage from './pages/common/JobsPage';
import JobDetailsPage from './pages/common/JobDetailsPage';
import ConvocationPrintPage from './pages/common/ConvocationPrintPage';
import ApplicationConvocationPrintPage from './pages/common/ApplicationConvocationPrintPage';
import ApplicationPage from './pages/candidate/ApplicationPage';

// Pages d'authentification
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';

// Pages candidat
import CandidateDashboard from './pages/candidate/CandidateDashboard';
import ApplicationsPage from './pages/candidate/ApplicationsPage';
import ProfilePage from './pages/candidate/ProfilePage';
import ConvocationsPage from './pages/candidate/ConvocationsPage';

// Pages recruteur
import RecruiterDashboard from './pages/recruiter/RecruiterDashboard';
import JobsManagementPage from './pages/recruiter/JobsManagementPage';
import ApplicationsManagementPage from './pages/recruiter/ApplicationsManagementPage';
import JobCreationPage from './pages/recruiter/JobCreationPage';
import JobEditPage from './pages/recruiter/JobEditPage';
import RecruiterProfilePage from './pages/recruiter/RecruiterProfilePage';
import CandidateProfileViewPage from './pages/recruiter/CandidateProfileViewPage';
import SendConvocationsPage from './pages/recruiter/SendConvocationsPage';

// Pages admin
import AdminDashboard from './pages/admin/AdminDashboard';
import UsersManagementPage from './pages/admin/UsersManagementPage';
import JobsModerationPage from './pages/admin/JobsModerationPage';
import StatsPage from './pages/admin/StatsPage';
import AdminConvocationsPage from './pages/admin/AdminConvocationsPage';

import './App.css';

import { Toaster } from '@/components/ui/sonner';

function App() {
  return (
    <LanguageProvider>
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-gray-50">
          <Navigation />
          <main>
            <Routes>
              {/* Routes publiques */}
              <Route path="/" element={<HomePage />} />
              <Route path="/jobs" element={<JobsPage />} />
              <Route path="/jobs/:id" element={<JobDetailsPage />} />

              {/* Route PUBLIQUE : impression d'une convocation individuelle */}
              <Route path="/convocation/print/:token" element={<ConvocationPrintPage />} />

              {/* Route Candidature (Protégée Candidat) */}
              <Route
                path="/jobs/:id/apply"
                element={
                  <CandidateRoute>
                    <ApplicationPage />
                  </CandidateRoute>
                }
              />

              {/* Routes d'authentification (seulement pour les utilisateurs non connectés) */}
              <Route
                path="/login"
                element={
                  <GuestRoute>
                    <LoginPage />
                  </GuestRoute>
                }
              />
              <Route
                path="/register"
                element={
                  <GuestRoute>
                    <RegisterPage />
                  </GuestRoute>
                }
              />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

              {/* Routes candidat */}
              <Route
                path="/candidate/dashboard"
                element={
                  <CandidateRoute>
                    <CandidateDashboard />
                  </CandidateRoute>
                }
              />
              <Route
                path="/candidate/applications"
                element={
                  <CandidateRoute>
                    <ApplicationsPage />
                  </CandidateRoute>
                }
              />
              <Route
                path="/candidate/profile"
                element={
                  <CandidateRoute>
                    <ProfilePage />
                  </CandidateRoute>
                }
              />
              <Route
                path="/candidate/convocations"
                element={
                  <CandidateRoute>
                    <ConvocationsPage />
                  </CandidateRoute>
                }
              />
              <Route
                path="/convocation/application-print/:id"
                element={
                  <CandidateRoute>
                    <ApplicationConvocationPrintPage />
                  </CandidateRoute>
                }
              />

              {/* Routes recruteur */}
              <Route
                path="/recruiter/dashboard"
                element={
                  <RecruiterRoute>
                    <RecruiterDashboard />
                  </RecruiterRoute>
                }
              />
              <Route
                path="/recruiter/jobs"
                element={
                  <RecruiterRoute>
                    <JobsManagementPage />
                  </RecruiterRoute>
                }
              />
              <Route
                path="/recruiter/applications"
                element={
                  <RecruiterRoute>
                    <ApplicationsManagementPage />
                  </RecruiterRoute>
                }
              />
              <Route
                path="/recruiter/profile"
                element={
                  <RecruiterRoute>
                    <RecruiterProfilePage />
                  </RecruiterRoute>
                }
              />
              <Route
                path="/recruiter/jobs/new"
                element={
                  <RecruiterRoute>
                    <JobCreationPage />
                  </RecruiterRoute>
                }
              />
              <Route
                path="/recruiter/jobs/edit/:id"
                element={
                  <RecruiterRoute>
                    <JobEditPage />
                  </RecruiterRoute>
                }
              />
              <Route
                path="/recruiter/candidate/:applicationId"
                element={
                  <RecruiterRoute>
                    <CandidateProfileViewPage />
                  </RecruiterRoute>
                }
              />
              <Route
                path="/recruiter/send-convocations"
                element={
                  <RecruiterRoute>
                    <SendConvocationsPage />
                  </RecruiterRoute>
                }
              />

              {/* Routes admin */}
              <Route
                path="/admin/dashboard"
                element={
                  <AdminRoute>
                    <AdminDashboard />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <AdminRoute>
                    <UsersManagementPage />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/jobs"
                element={
                  <AdminRoute>
                    <JobsModerationPage />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/stats"
                element={
                  <AdminRoute>
                    <StatsPage />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/convocations"
                element={
                  <AdminRoute>
                    <AdminConvocationsPage />
                  </AdminRoute>
                }
              />

              {/* Route 404 */}
              <Route
                path="*"
                element={
                  <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                    <div className="text-center">
                      <h1 className="text-6xl font-bold text-gray-900 mb-4">404</h1>
                      <h2 className="text-2xl font-semibold text-gray-700 mb-4">
                        Page non trouvée
                      </h2>
                      <p className="text-gray-600 mb-8">
                        La page que vous recherchez n'existe pas.
                      </p>
                      <a
                        href="/"
                        className="inline-flex items-center px-4 py-2 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
                      >
                        Retour à l'accueil
                      </a>
                    </div>
                  </div>
                }
              />
            </Routes>
          </main>

          <footer className="text-center text-sm text-gray-500 py-4 border-t bg-white">
            © 2026 PostaRecruit — Réalisé par Mejri Tarek
          </footer>

          <Toaster />
        </div>
      </Router>
    </AuthProvider>
    </LanguageProvider>
  );
}

export default App;

