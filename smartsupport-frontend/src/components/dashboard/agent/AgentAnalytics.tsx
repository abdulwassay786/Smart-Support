import React, { useState, useEffect } from 'react';
import { Box, Typography, Paper, Grid, Card, CardContent, CircularProgress } from '@mui/material';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { 
  Chat as ChatIcon,
  Assessment as AssessmentIcon,
  Speed as SpeedIcon,
  Person as PersonIcon,
  Analytics as AnalyticsIcon,
  Star as StarIcon
} from '@mui/icons-material';
import { analyticsService, conversationService } from '../../../services/api';
import { Conversation } from '../../../types';
import PageHeader from '../../common/PageHeader';

interface AgentAnalyticsProps {
  agentId: string;
}

const AgentAnalytics: React.FC<AgentAnalyticsProps> = ({ agentId }) => {
  const [loading, setLoading] = useState(true);
  const [agentPerformance, setAgentPerformance] = useState<any>(null);
  const [conversationTrends, setConversationTrends] = useState<any[]>([]);
  const [ratingStats, setRatingStats] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAgentAnalytics();
  }, [agentId]);

  const loadAgentAnalytics = async () => {
    if (!agentId) return;

    try {
      setLoading(true);
      setError(null);

      // Load agent-specific performance data
      const performanceResponse = await analyticsService.getAgentPerformance(agentId);
      if (performanceResponse.status && performanceResponse.data) {
        // Find data for this specific agent
        const agentData = performanceResponse.data.find(agent => agent.agentId === agentId);
        setAgentPerformance(agentData);
      }

      // Load conversation trends
      const trendsResponse = await analyticsService.getConversationTrends('30d');
      if (trendsResponse.status && trendsResponse.data) {
        setConversationTrends(trendsResponse.data);
      }

      // Load and calculate rating statistics for this agent
      const conversationResponse = await conversationService.getConversations();
      let allConversations: Conversation[] = [];
      
      if ('results' in conversationResponse) {
        allConversations = conversationResponse.results;
      } else if (Array.isArray(conversationResponse)) {
        allConversations = conversationResponse;
      }

      // Filter conversations for this agent and calculate rating stats
      const agentConvs = allConversations.filter(conv => (typeof conv.agent === 'object' && conv.agent?.id === agentId));
      const ratedConversations = agentConvs.filter(conv => conv.rating && conv.rating > 0);

      if (ratedConversations.length > 0) {
        const totalRatingSum = ratedConversations.reduce((sum, conv) => sum + (conv.rating || 0), 0);
        const averageRating = totalRatingSum / ratedConversations.length;
        const satisfiedCount = ratedConversations.filter(conv => conv.rating && conv.rating >= 4).length;
        const satisfactionRate = (satisfiedCount / ratedConversations.length) * 100;

        setRatingStats({
          averageRating: Math.round(averageRating * 10) / 10,
          totalRatings: ratedConversations.length,
          satisfactionRate: Math.round(satisfactionRate * 10) / 10
        });
      } else {
        setRatingStats({
          averageRating: 0,
          totalRatings: 0,
          satisfactionRate: 0
        });
      }
    } catch (error) {
      console.error('Error loading agent analytics:', error);
      setError('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const StatCard: React.FC<{ title: string; value: string | number; gradient: string; icon: React.ReactNode }> = ({ title, value, gradient, icon }) => (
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
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box>
        <Typography variant="h6" gutterBottom>
          Agent Analytics
        </Typography>
        <Paper sx={{ p: 3 }}>
          <Typography color="error">
            {error}
          </Typography>
        </Paper>
      </Box>
    );
  }

  return (
    <>
      <PageHeader
        title="Agent Analytics"
        subtitle={`Performance insights for ${agentPerformance?.name || 'Agent'}`}
        {...(ratingStats && ratingStats.totalRatings > 0 && {
          badge: {
            label: `${ratingStats.averageRating}⭐`,
            color: 'success'
          }
        })}
      />

      {/* Performance Stats */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Conversations"
            value={agentPerformance?.totalConversations || 0}
            gradient="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
            icon={<ChatIcon />}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Active Conversations"
            value={agentPerformance?.activeConversations || 0}
            gradient="linear-gradient(135deg, #f093fb 0%, #f5576c 100%)"
            icon={<AssessmentIcon />}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Resolution Rate"
            value={agentPerformance?.resolutionRate ? `${agentPerformance.resolutionRate.toFixed(1)}%` : '0%'}
            gradient="linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)"
            icon={<SpeedIcon />}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Customer Satisfaction"
            value={ratingStats ? `${ratingStats.satisfactionRate}%` : 'N/A'}
            gradient="linear-gradient(135deg, #ffc107 0%, #ff8f00 100%)"
            icon={<StarIcon />}
          />
        </Grid>
      </Grid>

      {/* Charts */}
      <Grid container spacing={3}>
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
              <AnalyticsIcon sx={{ mr: 1, color: '#667eea' }} />
              <Typography 
                variant="h5" 
                sx={{
                  fontWeight: 600,
                  color: '#1a1a1a'
                }}
              >
                Conversation Trends (Last 30 Days)
              </Typography>
            </Box>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={conversationTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="day" stroke="#666" />
                <YAxis stroke="#666" />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e0e0e0',
                    borderRadius: '8px',
                    boxShadow: '0 4px 16px rgba(0,0,0,0.1)'
                  }}
                />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="count" 
                  stroke="#667eea" 
                  strokeWidth={3}
                  dot={{ fill: '#667eea', strokeWidth: 2, r: 6 }}
                  name="Total Conversations"
                />
                <Line 
                  type="monotone" 
                  dataKey="resolved" 
                  stroke="#43e97b" 
                  strokeWidth={3}
                  dot={{ fill: '#43e97b', strokeWidth: 2, r: 6 }}
                  name="Resolved"
                />
              </LineChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper 
            sx={{ 
              p: 3,
              borderRadius: 3,
              boxShadow: '0 8px 32px rgba(0,0,0,0.08)',
              border: '1px solid rgba(0,0,0,0.05)',
              background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)'
            }}
          >
            <Box display="flex" alignItems="center" mb={2}>
              <PersonIcon sx={{ mr: 1, color: '#764ba2' }} />
              <Typography 
                variant="h6" 
                sx={{
                  fontWeight: 600,
                  color: '#1a1a1a'
                }}
              >
                Performance Summary
              </Typography>
            </Box>
            <Box sx={{ mt: 2 }}>
              <Box 
                sx={{
                  p: 2,
                  mb: 2,
                  borderRadius: 2,
                  backgroundColor: 'white',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
                }}
              >
                <Typography variant="body2" color="textSecondary" sx={{ mb: 0.5 }}>
                  <strong>Agent:</strong> {agentPerformance?.name || 'N/A'}
                </Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 0.5 }}>
                  <strong>Status:</strong> {agentPerformance?.status || 'Unknown'}
                </Typography>
              </Box>
              <Box 
                sx={{
                  p: 2,
                  mb: 2,
                  borderRadius: 2,
                  backgroundColor: 'white',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
                }}
              >
                <Typography variant="body2" color="textSecondary" sx={{ mb: 0.5 }}>
                  <strong>Total Conversations:</strong> {agentPerformance?.totalConversations || 0}
                </Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 0.5 }}>
                  <strong>Resolved:</strong> {agentPerformance?.resolvedConversations || 0}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  <strong>Resolution Rate:</strong> {agentPerformance?.resolutionRate ? `${agentPerformance.resolutionRate.toFixed(1)}%` : '0%'}
                </Typography>
              </Box>
              {agentPerformance?.avgResponseTime > 0 && (
                <Box 
                  sx={{
                    p: 2,
                    mb: 2,
                    borderRadius: 2,
                    backgroundColor: 'white',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
                  }}
                >
                  <Typography variant="body2" color="textSecondary">
                    <strong>Avg Response Time:</strong> {agentPerformance.avgResponseTime.toFixed(1)} min
                  </Typography>
                </Box>
              )}
              {ratingStats && ratingStats.totalRatings > 0 && (
                <Box 
                  sx={{
                    p: 2,
                    borderRadius: 2,
                    backgroundColor: 'white',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
                  }}
                >
                  <Typography variant="body2" color="textSecondary" sx={{ mb: 0.5 }}>
                    <strong>Average Rating:</strong> {ratingStats.averageRating}/5.0
                  </Typography>
                  <Typography variant="body2" color="textSecondary" sx={{ mb: 0.5 }}>
                    <strong>Total Ratings:</strong> {ratingStats.totalRatings}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    <strong>Satisfaction Rate:</strong> {ratingStats.satisfactionRate}%
                  </Typography>
                </Box>
              )}
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </>
  );
};

export default AgentAnalytics;
