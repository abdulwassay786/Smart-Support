import React from 'react';
import {
  Box,
  Skeleton,
  Card,
  CardContent,
  List,
  ListItem,
  Stack,
  Paper,
  useTheme,
  alpha
} from '@mui/material';

// Conversation list skeleton loader
export const ConversationListSkeleton: React.FC<{ count?: number }> = ({ count = 5 }) => {
  return (
    <List sx={{ p: 0 }}>
      {Array.from({ length: count }).map((_, index) => (
        <ListItem key={index} sx={{ py: 2, px: 3 }}>
          <Box display="flex" alignItems="center" gap={2} width="100%">
            <Skeleton variant="circular" width={40} height={40} />
            <Box flex={1}>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                <Skeleton variant="text" width="60%" height={20} />
                <Skeleton variant="text" width="30px" height={16} />
              </Box>
              <Skeleton variant="text" width="80%" height={16} />
              <Box display="flex" justifyContent="space-between" alignItems="center" mt={1}>
                <Skeleton variant="rounded" width={60} height={20} />
                <Skeleton variant="text" width="40px" height={14} />
              </Box>
            </Box>
          </Box>
        </ListItem>
      ))}
    </List>
  );
};

// Chat messages skeleton loader
export const ChatMessagesSkeleton: React.FC<{ count?: number }> = ({ count = 4 }) => {
  return (
    <Stack spacing={2} sx={{ p: 3 }}>
      {Array.from({ length: count }).map((_, index) => {
        const isAgent = index % 2 === 0;
        return (
          <Box
            key={index}
            display="flex"
            justifyContent={isAgent ? 'flex-end' : 'flex-start'}
            alignItems="flex-start"
            gap={1}
          >
            {!isAgent && <Skeleton variant="circular" width={28} height={28} />}
            <Box maxWidth="70%">
              <Skeleton
                variant="rounded"
                width={Math.random() * 200 + 150}
                height={Math.random() * 40 + 60}
                sx={{
                  borderRadius: 2.5,
                  bgcolor: isAgent ? 'primary.light' : 'grey.200'
                }}
              />
              <Skeleton variant="text" width={60} height={12} sx={{ mt: 0.5 }} />
            </Box>
            {isAgent && <Skeleton variant="circular" width={28} height={28} />}
          </Box>
        );
      })}
    </Stack>
  );
};

// Dashboard cards skeleton
export const DashboardCardSkeleton: React.FC = () => {
  return (
    <Card>
      <CardContent>
        <Box display="flex" alignItems="center" gap={2}>
          <Skeleton variant="circular" width={40} height={40} />
          <Box flex={1}>
            <Skeleton variant="text" width="40%" height={32} />
            <Skeleton variant="text" width="60%" height={20} />
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
};

// Table skeleton loader
export const TableSkeleton: React.FC<{ rows?: number; cols?: number }> = ({ 
  rows = 5, 
  cols = 4 
}) => {
  return (
    <Box>
      {/* Table header */}
      <Box display="flex" gap={2} p={2} borderBottom="1px solid" borderColor="divider">
        {Array.from({ length: cols }).map((_, colIndex) => (
          <Skeleton key={colIndex} variant="text" width="100%" height={24} />
        ))}
      </Box>
      
      {/* Table rows */}
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <Box key={rowIndex} display="flex" gap={2} p={2} borderBottom="1px solid" borderColor="divider">
          {Array.from({ length: cols }).map((_, colIndex) => (
            <Skeleton key={colIndex} variant="text" width="100%" height={20} />
          ))}
        </Box>
      ))}
    </Box>
  );
};

// Analytics chart skeleton
export const ChartSkeleton: React.FC<{ height?: number }> = ({ height = 300 }) => {
  return (
    <Card>
      <CardContent>
        <Box mb={2}>
          <Skeleton variant="text" width="40%" height={28} />
          <Skeleton variant="text" width="60%" height={20} />
        </Box>
        <Skeleton variant="rectangular" width="100%" height={height} sx={{ borderRadius: 1 }} />
      </CardContent>
    </Card>
  );
};

// Profile info skeleton
export const ProfileSkeleton: React.FC = () => {
  return (
    <Paper sx={{ p: 3 }}>
      <Box display="flex" alignItems="center" gap={3} mb={3}>
        <Skeleton variant="circular" width={80} height={80} />
        <Box flex={1}>
          <Skeleton variant="text" width="50%" height={32} />
          <Skeleton variant="text" width="70%" height={24} />
          <Skeleton variant="text" width="40%" height={20} />
        </Box>
      </Box>
      
      <Stack spacing={2}>
        {Array.from({ length: 4 }).map((_, index) => (
          <Box key={index} display="flex" alignItems="center" gap={2}>
            <Skeleton variant="text" width="30%" height={20} />
            <Skeleton variant="text" width="50%" height={20} />
          </Box>
        ))}
      </Stack>
    </Paper>
  );
};

// Search results skeleton
export const SearchResultsSkeleton: React.FC<{ count?: number }> = ({ count = 3 }) => {
  return (
    <Stack spacing={2}>
      {Array.from({ length: count }).map((_, index) => (
        <Paper key={index} sx={{ p: 2 }}>
          <Box display="flex" alignItems="flex-start" gap={2}>
            <Skeleton variant="circular" width={32} height={32} />
            <Box flex={1}>
              <Skeleton variant="text" width="80%" height={24} />
              <Skeleton variant="text" width="60%" height={20} />
              <Skeleton variant="text" width="90%" height={16} />
            </Box>
          </Box>
        </Paper>
      ))}
    </Stack>
  );
};

// Animated pulse skeleton wrapper
export const PulseSkeleton: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const theme = useTheme();
  
  return (
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        '&::after': {
          content: '""',
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          background: `linear-gradient(90deg, transparent, ${alpha(theme.palette.primary.main, 0.1)}, transparent)`,
          animation: 'pulse 1.5s ease-in-out 0.5s infinite',
        },
        '@keyframes pulse': {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' }
        }
      }}
    >
      {children}
    </Box>
  );
};
