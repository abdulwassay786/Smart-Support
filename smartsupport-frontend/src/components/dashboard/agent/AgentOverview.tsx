import React, { useState, useEffect } from 'react';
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
  Button,
  FormControl,
  Select,
  MenuItem,
  SelectChangeEvent,
} from '@mui/material';
import {
  Chat as ChatIcon,
  Person as PersonIcon,
  Assignment as AssignmentIcon,
  Circle as CircleIcon,
  Workspaces as WorkspacesIcon,
  Timeline as TimelineIcon,
  Star as StarIcon
} from '@mui/icons-material';
import { useAuth } from '../../../contexts/AuthContext';
import { useCustomTheme } from '../../../contexts/ThemeContext';
import { Conversation, AgentStatus, ApiResponse } from '../../../types';
import { conversationService, agentService } from '../../../services/api';
import PageHeader from '../../common/PageHeader';

const AgentOverview: React.FC = () => {
  const { user } = useAuth();
  const { colors } = useCustomTheme();
  const [agentStatus, setAgentStatus] = useState<AgentStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    activeConversations: 0,
    totalToday: 0,
    avgResponseTime: '0 min',
    customerSatisfaction: 'N/A',
    resolutionRate: '0%',
    totalResolved: 0,
    averageRating: 'N/A'
  });

  const statusOptions = [
    { value: 'online', label: 'Online', color: '#4caf50' },
    { value: 'away', label: 'Away', color: '#ff9800' },
    { value: 'busy', label: 'Busy', color: '#f44336' },
    { value: 'break', label: 'On Break', color: '#9c27b0' },
    { value: 'offline', label: 'Offline', color: '#757575' }
  ];

  useEffect(() => {
    loadAgentDashboard();
  }, [user]);

  const loadAgentDashboard = async () => {
    if (!user) return;

    try {
      setLoading(true);

      // Load agent status
      const statusResponse: ApiResponse<AgentStatus> = await agentService.getAgentStatus();
      if (statusResponse.status && statusResponse.data) {
        setAgentStatus(statusResponse.data);
      }

      // Load conversations assigned to this agent
      const conversationResponse = await conversationService.getConversations();
      let allConversations: Conversation[] = [];
      
      if ('results' in conversationResponse) {
        // Paginated response
        allConversations = conversationResponse.results;
      } else if (Array.isArray(conversationResponse)) {
        // Direct array response
        allConversations = conversationResponse;
      }
        
      // Filter conversations assigned to this agent (both active and ended for stats)
      const agentConversations = allConversations.filter(
        (conv: Conversation) => conv.agent_id === user.id
      );
      
      // Filter only active conversations for the active count
      const activeAgentConversations = agentConversations.filter(
        (conv: Conversation) => conv.is_active
      );
      
      // Calculate actual agent performance from conversation data
      const totalConversations = agentConversations.length;
      const resolvedConversations = agentConversations.filter(conv => !conv.is_active && conv.ended_at).length;
      const resolutionRate = totalConversations > 0 ? (resolvedConversations / totalConversations * 100).toFixed(0) : '0';
      
      // Calculate average response time from messages if available
      let totalResponseTime = 0;
      let responseCount = 0;
      
      agentConversations.forEach(conv => {
        if (conv.conversation_messages && conv.conversation_messages.length > 1) {
          for (let i = 0; i < conv.conversation_messages.length - 1; i++) {
            const msg = conv.conversation_messages[i];
            const nextMsg = conv.conversation_messages[i + 1];
            
            if (msg && nextMsg && msg.sender_type === 'visitor' && nextMsg.sender_type === 'agent') {
              const responseTime = new Date(nextMsg.sent_at).getTime() - new Date(msg.sent_at).getTime();
              totalResponseTime += responseTime;
              responseCount++;
            }
          }
        }
      });
      
      const avgResponseTime = responseCount > 0 ? 
        (totalResponseTime / responseCount / 1000 / 60).toFixed(1) + ' min' : 
        '0 min';
      
      // Calculate average rating from conversation ratings
      let totalRating = 0;
      let ratingCount = 0;
      
      agentConversations.forEach(conv => {
        if (conv.rating && typeof conv.rating === 'number') {
          totalRating += conv.rating;
          ratingCount++;
        }
      });
      
      const averageRating = ratingCount > 0 ? 
        (totalRating / ratingCount).toFixed(1) : 
        'N/A';
      
      setStats(prev => ({
        ...prev,
        activeConversations: activeAgentConversations.length,
        totalToday: totalConversations,
        totalResolved: resolvedConversations,
        resolutionRate: resolutionRate + '%',
        avgResponseTime,
        averageRating,
        customerSatisfaction: 'N/A' // Would need rating system
      }));

    } catch (error) {
      console.error('Error loading agent dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshConversations = async () => {
    if (!user) return;

    try {
      setRefreshing(true);
      const conversationResponse = await conversationService.getConversations();
      let allConversations: Conversation[] = [];
      
      if ('results' in conversationResponse) {
        // Paginated response
        allConversations = conversationResponse.results;
      } else if (Array.isArray(conversationResponse)) {
        // Direct array response
        allConversations = conversationResponse;
      }
      
      const agentConversations = allConversations.filter(
        (conv: Conversation) => conv.agent_id === user.id && conv.is_active
      );
      
      // Update active conversations count
      setStats(prev => ({
        ...prev,
        activeConversations: agentConversations.length
      }));
    } catch (error) {
      console.error('Error refreshing conversations:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleStatusChange = async (event: SelectChangeEvent) => {
    const newStatus = event.target.value as AgentStatus['agent_status']['status'];
    
    // Update UI immediately for better UX
    if (agentStatus) {
      setAgentStatus({
        ...agentStatus,
        agent_status: {
          ...agentStatus.agent_status,
          status: newStatus,
          last_status_change: new Date().toISOString()
        }
      });
    }
    
    try {
      // Send the simple format expected by the API
      const statusPayload = {
        status: newStatus,
        status_message: agentStatus?.agent_status?.status_message || ''
      };
      
      const updateResponse: ApiResponse<AgentStatus> = await agentService.updateAgentStatus(statusPayload);
      
      if (updateResponse.status && updateResponse.data) {
        // Update with server response to ensure consistency
        setAgentStatus(updateResponse.data);
      }
    } catch (error) {
      console.error('Error updating status:', error);
      // Revert to original status if update fails
      if (agentStatus) {
        setAgentStatus(agentStatus);
      }
    }
  };

  const getStatusColor = (status?: string) => {
    const statusOption = statusOptions.find(opt => opt.value === status);
    return statusOption ? statusOption.color : '#757575';
  };

  const StatCard: React.FC<{ label: string; value: string | number; icon: React.ReactNode; gradient: string }> = ({
    label, value, icon, gradient
  }) => (
    <Card
      sx={{
        background: gradient,
        color: 'white',
        borderRadius: 3,
        boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
        transition: 'all 0.3s ease',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow: '0 12px 32px rgba(0,0,0,0.18)'
        },
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          top: -10,
          right: -10,
          opacity: 0.15,
          fontSize: '3rem'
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
                fontSize: '0.75rem',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: 1.2,
                mb: 1
              }}
            >
              {label}
            </Typography>
            <Typography 
              variant="h4" 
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
              p: 1.5,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Box sx={{ fontSize: '1.5rem', color: 'white' }}>
              {icon}
            </Box>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <Typography>Loading agent dashboard...</Typography>
      </Box>
    );
  }

  return (
    <>
      <PageHeader
        title="Agent Dashboard"
        subtitle={`Welcome back, ${user?.full_name || user?.username}! Manage your conversations and track performance.`}
        onRefresh={refreshConversations}
        refreshing={refreshing}
        {...(stats.activeConversations > 0 && {
          badge: {
            label: `${stats.activeConversations} Active`,
            color: 'success'
          }
        })}
        actions={
          <Box 
            display="flex" 
            alignItems="center" 
            gap={2}
          >
            <FormControl size="small">
              <Select
                value={agentStatus?.agent_status?.status || 'offline'}
                onChange={handleStatusChange}
                variant="outlined"
                displayEmpty
                renderValue={(selected) => {
                  const currentStatus = statusOptions.find(opt => opt.value === selected);
                  return (
                    <Box 
                      display="flex" 
                      alignItems="center" 
                      gap={1.5}
                      // sx={{
                      //   py: 0.5,
                      //   px: 1
                      // }}
                    >
                      <Box
                        sx={{
                          width: 10,
                          height: 10,
                          borderRadius: '50%',
                          backgroundColor: currentStatus?.color || '#757575',
                          boxShadow: `0 0 8px ${currentStatus?.color || '#757575'}40`,
                          animation: selected === 'online' ? 'pulse 2s infinite' : 'none',
                          '@keyframes pulse': {
                            '0%': {
                              boxShadow: `0 0 8px ${currentStatus?.color || '#757575'}40`
                            },
                            '50%': {
                              boxShadow: `0 0 16px ${currentStatus?.color || '#757575'}80`
                            },
                            '100%': {
                              boxShadow: `0 0 8px ${currentStatus?.color || '#757575'}40`
                            }
                          }
                        }}
                      />
                      <Typography 
                        sx={{ 
                          color: 'white',
                          fontWeight: 500,
                          fontSize: '0.875rem',
                          textTransform: 'capitalize'
                        }}
                      >
                        {currentStatus?.label || 'Offline'}
                      </Typography>
                    </Box>
                  );
                }}
                sx={{
                  minWidth: 140,
                  backgroundColor: '#1e293b', // Dark slate background
                  borderRadius: 3,
                  border: '2px solid #334155',
                  transition: 'all 0.3s ease',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                  '&:hover': {
                    backgroundColor: '#334155',
                    borderColor: '#475569',
                    transform: 'translateY(-1px)',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.25)'
                  },
                  '& .MuiOutlinedInput-notchedOutline': {
                    border: 'none'
                  },
                  '& .MuiSelect-select': {
                    padding: '10px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    color: 'white'
                  },
                  '& .MuiSvgIcon-root': {
                    color: 'white',
                    right: 12
                  }
                }}
                MenuProps={{
                  PaperProps: {
                    sx: {
                      backgroundColor: colors.surface,
                      backdropFilter: 'blur(20px)',
                      border: `1px solid ${colors.primary}20`,
                      borderRadius: 2,
                      boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
                      mt: 1,
                      '& .MuiMenuItem-root': {
                        borderRadius: 1,
                        mx: 1,
                        my: 0.5
                      }
                    }
                  },
                  anchorOrigin: {
                    vertical: 'bottom',
                    horizontal: 'left'
                  },
                  transformOrigin: {
                    vertical: 'top',
                    horizontal: 'left'
                  }
                }}
              >
                {statusOptions.map((option) => (
                  <MenuItem 
                    key={option.value} 
                    value={option.value}
                    sx={{
                      color: colors.text.primary,
                      py: 1,
                      px: 2,
                      '&:hover': {
                        backgroundColor: `${option.color}15`,
                        color: option.color
                      },
                      '&.Mui-selected': {
                        backgroundColor: `${option.color}20`,
                        color: option.color,
                        fontWeight: 600,
                        '&:hover': {
                          backgroundColor: `${option.color}25`
                        }
                      }
                    }}
                  >
                    <Box display="flex" alignItems="center" gap={2} width="100%">
                      <Box
                        sx={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          backgroundColor: option.color,
                          flexShrink: 0
                        }}
                      />
                      <Typography 
                        sx={{ 
                          color: 'inherit',
                          fontWeight: 'inherit',
                          flexGrow: 1
                        }}
                      >
                        {option.label}
                      </Typography>
                      {agentStatus?.agent_status?.status === option.value && (
                        <Box
                          sx={{
                            width: 16,
                            height: 16,
                            borderRadius: '50%',
                            backgroundColor: option.color,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <Box
                            sx={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              backgroundColor: 'white'
                            }}
                          />
                        </Box>
                      )}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        }
      />
      <Box>

      {/* Today's Stats */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            label="Conversations Today"
            value={stats.totalToday}
            icon={<ChatIcon />}
            gradient="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            label="Active Conversations"
            value={stats.activeConversations}
            icon={<WorkspacesIcon />}
            gradient="linear-gradient(135deg, #f093fb 0%, #f5576c 100%)"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            label="Avg Response Time"
            value={stats.avgResponseTime}
            icon={<TimelineIcon />}
            gradient="linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            label="Average Rating"
            value={stats.averageRating === 'N/A' ? 'N/A' : `${stats.averageRating}★`}
            icon={<StarIcon />}
            gradient="linear-gradient(135deg, #ffd700 0%, #ffb300 100%)"
          />
        </Grid>
      </Grid>

      {/* Agent Info and Quick Actions */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Paper 
            sx={{ 
              p: 3, 
              mb: 3,
              borderRadius: 3,
              boxShadow: '0 8px 32px rgba(0,0,0,0.08)',
              border: '1px solid rgba(0,0,0,0.05)',
              background: 'linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(255,255,255,1) 100%)'
            }}
          >
            <Box display="flex" alignItems="center" mb={2}>
              <PersonIcon sx={{ mr: 1, color: '#1976d2' }} />
              <Typography 
                variant="h6" 
                sx={{
                  fontWeight: 600,
                  color: '#1a1a1a'
                }}
              >
                Agent Information
              </Typography>
            </Box>
            <List dense>
              <ListItem>
                <ListItemText
                  primary="Current Status"
                  secondary={
                    <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <CircleIcon 
                        sx={{ 
                          color: getStatusColor(agentStatus?.agent_status?.status), 
                          fontSize: 14 
                        }} 
                      />
                      {statusOptions.find(opt => opt.value === agentStatus?.agent_status?.status)?.label || 'Offline'}
                    </span>
                  }
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Max Concurrent Chats"
                  secondary={agentStatus?.agent_status?.max_concurrent_chats || 'Not set'}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Current Load"
                  secondary={`${agentStatus?.agent_status?.current_chat_count || 0}/${agentStatus?.agent_status?.max_concurrent_chats || 0} chats`}
                />
              </ListItem>
            </List>
          </Paper>
        </Grid>
        <Grid item xs={12} md={6}>
          <Paper 
            sx={{ 
              p: 3,
              borderRadius: 3,
              boxShadow: '0 8px 32px rgba(0,0,0,0.08)',
              border: '1px solid rgba(0,0,0,0.05)',
              background: 'linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(255,255,255,1) 100%)'
            }}
          >
            <Box display="flex" alignItems="center" mb={2}>
              <AssignmentIcon sx={{ mr: 1, color: '#2e7d32' }} />
              <Typography 
                variant="h6" 
                sx={{
                  fontWeight: 600,
                  color: '#1a1a1a'
                }}
              >
                Quick Actions
              </Typography>
            </Box>
            <Box display="flex" flexDirection="column" gap={2}>
              <Button
                variant="contained"
                href="/dashboard/profile"
                sx={{
                  borderRadius: 2,
                  textTransform: 'none',
                  fontWeight: 600,
                  background: 'linear-gradient(45deg, #667eea, #764ba2)',
                  '&:hover': {
                    background: 'linear-gradient(45deg, #5a67d8, #6b46a3)'
                  }
                }}
              >
                Update Profile
              </Button>
              <Button
                variant="outlined"
                href="/dashboard/agent"
                sx={{
                  borderRadius: 2,
                  textTransform: 'none',
                  fontWeight: 600,
                  borderColor: '#1976d2',
                  color: '#1976d2',
                  '&:hover': {
                    borderColor: '#1565c0',
                    backgroundColor: 'rgba(25, 118, 210, 0.04)'
                  }
                }}
              >
                View Chats
              </Button>
            </Box>
          </Paper>
        </Grid>
      </Grid>
      </Box>
    </>
  );
};

export default AgentOverview;
