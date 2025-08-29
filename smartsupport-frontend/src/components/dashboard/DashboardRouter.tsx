import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import AdminDashboard from './AdminDashboard';
import BusinessDashboard from './BusinessDashboard';
import AgentDashboard from './AgentDashboard';

const DashboardRouter: React.FC = () => {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Default route based on user role
  const getDefaultRoute = () => {
    switch (user.role) {
      case 'super_admin':
        return '/dashboard/admin';
      case 'business_admin':
        return '/dashboard/business';
      case 'support_agent':
        return '/dashboard/agent';
      default:
        return '/dashboard/admin';
    }
  };

  return (
    <Routes>
      {/* Default redirect based on role */}
      <Route path="/" element={<Navigate to={getDefaultRoute()} replace />} />
      
      {/* Admin Dashboard - Super Admin only */}
      {user.role === 'super_admin' && (
        <Route path="/admin/*" element={<AdminDashboard />} />
      )}
      
      {/* Business Dashboard - Business Admin only */}
      {user.role === 'business_admin' && (
        <Route path="/business/*" element={<BusinessDashboard />} />
      )}
      
      {/* Agent Dashboard - Support Agent only */}
      {user.role === 'support_agent' && (
        <Route path="/agent/*" element={<AgentDashboard />} />
      )}
      
      {/* Fallback */}
      <Route path="*" element={<Navigate to={getDefaultRoute()} replace />} />
    </Routes>
  );
};

export default DashboardRouter;
