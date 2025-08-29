import React from 'react';
import {
  Box,
  Typography,
  Breadcrumbs,
  Link,
  Chip,
  IconButton,
  Tooltip,
  Stack,
  Divider,
  Paper
} from '@mui/material';
import {
  Home as HomeIcon,
  NavigateNext as NavigateNextIcon,
  Refresh as RefreshIcon,
  Help as HelpIcon,
  Notifications as NotificationsIcon
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useCustomTheme } from '../../contexts/ThemeContext';

interface BreadcrumbItem {
  label: string;
  path?: string;
  icon?: React.ReactNode;
}

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
  badge?: {
    label: string;
    color?: 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning';
    variant?: 'filled' | 'outlined';
  };
  showNotifications?: boolean;
}

const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  breadcrumbs,
  actions,
  onRefresh,
  refreshing = false,
  badge,
  showNotifications = true
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { colors } = useCustomTheme();

  const handleBreadcrumbClick = (path?: string) => {
    if (path) {
      navigate(path);
    }
  };

  const getDefaultBreadcrumbs = (): BreadcrumbItem[] => {
    const pathSegments = location.pathname.split('/').filter(Boolean);
    const breadcrumbs: BreadcrumbItem[] = [
      {
        label: 'Dashboard',
        path: '/dashboard',
        icon: <HomeIcon sx={{ fontSize: 16 }} />
      }
    ];

    // Add role-specific breadcrumbs
    if (user?.role === 'support_agent') {
      if (pathSegments.includes('agent')) {
        if (pathSegments.includes('overview')) {
          breadcrumbs.push({ label: 'Overview' });
        } else if (pathSegments[pathSegments.length - 1] === 'agent') {
          breadcrumbs.push({ label: 'Chats' });
        } else if (pathSegments.includes('profile')) {
          breadcrumbs.push({ label: 'Profile' });
        } else if (pathSegments.includes('analytics')) {
          breadcrumbs.push({ label: 'Analytics' });
        }
      }
    } else if (user?.role === 'business_admin') {
      if (pathSegments.includes('business')) {
        if (pathSegments.includes('agents')) {
          breadcrumbs.push({ label: 'Agents' });
        } else if (pathSegments.includes('chats')) {
          breadcrumbs.push({ label: 'Chats' });
        } else if (pathSegments.includes('settings')) {
          breadcrumbs.push({ label: 'Settings' });
        } else if (pathSegments.includes('overview') || pathSegments[pathSegments.length - 1] === 'business') {
          breadcrumbs.push({ label: 'Overview' });
        }
      }
      if (pathSegments.includes('analytics')) {
        breadcrumbs.push({ label: 'Analytics' });
      }
    }

    return breadcrumbs;
  };

  const displayBreadcrumbs = breadcrumbs || getDefaultBreadcrumbs();

  return (
    <Paper
      elevation={0}
      sx={{
        mb: 3,
        p: 3,
        bgcolor: 'background.paper',
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'divider'
        // Removed gradient background for consistent solid colors
      }}
    >
      {/* Breadcrumbs */}
      {displayBreadcrumbs.length > 1 && (
        <Breadcrumbs
          separator={<NavigateNextIcon fontSize="small" />}
          sx={{ mb: 2 }}
        >
          {displayBreadcrumbs.map((item, index) => {
            const isLast = index === displayBreadcrumbs.length - 1;
            
            if (isLast || !item.path) {
              return (
                <Box key={index} display="flex" alignItems="center" gap={1}>
                  {item.icon}
                  <Typography
                    variant="body2"
                    color={isLast ? 'text.primary' : 'text.secondary'}
                    fontWeight={isLast ? 600 : 400}
                  >
                    {item.label}
                  </Typography>
                </Box>
              );
            }

            return (
              <Link
                key={index}
                component="button"
                variant="body2"
                onClick={() => handleBreadcrumbClick(item.path)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  color: 'text.secondary',
                  textDecoration: 'none',
                  '&:hover': {
                    color: 'primary.main',
                    textDecoration: 'underline'
                  }
                }}
              >
                {item.icon}
                {item.label}
              </Link>
            );
          })}
        </Breadcrumbs>
      )}

      {/* Header Content */}
      <Box 
        display="flex" 
        justifyContent="space-between" 
        alignItems={{ xs: 'stretch', sm: 'flex-start' }}
        flexDirection={{ xs: 'column', sm: 'row' }}
        gap={{ xs: 2, sm: 0 }}
      >
        {/* Title Section */}
        <Box flex={1}>
          <Box display="flex" alignItems="center" gap={2} mb={1} flexWrap="wrap">
            <Typography
              variant="h4"
              fontWeight={700}
              sx={{
                color: colors.primary,
                fontSize: { xs: '1.5rem', sm: '1.75rem', md: '2.125rem' }
              }}
            >
              {title}
            </Typography>
            {badge && (
              <Chip
                label={badge.label}
                color={badge.color || 'primary'}
                variant={badge.variant || 'filled'}
                size="small"
                sx={{
                  fontWeight: 600,
                  fontSize: '0.75rem'
                }}
              />
            )}
          </Box>
          {subtitle && (
            <Typography
              variant="body1"
              color="text.secondary"
              sx={{ 
                maxWidth: { xs: '100%', sm: 600 },
                fontSize: { xs: '0.875rem', sm: '1rem' }
              }}
            >
              {subtitle}
            </Typography>
          )}
        </Box>

        {/* Actions Section */}
        <Stack 
          direction="row" 
          spacing={1} 
          alignItems="center"
          justifyContent={{ xs: 'flex-start', sm: 'flex-end' }}
          sx={{ 
            flexShrink: 0,
            width: { xs: '100%', sm: 'auto' },
            flexWrap: 'wrap'
          }}
        >
          {onRefresh && (
            <Tooltip title={refreshing ? "Refreshing..." : "Refresh page"}>
              <IconButton
                onClick={onRefresh}
                disabled={refreshing}
                sx={{
                  color: refreshing ? 'primary.main' : 'text.secondary',
                  animation: refreshing ? 'spin 1s linear infinite' : 'none',
                  '@keyframes spin': {
                    '0%': {
                      transform: 'rotate(0deg)',
                    },
                    '100%': {
                      transform: 'rotate(360deg)',
                    },
                  }
                }}
              >
                <RefreshIcon />
              </IconButton>
            </Tooltip>
          )}
          
          {showNotifications && (
            <Tooltip title="Notifications">
              <IconButton sx={{ color: 'text.secondary' }}>
                <NotificationsIcon />
              </IconButton>
            </Tooltip>
          )}

          <Tooltip title="Help">
            <IconButton sx={{ color: 'text.secondary' }}>
              <HelpIcon />
            </IconButton>
          </Tooltip>

          {actions}
        </Stack>
      </Box>

      {/* Divider */}
      <Divider sx={{ mt: 2 }} />
    </Paper>
  );
};

export default PageHeader;
