import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import {
  Box,
  Paper,
  Typography,
  Grid,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Button,
  Chip,
  IconButton,
  Avatar,
  Tabs,
  Tab
} from '@mui/material';
import {
  Business as BusinessIcon,
  People as PeopleIcon,
  Chat as ChatIcon,
  TrendingUp as TrendingUpIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Settings as SettingsIcon,
  Analytics as AnalyticsIcon,
  Speed as SpeedIcon,
  Star as StarIcon
} from '@mui/icons-material';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Business, User, ApiResponse, Conversation, AgentStatus } from '../../types';
import { businessService, userService, analyticsService, agentService, conversationService } from '../../services/api';
import BusinessManagement from './admin/BusinessManagement';
import SystemOverview from './admin/SystemOverview';
import UserManagement from './admin/UserManagement';
import SystemAnalytics from './admin/SystemAnalytics';
import PageHeader from '../common/PageHeader';

const AdminDashboard: React.FC = () => {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [agentStatuses, setAgentStatuses] = useState<AgentStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentTab, setCurrentTab] = useState(0);
  const [stats, setStats] = useState({
    totalBusinesses: 0,
    totalUsers: 0,
    activeConversations: 0,
    totalConversations: 0,
    monthlyGrowth: 0
  });
  const [conversationTrends, setConversationTrends] = useState<any[]>([]);
  const [recentActivities, setRecentActivities] = useState<any[]>([]);


  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load businesses
      const businessResponse: ApiResponse<Business[]> = await businessService.getBusinesses();
      if (businessResponse.status && businessResponse.data) {
        setBusinesses(businessResponse.data);
      }

      // Load users
      const userResponse: ApiResponse<User[]> = await userService.getUsers();
      if (userResponse.status && userResponse.data) {
        setUsers(userResponse.data);
      }

      // Load dashboard stats from analytics service
      const statsResponse = await analyticsService.getDashboardStats();
      if (statsResponse.status && statsResponse.data) {
        setStats(statsResponse.data);
      }

      // Load conversation trends
      const trendsResponse = await analyticsService.getConversationTrends('7d');
      if (trendsResponse.status && trendsResponse.data) {
        setConversationTrends(trendsResponse.data);
      }

      // Load conversations and agent statuses for analytics
      const conversationsResponse = await conversationService.getConversations();
      if (conversationsResponse && conversationsResponse.results) {
        setConversations(conversationsResponse.results);
      }
      
      const agentsResponse = await agentService.getAgentStatuses();
      if (agentsResponse && agentsResponse.results) {
        setAgentStatuses(agentsResponse.results);
      }
      
      // Load recent activities
      const activitiesResponse = await analyticsService.getRecentActivity(5);
      if (activitiesResponse.status && activitiesResponse.data) {
        setRecentActivities(activitiesResponse.data);
      }
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; gradient: string }> = ({
    title, value, icon, gradient
  }) => (
    <Card 
      sx={{ 
        background: gradient,
        color: 'white',
        borderRadius: 3,
        boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
        transition: 'all 0.3s ease',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: '0 16px 48px rgba(0,0,0,0.2)'
        },
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          top: -20,
          right: -20,
          opacity: 0.1,
          fontSize: '5rem'
        }}
      >
        {icon}
      </Box>
      <CardContent sx={{ position: 'relative', zIndex: 1 }}>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box>
            <Typography 
              sx={{ 
                color: 'rgba(255,255,255,0.9)', 
                fontSize: '0.875rem',
                fontWeight: 500,
                textTransform: 'uppercase',
                letterSpacing: 1
              }} 
              gutterBottom
            >
              {title}
            </Typography>
            <Typography 
              variant="h3" 
              component="div" 
              sx={{ 
                fontWeight: 700,
                color: 'white'
              }}
            >
              {value}
            </Typography>
          </Box>
          <Box 
            sx={{
              backgroundColor: 'rgba(255,255,255,0.2)',
              borderRadius: '50%',
              p: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Box sx={{ fontSize: '2rem', color: 'white' }}>
              {icon}
            </Box>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );


  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'business': return <BusinessIcon />;
      case 'user': return <PeopleIcon />;
      case 'chat': return <ChatIcon />;
      default: return <SettingsIcon />;
    }
  };

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setCurrentTab(newValue);
  };

  interface TabPanelProps {
    children?: React.ReactNode;
    index: number;
    value: number;
  }

  const TabPanel: React.FC<TabPanelProps> = ({ children, value, index }) => {
    return (
      <div hidden={value !== index}>
        {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
      </div>
    );
  };

  const Overview = () => (
    <>
      <PageHeader
        title="Admin Dashboard"
        subtitle="Monitor and manage all businesses, users, and system performance across the SmartSupport platform"
        onRefresh={loadDashboardData}
        refreshing={loading}
        badge={{
          label: `${stats.totalBusinesses} Businesses`,
          color: 'primary'
        }}
      />
      <Box>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Businesses"
            value={stats.totalBusinesses}
            icon={<BusinessIcon />}
            gradient="linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Users"
            value={stats.totalUsers}
            icon={<PeopleIcon />}
            gradient="linear-gradient(135deg, #2e7d32 0%, #66bb6a 100%)"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Active Conversations"
            value={stats.activeConversations}
            icon={<ChatIcon />}
            gradient="linear-gradient(135deg, #ed6c02 0%, #ff9800 100%)"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Conversations"
            value={stats.totalConversations}
            icon={<TrendingUpIcon />}
            gradient="linear-gradient(135deg, #9c27b0 0%, #e91e63 100%)"
          />
        </Grid>
      </Grid>

      {/* Charts */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={8}>
          <Paper 
            sx={{ 
              p: 3,
              borderRadius: 3,
              boxShadow: '0 8px 32px rgba(0,0,0,0.08)',
              border: '1px solid rgba(0,0,0,0.05)'
            }}
          >
            <Box display="flex" alignItems="center" mb={2}>
              <AnalyticsIcon sx={{ mr: 1, color: '#1976d2' }} />
              <Typography 
                variant="h5" 
                sx={{ 
                  fontWeight: 600,
                  color: '#1a1a1a'
                }}
              >
                Conversation Trends (Last 7 Days)
              </Typography>
            </Box>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={conversationTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#1976d2" name="Total Conversations" />
                <Bar dataKey="active" fill="#4caf50" name="Active" />
                <Bar dataKey="resolved" fill="#2e7d32" name="Resolved" />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper 
            sx={{ 
              p: 3,
              borderRadius: 3,
              boxShadow: '0 8px 32px rgba(0,0,0,0.08)',
              border: '1px solid rgba(0,0,0,0.05)'
            }}
          >
            <Box display="flex" alignItems="center" mb={2}>
              <SpeedIcon sx={{ mr: 1, color: '#2e7d32' }} />
              <Typography 
                variant="h6" 
                sx={{ 
                  fontWeight: 600,
                  color: '#1a1a1a'
                }}
              >
                System Statistics
              </Typography>
            </Box>
            <List>
              <ListItem>
                <ListItemText
                  primary="Total Businesses"
                  secondary={stats.totalBusinesses}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Total Users"
                  secondary={stats.totalUsers}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Active Conversations"
                  secondary={stats.activeConversations}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Total Conversations"
                  secondary={stats.totalConversations}
                />
              </ListItem>
            </List>
          </Paper>
        </Grid>
      </Grid>

      {/* Recent Activity & Top Businesses */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Paper 
            sx={{ 
              p: 3,
              borderRadius: 3,
              boxShadow: '0 8px 32px rgba(0,0,0,0.08)',
              border: '1px solid rgba(0,0,0,0.05)'
            }}
          >
            <Box display="flex" alignItems="center" mb={2}>
              <SettingsIcon sx={{ mr: 1, color: '#ed6c02' }} />
              <Typography 
                variant="h6" 
                sx={{ 
                  fontWeight: 600,
                  color: '#1a1a1a'
                }}
              >
                Recent Activity
              </Typography>
            </Box>
            <List>
              {recentActivities.map((activity) => (
                <ListItem key={activity.id} divider>
                  <ListItemIcon>
                    {getActivityIcon(activity.type)}
                  </ListItemIcon>
                  <ListItemText
                    primary={activity.text}
                    secondary={activity.time}
                  />
                </ListItem>
              ))}
            </List>
          </Paper>
        </Grid>
        <Grid item xs={12} md={6}>
          <Paper 
            sx={{ 
              p: 3,
              borderRadius: 3,
              boxShadow: '0 8px 32px rgba(0,0,0,0.08)',
              border: '1px solid rgba(0,0,0,0.05)'
            }}
          >
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Box display="flex" alignItems="center">
                <StarIcon sx={{ mr: 1, color: '#9c27b0' }} />
                <Typography 
                  variant="h6"
                  sx={{ 
                    fontWeight: 600,
                    color: '#1a1a1a'
                  }}
                >
                  Top Businesses
                </Typography>
              </Box>
              <Button 
                size="small" 
                startIcon={<AddIcon />}
                variant="contained"
                sx={{
                  borderRadius: 2,
                  textTransform: 'none',
                  fontWeight: 600,
                  background: 'linear-gradient(45deg, #1976d2, #42a5f5)',
                  '&:hover': {
                    background: 'linear-gradient(45deg, #1565c0, #1976d2)'
                  }
                }}
              >
                Add New
              </Button>
            </Box>
            <List>
              {businesses.slice(0, 5).map((business) => (
                <ListItem 
                  key={business.id}
                  divider
                  secondaryAction={
                    <Box>
                      <IconButton size="small">
                        <EditIcon />
                      </IconButton>
                      <IconButton size="small" color="error">
                        <DeleteIcon />
                      </IconButton>
                    </Box>
                  }
                >
                  <ListItemIcon>
                    <Avatar>
                      <BusinessIcon />
                    </Avatar>
                  </ListItemIcon>
                  <ListItemText
                    primary={business.name}
                    secondary={
                      <Box>
                        <Typography variant="caption" display="block">
                          {business.email}
                        </Typography>
                        <Chip 
                          label="Active" 
                          size="small" 
                          color="success" 
                          variant="outlined"
                          sx={{ mt: 0.5 }}
                        />
                      </Box>
                    }
                  />
                </ListItem>
              ))}
            </List>
          </Paper>
        </Grid>
      </Grid>
      
      {/* Management Tabs */}
      <Paper sx={{ mt: 4 }}>
        <Tabs
          value={currentTab}
          onChange={handleTabChange}
          sx={{ borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab label="Business Management" />
          <Tab label="User Management" />
          <Tab label="System Analytics" />
        </Tabs>

        <TabPanel value={currentTab} index={0}>
          <BusinessManagement />
        </TabPanel>

        <TabPanel value={currentTab} index={1}>
          <UserManagement 
            users={users}
            businesses={businesses}
            onUsersChange={setUsers}
            onRefresh={loadDashboardData}
          />
        </TabPanel>

        <TabPanel value={currentTab} index={2}>
          <SystemAnalytics 
            businesses={businesses}
            users={users}
            conversations={conversations}
            agentStatuses={agentStatuses}
          />
        </TabPanel>
      </Paper>
      </Box>
    </>
  );

  return (
    <Routes>
      <Route path="/" element={<Overview />} />
      <Route path="/businesses/*" element={<BusinessManagement />} />
      <Route path="/system/*" element={<SystemOverview />} />
      <Route path="*" element={<Navigate to="/dashboard/admin" replace />} />
    </Routes>
  );
};

export default AdminDashboard;
