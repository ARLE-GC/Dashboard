import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Login from './components/Login'
import Register from './components/Register'
import Dashboard from './components/Dashboard'
import AdminPanel from './components/AdminPanel'
import ProtectedRoute from './components/ProtectedRoute'
import Password from './components/Password'
import Pass from './components/Pass'

function App() {

  const AdminRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) return <div className="loading-spinner"></div>;

  return user?.role === 'admin' ? children : <Navigate to="/dashboard" replace />;
};

  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-deepseek-light bg-gradient-to-br from-green-500 to-gray-900">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<Register />} />
            <Route path="/Password" element={<Password/>} />
             <Route path="/pass/:token" element={<Pass />} />
             
            <Route path="/dashboard" element={<ProtectedRoute> <Dashboard /></ProtectedRoute>} />
            <Route path="/adminpanel" element={<ProtectedRoute><AdminRoute><AdminPanel /></AdminRoute></ProtectedRoute>} />
            {/* <Route path="*" element={<Navigate to="/dashboard" replace />} /> */}

          </Routes>
        </div>
      </Router>
    </AuthProvider>
  )
}

export default App