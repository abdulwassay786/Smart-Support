import React, { useState } from 'react';
import {
  Box,
  Grid,
  Paper,
  Typography,
  Card,
  CardContent,
  Select,
  FormControl,
  InputLabel,
  MenuItem,
  Chip,
  useTheme,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  LinearProgress,
} from '@mui/material';
import {
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  Speed as SpeedIcon,
  Schedule as ScheduleIcon,
  Stars as StarsIcon,
  ThumbUp as ThumbUpIcon,
} from '@mui/icons-material';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Business, User, Conversation, AgentStatus } from '../../../types';

interface SystemAnalyticsProps {
  businesses: Business[];
  users: User[];
  conversations: Conversation[];
  agentStatuses: AgentStatus[];
}

interface MetricCardProps {
  title: string;
  value: string | number;
  change: number;
  icon: React.ReactNode;
  color: string;
}

const MetricCard: React.FC<MetricCardProps> = ({ title, value, change, icon, color }) => {
  const theme = useTheme();
  const isPositive = change >= 0;

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box>
            <Typography variant="h4" component="div" sx={{ fontWeight: 'bold', color }}>
              {value}
            </Typography>
            <Typography variant="body2" color="textSecondary" gutterBottom>
              {title}
            </Typography>
            <Box display="flex" alignItems="center" gap={1}>
              {isPositive ? (
                <TrendingUpIcon sx={{ color: theme.palette.success.main, fontSize: 16 }} />
              ) : (
                <TrendingDownIcon sx={{ color: theme.palette.error.main, fontSize: 16 }} />
              )}
              <Typography
                variant="body2"
                sx={{
                  color: isPositive ? theme.palette.success.main : theme.palette.error.main,
                  fontWeight: 'medium',
                }}
              >
                {Math.abs(change)}%
              </Typography>
            </Box>
          </Box>
          <Box sx={{ color, fontSize: '2.5rem', opacity: 0.7 }}>
            {icon}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
};

