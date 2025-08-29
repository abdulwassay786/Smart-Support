import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Card,
  CardContent,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  Chip,
  Divider,
  Alert,
  LinearProgress,
} from '@mui/material';
import {
  Star as StarIcon,
  StarBorder as StarBorderIcon,
  TrendingUp as TrendingUpIcon,
  Assessment as AssessmentIcon,
  EmojiEmotions as EmojiEmotionsIcon,
  Schedule as ScheduleIcon,
  Comment as CommentIcon,
} from '@mui/icons-material';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid, XAxis, YAxis } from 'recharts';
import { conversationService } from '../../../services/api';
import { Conversation } from '../../../types';

interface RatingAnalyticsProps {
  agentId: string;
}

interface RatingStats {
  averageRating: number;
  totalRatings: number;
  ratingDistribution: Array<{
    rating: number;
    count: number;
    percentage: number;
  }>;
  satisfactionRate: number;
  recentRatings: Array<{
    id: string;
    rating: number;
    comment?: string;
    ratedAt: string;
    visitorId: string;
    agentName: string;
  }>;
}

const RatingAnalytics: React.FC<RatingAnalyticsProps> = ({ agentId }) => {
  const [loading, setLoading] = useState(true);
  const [ratingStats, setRatingStats] = useState<RatingStats | null>(null);
  const [ratingTrends, setRatingTrends] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadRatingAnalytics();
  }, [agentId]);

  const loadRatingAnalytics = async () => {
    if (!agentId) return;

    try {
      setLoading(true);
      setError(null);

      // Load all conversations for this agent
      const conversationResponse = await conversationService.getConversations();
      let allConversations: Conversation[] = [];
      
      if ('results' in conversationResponse) {
        allConversations = conversationResponse.results;
      } else if (Array.isArray(conversationResponse)) {
        allConversations = conversationResponse;
      }

      // Filter conversations for this agent
      const agentConvs = allConversations.filter(conv => (typeof conv.agent === 'object' && conv.agent?.id === agentId));

      // Calculate rating statistics from actual conversation data
      const ratedConversations = agentConvs.filter(conv => conv.rating && conv.rating > 0);

      if (ratedConversations.length === 0) {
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
      } else {
        // Calculate average rating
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
          .sort((a, b) => b.rating - a.rating); // Sort 5 to 1

        // Calculate satisfaction rate (4-5 star ratings)
        const satisfiedCount = ratedConversations.filter(conv => conv.rating && conv.rating >= 4).length;
        const satisfactionRate = (satisfiedCount / ratedConversations.length) * 100;

        // Get recent ratings (last 10)
        const recentRatings = ratedConversations
          .filter(conv => conv.rated_at)
          .sort((a, b) => new Date(b.rated_at!).getTime() - new Date(a.rated_at!).getTime())
          .slice(0, 10)
          .map(conv => {
            const rating: {
              id: string;
              rating: number;
              comment?: string;
              ratedAt: string;
              visitorId: string;
              agentName: string;
            } = {
              id: conv.id,
              rating: conv.rating!,
              ratedAt: conv.rated_at!,
              visitorId: conv.visitor_session_id?.slice(-6) || 'Unknown',
              agentName: (typeof conv.agent === 'object' && conv.agent ? (conv.agent.name || conv.agent.full_name || 'Agent') : 'Agent')
            };
            if (conv.rating_comment) {
              rating.comment = conv.rating_comment;
            }
            return rating;
          });

        setRatingStats({
          averageRating: Math.round(averageRating * 10) / 10,
          totalRatings: ratedConversations.length,
          ratingDistribution,
          satisfactionRate: Math.round(satisfactionRate * 10) / 10,
          recentRatings
        });

        // Generate rating trends for the last 7 days
        const trends = [];
        for (let i = 6; i >= 0; i--) {
          const date = new Date();
          date.setDate(date.getDate() - i);
          const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
          
          const dayRatings = ratedConversations.filter(conv => {
            if (!conv.rated_at) return false;
            const ratingDate = new Date(conv.rated_at);
            return ratingDate.toDateString() === date.toDateString();
          });

          const avgRating = dayRatings.length > 0 
            ? dayRatings.reduce((sum, conv) => sum + (conv.rating || 0), 0) / dayRatings.length 
            : 0;

          trends.push({
            day: dayName,
            avgRating: Math.round(avgRating * 10) / 10,
            count: dayRatings.length
          });
        }
        setRatingTrends(trends);
      }

    } catch (error) {
      console.error('Error loading rating analytics:', error);
      setError('Failed to load rating analytics data');
    } finally {
      setLoading(false);
    }
  };

  const StatCard: React.FC<{ title: string; value: string | number; gradient: string; icon: React.ReactNode; subtitle?: string }> = ({ 
    title, value, gradient, icon, subtitle 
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
            color: 'white',
            mb: subtitle ? 0.5 : 0
          }}
        >
          {value}
        </Typography>
        {subtitle && (
          <Typography
            variant="caption"
            sx={{
              color: 'rgba(255,255,255,0.8)',
              fontSize: '0.7rem'
            }}
          >
            {subtitle}
          </Typography>
        )}
      </CardContent>
    </Card>
  );

  const renderStars = (rating: number, size: 'small' | 'medium' = 'small') => {
    const stars = [];
    const starSize = size === 'small' ? 16 : 20;
    
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Box key={i} component="span" sx={{ color: i <= rating ? '#ffc107' : '#e0e0e0' }}>
          {i <= rating ? <StarIcon sx={{ fontSize: starSize }} /> : <StarBorderIcon sx={{ fontSize: starSize }} />}
        </Box>
      );
    }
    return stars;
  };

  const COLORS = ['#4caf50', '#8bc34a', '#ffeb3b', '#ff9800', '#f44336'];

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ m: 2 }}>
        {error}
      </Alert>
    );
  }

  if (!ratingStats || ratingStats.totalRatings === 0) {
    return (
      <Box>
        <Box 
          sx={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            borderRadius: 4,
            p: 4,
            mb: 4,
            color: 'white',
            textAlign: 'center'
          }}
        >
          <EmojiEmotionsIcon sx={{ fontSize: '4rem', mb: 2, opacity: 0.7 }} />
          <Typography variant="h4" gutterBottom sx={{ fontWeight: 700 }}>
            Rating Analytics
          </Typography>
          <Typography variant="h6" sx={{ opacity: 0.9 }}>
            No ratings received yet
          </Typography>
        </Box>
        <Alert severity="info" sx={{ mb: 4 }}>
          <Typography variant="body1" sx={{ mb: 1, fontWeight: 600 }}>
            Start collecting customer feedback!
          </Typography>
          <Typography variant="body2">
            Once you complete conversations and customers provide ratings, you'll see detailed analytics here including:
          </Typography>
          <Box component="ul" sx={{ mt: 1, pl: 2 }}>
            <li>Average rating and satisfaction score</li>
            <li>Rating distribution and trends</li>
            <li>Recent customer feedback</li>
            <li>Performance insights over time</li>
          </Box>
        </Alert>
      </Box>
    );
  }

  return (
    <Box>
      {/* Hero Section */}
      <Box 
        sx={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          borderRadius: 4,
          p: 4,
          mb: 4,
          color: 'white',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            top: -50,
            right: -50,
            opacity: 0.1,
            fontSize: '8rem'
          }}
        >
          <StarIcon sx={{ fontSize: 'inherit' }} />
        </Box>
        <Box sx={{ position: 'relative', zIndex: 1 }}>
          <Typography variant="h3" gutterBottom sx={{ fontWeight: 700 }}>
            Rating Analytics
          </Typography>
          <Typography variant="h6" sx={{ opacity: 0.9, mb: 2 }}>
            Customer satisfaction insights for your conversations
          </Typography>
          <Box display="flex" alignItems="center" gap={2}>
            <Box display="flex" alignItems="center">
              {renderStars(Math.round(ratingStats.averageRating), 'medium')}
              <Typography variant="h5" sx={{ ml: 1, fontWeight: 600 }}>
                {ratingStats.averageRating}/5.0
              </Typography>
            </Box>
            <Chip 
              label={`${ratingStats.totalRatings} ratings`}
              sx={{ 
                backgroundColor: 'rgba(255,255,255,0.2)', 
                color: 'white',
                fontWeight: 600
              }} 
            />
          </Box>
        </Box>
      </Box>

      {/* Key Metrics */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Average Rating"
            value={`${ratingStats.averageRating}/5`}
            gradient="linear-gradient(135deg, #ffc107 0%, #ff8f00 100%)"
            icon={<StarIcon />}
            subtitle={`Based on ${ratingStats.totalRatings} ratings`}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Satisfaction Rate"
            value={`${ratingStats.satisfactionRate}%`}
            gradient="linear-gradient(135deg, #4caf50 0%, #2e7d32 100%)"
            icon={<EmojiEmotionsIcon />}
            subtitle="4-5 star ratings"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Ratings"
            value={ratingStats.totalRatings}
            gradient="linear-gradient(135deg, #2196f3 0%, #1565c0 100%)"
            icon={<AssessmentIcon />}
            subtitle="All time"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Recent Trend"
            value={ratingTrends.length > 1 
              ? ratingTrends[ratingTrends.length - 1].avgRating > ratingTrends[ratingTrends.length - 2].avgRating 
                ? '↗ Improving' 
                : '↘ Declining'
              : 'Stable'
            }
            gradient="linear-gradient(135deg, #9c27b0 0%, #6a1b9a 100%)"
            icon={<TrendingUpIcon />}
            subtitle="Last 7 days"
          />
        </Grid>
      </Grid>

      {/* Charts and Details */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {/* Rating Distribution */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, borderRadius: 3, boxShadow: '0 8px 32px rgba(0,0,0,0.08)' }}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
              Rating Distribution
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={ratingStats.ratingDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={120}
                  paddingAngle={5}
                  dataKey="count"
                  label={(entry) => `${entry.rating}★ (${entry.count})`}
                >
                  {ratingStats.ratingDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[5 - entry.rating]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: any, _name: any, props: any) => [
                  `${value} ratings (${props.payload.percentage.toFixed(1)}%)`,
                  `${props.payload.rating} Star${props.payload.rating !== 1 ? 's' : ''}`
                ]} />
              </PieChart>
            </ResponsiveContainer>
            <Box mt={2}>
              {ratingStats.ratingDistribution.map((item, index) => (
                <Box key={index} mb={1}>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={0.5}>
                    <Box display="flex" alignItems="center">
                      {renderStars(item.rating)}
                      <Typography variant="body2" sx={{ ml: 1 }}>
                        {item.rating} Star{item.rating !== 1 ? 's' : ''}
                      </Typography>
                    </Box>
                    <Typography variant="body2" fontWeight={600}>
                      {item.count} ({item.percentage.toFixed(1)}%)
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={item.percentage}
                    sx={{
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: 'grey.200',
                      '& .MuiLinearProgress-bar': {
                        backgroundColor: COLORS[5 - item.rating],
                        borderRadius: 3
                      }
                    }}
                  />
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>

        {/* Rating Trends */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, borderRadius: 3, boxShadow: '0 8px 32px rgba(0,0,0,0.08)' }}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
              Rating Trends (Last 7 Days)
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={ratingTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="day" stroke="#666" />
                <YAxis domain={[0, 5]} stroke="#666" />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e0e0e0',
                    borderRadius: '8px',
                    boxShadow: '0 4px 16px rgba(0,0,0,0.1)'
                  }}
                  formatter={(value: any, _name: any) => [
                    `${value}/5.0`,
                    'Average Rating'
                  ]}
                />
                <Line 
                  type="monotone" 
                  dataKey="avgRating" 
                  stroke="#ffc107" 
                  strokeWidth={3}
                  dot={{ fill: '#ffc107', strokeWidth: 2, r: 6 }}
                  name="Average Rating"
                />
              </LineChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>

      {/* Recent Ratings */}
      <Paper sx={{ p: 3, borderRadius: 3, boxShadow: '0 8px 32px rgba(0,0,0,0.08)' }}>
        <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, mb: 2 }}>
          Recent Customer Ratings
        </Typography>
        {ratingStats.recentRatings.length === 0 ? (
          <Alert severity="info">
            No recent ratings available
          </Alert>
        ) : (
          <List>
            {ratingStats.recentRatings.map((rating, index) => (
              <React.Fragment key={rating.id}>
                <ListItem alignItems="flex-start" sx={{ px: 0 }}>
                  <ListItemAvatar>
                    <Avatar sx={{ bgcolor: 'primary.main' }}>
                      {rating.visitorId[0]}
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={
                      <Box display="flex" justifyContent="space-between" alignItems="center">
                        <Box display="flex" alignItems="center" gap={1}>
                          <Typography variant="body1" fontWeight={600}>
                            Visitor #{rating.visitorId}
                          </Typography>
                          <Box display="flex" alignItems="center">
                            {renderStars(rating.rating)}
                          </Box>
                          <Chip 
                            label={`${rating.rating}/5`}
                            size="small"
                            color={rating.rating >= 4 ? 'success' : rating.rating === 3 ? 'warning' : 'error'}
                          />
                        </Box>
                        <Box display="flex" alignItems="center" gap={0.5} color="text.secondary">
                          <ScheduleIcon sx={{ fontSize: 14 }} />
                          <Typography variant="caption">
                            {new Date(rating.ratedAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </Typography>
                        </Box>
                      </Box>
                    }
                    secondary={
                      rating.comment ? (
                        <Box mt={1} p={2} sx={{ bgcolor: 'grey.50', borderRadius: 2 }}>
                          <Box display="flex" alignItems="flex-start" gap={1}>
                            <CommentIcon sx={{ fontSize: 16, color: 'text.secondary', mt: 0.25 }} />
                            <Typography variant="body2" sx={{ fontStyle: 'italic' }}>
                              "{rating.comment}"
                            </Typography>
                          </Box>
                        </Box>
                      ) : (
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                          No additional feedback provided
                        </Typography>
                      )
                    }
                  />
                </ListItem>
                {index < ratingStats.recentRatings.length - 1 && <Divider component="li" />}
              </React.Fragment>
            ))}
          </List>
        )}
      </Paper>
    </Box>
  );
};

export default RatingAnalytics;
