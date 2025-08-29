import React, { useState, useEffect, useCallback } from 'react';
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
  Avatar,
  LinearProgress,
} from '@mui/material';
import {
  Chat as ChatIcon,
  PersonAdd as PersonAddIcon,
  Visibility as VisibilityIcon,
  Group as GroupIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { Agent, Conversation, ApiResponse, Business } from '../../../types';
import { agentService, conversationService, businessService } from '../../../services/api';
import PageHeader from '../../common/PageHeader';
import { useCustomTheme } from '../../../contexts/ThemeContext';

const BusinessOverview: React.FC = () => {
  const { user } = useAuth();
  const { colors } = useCustomTheme();
  const navigate = useNavigate();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [business, setBusiness] = useState<Business | null>(null);
  const [stats, setStats] = useState({
    totalAgents: 0,
    activeAgents: 0,
    totalConversations: 0,
    activeConversations: 0
  });

  const loadDashboardData = useCallback(async () => {
    if (!user?.business) return;

    try {
      // Initialize agentData variable
      let agentData: Agent[] = [];

      // Load business details
      if (user.business) {
        const businessResponse: ApiResponse<Business> = await businessService.getBusiness(user.business);
        if (businessResponse.status && businessResponse.data) {
          setBusiness(businessResponse.data);
        }
      }

      // Load agents from new agents API
      const agentsResponse = await agentService.getAgentStatuses();
      
      if (agentsResponse && agentsResponse.results) {
        // Convert agent statuses to agents array for UI
        agentData = agentsResponse.results.map(agentStatus => ({
          id: agentStatus.id,
          name: `${agentStatus.first_name} ${agentStatus.last_name}`,
          email: agentStatus.email,
          status: agentStatus.agent_status.status,
          active_conversations: agentStatus.agent_status.current_chat_count,
          total_today: 0, // Would need to calculate from conversations
          avg_response_time: 0, // Would need to calculate from message data
          business: agentStatus.business_name,
          last_seen: agentStatus.agent_status.last_seen
        }));
        
        setAgents(agentData);
      }

      // Load conversations  
      const conversationResponse = await conversationService.getConversations();
      let conversationsArray: Conversation[] = [];
      if ('results' in conversationResponse) {
        conversationsArray = conversationResponse.results;
      } else if (Array.isArray(conversationResponse)) {
        conversationsArray = conversationResponse;
      }
        
      // Filter conversations for this business
      const businessConversations = conversationsArray.filter(
        (conv: Conversation) => conv.business_id === user.business
      );
      setConversations(businessConversations);
      
      // Calculate basic stats from actual data
      const activeConversations = businessConversations.filter(conv => conv.is_active).length;
      const totalConversations = businessConversations.length;
      const activeAgents = agentData.filter(agent => agent.status === 'online' || agent.status === 'busy').length;
      
      setStats({
        totalAgents: agentData.length,
        activeAgents,
        totalConversations,
        activeConversations
      });

    } catch (error) {
      console.error('Error loading business dashboard data:', error);
    }
  }, [user?.business]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const StatCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; color: string; progress?: number }> = ({
    title, value, icon, color, progress
  }) => (
    <Card
      sx={{
        bgcolor: color,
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
          fontSize: '4rem'
        }}
      >
        {icon}
      </Box>
      <CardContent sx={{ position: 'relative', zIndex: 1 }}>
        <Box display="flex" alignItems="center" justifyContent="space-between" mb={progress !== undefined ? 2 : 0}>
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
        {progress !== undefined && (
          <LinearProgress 
            variant="determinate" 
            value={progress} 
            sx={{ 
              height: 6, 
              borderRadius: 3,
              backgroundColor: 'rgba(255,255,255,0.2)',
              '& .MuiLinearProgress-bar': {
                backgroundColor: 'rgba(255,255,255,0.8)'
              }
            }} 
          />
        )}
      </CardContent>
    </Card>
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online': return 'success';
      case 'busy': return 'warning';
      case 'away': return 'info';
      case 'break': return 'warning';
      case 'offline': return 'error';
      default: return 'default';
    }
  };

  return (
    <>
      <PageHeader
        title="Business Dashboard"
        subtitle={`${business?.name || user?.business_name || 'Your Business'} - Manage your support team and conversations`}
        badge={{
          label: `${stats.activeAgents}/${stats.totalAgents} Agents Online`,
          color: stats.activeAgents > 0 ? 'success' : 'default'
        }}
        actions={
          <Button
            variant="contained"
            startIcon={<PersonAddIcon />}
            onClick={() => navigate('/dashboard/business/agents')}
            sx={{
              borderRadius: 2,
              textTransform: 'none',
              fontWeight: 600
            }}
          >
            Add Agent
          </Button>
        }
      />

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Agents"
            value={stats.totalAgents}
            icon={<GroupIcon />}
            color={colors.primary}
            progress={(stats.activeAgents / Math.max(stats.totalAgents, 1)) * 100}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Active Conversations"
            value={stats.activeConversations}
            icon={<ChatIcon />}
            color={colors.status.warning}
          />
        </Grid>
      </Grid>

      {/* Agent Performance and Recent Conversations */}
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
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Box display="flex" alignItems="center">
                <GroupIcon sx={{ mr: 1, color: colors.primary }} />
                <Typography 
                  variant="h6"
                  sx={{
                    fontWeight: 600,
                    color: '#1a1a1a'
                  }}
                >
                  Team Performance
                </Typography>
              </Box>
              <Button 
                size="small" 
                onClick={() => navigate('/dashboard/business/agents')}
                variant="outlined"
                sx={{
                  borderRadius: 2,
                  textTransform: 'none',
                  fontWeight: 600
                }}
              >
                Manage Agents
              </Button>
            </Box>
            <List>
              {agents.map((agent) => {
                const agentName = agent.name || agent.email || 'Unknown Agent';
                const agentInitial = agentName.charAt(0).toUpperCase();
                
                return (
                  <ListItem key={agent.id} divider>
                    <ListItemIcon>
                      <Avatar>
                        {agentInitial}
                      </Avatar>
                    </ListItemIcon>
                    <ListItemText
                      primary={agentName}
                      secondary={
                        <Box>
                          <Typography variant="caption" display="block">
                            {agent.email || 'No email'}
                          </Typography>
                          <Box display="flex" alignItems="center" mt={0.5}>
                            <Chip 
                              label={agent.status || 'offline'} 
                              size="small" 
                              color={getStatusColor(agent.status || 'offline') as any}
                              variant="outlined"
                              sx={{ mr: 1 }}
                            />
                            <Typography variant="caption" color="textSecondary">
                              {agent.active_conversations || 0} active chats
                            </Typography>
                          </Box>
                        </Box>
                      }
                    />
                  </ListItem>
                );
              })}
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
                <ChatIcon sx={{ mr: 1, color: colors.status.warning }} />
                <Typography 
                  variant="h6"
                  sx={{
                    fontWeight: 600,
                    color: '#1a1a1a'
                  }}
                >
                  Recent Conversations
                </Typography>
              </Box>
              <Button 
                size="small" 
                startIcon={<VisibilityIcon />}
                variant="outlined"
                onClick={() => navigate('/dashboard/business/chats')}
                sx={{
                  borderRadius: 2,
                  textTransform: 'none',
                  fontWeight: 600
                }}
              >
                View All
              </Button>
            </Box>
            <List>
              {conversations.slice(0, 5).map((conversation) => (
                <ListItem 
                  key={conversation.id}
                  divider
                  secondaryAction={
                    <Chip
                      label={conversation.is_active ? 'Active' : 'Ended'}
                      size="small"
                      color={conversation.is_active ? 'success' : 'default'}
                      variant="outlined"
                    />
                  }
                >
                  <ListItemIcon>
                    <Avatar>
                      <ChatIcon />
                    </Avatar>
                  </ListItemIcon>
                  <ListItemText
                    primary={`Conversation with ${conversation.visitor_session_id || 'Visitor'}`}
                    secondary={
                      <Box>
                        <Typography variant="caption" display="block">
                          Agent: {(typeof conversation.agent === 'object' && conversation.agent ? conversation.agent.name : 'Unassigned') || 'Unassigned'}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          {new Date(conversation.started_at).toLocaleString()}
                        </Typography>
                      </Box>
                    }
                  />
                </ListItem>
              ))}
            </List>
          </Paper>
        </Grid>
      </Grid>
    </>
  );
};

export default BusinessOverview;
