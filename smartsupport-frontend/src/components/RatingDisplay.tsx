import React from 'react';
import {
  Box,
  Typography,
  Chip,
  Tooltip,
  Stack,
  Card,
  CardContent,
  Divider,
} from '@mui/material';
import {
  Star as StarIcon,
  StarBorder as StarBorderIcon,
  Comment as CommentIcon,
  Schedule as ScheduleIcon,
} from '@mui/icons-material';
import { formatDateTime } from '../utils/dateUtils';

interface RatingDisplayProps {
  rating?: number | null;
  ratingDisplay?: string;
  ratingComment?: string;
  ratedAt?: string | null;
  size?: 'small' | 'medium' | 'large';
  showComment?: boolean;
  inline?: boolean;
}

const RatingDisplay: React.FC<RatingDisplayProps> = ({
  rating,
  ratingDisplay,
  ratingComment,
  ratedAt,
  size = 'medium',
  showComment = true,
  inline = false,
}) => {
  if (!rating) {
    return (
      <Chip
        label="Not Rated"
        size="small"
        variant="outlined"
        sx={{ 
          color: 'text.secondary',
          borderColor: 'grey.300',
        }}
      />
    );
  }

  const renderStars = () => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Box
          key={i}
          component="span"
          sx={{
            color: i <= rating ? getRatingColor(rating) : 'grey.300',
            display: 'inline-flex',
            fontSize: size === 'small' ? '14px' : size === 'medium' ? '16px' : '20px',
          }}
        >
          {i <= rating ? <StarIcon fontSize="inherit" /> : <StarBorderIcon fontSize="inherit" />}
        </Box>
      );
    }
    return stars;
  };

  const getRatingColor = (rating: number) => {
    if (rating >= 4) return '#10b981'; // Green for good ratings
    if (rating === 3) return '#f59e0b'; // Yellow for average
    return '#ef4444'; // Red for poor ratings
  };

  const getRatingChipColor = (rating: number) => {
    if (rating >= 4) return 'success';
    if (rating === 3) return 'warning';
    return 'error';
  };


  if (inline) {
    return (
      <Stack direction="row" spacing={1} alignItems="center">
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          {renderStars()}
        </Box>
        <Chip
          label={ratingDisplay || `${rating}/5`}
          size="small"
          color={getRatingChipColor(rating) as any}
          variant="outlined"
        />
        {ratingComment && (
          <Tooltip title={ratingComment} arrow>
            <CommentIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
          </Tooltip>
        )}
      </Stack>
    );
  }

  return (
    <Card sx={{ 
      bgcolor: 'background.paper',
      border: `1px solid ${getRatingColor(rating)}20`,
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    }}>
      <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
        <Stack spacing={1.5}>
          {/* Rating Header */}
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="subtitle2" fontWeight={600} color="text.primary">
              Customer Rating
            </Typography>
            {ratedAt && (
              <Tooltip title={`Rated on ${formatDateTime(ratedAt)}`} arrow>
                <Stack direction="row" spacing={0.5} alignItems="center">
                  <ScheduleIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
                  <Typography variant="caption" color="text.secondary">
                    {formatDateTime(ratedAt)}
                  </Typography>
                </Stack>
              </Tooltip>
            )}
          </Stack>

          {/* Rating Stars and Score */}
          <Stack direction="row" spacing={2} alignItems="center">
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
              {renderStars()}
            </Box>
            <Chip
              label={ratingDisplay || `${rating} out of 5`}
              size="small"
              color={getRatingChipColor(rating) as any}
              sx={{ fontWeight: 600 }}
            />
          </Stack>

          {/* Rating Comment */}
          {showComment && ratingComment && (
            <>
              <Divider />
              <Box>
                <Stack direction="row" spacing={1} alignItems="flex-start">
                  <CommentIcon sx={{ fontSize: 16, color: 'text.secondary', mt: 0.25 }} />
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={500}>
                      Customer Feedback:
                    </Typography>
                    <Typography variant="body2" color="text.primary" sx={{ mt: 0.5 }}>
                      "{ratingComment}"
                    </Typography>
                  </Box>
                </Stack>
              </Box>
            </>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
};

export default RatingDisplay;
