import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Box } from '@mui/material';
import { useAuth } from '../../contexts/AuthContext';
import AgentOverview from './agent/AgentOverview';
import AgentProfile from './agent/AgentProfile';
import AgentAnalytics from './agent/AgentAnalytics';
import { AgentChatInterface } from '../chat';

const AgentDashboard: React.FC = () => {
  const { user } = useAuth();

  const AgentChatsView = () => (
    <Box sx={{ height: 'calc(100vh - 140px)' }}>
      <AgentChatInterface
        config={{
          businessName: user?.business_name || 'SmartSupport'
        }}
      />
    </Box>
  );

  const AgentAnalyticsView = () => {
    if (!user) {
      return (
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <div>Loading...</div>
        </Box>
      );
    }
    return <AgentAnalytics agentId={user.id} />;
  };

  return (
    <Routes>
      {/* Default route - redirect to the main chat interface */}
      <Route path="/" element={<AgentChatsView />} />
      
      {/* Specific routes for different pages */}
      <Route path="/overview" element={<AgentOverview />} />
      <Route path="/profile" element={<AgentProfile />} />
      <Route path="/analytics" element={<AgentAnalyticsView />} />
      
      {/* Fallback */}
      <Route path="*" element={<Navigate to="/dashboard/agent" replace />} />
    </Routes>
  );
};

export default AgentDashboard;
