import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Business, ApiResponse } from '../../types';
import { businessService } from '../../services/api';
import BusinessOverview from './business/BusinessOverview';
import AgentManagement from './business/AgentManagement';
import ChatManagement from './business/ChatManagement';
import BusinessSettings from './business/BusinessSettings';

const BusinessDashboard: React.FC = () => {
  const { user } = useAuth();
  const [business, setBusiness] = useState<Business | null>(null);

  useEffect(() => {
    const loadBusiness = async () => {
      if (user?.business) {
        try {
          const businessResponse: ApiResponse<Business> = await businessService.getBusiness(user.business);
          if (businessResponse.status && businessResponse.data) {
            setBusiness(businessResponse.data);
          }
        } catch (error) {
          console.error('Error loading business:', error);
        }
      }
    };

    loadBusiness();
  }, [user?.business]);

  return (
    <Routes>
      {/* Default route - redirect to overview */}
      <Route path="/" element={<BusinessOverview />} />
      
      {/* Specific routes for different pages */}
      <Route path="/overview" element={<BusinessOverview />} />
      <Route path="/agents" element={<AgentManagement businessId={user?.business || ''} />} />
      <Route path="/chats" element={<ChatManagement businessId={user?.business || ''} />} />
      <Route path="/settings" element={<BusinessSettings business={business} />} />
      
      {/* Fallback */}
      <Route path="*" element={<Navigate to="/dashboard/business" replace />} />
    </Routes>
  );
};

export default BusinessDashboard;
