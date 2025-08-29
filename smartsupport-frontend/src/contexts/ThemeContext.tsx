import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { createTheme, ThemeProvider as MuiThemeProvider } from '@mui/material/styles';
import { useAuth } from './AuthContext';
import { businessService } from '../services/api';

interface CustomThemeColors {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  text: {
    primary: string;
    secondary: string;
  };
  status: {
    success: string;
    warning: string;
    error: string;
    info: string;
  };
}

interface ThemeContextType {
  colors: CustomThemeColors;
  updatePrimaryColor: (color: string) => void;
  updateSecondaryColor: (color: string) => void;
  resetToDefault: () => void;
  presetThemes: { [key: string]: CustomThemeColors };
  applyPreset: (presetName: string) => void;
  loadThemeFromBusiness: () => Promise<void>;
  syncThemeToBackend: (primaryColor: string) => Promise<void>;
  isLoading: boolean;
}

const defaultColors: CustomThemeColors = {
  primary: '#2c3e50',
  secondary: '#34495e', // Darker shade of primary to match
  accent: '#9c27b0',
  background: '#f5f5f5',
  surface: '#ffffff',
  text: {
    primary: '#212121',
    secondary: '#757575',
  },
  status: {
    success: '#4caf50',
    warning: '#ff9800',
    error: '#f44336',
    info: '#2196f3',
  },
};


const presetThemes: { [key: string]: CustomThemeColors } = {
  'Smart Blue': {
    ...defaultColors,
    primary: '#1976d2',
    secondary: '#1565c0',
    accent: '#42a5f5',
  },
  'Professional Dark': {
    ...defaultColors,
    primary: '#2c3e50',
    secondary: '#34495e',
    accent: '#3498db',
  },
  'Modern Green': {
    ...defaultColors,
    primary: '#27ae60',
    secondary: '#2ecc71',
    accent: '#16a085',
  },
  'Vibrant Purple': {
    ...defaultColors,
    primary: '#8e44ad',
    secondary: '#9b59b6',
    accent: '#e74c3c',
  },
  'Orange Energy': {
    ...defaultColors,
    primary: '#e67e22',
    secondary: '#f39c12',
    accent: '#d35400',
  },
  'Teal Professional': {
    ...defaultColors,
    primary: '#16a085',
    secondary: '#1abc9c',
    accent: '#2c3e50',
  },
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
}

