import React, { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardActions,
  Typography,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
  Chip,
  Alert,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Select,
  FormControl,
  InputLabel,
  Avatar,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  MoreVert as MoreVertIcon,
  Person as PersonIcon,
  AdminPanelSettings as AdminIcon,
  Support as SupportIcon,
  Business as BusinessIcon,
  Block as BlockIcon,
  Check as CheckIcon,
} from '@mui/icons-material';
import { DataGrid, GridColDef, GridRenderCellParams } from '@mui/x-data-grid';
import { Business, User } from '../../../types';
import { userService } from '../../../services/api';

interface UserManagementProps {
  users: User[];
  businesses: Business[];
  onUsersChange: (users: User[]) => void;
  onRefresh: () => void;
}

interface UserFormData {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'super_admin' | 'business_admin' | 'support_agent';
  business: string | null;
  password?: string;
}

const UserManagement: React.FC<UserManagementProps> = ({
  users,
  businesses,
  onRefresh,
}) => {
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [openDialog, setOpenDialog] = useState(false);
  const [dialogMode, setDialogMode] = useState<'create' | 'edit'>('create');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [formData, setFormData] = useState<UserFormData>({
    username: '',
    email: '',
    first_name: '',
    last_name: '',
    role: 'support_agent',
    business: null,
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [menuUserId, setMenuUserId] = useState<string | null>(null);

  const handleOpenCreateDialog = () => {
    setDialogMode('create');
    setSelectedUser(null);
    setFormData({
      username: '',
      email: '',
      first_name: '',
      last_name: '',
      role: 'support_agent',
      business: businesses && businesses.length > 0 ? businesses[0]?.id || null : null,
      password: '',
    });
    setOpenDialog(true);
  };

  const handleOpenEditDialog = (user: User) => {
    setDialogMode('edit');
    setSelectedUser(user);
    setFormData({
      username: user.username,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      business: user.business,
      password: '',
    });
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedUser(null);
    setError(null);
  };

  const handleFormSubmit = async () => {
    setLoading(true);
    setError(null);

    try {
      const userData = {
        ...formData,
        // Only include password for create operations or if it's been changed
        ...(dialogMode === 'create' && formData.password && { password: formData.password }),
        ...(formData.role === 'super_admin' && { business: null }),
      };

      if (dialogMode === 'create') {
        const response = await userService.createUser(userData);
        if (response.status) {
          onRefresh();
        }
      } else if (dialogMode === 'edit' && selectedUser) {
        // Remove password from update if it's empty
        if (!userData.password) {
          delete userData.password;
        }
        const response = await userService.updateUser(selectedUser.id, userData);
        if (response.status) {
          onRefresh();
        }
      }
      handleCloseDialog();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await userService.deleteUser(userId);
      if (response.status) {
        onRefresh();
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Delete failed');
    }
  };

  const handleMenuClick = (event: React.MouseEvent<HTMLElement>, userId: string) => {
    setAnchorEl(event.currentTarget);
    setMenuUserId(userId);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setMenuUserId(null);
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'super_admin':
        return <AdminIcon color="error" />;
      case 'business_admin':
        return <BusinessIcon color="warning" />;
      case 'support_agent':
        return <SupportIcon color="info" />;
      default:
        return <PersonIcon />;
    }
  };

  const getRoleColor = (role: string): 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' => {
    switch (role) {
      case 'super_admin':
        return 'error';
      case 'business_admin':
        return 'warning';
      case 'support_agent':
        return 'info';
      default:
        return 'default';
    }
  };

  const columns: GridColDef[] = [
    {
      field: 'full_name',
      headerName: 'Full Name',
      flex: 1,
      minWidth: 200,
      renderCell: (params: GridRenderCellParams) => (
        <Box display="flex" alignItems="center" gap={1}>
          <Avatar sx={{ width: 32, height: 32 }}>
            {params.row.first_name?.[0]}{params.row.last_name?.[0]}
          </Avatar>
          <Box>
            <Typography variant="body2" fontWeight="medium">
              {`${params.row.first_name} ${params.row.last_name}`}
            </Typography>
            <Typography variant="caption" color="textSecondary">
              @{params.row.username}
            </Typography>
          </Box>
        </Box>
      ),
    },
    {
      field: 'email',
      headerName: 'Email',
      flex: 1,
      minWidth: 200,
    },
    {
      field: 'role',
      headerName: 'Role',
      width: 150,
      renderCell: (params: GridRenderCellParams) => (
        <Chip
          label={params.value.replace('_', ' ').toUpperCase()}
          color={getRoleColor(params.value)}
          size="small"
          icon={getRoleIcon(params.value)}
        />
      ),
    },
    {
      field: 'business_name',
      headerName: 'Business',
      width: 150,
    },
    {
      field: 'is_active',
      headerName: 'Status',
      width: 100,
      renderCell: (params: GridRenderCellParams) => (
        <Chip
          label={params.value ? 'Active' : 'Inactive'}
          color={params.value ? 'success' : 'default'}
          size="small"
          icon={params.value ? <CheckIcon /> : <BlockIcon />}
        />
      ),
    },
    {
      field: 'created_at',
      headerName: 'Created',
      width: 120,
      renderCell: (params: GridRenderCellParams) => (
        new Date(params.value).toLocaleDateString()
      ),
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 120,
      sortable: false,
      renderCell: (params: GridRenderCellParams) => (
        <IconButton
          onClick={(e) => handleMenuClick(e, params.row.id)}
          size="small"
        >
          <MoreVertIcon />
        </IconButton>
      ),
    },
  ];

  const UserCard: React.FC<{ user: User }> = ({ user }) => (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <CardContent sx={{ flexGrow: 1 }}>
        <Box display="flex" alignItems="center" mb={2}>
          <Avatar sx={{ mr: 2 }}>
            {user.first_name?.[0]}{user.last_name?.[0]}
          </Avatar>
          <Box>
            <Typography variant="h6" component="div">
              {user.first_name} {user.last_name}
            </Typography>
            <Typography color="textSecondary" gutterBottom>
              @{user.username}
            </Typography>
          </Box>
        </Box>
        
        <Typography variant="body2" color="textSecondary" gutterBottom>
          {user.email}
        </Typography>
        
        <Box display="flex" gap={1} mb={2}>
          <Chip
            label={user.role.replace('_', ' ').toUpperCase()}
            color={getRoleColor(user.role)}
            size="small"
            icon={getRoleIcon(user.role)}
          />
          <Chip
            label={user.is_active ? 'Active' : 'Inactive'}
            color={user.is_active ? 'success' : 'default'}
            size="small"
            icon={user.is_active ? <CheckIcon /> : <BlockIcon />}
          />
        </Box>
        
        {user.business_name && (
          <Typography variant="body2" color="textSecondary">
            Business: {user.business_name}
          </Typography>
        )}
      </CardContent>
      <CardActions>
        <Button 
          size="small" 
          startIcon={<EditIcon />}
          onClick={() => handleOpenEditDialog(user)}
        >
          Edit
        </Button>
        <Button 
          size="small" 
          color="error" 
          startIcon={<DeleteIcon />}
          onClick={() => handleDeleteUser(user.id)}
        >
          Delete
        </Button>
      </CardActions>
    </Card>
  );

  return (
    <Box>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h5">
          User Management ({users.length})
        </Typography>
        <Box display="flex" gap={2}>
          <Button
            variant={viewMode === 'grid' ? 'contained' : 'outlined'}
            onClick={() => setViewMode('grid')}
            size="small"
          >
            Grid View
          </Button>
          <Button
            variant={viewMode === 'table' ? 'contained' : 'outlined'}
            onClick={() => setViewMode('table')}
            size="small"
          >
            Table View
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleOpenCreateDialog}
          >
            Add User
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Content */}
      {viewMode === 'grid' ? (
        <Grid container spacing={3}>
          {users.map((user) => (
            <Grid item xs={12} sm={6} md={4} key={user.id}>
              <UserCard user={user} />
            </Grid>
          ))}
        </Grid>
      ) : (
        <Box sx={{ height: 600 }}>
          <DataGrid
            rows={users}
            columns={columns}
            initialState={{
              pagination: {
                paginationModel: { pageSize: 10 },
              },
            }}
            pageSizeOptions={[10, 25, 50]}
            disableRowSelectionOnClick
            checkboxSelection={false}
          />
        </Box>
      )}

      {/* Action Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem
          onClick={() => {
            const user = users.find(u => u.id === menuUserId);
            if (user) handleOpenEditDialog(user);
            handleMenuClose();
          }}
        >
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            if (menuUserId) handleDeleteUser(menuUserId);
            handleMenuClose();
          }}
        >
          <ListItemIcon>
            <DeleteIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Delete</ListItemText>
        </MenuItem>
      </Menu>

      {/* Create/Edit Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {dialogMode === 'create' ? 'Create New User' : 'Edit User'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
            {error && (
              <Alert severity="error">
                {error}
              </Alert>
            )}
            
            <TextField
              label="Username"
              value={formData.username}
              onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
              fullWidth
              required
            />
            
            <Box display="flex" gap={2}>
              <TextField
                label="First Name"
                value={formData.first_name}
                onChange={(e) => setFormData(prev => ({ ...prev, first_name: e.target.value }))}
                fullWidth
                required
              />
              <TextField
                label="Last Name"
                value={formData.last_name}
                onChange={(e) => setFormData(prev => ({ ...prev, last_name: e.target.value }))}
                fullWidth
                required
              />
            </Box>
            
            <TextField
              label="Email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
              fullWidth
              required
            />
            
            <FormControl fullWidth required>
              <InputLabel>Role</InputLabel>
              <Select
                value={formData.role}
                label="Role"
                onChange={(e) => setFormData(prev => ({ ...prev, role: e.target.value as any }))}
              >
                <MenuItem value="super_admin">Super Admin</MenuItem>
                <MenuItem value="business_admin">Business Admin</MenuItem>
                <MenuItem value="support_agent">Support Agent</MenuItem>
              </Select>
            </FormControl>
            
            {formData.role !== 'super_admin' && (
              <FormControl fullWidth required>
                <InputLabel>Business</InputLabel>
                <Select
                  value={formData.business || ''}
                  label="Business"
                  onChange={(e) => setFormData(prev => ({ ...prev, business: e.target.value }))}
                >
                  {businesses.map((business) => (
                    <MenuItem key={business.id} value={business.id}>
                      {business.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
            
            {dialogMode === 'create' && (
              <TextField
                label="Password"
                type="password"
                value={formData.password || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                fullWidth
                required
                helperText="Minimum 8 characters"
              />
            )}
            
            {dialogMode === 'edit' && (
              <TextField
                label="New Password (optional)"
                type="password"
                value={formData.password || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                fullWidth
                helperText="Leave empty to keep current password"
              />
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button 
            onClick={handleFormSubmit} 
            variant="contained" 
            disabled={loading}
          >
            {loading ? 'Saving...' : (dialogMode === 'create' ? 'Create' : 'Save')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default UserManagement;
