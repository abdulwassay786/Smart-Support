import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  TextField,
  Switch,
  FormControlLabel,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Alert,
  Divider,
  Avatar,
  Card,
  CardContent,
  CircularProgress,
} from '@mui/material';
import {
  Person as PersonIcon,
  Save as SaveIcon,
  Notifications as NotificationsIcon,
} from '@mui/icons-material';
import { useAuth } from '../../../contexts/AuthContext';
import { userService } from '../../../services/api';
import { User, ApiResponse } from '../../../types';
import PageHeader from '../../common/PageHeader';

interface AgentProfileProps {
  agent?: any; // Keep for compatibility, but we'll use auth context instead
}

const timezones = [
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'America/Toronto', label: 'Toronto (ET)' },
  { value: 'America/Vancouver', label: 'Vancouver (PT)' },
  { value: 'Europe/London', label: 'London (GMT)' },
  { value: 'Europe/Paris', label: 'Paris (CET)' },
  { value: 'Europe/Berlin', label: 'Berlin (CET)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
  { value: 'Asia/Shanghai', label: 'Shanghai (CST)' },
  { value: 'Australia/Sydney', label: 'Sydney (AEDT)' },
  { value: 'UTC', label: 'UTC' },
];

const AgentProfile: React.FC<AgentProfileProps> = () => {
  const { user, updateUser } = useAuth();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    phone_number: '',
    timezone: 'America/New_York',
    email_notifications: true,
    desktop_notifications: true,
    sound_notifications: true,
  });

  // Initialize form data when user is available
  useEffect(() => {
    if (user) {
      setFormData({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        phone_number: user.phone_number || '',
        timezone: user.timezone || 'America/New_York',
        email_notifications: user.email_notifications ?? true,
        desktop_notifications: user.desktop_notifications ?? true,
        sound_notifications: user.sound_notifications ?? true,
      });
    }
  }, [user]);

  const handleInputChange = (field: string) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = event.target.type === 'checkbox' 
      ? (event.target as HTMLInputElement).checked 
      : event.target.value;
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSelectChange = (field: string) => (event: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: event.target.value
    }));
  };

  const handleSwitchChange = (field: string) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [field]: event.target.checked
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) return;

    setSaving(true);
    setError(null);

    try {
      const response: ApiResponse<User> = await userService.updateUser(user.id, formData);
      
      if (response.status) {
        // Update the user in auth context
        const updatedUser = { ...user, ...response.data };
        updateUser(updatedUser);
        
        alert('Profile updated successfully!');
      } else {
        const errorMsg = response.message || 'Failed to update profile';
        setError(errorMsg);
        alert(errorMsg);
      }
    } catch (error: any) {
      console.error('Error updating profile:', error);
      const errorMsg = error.response?.data?.message || 'An error occurred while updating your profile';
      setError(errorMsg);
      alert(errorMsg);
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <>
      <PageHeader
        title="Agent Profile"
        subtitle="Manage your personal information and preferences"
        badge={{
          label: user.role?.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Agent',
          color: 'primary'
        }}
      />
      
      <form onSubmit={handleSubmit}>
        <Grid container spacing={3}>
          {/* Profile Information Card */}
          <Grid item xs={12} md={8}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2} mb={3}>
                  <PersonIcon color="primary" />
                  <Typography variant="h6">Personal Information</Typography>
                </Box>
                
                <Grid container spacing={3}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="First Name"
                      value={formData.first_name}
                      onChange={handleInputChange('first_name')}
                      required
                      variant="outlined"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Last Name"
                      value={formData.last_name}
                      onChange={handleInputChange('last_name')}
                      required
                      variant="outlined"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Phone Number"
                      value={formData.phone_number}
                      onChange={handleInputChange('phone_number')}
                      placeholder="+1234567890"
                      variant="outlined"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth variant="outlined">
                      <InputLabel>Timezone</InputLabel>
                      <Select
                        value={formData.timezone}
                        onChange={handleSelectChange('timezone')}
                        label="Timezone"
                      >
                        {timezones.map((tz) => (
                          <MenuItem key={tz.value} value={tz.value}>
                            {tz.label}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          {/* Profile Summary Card */}
          <Grid item xs={12} md={4}>
            <Card>
              <CardContent>
                <Box display="flex" flexDirection="column" alignItems="center" textAlign="center">
                  <Avatar
                    sx={{ width: 80, height: 80, mb: 2, bgcolor: 'primary.main' }}
                  >
                    {user.first_name?.charAt(0) || user.username?.charAt(0) || 'A'}
                  </Avatar>
                  <Typography variant="h6">{user.full_name || user.username}</Typography>
                  <Typography variant="body2" color="textSecondary" gutterBottom>
                    {user.email}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    {user.role?.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </Typography>
                  
                  <Divider sx={{ width: '100%', my: 2 }} />
                  
                  <Box width="100%" textAlign="left">
                    <Typography variant="body2" color="textSecondary" gutterBottom>
                      <strong>Business:</strong> {user.business_name || 'N/A'}
                    </Typography>
                    <Typography variant="body2" color="textSecondary" gutterBottom>
                      <strong>Username:</strong> {user.username}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      <strong>Member since:</strong> {new Date(user.created_at).toLocaleDateString()}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Notification Preferences */}
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2} mb={3}>
                  <NotificationsIcon color="primary" />
                  <Typography variant="h6">Notification Preferences</Typography>
                </Box>
                
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={4}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={formData.email_notifications}
                          onChange={handleSwitchChange('email_notifications')}
                          color="primary"
                        />
                      }
                      label="Email Notifications"
                    />
                    <Typography variant="body2" color="textSecondary">
                      Receive notifications via email
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={formData.desktop_notifications}
                          onChange={handleSwitchChange('desktop_notifications')}
                          color="primary"
                        />
                      }
                      label="Desktop Notifications"
                    />
                    <Typography variant="body2" color="textSecondary">
                      Show browser notifications
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={formData.sound_notifications}
                          onChange={handleSwitchChange('sound_notifications')}
                          color="primary"
                        />
                      }
                      label="Sound Notifications"
                    />
                    <Typography variant="body2" color="textSecondary">
                      Play sound for new messages
                    </Typography>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          {/* Error Alert */}
          {error && (
            <Grid item xs={12}>
              <Alert severity="error" onClose={() => setError(null)}>
                {error}
              </Alert>
            </Grid>
          )}

          {/* Save Button */}
          <Grid item xs={12}>
            <Box display="flex" justifyContent="flex-end" gap={2}>
              <Button
                type="submit"
                variant="contained"
                startIcon={saving ? <CircularProgress size={20} /> : <SaveIcon />}
                disabled={saving}
                size="large"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </Box>
          </Grid>
        </Grid>
      </form>

    </>
  );
};

export default AgentProfile;
