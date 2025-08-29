import React, { useState, useEffect } from 'react';
import { Box, Typography, Paper, Grid, Card, CardContent, CircularProgress, FormControl, Select, MenuItem, InputLabel } from '@mui/material';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { analyticsService, conversationService } from '../../../services/api';
import RatingStatistics from '../../RatingStatistics';
import { Conversation } from '../../../types';

interface ConversationAnalyticsProps {
  businessId: string;
}

const ConversationAnalytics: React.FC<ConversationAnalyticsProps> = ({ businessId }) => {
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('7d');
  const [businessMetrics, setBusinessMetrics] = useState<any>(null);
  const [conversationTrends, setConversationTrends] = useState<any[]>([]);
  const [agentPerformance, setAgentPerformance] = useState<any[]>([]);
  const [ratingStats, setRatingStats] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAnalytics();
  }, [businessId, timeRange]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load business metrics
      const metricsResponse = await analyticsService.getBusinessMetrics(businessId);
      if (metricsResponse.status && metricsResponse.data) {
        setBusinessMetrics(metricsResponse.data);
      }

      // Load conversation trends
      const trendsResponse = await analyticsService.getConversationTrends(timeRange);
      if (trendsResponse.status && trendsResponse.data) {
        setConversationTrends(trendsResponse.data);
      }

      // Load agent performance
      const performanceResponse = await analyticsService.getAgentPerformance();
      if (performanceResponse.status && performanceResponse.data) {
        setAgentPerformance(performanceResponse.data);
      }

      // Load and calculate rating statistics for this business
      const conversationResponse = await conversationService.getConversations();
      let allConversations: Conversation[] = [];
      
      if ('results' in conversationResponse) {
        allConversations = conversationResponse.results;
      } else if (Array.isArray(conversationResponse)) {
        allConversations = conversationResponse;
      }

      // Filter conversations for this business and calculate rating stats
      const businessConvs = businessId ? 
        allConversations.filter(conv => conv.business_id === businessId) : 
        allConversations;
      const ratedConversations = businessConvs.filter(conv => conv.rating && conv.rating > 0);

      if (ratedConversations.length > 0) {
        const totalRatingSum = ratedConversations.reduce((sum, conv) => sum + (conv.rating || 0), 0);
        const averageRating = totalRatingSum / ratedConversations.length;

        // Calculate rating distribution
        const ratingCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
        ratedConversations.forEach(conv => {
          if (conv.rating && conv.rating >= 1 && conv.rating <= 5) {
            ratingCounts[conv.rating as keyof typeof ratingCounts]++;
          }
        });

        const ratingDistribution = Object.entries(ratingCounts)
          .map(([rating, count]) => ({
            rating: parseInt(rating),
            count,
            percentage: (count / ratedConversations.length) * 100
          }))
          .sort((a, b) => b.rating - a.rating);

        // Calculate satisfaction rate (4-5 star ratings)
        const satisfiedCount = ratedConversations.filter(conv => conv.rating && conv.rating >= 4).length;
        const satisfactionRate = (satisfiedCount / ratedConversations.length) * 100;
        // Get recent ratings (last 10)
        const recentRatings = ratedConversations
          .filter(conv => conv.rated_at)
          .sort((a, b) => new Date(b.rated_at!).getTime() - new Date(a.rated_at!).getTime())
          .slice(0, 10)
          .map(conv => ({
            id: conv.id,
            rating: conv.rating!,
            comment: conv.rating_comment,
            ratedAt: conv.rated_at!,
            visitorId: conv.visitor_session_id?.slice(-6) || 'Unknown',
            agentName: (typeof conv.agent === 'object' && conv.agent ? (conv.agent.name || conv.agent.full_name || 'Unassigned') : 'Unassigned')
          }));

        setRatingStats({
          averageRating: Math.round(averageRating * 10) / 10,
          totalRatings: ratedConversations.length,
          ratingDistribution,
          satisfactionRate: Math.round(satisfactionRate * 10) / 10,
          recentRatings
        });
      } else {
        setRatingStats({
          averageRating: 0,
          totalRatings: 0,
          ratingDistribution: [
            { rating: 5, count: 0, percentage: 0 },
            { rating: 4, count: 0, percentage: 0 },
            { rating: 3, count: 0, percentage: 0 },
            { rating: 2, count: 0, percentage: 0 },
            { rating: 1, count: 0, percentage: 0 }
          ],
          satisfactionRate: 0,
          recentRatings: []
        });
      }
    } catch (error) {
      console.error('Error loading conversation analytics:', error);
      setError('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const StatCard: React.FC<{ title: string; value: string | number; color?: string }> = ({ title, value, color = '#1976d2' }) => (
    <Card>
      <CardContent>
        <Typography color="textSecondary" gutterBottom variant="body2">
          {title}
        </Typography>
        <Typography variant="h4" component="div" sx={{ color }}>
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
          Conversation Analytics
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
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h6">
          Conversation Analytics
        </Typography>
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel>Time Range</InputLabel>
          <Select
            value={timeRange}
            label="Time Range"
            onChange={(e) => setTimeRange(e.target.value)}
          >
            <MenuItem value="7d">Last 7 Days</MenuItem>
            <MenuItem value="30d">Last 30 Days</MenuItem>
            <MenuItem value="90d">Last 90 Days</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {/* Key Metrics */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Conversations"
            value={businessMetrics?.totalConversations || 0}
            color="#1976d2"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Active Conversations"
            value={businessMetrics?.activeConversations || 0}
            color="#ff9800"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Resolution Rate"
            value={businessMetrics?.resolutionRate ? `${businessMetrics.resolutionRate.toFixed(1)}%` : '0%'}
            color="#4caf50"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Avg Response Time"
            value={businessMetrics?.avgResponseTime ? `${businessMetrics.avgResponseTime} min` : '0 min'}
            color="#9c27b0"
          />
        </Grid>
      </Grid>

      {/* Charts */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Conversation Trends
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={conversationTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="count" 
                  stroke="#1976d2" 
                  strokeWidth={2}
                  name="Total"
                />
                <Line 
                  type="monotone" 
                  dataKey="active" 
                  stroke="#ff9800" 
                  strokeWidth={2}
                  name="Active"
                />
                <Line 
                  type="monotone" 
                  dataKey="resolved" 
                  stroke="#4caf50" 
                  strokeWidth={2}
                  name="Resolved"
                />
              </LineChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Conversation Status
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={businessMetrics?.conversationStatusData || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={120}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {(businessMetrics?.conversationStatusData || []).map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <Box mt={2}>
              {(businessMetrics?.conversationStatusData || []).map((entry: any, index: number) => (
                <Box key={index} display="flex" alignItems="center" justifyContent="space-between" mb={1}>
                  <Box display="flex" alignItems="center">
                    <Box
                      width={12}
                      height={12}
                      borderRadius="50%"
                      bgcolor={entry.color}
                      mr={1}
                    />
                    <Typography variant="body2">
                      {entry.name}
                    </Typography>
                  </Box>
                  <Typography variant="body2" fontWeight="bold">
                    {entry.value}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Customer Satisfaction & Ratings */}
      <Box sx={{ mb: 4 }}>
        <RatingStatistics 
          data={ratingStats}
          loading={loading}
          error={error}
          showRecentRatings={true}
          compact={false}
          title="Customer Satisfaction & Ratings"
        />
      </Box>

      {/* Agent Performance */}
      <Grid container spacing={3}>
        <Grid item xs={12}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Agent Performance
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={agentPerformance}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="totalConversations" fill="#1976d2" name="Total Conversations" />
                <Bar dataKey="resolvedConversations" fill="#4caf50" name="Resolved" />
                <Bar dataKey="activeConversations" fill="#ff9800" name="Active" />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default ConversationAnalytics;
