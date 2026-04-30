import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'

import Navbar from './components/Navbar'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import EventDetailPage from './pages/EventDetailPage'
import OrganiserDashboard from './pages/OrganiserDashboard'
import CreateEventPage from './pages/CreateEventPage'
import EditEventPage from './pages/EditEventPage'
import AdminDashboard from './pages/AdminDashboard'
import PricingEnginePage from './pages/PricingEnginePage'
import MyTicketsPage from './pages/MyTicketsPage'
import EditProfilePage from './pages/EditProfilePage'
import ExternalEventDetailPage from './pages/ExternalEventDetailPage'
import PaymentSuccessPage from './pages/PaymentSuccessPage'

function PrivateRoute({ children, role }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="loading">Loading...</div>
  if (!user) return <Navigate to="/login" />
  if (role && user.role !== role && user.role !== 'admin') return <Navigate to="/" />
  return children
}

function AppRoutes() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/events/:id" element={<EventDetailPage />} />
        <Route path="/external-event" element={<ExternalEventDetailPage />} />
        <Route path="/payment-success" element={<PrivateRoute><PaymentSuccessPage /></PrivateRoute>} />

        <Route path="/my-tickets" element={<PrivateRoute><MyTicketsPage /></PrivateRoute>} />
        <Route path="/profile/edit" element={<PrivateRoute><EditProfilePage /></PrivateRoute>} />

        <Route path="/organiser/dashboard" element={<PrivateRoute role="organiser"><OrganiserDashboard /></PrivateRoute>} />
        <Route path="/organiser/create" element={<PrivateRoute role="organiser"><CreateEventPage /></PrivateRoute>} />
        <Route path="/organiser/edit/:id" element={<PrivateRoute role="organiser"><EditEventPage /></PrivateRoute>} />

        <Route path="/admin/dashboard" element={<PrivateRoute role="admin"><AdminDashboard /></PrivateRoute>} />
        <Route path="/admin/pricing" element={<PrivateRoute role="admin"><PricingEnginePage /></PrivateRoute>} />

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
