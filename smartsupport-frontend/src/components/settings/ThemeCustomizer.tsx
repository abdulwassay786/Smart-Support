import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  CardActionArea,
  TextField,
  Stack,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Divider,
  Alert
} from '@mui/material';
import {
  Palette as PaletteIcon,
  ColorLens as ColorLensIcon,
  Refresh as RefreshIcon,
  Check as CheckIcon,
  Close as CloseIcon
} from '@mui/icons-material';
import { useCustomTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';

interface ThemeCustomizerProps {
  open?: boolean;
  onClose?: () => void;
}

const ThemeCustomizer: React.FC<ThemeCustomizerProps> = ({ 
  open = false, 
  onClose 
}) => {
  const { colors, updatePrimaryColor, updateSecondaryColor, resetToDefault, presetThemes, applyPreset, isLoading } = useCustomTheme();
  const { user } = useAuth();
  const [customPrimary, setCustomPrimary] = useState(colors.primary);
  const [customSecondary, setCustomSecondary] = useState(colors.secondary);

  const handleApplyCustomColors = () => {
    updatePrimaryColor(customPrimary);
    updateSecondaryColor(customSecondary);
  };

  const handlePresetSelect = (presetName: string) => {
    const preset = presetThemes[presetName];
    if (preset) {
      applyPreset(presetName);
      setCustomPrimary(preset.primary);
      setCustomSecondary(preset.secondary);
    }
  };

  const PreviewCard = ({ title, bgColor, textColor }: { title: string; bgColor: string; textColor: string }) => (
    <Card sx={{ mb: 2 }}>
      <CardContent sx={{ bgcolor: bgColor, color: textColor, py: 2 }}>
        <Typography variant="h6" fontWeight={600}>
          {title}
        </Typography>
        <Typography variant="body2" sx={{ opacity: 0.8 }}>
          This is how your content will look
        </Typography>
      </CardContent>
    </Card>
  );

  const content = (
    <Box>
      <Alert severity="info" sx={{ mb: 3 }}>
        <Typography variant="body2">
          Customize your SmartSupport interface colors and theme mode. Changes will be applied immediately and saved automatically.
          {user?.business && (
            <><br />Primary color changes will be synced to your business settings for all team members.</>
          )}
        </Typography>
      </Alert>


      {/* Preset Themes */}
      <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <PaletteIcon />
        Preset Themes
      </Typography>
      <Grid container spacing={2} sx={{ mb: 4 }}>
        {Object.entries(presetThemes).map(([name, theme]) => (
          <Grid item xs={12} sm={6} md={4} key={name}>
            <Card 
              sx={{ 
                border: colors.primary === theme.primary ? '2px solid' : '1px solid',
                borderColor: colors.primary === theme.primary ? 'primary.main' : 'divider',
                cursor: 'pointer',
                transition: 'all 0.2s',
                '&:hover': {
                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                  transform: 'translateY(-2px)'
                }
              }}
            >
              <CardActionArea onClick={() => handlePresetSelect(name)}>
                <CardContent sx={{ p: 2 }}>
                  <Box display="flex" alignItems="center" gap={1} mb={1}>
                    <Box
                      sx={{
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        bgcolor: theme.primary,
                        border: '2px solid white',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                      }}
                    />
                    <Box
                      sx={{
                        width: 20,
                        height: 20,
                        borderRadius: '50%',
                        bgcolor: theme.secondary,
                        border: '2px solid white',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                        ml: -1
                      }}
                    />
                    {colors.primary === theme.primary && (
                      <CheckIcon color="primary" fontSize="small" />
                    )}
                  </Box>
                  <Typography variant="subtitle2" fontWeight={600}>
                    {name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Primary: {theme.primary}
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Divider sx={{ my: 3 }} />

      {/* Custom Colors */}
      <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <ColorLensIcon />
        Custom Colors
      </Typography>
      
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Stack spacing={2}>
            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Primary Color
              </Typography>
              <Box display="flex" alignItems="center" gap={2}>
                <TextField
                  type="color"
                  value={customPrimary}
                  onChange={(e) => setCustomPrimary(e.target.value)}
                  sx={{ width: 60 }}
                  InputProps={{
                    sx: { height: 40 }
                  }}
                />
                <TextField
                  fullWidth
                  value={customPrimary}
                  onChange={(e) => setCustomPrimary(e.target.value)}
                  placeholder="#1976d2"
                  size="small"
                />
              </Box>
            </Box>

            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Secondary Color
              </Typography>
              <Box display="flex" alignItems="center" gap={2}>
                <TextField
                  type="color"
                  value={customSecondary}
                  onChange={(e) => setCustomSecondary(e.target.value)}
                  sx={{ width: 60 }}
                  InputProps={{
                    sx: { height: 40 }
                  }}
                />
                <TextField
                  fullWidth
                  value={customSecondary}
                  onChange={(e) => setCustomSecondary(e.target.value)}
                  placeholder="#dc004e"
                  size="small"
                />
              </Box>
            </Box>

            <Stack direction="row" spacing={2} sx={{ mt: 2 }}>
              <Button
                variant="contained"
                onClick={handleApplyCustomColors}
                startIcon={<CheckIcon />}
                disabled={isLoading}
              >
                {isLoading ? 'Loading...' : user?.business ? 'Apply & Sync to Business' : 'Apply Colors'}
              </Button>
              <Button
                variant="outlined"
                onClick={resetToDefault}
                startIcon={<RefreshIcon />}
              >
                Reset to Default
              </Button>
            </Stack>
          </Stack>
        </Grid>

        <Grid item xs={12} md={6}>
          <Typography variant="subtitle2" gutterBottom>
            Live Preview
          </Typography>
          <Box sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
            <PreviewCard
              title="Primary Color"
              bgColor={customPrimary}
              textColor="white"
            />
            <PreviewCard
              title="Secondary Color"
              bgColor={customSecondary}
              textColor="white"
            />
            <Card>
              <CardContent sx={{ py: 2 }}>
                <Typography variant="body2" color="text.primary">
                  Regular content with normal text colors
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Secondary text appears like this
                </Typography>
              </CardContent>
            </Card>
          </Box>
        </Grid>
      </Grid>

      {/* Current Theme Info */}
      <Box sx={{ mt: 4, p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Current Theme Values
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={6}>
            <Chip
              label={`Primary: ${colors.primary}`}
              sx={{ bgcolor: colors.primary, color: 'white', fontFamily: 'monospace' }}
            />
          </Grid>
          <Grid item xs={6}>
            <Chip
              label={`Secondary: ${colors.secondary}`}
              sx={{ bgcolor: colors.secondary, color: 'white', fontFamily: 'monospace' }}
            />
          </Grid>
        </Grid>
      </Box>
    </Box>
  );

  if (open && onClose) {
    return (
      <Dialog
        open={open}
        onClose={onClose}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: { maxHeight: '90vh' }
        }}
      >
        <DialogTitle>
          <Box display="flex" alignItems="center" justifyContent="space-between">
            <Typography variant="h6">Theme Customization</Typography>
            <IconButton onClick={onClose} size="small">
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          {content}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h5" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <PaletteIcon />
        Theme Customization
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Customize the appearance of your SmartSupport interface
      </Typography>
      {content}
    </Paper>
  );
};

export default ThemeCustomizer;
