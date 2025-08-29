import React, { useState, useEffect } from 'react';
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
  Divider,
  Switch,
  FormControlLabel,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  MoreVert as MoreVertIcon,
  Business as BusinessIcon,
  People as PeopleIcon,
  Chat as ChatIcon,
  Visibility as VisibilityIcon,
} from '@mui/icons-material';
import { DataGrid, GridColDef, GridRenderCellParams } from '@mui/x-data-grid';
import { Business, ApiResponse } from '../../../types';
import { businessService } from '../../../services/api';

interface BusinessFormData {
  name: string;
  email: string;
  phone: string;
  website: string;
}

const BusinessManagement: React.FC = () => {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [openDialog, setOpenDialog] = useState(false);
  const [dialogMode, setDialogMode] = useState<'create' | 'edit'>('create');
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
  const [formData, setFormData] = useState<BusinessFormData>({
    name: '',
    email: '',
    phone: '',
    website: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [menuBusinessId, setMenuBusinessId] = useState<string | null>(null);

  useEffect(() => {
    loadBusinesses();
  }, []);

  const loadBusinesses = async () => {
    try {
      setLoading(true);
      const response: ApiResponse<Business[]> = await businessService.getBusinesses();
      if (response.status && response.data) {
        setBusinesses(response.data);
      }
    } catch (error) {
      console.error('Error loading businesses:', error);
      setError('Failed to load businesses');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreateDialog = () => {
    setDialogMode('create');
    setSelectedBusiness(null);
    setFormData({
      name: '',
      email: '',
      phone: '',
      website: '',
    });
    setOpenDialog(true);
  };

  const handleOpenEditDialog = (business: Business) => {
    setDialogMode('edit');
    setSelectedBusiness(business);
    setFormData({
      name: business.name,
      email: business.email,
      phone: business.phone || '',
      website: business.website || '',
    });
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedBusiness(null);
    setError(null);
  };

  const handleFormSubmit = async () => {
    if (!formData.name || !formData.email) {
      setError('Name and email are required');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (dialogMode === 'create') {
        const response = await businessService.createBusiness(formData);
        if (response.status) {
          loadBusinesses();
        }
      } else if (selectedBusiness) {
        const response = await businessService.updateBusiness(selectedBusiness.id, formData);
        if (response.status) {
          loadBusinesses();
        }
      }
      handleCloseDialog();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteBusiness = async (businessId: string) => {
    if (!window.confirm('Are you sure you want to delete this business? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await businessService.deleteBusiness(businessId);
      if (response.status) {
        loadBusinesses();
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Delete failed');
    }
  };

  const handleMenuClick = (event: React.MouseEvent<HTMLElement>, businessId: string) => {
    setAnchorEl(event.currentTarget);
    setMenuBusinessId(businessId);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setMenuBusinessId(null);
  };

  const columns: GridColDef[] = [
    {
      field: 'name',
      headerName: 'Business Name',
      flex: 1,
      minWidth: 200,
    },
    {
      field: 'email',
      headerName: 'Email',
      flex: 1,
      minWidth: 200,
    },
    {
      field: 'phone',
      headerName: 'Phone',
      width: 150,
    },
    {
      field: 'website',
      headerName: 'Website',
      flex: 1,
      minWidth: 200,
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

  const BusinessCard: React.FC<{ business: Business }> = ({ business }) => (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <CardContent sx={{ flexGrow: 1 }}>
        <Box display="flex" alignItems="center" gap={1} mb={2}>
          <BusinessIcon color="primary" />
          <Typography variant="h6" component="h3">
            {business.name}
          </Typography>
        </Box>
        
        <Typography variant="body2" color="textSecondary" gutterBottom>
          {business.email}
        </Typography>
        
        {business.phone && (
          <Typography variant="body2" color="textSecondary" gutterBottom>
            📞 {business.phone}
          </Typography>
        )}
        
        {business.website && (
          <Typography variant="body2" color="textSecondary" gutterBottom>
            🌐 {business.website}
          </Typography>
        )}

        <Box mt={2}>
          <Typography variant="caption" color="textSecondary">
            Created: {new Date(business.created_at).toLocaleDateString()}
          </Typography>
        </Box>

        {/* Quick stats - these would come from the backend in a real app */}
        <Box display="flex" gap={1} mt={2}>
          <Chip 
            size="small" 
            icon={<PeopleIcon />} 
            label="12 Users" 
            variant="outlined" 
          />
          <Chip 
            size="small" 
            icon={<ChatIcon />} 
            label="234 Chats" 
            variant="outlined" 
          />
        </Box>
      </CardContent>
      
      <CardActions>
        <Button
          size="small"
          startIcon={<EditIcon />}
          onClick={() => handleOpenEditDialog(business)}
        >
          Edit
        </Button>
        <Button
          size="small"
          startIcon={<DeleteIcon />}
          color="error"
          onClick={() => handleDeleteBusiness(business.id)}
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
        <Typography variant="h5" component="h2">
          Business Management
        </Typography>
        <Box display="flex" gap={2} alignItems="center">
          <FormControlLabel
            control={
              <Switch
                checked={viewMode === 'table'}
                onChange={(e) => setViewMode(e.target.checked ? 'table' : 'grid')}
              />
            }
            label="Table View"
          />
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleOpenCreateDialog}
          >
            Add Business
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
          {businesses.map((business) => (
            <Grid item xs={12} sm={6} md={4} key={business.id}>
              <BusinessCard business={business} />
            </Grid>
          ))}
          {businesses.length === 0 && (
            <Grid item xs={12}>
              <Box textAlign="center" py={4}>
                <BusinessIcon sx={{ fontSize: 64, color: 'grey.400', mb: 2 }} />
                <Typography variant="h6" color="textSecondary">
                  No businesses found
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  Create your first business to get started
                </Typography>
              </Box>
            </Grid>
          )}
        </Grid>
      ) : (
        <Box sx={{ height: 600, width: '100%' }}>
          <DataGrid
            rows={businesses}
            columns={columns}
            initialState={{
              pagination: {
                paginationModel: { pageSize: 10 },
              },
            }}
            pageSizeOptions={[10, 25, 50]}
            sx={{
              '& .MuiDataGrid-cell:hover': {
                color: 'primary.main',
              },
            }}
          />
        </Box>
      )}

      {/* Actions Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem
          onClick={() => {
            const business = businesses.find(b => b.id === menuBusinessId);
            if (business) handleOpenEditDialog(business);
            handleMenuClose();
          }}
        >
          <ListItemIcon>
            <EditIcon />
          </ListItemIcon>
          <ListItemText>Edit Business</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            // View details functionality
            handleMenuClose();
          }}
        >
          <ListItemIcon>
            <VisibilityIcon />
          </ListItemIcon>
          <ListItemText>View Details</ListItemText>
        </MenuItem>
        <Divider />
        <MenuItem
          onClick={() => {
            if (menuBusinessId) handleDeleteBusiness(menuBusinessId);
            handleMenuClose();
          }}
          sx={{ color: 'error.main' }}
        >
          <ListItemIcon>
            <DeleteIcon color="error" />
          </ListItemIcon>
          <ListItemText>Delete Business</ListItemText>
        </MenuItem>
      </Menu>

      {/* Create/Edit Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {dialogMode === 'create' ? 'Create New Business' : 'Edit Business'}
        </DialogTitle>
        <DialogContent>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          <Box display="flex" flexDirection="column" gap={2} mt={1}>
            <TextField
              label="Business Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              fullWidth
              required
            />
            <TextField
              label="Email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              fullWidth
              required
            />
            <TextField
              label="Phone"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              fullWidth
            />
            <TextField
              label="Website"
              value={formData.website}
              onChange={(e) => setFormData({ ...formData, website: e.target.value })}
              fullWidth
              placeholder="https://example.com"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button
            onClick={handleFormSubmit}
            variant="contained"
            disabled={loading || !formData.name || !formData.email}
          >
            {loading ? 'Saving...' : dialogMode === 'create' ? 'Create' : 'Update'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default BusinessManagement;