const SystemAnalytics: React.FC<SystemAnalyticsProps> = ({
  businesses,
  conversations,
  agentStatuses,
}) => {
  const theme = useTheme();
  const [timeRange, setTimeRange] = useState('7d');

  // Sample analytics data - in a real app, this would come from the backend
  const conversationTrends = [
    { date: '2024-01-01', total: 45, resolved: 42, pending: 3 },
    { date: '2024-01-02', total: 52, resolved: 48, pending: 4 },
    { date: '2024-01-03', total: 38, resolved: 35, pending: 3 },
    { date: '2024-01-04', total: 61, resolved: 58, pending: 3 },
    { date: '2024-01-05', total: 73, resolved: 68, pending: 5 },
    { date: '2024-01-06', total: 56, resolved: 52, pending: 4 },
    { date: '2024-01-07', total: 69, resolved: 64, pending: 5 },
  ];

  const responseTimeData = [
    { time: '00:00', avgTime: 2.3 },
    { time: '04:00', avgTime: 1.8 },
    { time: '08:00', avgTime: 3.2 },
    { time: '12:00', avgTime: 4.1 },
    { time: '16:00', avgTime: 3.8 },
    { time: '20:00', avgTime: 2.9 },
  ];

  const agentPerformance = agentStatuses.map((status) => ({
    name: `${status.first_name} ${status.last_name}`,
    conversations: Math.floor(Math.random() * 50) + 10,
    avgResponseTime: (Math.random() * 3 + 1).toFixed(1),
    satisfaction: (Math.random() * 20 + 80).toFixed(1),
    status: status.agent_status.status,
  }));

  const businessMetrics = businesses.map((business) => ({
    name: business.name,
    conversations: Math.floor(Math.random() * 200) + 50,
    users: Math.floor(Math.random() * 20) + 5,
    satisfaction: (Math.random() * 15 + 85).toFixed(1),
    growth: (Math.random() * 40 - 20).toFixed(1),
  }));

  const satisfactionData = [
    { name: 'Excellent', value: 45, color: theme.palette.success.main },
    { name: 'Good', value: 35, color: theme.palette.info.main },
    { name: 'Average', value: 15, color: theme.palette.warning.main },
    { name: 'Poor', value: 5, color: theme.palette.error.main },
  ];

  const channelDistribution = [
    { name: 'Website Widget', conversations: 156, fill: theme.palette.primary.main },
    { name: 'Email', conversations: 89, fill: theme.palette.secondary.main },
    { name: 'Mobile App', conversations: 67, fill: theme.palette.info.main },
    { name: 'Social Media', conversations: 34, fill: theme.palette.warning.main },
  ];

  return (
    <Box>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h5" component="h2">
          System Analytics
        </Typography>
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel>Time Range</InputLabel>
          <Select
            value={timeRange}
            label="Time Range"
            onChange={(e) => setTimeRange(e.target.value)}
          >
            <MenuItem value="24h">Last 24 Hours</MenuItem>
            <MenuItem value="7d">Last 7 Days</MenuItem>
            <MenuItem value="30d">Last 30 Days</MenuItem>
            <MenuItem value="90d">Last 90 Days</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {/* Key Metrics */}
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} sm={6} md={3}>
          <MetricCard
            title="Total Conversations"
            value={conversations.length}
            change={12.5}
            icon={<SpeedIcon />}
            color={theme.palette.primary.main}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <MetricCard
            title="Avg Response Time"
            value="2.3m"
            change={-5.2}
            icon={<ScheduleIcon />}
            color={theme.palette.success.main}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <MetricCard
            title="Customer Satisfaction"
            value="4.7/5"
            change={8.1}
            icon={<StarsIcon />}
            color={theme.palette.warning.main}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <MetricCard
            title="Resolution Rate"
            value="94%"
            change={3.4}
            icon={<ThumbUpIcon />}
            color={theme.palette.info.main}
          />
        </Grid>
      </Grid>

      {/* Charts */}
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Conversation Trends
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={conversationTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="total"
                  stackId="1"
                  stroke={theme.palette.primary.main}
                  fill={theme.palette.primary.main}
                  fillOpacity={0.6}
                  name="Total"
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  stackId="2"
                  stroke={theme.palette.success.main}
                  fill={theme.palette.success.main}
                  fillOpacity={0.6}
                  name="Resolved"
                />
              </AreaChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Customer Satisfaction
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={satisfactionData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${percent ? (percent * 100).toFixed(0) : 0}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {satisfactionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>

      {/* Response Time Trends */}
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Average Response Time by Hour
            </Typography>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={responseTimeData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip formatter={(value) => [`${value}m`, 'Response Time']} />
                <Line
                  type="monotone"
                  dataKey="avgTime"
                  stroke={theme.palette.secondary.main}
                  strokeWidth={3}
                  dot={{ fill: theme.palette.secondary.main, strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, stroke: theme.palette.secondary.main, strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Channel Distribution
            </Typography>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={channelDistribution} layout="horizontal">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={100} />
                <Tooltip />
                <Bar dataKey="conversations" />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>

      {/* Agent Performance */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Agent Performance
            </Typography>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Agent</TableCell>
                    <TableCell align="right">Conversations</TableCell>
                    <TableCell align="right">Avg Response</TableCell>
                    <TableCell align="right">Satisfaction</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {agentPerformance.map((agent, index) => (
                    <TableRow key={index}>
                      <TableCell component="th" scope="row">
                        {agent.name}
                      </TableCell>
                      <TableCell align="right">{agent.conversations}</TableCell>
                      <TableCell align="right">{agent.avgResponseTime}m</TableCell>
                      <TableCell align="right">
                        <Box display="flex" alignItems="center" justifyContent="flex-end">
                          {agent.satisfaction}%
                          <LinearProgress
                            variant="determinate"
                            value={parseFloat(agent.satisfaction)}
                            sx={{ width: 60, ml: 1, height: 6, borderRadius: 3 }}
                          />
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={agent.status}
                          color={
                            agent.status === 'online'
                              ? 'success'
                              : agent.status === 'busy'
                              ? 'warning'
                              : 'default'
                          }
                          size="small"
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Business Performance
            </Typography>
            <Box sx={{ maxHeight: 400, overflow: 'auto' }}>
              {businessMetrics.map((business, index) => (
                <Box key={index} sx={{ mb: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                  <Typography variant="subtitle2" fontWeight="bold">
                    {business.name}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    {business.conversations} conversations
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    {business.users} agents
                  </Typography>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mt={1}>
                    <Typography variant="body2">
                      Satisfaction: {business.satisfaction}%
                    </Typography>
                    <Chip
                      label={`${business.growth}%`}
                      color={parseFloat(business.growth) >= 0 ? 'success' : 'error'}
                      size="small"
                    />
                  </Box>
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default SystemAnalytics;
