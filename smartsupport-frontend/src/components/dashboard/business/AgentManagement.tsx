import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  Grid,
  Card,
  CardContent,
  Avatar
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Person as PersonIcon,
  Email as EmailIcon,
  Circle as CircleIcon
} from '@mui/icons-material';
import { User, AgentStatus } from '../../../types';
import { userService, agentService } from '../../../services/api';
import PageHeader from '../../common/PageHeader';

interface AgentManagementProps {
  businessId: string;
}

const AgentManagement: React.FC<AgentManagementProps> = ({ businessId }) => {
  const [agents, setAgents] = useState<User[]>([]);
  const [agentStatuses, setAgentStatuses] = useState<Map<string, { status: string; activeChats: number }>>(new Map());
  const [openDialog, setOpenDialog] = useState(false);
  const [editingAgent, setEditingAgent] = useState<User | null>(null);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    first_name: '',
    last_name: '',
    password: '',
    role: 'support_agent'
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadAgents();
    loadAgentStatuses();
  }, [businessId]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadAgents = async () => {
    try {
      const response: any = await userService.getUsers();
      
      // Handle the correct API response structure: {results: Array} instead of {status: boolean, data: Array}
      if (response && response.results) {
        // Filter agents for this business
        const businessAgents = response.results.filter((user: User) => 
          user.role === 'support_agent' && user.business === businessId
        );
        setAgents(businessAgents);
      }
    } catch (error) {
      console.error('Error loading agents:', error);
      setError('Failed to load agents');
    }
  };

  const loadAgentStatuses = async () => {
    try {
      const response = await agentService.getAgentStatuses();
      const statusMap = new Map();
      
      if (response.results) {
        response.results.forEach((agentStatus: AgentStatus) => {
          statusMap.set(agentStatus.id, {
            status: agentStatus.agent_status?.status || 'offline',
            activeChats: agentStatus.agent_status?.current_chat_count || 0
          });
        });
      }
      
      setAgentStatuses(statusMap);
    } catch (error) {
      console.error('Error loading agent statuses:', error);
      // Keep existing statuses or use defaults
    }
  };

  const handleOpenDialog = (agent?: User) => {
    if (agent) {
      setEditingAgent(agent);
      setFormData({
        username: agent.username,
        email: agent.email,
        first_name: agent.first_name,
        last_name: agent.last_name,
        password: '',
        role: agent.role
      });
    } else {
      setEditingAgent(null);
      setFormData({
        username: '',
        email: '',
        first_name: '',
        last_name: '',
        password: '',
        role: 'support_agent'
      });
    }
    setOpenDialog(true);
    setError('');
    setSuccess('');
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingAgent(null);
    setFormData({
      username: '',
      email: '',
      first_name: '',
      last_name: '',
      password: '',
      role: 'support_agent'
    });
    setError('');
  };

  const handleSubmit = async () => {
    if (!formData.username || !formData.email || !formData.first_name || !formData.last_name) {
      setError('All fields except password are required');
      return;
    }

    if (!editingAgent && !formData.password) {
      setError('Password is required for new agents');
      return;
    }

    try {
      const userData = {
        username: formData.username,
        email: formData.email,
        password: formData.password,
        password_confirm: formData.password, // API expects password confirmation
        first_name: formData.first_name,
        last_name: formData.last_name,
        role: formData.role as 'super_admin' | 'business_admin' | 'support_agent',
        business: businessId,
        timezone: 'America/New_York', // Default timezone
        email_notifications: true,
        desktop_notifications: true,
        sound_notifications: true,
        is_active_agent: true
      };

      if (editingAgent) {
        // Update existing agent
        const response: any = await userService.updateUser(
          editingAgent.id,
          userData
        );
        if (response.status) {
          setSuccess('Agent updated successfully');
          loadAgents();
          handleCloseDialog();
        } else {
          setError(response.message || 'Failed to update agent');
        }
      } else {
        // Create new agent
        const response: any = await userService.createUser(userData);
        console.log('Create user response:', response);
        if (response.status) {
          setSuccess('Agent created successfully');
          loadAgents();
          handleCloseDialog();
        } else {
          setError(response.message || 'Failed to create agent');
        }
      }
    } catch (error: any) {
      console.error('Error saving agent:', error);
      setError(error.response?.data?.message || error.message || 'Failed to save agent');
    }
  };

  const handleDelete = async (agentId: string) => {
    if (!window.confirm('Are you sure you want to delete this agent? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await userService.deleteUser(agentId);
      if (response.status) {
        setSuccess('Agent deleted successfully');
        loadAgents();
      } else {
        setError('Failed to delete agent');
      }
    } catch (error) {
      console.error('Error deleting agent:', error);
      setError('Failed to delete agent');
    }
  };

  const handleInputChange = (field: string) => (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: event.target.value
    }));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online': return '#4caf50';
      case 'busy': return '#ff9800';
      case 'away': return '#2196f3';
      case 'offline': return '#757575';
      default: return '#757575';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'online': return 'Online';
      case 'busy': return 'Busy';
      case 'away': return 'Away';
      case 'offline': return 'Offline';
      case 'break': return 'Break';
      default: return 'Unknown';
    }
  };

  const activeAgents = agents.filter(agent => {
    const status = agentStatuses.get(agent.id);
    return status && status.status !== 'offline' && status.status !== 'break' && status.status !== 'away';
  }).length;

  const totalActiveChats = Array.from(agentStatuses.values())
    .reduce((sum, status) => sum + status.activeChats, 0);

  return (
    <>
      <PageHeader
        title="Agent Management"
        subtitle="Manage your support team members and their permissions"
        badge={{
          label: `${activeAgents}/${agents.length} Active`,
          color: activeAgents > 0 ? 'success' : 'default'
        }}
        actions={
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpenDialog()}
            sx={{
              borderRadius: 2,
              textTransform: 'none',
              fontWeight: 600
            }}
          >
            Add Agent
          </Button>
        }
      />

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={2}>
                <PersonIcon color="primary" />
                <Box>
                  <Typography variant="h5">{agents.length}</Typography>
                  <Typography color="textSecondary">Total Agents</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={2}>
                <CircleIcon sx={{ color: '#4caf50' }} />
                <Box>
                  <Typography variant="h5">{activeAgents}</Typography>
                  <Typography color="textSecondary">Online Now</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={2}>
                <PersonIcon color="info" />
                <Box>
                  <Typography variant="h5">{totalActiveChats}</Typography>
                  <Typography color="textSecondary">Active Chats</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Agents Table */}
      <Paper>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Agent</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Active Chats</TableCell>
                <TableCell>Joined</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {agents.map((agent) => {
                const status = agentStatuses.get(agent.id) || { status: 'offline', activeChats: 0 };
                return (
                  <TableRow key={agent.id}>
                    <TableCell>
                      <Box display="flex" alignItems="center" gap={2}>
                        <Avatar>
                          {agent.full_name.charAt(0)}
                        </Avatar>
                        <Box>
                          <Typography fontWeight="medium">
                            {agent.full_name}
                          </Typography>
                          <Typography variant="caption" color="textSecondary">
                            @{agent.username}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box display="flex" alignItems="center" gap={1}>
                        <EmailIcon fontSize="small" color="action" />
                        {agent.email}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box display="flex" alignItems="center" gap={1}>
                        <CircleIcon 
                          sx={{ 
                            color: getStatusColor(status.status),
                            fontSize: 12
                          }} 
                        />
                        <Typography variant="body2">
                          {getStatusLabel(status.status)}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {status.activeChats}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {new Date(agent.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell align="right">
                      <IconButton
                        size="small"
                        onClick={() => handleOpenDialog(agent)}
                        title="Edit Agent"
                      >
                        <EditIcon />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDelete(agent.id)}
                        title="Delete Agent"
                      >
                        <DeleteIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                );
              })}
              {agents.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    <Typography color="textSecondary" py={4}>
                      No agents found. Add your first support agent to get started.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Add/Edit Agent Dialog */}
      <Dialog
        open={openDialog}
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {editingAgent ? 'Edit Agent' : 'Add New Agent'}
        </DialogTitle>
        <DialogContent>
          <Box display="flex" flexDirection="column" gap={3} pt={1}>
            <TextField
              label="Username"
              fullWidth
              value={formData.username}
              onChange={handleInputChange('username')}
              required
            />
            <TextField
              label="Email"
              type="email"
              fullWidth
              value={formData.email}
              onChange={handleInputChange('email')}
              required
            />
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <TextField
                  label="First Name"
                  fullWidth
                  value={formData.first_name}
                  onChange={handleInputChange('first_name')}
                  required
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Last Name"
                  fullWidth
                  value={formData.last_name}
                  onChange={handleInputChange('last_name')}
                  required
                />
              </Grid>
            </Grid>
            <TextField
              label="Password"
              type="password"
              fullWidth
              value={formData.password}
              onChange={handleInputChange('password')}
              required={!editingAgent}
              helperText={editingAgent ? "Leave blank to keep current password" : ""}
            />
          </Box>
          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSubmit}
          >
            {editingAgent ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default AgentManagement;
