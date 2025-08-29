import React, { useState, useEffect } from 'react';
import {
  AppBar,
  Box,
  CssBaseline,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  Avatar,
  Menu,
  MenuItem,
  Divider,
  Badge,
  Tooltip,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard as DashboardIcon,
  Settings as SettingsIcon,
  Logout as LogoutIcon,
  AccountCircle,
  Chat as ChatIcon,
  Person as PersonIcon,
  Assessment as AssessmentIcon,
  Support as SupportIcon,
  Business as BusinessIcon,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useCustomTheme } from '../../contexts/ThemeContext';
import { conversationService } from '../../services/api';
import { Conversation } from '../../types';

const drawerWidth = 280;

interface LayoutProps {
  children?: React.ReactNode;
}

interface NavigationItem {
  text: string;
  icon: React.ReactNode;
  path: string;
  badge?: number;
  subItems?: NavigationItem[];
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [activeChatCount, setActiveChatCount] = useState(0);
  const { user, logout } = useAuth();
  const { colors } = useCustomTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };


  const handleProfileMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Load conversations and calculate active chat count
  const loadConversations = async () => {
    if (!user) return;

    try {
      const response = await conversationService.getConversations();
      
      let allConversations: Conversation[] = [];
      if ('results' in response) {
        allConversations = response.results;
      } else if (Array.isArray(response)) {
        allConversations = response;
      }

      
      // Calculate active chat count based on user role
      if (user.role === 'support_agent') {
        // For agents: count conversations assigned to them that are active
        const agentActiveChats = allConversations.filter(conv => 
          conv.agent_id === user.id && conv.is_active
        ).length;
        setActiveChatCount(agentActiveChats);
      } else if (user.role === 'business_admin') {
        // For business admins: count all active conversations
        const totalActiveChats = allConversations.filter(conv => conv.is_active).length;
        setActiveChatCount(totalActiveChats);
      } else {
        // For super admins: count all active conversations
        const totalActiveChats = allConversations.filter(conv => conv.is_active).length;
        setActiveChatCount(totalActiveChats);
      }
    } catch (error) {
      console.error('Error loading conversations:', error);
      setActiveChatCount(0);
    }
  };

  // Load conversations on mount and when user changes
  useEffect(() => {
    if (user) {
      loadConversations();
      
      // Set up auto-refresh every 30 seconds
      const interval = setInterval(loadConversations, 30000);
      return () => clearInterval(interval);
    }
    
    // Return empty cleanup function when no user
    return () => {};
  }, [user]);

  // Navigation items based on user role
  const getNavigationItems = (): NavigationItem[] => {
    const baseItems: NavigationItem[] = [
      { 
        text: 'Dashboard', 
        icon: <DashboardIcon />, 
        path: '/dashboard' 
      },
    ];

    if (user?.role === 'support_agent') {
      return [
        { 
          text: 'Dashboard', 
          icon: <DashboardIcon />, 
          path: '/dashboard/agent/overview' 
        },
        { 
          text: 'Chats', 
          icon: <ChatIcon />, 
          path: '/dashboard/agent', 
          ...(activeChatCount > 0 && { badge: activeChatCount })
        },
        { 
          text: 'Profile', 
          icon: <PersonIcon />, 
          path: '/dashboard/agent/profile'
        },
        { 
          text: 'Analytics', 
          icon: <AssessmentIcon />, 
          path: '/dashboard/agent/analytics'
        },
      ];
    } else if (user?.role === 'business_admin') {
      return [
        { 
          text: 'Dashboard', 
          icon: <DashboardIcon />, 
          path: '/dashboard/business'
        },
        { 
          text: 'Agents', 
          icon: <SupportIcon />, 
          path: '/dashboard/business/agents'
        },
        { 
          text: 'Chats', 
          icon: <ChatIcon />, 
          path: '/dashboard/business/chats',
          ...(activeChatCount > 0 && { badge: activeChatCount })
        },
        { 
          text: 'Analytics', 
          icon: <AssessmentIcon />, 
          path: '/dashboard/analytics'
        },
        { 
          text: 'Settings', 
          icon: <SettingsIcon />, 
          path: '/dashboard/business/settings'
        },
      ];
    } else {
      // super_admin
      return [
        ...baseItems,
        { 
          text: 'Admin Panel', 
          icon: <BusinessIcon />, 
          path: '/dashboard/admin'
        },
        { 
          text: 'Analytics', 
          icon: <AssessmentIcon />, 
          path: '/dashboard/analytics'
        },
        { 
          text: 'Settings', 
          icon: <SettingsIcon />, 
          path: '/dashboard/settings'
        },
      ];
    }
  };

  const navigationItems = getNavigationItems();

  const isPathActive = (path: string) => {
    const currentPath = location.pathname;
    
    // Normalize paths to handle trailing slashes
    const normalizePathForComparison = (path: string) => path.endsWith('/') ? path.slice(0, -1) : path;
    const normalizedCurrent = normalizePathForComparison(currentPath);
    const normalizedPath = normalizePathForComparison(path);
    
    // For exact dashboard root
    if (normalizedPath === '/dashboard') {
      return normalizedCurrent === '/dashboard';
    }
    
    // Special handling for agent routes
    if (user?.role === 'support_agent') {
      // Agent overview (Dashboard button)
      if (normalizedPath === '/dashboard/agent/overview') {
        return normalizedCurrent === '/dashboard/agent/overview';
      }
      // Agent chats (main chat interface - Chats button)
      if (normalizedPath === '/dashboard/agent') {
        return normalizedCurrent === '/dashboard/agent';
      }
      // Agent profile
      if (normalizedPath === '/dashboard/agent/profile') {
        return normalizedCurrent === '/dashboard/agent/profile';
      }
      // Agent analytics
      if (normalizedPath === '/dashboard/agent/analytics') {
        return normalizedCurrent === '/dashboard/agent/analytics';
      }
    }
    
    // Special handling for business routes
    if (user?.role === 'business_admin') {
      // Business overview (Dashboard button)
      if (normalizedPath === '/dashboard/business/overview') {
        return normalizedCurrent === '/dashboard/business/overview';
      }
      // Business main route (Business button)
      if (normalizedPath === '/dashboard/business') {
        return normalizedCurrent === '/dashboard/business' || normalizedCurrent === '/dashboard/business/overview';
      }
      // Business agents
      if (normalizedPath === '/dashboard/business/agents') {
        return normalizedCurrent === '/dashboard/business/agents';
      }
      // Business chats
      if (normalizedPath === '/dashboard/business/chats') {
        return normalizedCurrent === '/dashboard/business/chats';
      }
      // Business settings
      if (normalizedPath === '/dashboard/business/settings') {
        return normalizedCurrent === '/dashboard/business/settings';
      }
    }
    
    // Default behavior for other paths
    return normalizedCurrent.startsWith(normalizedPath);
  };

  const drawer = (
    <Box sx={{ 
      bgcolor: colors.primary,
      height: '100%',
      color: 'white'
    }}>
      {/* Header */}
      <Box sx={{ 
        p: 3, 
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        bgcolor: colors.secondary
      }}>
        <Box display="flex" alignItems="center" gap={2}>
          <Avatar sx={{ 
            bgcolor: 'rgba(255,255,255,0.2)', 
            color: 'white',
            fontWeight: 'bold',
            border: '2px solid rgba(255,255,255,0.3)'
          }}>
            S
          </Avatar>
          <Box>
            <Typography variant="h6" sx={{ 
              fontWeight: 700, 
              color: 'white',
              fontSize: '1.1rem'
            }}>
              SmartSupport
            </Typography>
            <Typography variant="caption" sx={{ 
              color: 'rgba(255,255,255,0.7)',
              fontSize: '0.75rem'
            }}>
              {user?.business_name || 'Support Platform'}
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* User Info */}
      <Box sx={{ p: 2, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
        <Box display="flex" alignItems="center" gap={2}>
          <Avatar sx={{ 
            width: 32, 
            height: 32,
            bgcolor: 'rgba(255,255,255,0.15)',
            color: 'white',
            fontSize: '0.875rem'
          }}>
            {(user?.full_name?.[0] || user?.username?.[0] || 'U').toUpperCase()}
          </Avatar>
          <Box>
            <Typography variant="body2" sx={{ 
              color: 'white',
              fontWeight: 500,
              fontSize: '0.875rem'
            }}>
              {user?.full_name || user?.username}
            </Typography>
            <Typography variant="caption" sx={{ 
              color: 'rgba(255,255,255,0.7)',
              fontSize: '0.75rem',
              textTransform: 'capitalize'
            }}>
              {user?.role?.replace('_', ' ')}
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Navigation */}
      <List sx={{ px: 1, py: 2 }}>
        {navigationItems.map((item) => {
          const isActive = isPathActive(item.path);
          return (
            <ListItem key={item.text} disablePadding sx={{ mb: 0.5 }}>
              <Tooltip title={item.text} placement="right">
                <ListItemButton
                  selected={isActive}
                  onClick={() => navigate(item.path)}
                  sx={{
                    borderRadius: 2,
                    mx: 1,
                    color: isActive ? colors.primary : 'rgba(255,255,255,0.8)',
                    bgcolor: isActive ? 'white' : 'transparent',
                    '&:hover': {
                      bgcolor: isActive ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.1)',
                      color: isActive ? colors.primary : 'white'
                    },
                    '&.Mui-selected': {
                      bgcolor: 'white',
                      color: colors.primary,
                      '&:hover': {
                        bgcolor: 'rgba(255,255,255,0.95)',
                      },
                    },
                    transition: 'all 0.2s ease-in-out',
                    minHeight: 48
                  }}
                >
                  <ListItemIcon sx={{ 
                    color: 'inherit',
                    minWidth: 40
                  }}>
                    {item.badge ? (
                      <Badge 
                        badgeContent={item.badge} 
                        color="error"
                        sx={{
                          '& .MuiBadge-badge': {
                            fontSize: '0.625rem',
                            height: 16,
                            minWidth: 16
                          }
                        }}
                      >
                        {item.icon}
                      </Badge>
                    ) : (
                      item.icon
                    )}
                  </ListItemIcon>
                  <ListItemText 
                    primary={item.text}
                    primaryTypographyProps={{
                      fontSize: '0.875rem',
                      fontWeight: isActive ? 600 : 500
                    }}
                  />
                </ListItemButton>
              </Tooltip>
            </ListItem>
          );
        })}
      </List>


      {/* Logout Button */}
      <Box sx={{ 
        position: 'absolute',
        bottom: 20,
        left: 0,
        right: 0,
        px: 1
      }}>
        <ListItem disablePadding>
          <ListItemButton
            onClick={handleLogout}
            sx={{
              borderRadius: 2,
              mx: 1,
              color: 'rgba(255,255,255,0.8)',
              bgcolor: 'transparent',
              '&:hover': {
                bgcolor: 'rgba(220, 53, 69, 0.1)',
                color: '#ff6b6b'
              },
              transition: 'all 0.2s ease-in-out',
              minHeight: 48
            }}
          >
            <ListItemIcon sx={{ 
              color: 'inherit',
              minWidth: 40
            }}>
              <LogoutIcon />
            </ListItemIcon>
            <ListItemText 
              primary="Logout"
              primaryTypographyProps={{
                fontSize: '0.875rem',
                fontWeight: 500
              }}
            />
          </ListItemButton>
        </ListItem>
      </Box>

      {/* Footer */}
      <Box sx={{ 
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        p: 2,
        borderTop: '1px solid rgba(255,255,255,0.1)'
      }}>
        <Typography variant="caption" sx={{ 
          color: 'rgba(255,255,255,0.6)',
          fontSize: '0.7rem'
        }}>
          © 2024 SmartSupport
        </Typography>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <CssBaseline />
      {/* Mobile header only */}
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          display: { xs: 'block', sm: 'none' },
          bgcolor: colors.primary,
          color: 'white',
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2 }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap component="div">
            SmartSupport
          </Typography>
        </Toolbar>
      </AppBar>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleProfileMenuClose}
        onClick={handleProfileMenuClose}
        PaperProps={{
          elevation: 0,
          sx: {
            overflow: 'visible',
            filter: 'drop-shadow(0px 2px 8px rgba(0,0,0,0.32))',
            mt: 1.5,
            '& .MuiAvatar-root': {
              width: 32,
              height: 32,
              ml: -0.5,
              mr: 1,
            },
          },
        }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <MenuItem onClick={() => navigate('/profile')}>
          <AccountCircle sx={{ mr: 1 }} />
          Profile
        </MenuItem>
        <MenuItem onClick={() => navigate('/settings')}>
          <SettingsIcon sx={{ mr: 1 }} />
          Settings
        </MenuItem>
        <Divider />
        <MenuItem onClick={handleLogout}>
          <LogoutIcon sx={{ mr: 1 }} />
          Logout
        </MenuItem>
      </Menu>

      <Box
        component="nav"
        sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}
        aria-label="navigation"
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            display: { xs: 'block', sm: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', sm: 'block' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 2, sm: 3 },
          pt: { xs: 10, sm: 3 }, // Add top padding for mobile header
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          minHeight: '100vh',
          backgroundColor: colors.background,
        }}
      >
        {children}
      </Box>
    </Box>
  );
};

export default Layout;
