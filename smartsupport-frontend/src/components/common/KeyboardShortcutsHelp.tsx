import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  Box,
  Chip,
  List,
  ListItem,
  ListItemText,
  Button,
  IconButton,
  Divider,
  useTheme,
  alpha
} from '@mui/material';
import {
  Close as CloseIcon,
  Keyboard as KeyboardIcon
} from '@mui/icons-material';
import { KeyboardShortcut, formatShortcut } from '../../hooks/useKeyboardShortcuts';

interface KeyboardShortcutsHelpProps {
  open: boolean;
  onClose: () => void;
  shortcuts: KeyboardShortcut[];
}

const KeyboardShortcutsHelp: React.FC<KeyboardShortcutsHelpProps> = ({
  open,
  onClose,
  shortcuts
}) => {
  const theme = useTheme();

  // Group shortcuts by category
  const groupedShortcuts = shortcuts.reduce((acc, shortcut) => {
    if (!acc[shortcut.category]) {
      acc[shortcut.category] = [];
    }
    acc[shortcut.category]!.push(shortcut);
    return acc;
  }, {} as Record<string, KeyboardShortcut[]>);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          maxHeight: '90vh'
        }
      }}
    >
      <DialogTitle>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box display="flex" alignItems="center" gap={1}>
            <KeyboardIcon color="primary" />
            <Typography variant="h6" fontWeight={600}>
              Keyboard Shortcuts
            </Typography>
          </Box>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>
      
      <DialogContent dividers>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Use these keyboard shortcuts to navigate and interact with SmartSupport more efficiently.
        </Typography>

        {Object.entries(groupedShortcuts).map(([category, categoryShortcuts], index) => (
          <Box key={category} sx={{ mb: 3 }}>
            <Typography 
              variant="subtitle1" 
              fontWeight={600} 
              sx={{ 
                mb: 2,
                color: 'primary.main',
                display: 'flex',
                alignItems: 'center',
                gap: 1
              }}
            >
              {category}
              <Chip 
                label={categoryShortcuts.length} 
                size="small" 
                color="primary" 
                variant="outlined"
                sx={{ fontSize: '0.7rem' }}
              />
            </Typography>
            
            <List dense sx={{ 
              bgcolor: alpha(theme.palette.primary.main, 0.02),
              borderRadius: 2,
              border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`
            }}>
              {categoryShortcuts.map((shortcut, shortcutIndex) => (
                <React.Fragment key={`${shortcut.key}-${shortcut.ctrl}-${shortcut.shift}`}>
                  <ListItem
                    sx={{
                      py: 1.5,
                      px: 2,
                      '&:hover': {
                        bgcolor: alpha(theme.palette.primary.main, 0.04)
                      }
                    }}
                  >
                    <ListItemText
                      primary={
                        <Box display="flex" justifyContent="space-between" alignItems="center">
                          <Typography variant="body2" fontWeight={500}>
                            {shortcut.description}
                          </Typography>
                          <Chip
                            label={formatShortcut(shortcut)}
                            size="small"
                            variant="outlined"
                            sx={{
                              fontFamily: 'monospace',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              bgcolor: 'background.paper',
                              borderColor: 'divider'
                            }}
                          />
                        </Box>
                      }
                    />
                  </ListItem>
                  {shortcutIndex < categoryShortcuts.length - 1 && (
                    <Divider variant="middle" />
                  )}
                </React.Fragment>
              ))}
            </List>
            
            {index < Object.entries(groupedShortcuts).length - 1 && (
              <Box sx={{ mt: 2, mb: 1 }}>
                <Divider />
              </Box>
            )}
          </Box>
        ))}

        <Box sx={{ 
          mt: 4, 
          p: 2, 
          bgcolor: alpha(theme.palette.info.main, 0.05),
          borderRadius: 2,
          border: `1px solid ${alpha(theme.palette.info.main, 0.2)}`
        }}>
          <Typography variant="body2" fontWeight={500} color="info.main" sx={{ mb: 1 }}>
            💡 Pro Tips:
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            • Shortcuts don't work when typing in text fields (except Esc)
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            • Use Ctrl+/ anytime to see this help dialog
          </Typography>
          <Typography variant="body2" color="text.secondary">
            • Press Esc to close dialogs and clear search
          </Typography>
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose} variant="contained" startIcon={<CloseIcon />}>
          Got it!
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default KeyboardShortcutsHelp;