export const CustomThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const [colors, setColors] = useState<CustomThemeColors>(defaultColors);
  const [isLoading, setIsLoading] = useState(true);
  const { user, isLoading: authLoading } = useAuth();

  // Load theme from business settings
  const loadThemeFromBusiness = async () => {
    if (!user?.business) {
      console.log('ThemeContext: No user business, falling back to localStorage');
      loadThemeFromLocalStorage();
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      console.log('ThemeContext: Loading business theme for business ID:', user.business);
      
      // Use getBusinesses API which already includes settings
      const businessesResponse = await businessService.getBusinesses();
      
      console.log('ThemeContext: Businesses response:', businessesResponse);
      
      if (businessesResponse.status && businessesResponse.data) {
        // Find the current user's business
        const business = businessesResponse.data.find(b => b.id === user.business);
        
        console.log('ThemeContext: Found business:', business);
        console.log('ThemeContext: Business settings:', business?.settings);
        
        if (business && business.settings?.theme_color) {
          console.log('ThemeContext: Applying business theme color:', business.settings.theme_color);
          
          const businessTheme: CustomThemeColors = {
            ...defaultColors,
            primary: business.settings.theme_color,
            // Generate secondary color as a darker version of primary
            secondary: darkenColor(business.settings.theme_color, 15),
          };
          
          console.log('ThemeContext: Business theme created:', businessTheme);
          
          // Don't merge with localStorage for now, just use business theme directly
          setColors(businessTheme);
          console.log('ThemeContext: Theme colors set to business theme');
        } else {
          console.log('ThemeContext: No business theme color found, using localStorage or default');
          // No business theme, fallback to localStorage or default
          loadThemeFromLocalStorage();
        }
      } else {
        console.log('ThemeContext: Business API response failed, using localStorage');
        loadThemeFromLocalStorage();
      }
    } catch (error) {
      console.error('ThemeContext: Error loading business theme:', error);
      loadThemeFromLocalStorage();
    } finally {
      setIsLoading(false);
    }
  };

  // Load theme from localStorage
  const loadThemeFromLocalStorage = () => {
    const savedTheme = localStorage.getItem('smartsupport-theme');
    if (savedTheme) {
      try {
        const parsedTheme = JSON.parse(savedTheme);
        setColors(parsedTheme);
      } catch (error) {
        console.error('Error loading saved theme:', error);
      }
    }
  };

  // Load theme when user or business changes
  useEffect(() => {
    // Wait for auth to finish loading first
    if (authLoading) {
      console.log('ThemeContext: Waiting for auth to finish loading...');
      return;
    }
    
    console.log('ThemeContext: Auth loaded, user:', user);
    
    if (user && user.business) {
      console.log('ThemeContext: User has business, loading business theme');
      loadThemeFromBusiness();
    } else {
      console.log('ThemeContext: No user business, using localStorage');
      loadThemeFromLocalStorage();
      setIsLoading(false);
    }
  }, [user?.business, authLoading]);

  // Save theme to localStorage whenever colors change
  useEffect(() => {
    localStorage.setItem('smartsupport-theme', JSON.stringify(colors));
  }, [colors]);


  const syncThemeToBackend = async (primaryColor: string) => {
    if (!user?.business) return;
    
    try {
      await businessService.updateBusinessSettings(user.business, {
        theme_color: primaryColor
      });
      console.log('Theme synced to backend successfully');
    } catch (error) {
      console.error('Error syncing theme to backend:', error);
      // Don't throw error to avoid breaking the UI
    }
  };

  const updatePrimaryColor = (color: string) => {
    setColors(prev => ({ ...prev, primary: color }));
    // Sync to backend in the background
    if (user?.business) {
      syncThemeToBackend(color);
    }
  };

  const updateSecondaryColor = (color: string) => {
    setColors(prev => ({ ...prev, secondary: color }));
  };

  const resetToDefault = () => {
    setColors(defaultColors);
  };

  const applyPreset = (presetName: string) => {
    const preset = presetThemes[presetName];
    if (preset) {
      setColors(preset);
    }
  };

  // Create Material-UI theme based on custom colors
  const muiTheme = createTheme({
    palette: {
      mode: 'light',
      primary: {
        main: colors.primary,
        light: lightenColor(colors.primary, 20),
        dark: darkenColor(colors.primary, 20),
      },
      secondary: {
        main: colors.secondary,
        light: lightenColor(colors.secondary, 20),
        dark: darkenColor(colors.secondary, 20),
      },
      background: {
        default: colors.background,
        paper: colors.surface,
      },
      text: {
        primary: colors.text.primary,
        secondary: colors.text.secondary,
      },
      success: {
        main: colors.status.success,
      },
      warning: {
        main: colors.status.warning,
      },
      error: {
        main: colors.status.error,
      },
      info: {
        main: colors.status.info,
      },
    },
    shape: {
      borderRadius: 8,
    },
    typography: {
      fontFamily: '"Inter", "Helvetica", "Arial", sans-serif',
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            fontWeight: 600,
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            '&:hover': {
              boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
            },
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            fontWeight: 500,
          },
        },
      },
    },
  });

  const value: ThemeContextType = {
    colors,
    updatePrimaryColor,
    updateSecondaryColor,
    resetToDefault,
    presetThemes,
    applyPreset,
    loadThemeFromBusiness,
    syncThemeToBackend,
    isLoading,
  };

  return (
    <ThemeContext.Provider value={value}>
      <MuiThemeProvider theme={muiTheme}>
        {children}
      </MuiThemeProvider>
    </ThemeContext.Provider>
  );
};

export const useCustomTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useCustomTheme must be used within a CustomThemeProvider');
  }
  return context;
};

// Helper functions to lighten/darken colors
function lightenColor(color: string, percent: number): string {
  const num = parseInt(color.replace("#", ""), 16);
  const amt = Math.round(2.55 * percent);
  const R = (num >> 16) + amt;
  const G = (num >> 8 & 0x00FF) + amt;
  const B = (num & 0x0000FF) + amt;
  return "#" + (0x1000000 + (R < 255 ? (R < 1 ? 0 : R) : 255) * 0x10000 +
    (G < 255 ? (G < 1 ? 0 : G) : 255) * 0x100 +
    (B < 255 ? (B < 1 ? 0 : B) : 255)).toString(16).slice(1);
}

function darkenColor(color: string, percent: number): string {
  const num = parseInt(color.replace("#", ""), 16);
  const amt = Math.round(2.55 * percent);
  const R = (num >> 16) - amt;
  const G = (num >> 8 & 0x00FF) - amt;
  const B = (num & 0x0000FF) - amt;
  return "#" + (0x1000000 + (R > 255 ? 255 : (R < 0 ? 0 : R)) * 0x10000 +
    (G > 255 ? 255 : (G < 0 ? 0 : G)) * 0x100 +
    (B > 255 ? 255 : (B < 0 ? 0 : B))).toString(16).slice(1);
}
