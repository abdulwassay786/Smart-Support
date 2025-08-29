import React from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Avatar,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Divider,
  Alert,
} from '@mui/material';
import {
  Star as StarIcon,
  StarBorder as StarBorderIcon,
  EmojiEmotions as EmojiEmotionsIcon,
  TrendingUp as TrendingUpIcon,
  Assessment as AssessmentIcon,
  Comment as CommentIcon,
  Schedule as ScheduleIcon,
} from '@mui/icons-material';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

interface RatingData {
  averageRating: number;
  totalRatings: number;
  ratingDistribution: Array<{
    rating: number;
    count: number;
    percentage: number;
  }>;
  satisfactionRate: number;
  recentRatings?: Array<{
    id: string;
    rating: number;
    comment?: string;
    ratedAt: string;
    visitorId: string;
    agentName?: string;
  }>;
}

interface RatingStatisticsProps {
  data: RatingData | null;
  loading?: boolean;
  error?: string | null;
  showRecentRatings?: boolean;
  compact?: boolean;
  title?: string;
}

const RatingStatistics: React.FC<RatingStatisticsProps> = ({
  data,
  loading = false,
  error = null,
  showRecentRatings = true,
  compact = false,
  title = "Rating Statistics"
}) => {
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

  const StatCard: React.FC<{ 
    title: string; 
    value: string | number; 
    gradient: string; 
    icon: React.ReactNode; 
    subtitle?: string 
  }> = ({ title, value, gradient, icon, subtitle }) => (
    <Card
      sx={{
        background: gradient,
        color: 'white',
        borderRadius: 2,
        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
        transition: 'all 0.3s ease',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow: '0 8px 20px rgba(0,0,0,0.15)'
        },
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          top: -5,
          right: -5,
          opacity: 0.2,
          fontSize: '2rem'
        }}
      >
        {icon}
      </Box>
      <CardContent sx={{ position: 'relative', zIndex: 1, p: compact ? 2 : 3 }}>
        <Typography 
          variant={compact ? "caption" : "body2"}
          sx={{
            color: 'rgba(255,255,255,0.9)',
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: 1,
            mb: 0.5
          }}
        >
          {title}
        </Typography>
        <Typography 
          variant={compact ? "h6" : "h5"} 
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

  if (loading) {
    return (
      <Paper sx={{ p: 3, textAlign: 'center' }}>
        <Typography>Loading rating statistics...</Typography>
      </Paper>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ m: 2 }}>
        {error}
      </Alert>
    );
  }

  if (!data || data.totalRatings === 0) {
    return (
      <Paper sx={{ p: 3, textAlign: 'center' }}>
        <EmojiEmotionsIcon sx={{ fontSize: '3rem', color: 'text.secondary', mb: 2 }} />
        <Typography variant="h6" gutterBottom>
          No Ratings Yet
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Ratings will appear here once customers start providing feedback
        </Typography>
      </Paper>
    );
  }

  return (
    <Box>
      {/* Header */}
      {!compact && (
        <Typography variant="h5" gutterBottom sx={{ fontWeight: 600, mb: 3 }}>
          {title}
        </Typography>
      )}

      {/* Key Metrics */}
      <Grid container spacing={compact ? 2 : 3} sx={{ mb: compact ? 3 : 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Average Rating"
            value={`${data.averageRating}/5`}
            gradient="linear-gradient(135deg, #ffc107 0%, #ff8f00 100%)"
            icon={<StarIcon />}
            subtitle={`${data.totalRatings} rating${data.totalRatings !== 1 ? 's' : ''}`}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Satisfaction Rate"
            value={`${data.satisfactionRate}%`}
            gradient="linear-gradient(135deg, #4caf50 0%, #2e7d32 100%)"
            icon={<EmojiEmotionsIcon />}
            subtitle="4-5 star ratings"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Ratings"
            value={data.totalRatings}
            gradient="linear-gradient(135deg, #2196f3 0%, #1565c0 100%)"
            icon={<AssessmentIcon />}
            subtitle="All time"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Quality Score"
            value={data.averageRating >= 4 ? 'Excellent' : data.averageRating >= 3 ? 'Good' : 'Needs Improvement'}
            gradient="linear-gradient(135deg, #9c27b0 0%, #6a1b9a 100%)"
            icon={<TrendingUpIcon />}
            subtitle={`Based on ${data.averageRating.toFixed(1)} avg`}
          />
        </Grid>
      </Grid>

      {/* Charts Section */}
      <Grid container spacing={compact ? 2 : 3} sx={{ mb: compact ? 3 : 4 }}>
        {/* Rating Distribution Chart */}
        <Grid item xs={12} md={compact ? 12 : 6}>
          <Paper sx={{ p: 3, borderRadius: 2, boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
              Rating Distribution
            </Typography>
            <ResponsiveContainer width="100%" height={compact ? 200 : 250}>
              <PieChart>
                <Pie
                  data={data.ratingDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={compact ? 40 : 50}
                  outerRadius={compact ? 80 : 100}
                  paddingAngle={5}
                  dataKey="count"
                  label={(entry) => `${entry.rating}★`}
                >
                  {data.ratingDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[5 - entry.rating]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: any, _name: any, props: any) => [
                  `${value} ratings (${props.payload.percentage.toFixed(1)}%)`,
                  `${props.payload.rating} Star${props.payload.rating !== 1 ? 's' : ''}`
                ]} />
              </PieChart>
            </ResponsiveContainer>
            
            {/* Rating Breakdown */}
            <Box mt={2}>
              {data.ratingDistribution.map((item, index) => (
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

        {/* Recent Ratings */}
        {showRecentRatings && data.recentRatings && data.recentRatings.length > 0 && (
          <Grid item xs={12} md={compact ? 12 : 6}>
            <Paper sx={{ p: 3, borderRadius: 2, boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
              <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, mb: 2 }}>
                Recent Ratings
              </Typography>
              <List sx={{ maxHeight: compact ? 300 : 400, overflow: 'auto' }}>
                {data.recentRatings.slice(0, compact ? 3 : 5).map((rating, index) => (
                  <React.Fragment key={rating.id}>
                    <ListItem alignItems="flex-start" sx={{ px: 0 }}>
                      <ListItemAvatar>
                        <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32 }}>
                          {rating.visitorId[0]}
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={
                          <Box display="flex" justifyContent="space-between" alignItems="center">
                            <Box display="flex" alignItems="center" gap={1}>
                              <Typography variant="body2" fontWeight={600}>
                                Visitor #{rating.visitorId}
                              </Typography>
                              <Box display="flex" alignItems="center">
                                {renderStars(rating.rating)}
                              </Box>
                              <Chip 
                                label={`${rating.rating}/5`}
                                size="small"
                                color={rating.rating >= 4 ? 'success' : rating.rating === 3 ? 'warning' : 'error'}
                                sx={{ fontSize: '0.7rem', height: 20 }}
                              />
                            </Box>
                            <Box display="flex" alignItems="center" gap={0.5} color="text.secondary">
                              <ScheduleIcon sx={{ fontSize: 12 }} />
                              <Typography variant="caption">
                                {new Date(rating.ratedAt).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric'
                                })}
                              </Typography>
                            </Box>
                          </Box>
                        }
                        secondary={
                          rating.comment ? (
                            <Box mt={0.5} p={1.5} sx={{ bgcolor: 'grey.50', borderRadius: 1 }}>
                              <Box display="flex" alignItems="flex-start" gap={1}>
                                <CommentIcon sx={{ fontSize: 14, color: 'text.secondary', mt: 0.25 }} />
                                <Typography variant="caption" sx={{ fontStyle: 'italic', lineHeight: 1.4 }}>
                                  "{rating.comment}"
                                </Typography>
                              </Box>
                            </Box>
                          ) : (
                            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
                              No additional feedback
                            </Typography>
                          )
                        }
                      />
                    </ListItem>
                    {index < data.recentRatings!.length - 1 && <Divider component="li" />}
                  </React.Fragment>
                ))}
              </List>
            </Paper>
          </Grid>
        )}
      </Grid>
    </Box>
  );
};

export default RatingStatistics;
