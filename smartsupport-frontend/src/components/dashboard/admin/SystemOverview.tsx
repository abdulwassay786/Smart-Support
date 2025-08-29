import React from 'react';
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
  Chip,
  LinearProgress
} from '@mui/material';
import {
  Storage as StorageIcon,
  Memory as MemoryIcon,
  Speed as SpeedIcon,
  CloudDone as CloudIcon,
  Security as SecurityIcon,
  Warning as WarningIcon,
  CheckCircle as CheckIcon
} from '@mui/icons-material';

const SystemOverview: React.FC = () => {
  // Mock system data
  const systemMetrics = {
    cpuUsage: 45,
    memoryUsage: 62,
    diskUsage: 38,
    networkLatency: '12ms',
    uptime: '99.9%',
    activeConnections: 1247
  };

  const systemHealth = [
    { name: 'Database', status: 'healthy', icon: <StorageIcon />, details: 'All queries responding normally' },
    { name: 'API Server', status: 'healthy', icon: <CloudIcon />, details: 'All endpoints operational' },
    { name: 'WebSocket Service', status: 'healthy', icon: <SpeedIcon />, details: 'Real-time messaging active' },
    { name: 'Security Systems', status: 'healthy', icon: <SecurityIcon />, details: 'All security checks passing' },
    { name: 'Backup System', status: 'warning', icon: <WarningIcon />, details: 'Last backup completed 25h ago' }
  ];

  const recentEvents = [
    { time: '2 minutes ago', event: 'System health check completed successfully', type: 'info' },
    { time: '15 minutes ago', event: 'Database optimization completed', type: 'success' },
    { time: '1 hour ago', event: 'New user registration: business@example.com', type: 'info' },
    { time: '2 hours ago', event: 'Scheduled backup initiated', type: 'info' },
    { time: '4 hours ago', event: 'System restart completed', type: 'warning' }
  ];

  const MetricCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; color: string; progress?: number }> = ({
    title, value, icon, color, progress
  }) => (
    <Card>
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
          <Box>
            <Typography color="textSecondary" gutterBottom variant="body2">
              {title}
            </Typography>
            <Typography variant="h4" component="div">
              {value}{progress !== undefined && '%'}
            </Typography>
          </Box>
          <Box color={color}>
            {icon}
          </Box>
        </Box>
        {progress !== undefined && (
          <LinearProgress 
            variant="determinate" 
            value={progress} 
            sx={{ 
              height: 6, 
              borderRadius: 3,
              backgroundColor: 'grey.200',
              '& .MuiLinearProgress-bar': {
                backgroundColor: color
              }
            }} 
          />
        )}
      </CardContent>
    </Card>
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'success';
      case 'warning': return 'warning';
      case 'error': return 'error';
      default: return 'default';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy': return <CheckIcon />;
      case 'warning': return <WarningIcon />;
      case 'error': return <WarningIcon />;
      default: return <CheckIcon />;
    }
  };

  const getEventColor = (type: string) => {
    switch (type) {
      case 'success': return 'success.main';
      case 'warning': return 'warning.main';
      case 'error': return 'error.main';
      default: return 'primary.main';
    }
  };

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        System Overview
      </Typography>
      <Typography variant="body1" color="textSecondary" paragraph>
        Monitor system performance, health status, and recent activity.
      </Typography>

      {/* System Metrics */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={4}>
          <MetricCard
            title="CPU Usage"
            value={systemMetrics.cpuUsage}
            icon={<SpeedIcon fontSize="large" />}
            color="#1976d2"
            progress={systemMetrics.cpuUsage}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <MetricCard
            title="Memory Usage"
            value={systemMetrics.memoryUsage}
            icon={<MemoryIcon fontSize="large" />}
            color="#ff9800"
            progress={systemMetrics.memoryUsage}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <MetricCard
            title="Disk Usage"
            value={systemMetrics.diskUsage}
            icon={<StorageIcon fontSize="large" />}
            color="#4caf50"
            progress={systemMetrics.diskUsage}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <MetricCard
            title="Network Latency"
            value={systemMetrics.networkLatency}
            icon={<SpeedIcon fontSize="large" />}
            color="#9c27b0"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <MetricCard
            title="System Uptime"
            value={systemMetrics.uptime}
            icon={<CloudIcon fontSize="large" />}
            color="#2e7d32"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <MetricCard
            title="Active Connections"
            value={systemMetrics.activeConnections}
            icon={<SpeedIcon fontSize="large" />}
            color="#1565c0"
          />
        </Grid>
      </Grid>

      {/* System Health and Recent Events */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              System Health
            </Typography>
            <List>
              {systemHealth.map((service, index) => (
                <ListItem key={index} divider={index < systemHealth.length - 1}>
                  <ListItemIcon>
                    {service.icon}
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Box display="flex" alignItems="center" justifyContent="space-between">
                        <Typography variant="body1" fontWeight="medium">
                          {service.name}
                        </Typography>
                        <Chip
                          label={service.status}
                          size="small"
                          color={getStatusColor(service.status) as any}
                          variant="outlined"
                          icon={getStatusIcon(service.status)}
                        />
                      </Box>
                    }
                    secondary={service.details}
                  />
                </ListItem>
              ))}
            </List>
          </Paper>
        </Grid>
        
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Recent System Events
            </Typography>
            <List>
              {recentEvents.map((event, index) => (
                <ListItem key={index} divider={index < recentEvents.length - 1}>
                  <ListItemIcon>
                    <Box
                      width={12}
                      height={12}
                      borderRadius="50%"
                      bgcolor={getEventColor(event.type)}
                    />
                  </ListItemIcon>
                  <ListItemText
                    primary={event.event}
                    secondary={event.time}
                  />
                </ListItem>
              ))}
            </List>
          </Paper>
        </Grid>
      </Grid>

      {/* System Information */}
      <Grid container spacing={3} sx={{ mt: 4 }}>
        <Grid item xs={12}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              System Information
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6} md={3}>
                <Typography variant="body2" color="textSecondary">
                  Platform
                </Typography>
                <Typography variant="body1" fontWeight="medium">
                  SmartSupport v2.1.0
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Typography variant="body2" color="textSecondary">
                  Server OS
                </Typography>
                <Typography variant="body1" fontWeight="medium">
                  Ubuntu 20.04 LTS
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Typography variant="body2" color="textSecondary">
                  Database
                </Typography>
                <Typography variant="body1" fontWeight="medium">
                  PostgreSQL 13.8
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Typography variant="body2" color="textSecondary">
                  Last Updated
                </Typography>
                <Typography variant="body1" fontWeight="medium">
                  2024-01-15
                </Typography>
              </Grid>
            </Grid>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default SystemOverview;
