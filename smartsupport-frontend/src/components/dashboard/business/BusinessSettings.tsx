import React from 'react';
import { Typography, Paper, Tabs, Tab } from '@mui/material';
import { Business } from '../../../types';
import PageHeader from '../../common/PageHeader';
import ThemeCustomizer from '../../settings/ThemeCustomizer';

interface BusinessSettingsProps {
  business: Business | null;
}

const BusinessSettings: React.FC<BusinessSettingsProps> = ({ business }) => {
  const [selectedTab, setSelectedTab] = React.useState(0);

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setSelectedTab(newValue);
  };

  return (
    <>
      <PageHeader
        title="Business Settings"
        subtitle={business ? `Configure settings for ${business.name}` : "Configure your business settings"}
        badge={{
          label: 'Configuration',
          color: 'info'
        }}
      />
      
      <Paper sx={{ mb: 3 }}>
        <Tabs value={selectedTab} onChange={handleTabChange} sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tab label="General Settings" />
          <Tab label="Theme Customization" />
          <Tab label="Chat Widget" />
          <Tab label="Notifications" />
        </Tabs>
      </Paper>

      {selectedTab === 0 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            General Business Settings
          </Typography>
          <Typography color="textSecondary">
            General business configuration options will be displayed here.
            This includes business information, contact details, operating hours, and more.
          </Typography>
        </Paper>
      )}

      {selectedTab === 1 && (
        <ThemeCustomizer />
      )}

      {selectedTab === 2 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Chat Widget Customization
          </Typography>
          <Typography color="textSecondary">
            Chat widget appearance and behavior settings will be displayed here.
            This includes widget position, colors, welcome messages, and more.
          </Typography>
        </Paper>
      )}

      {selectedTab === 3 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Notification Preferences
          </Typography>
          <Typography color="textSecondary">
            Notification settings and preferences will be displayed here.
            This includes email notifications, push notifications, and alert settings.
          </Typography>
        </Paper>
      )}
    </>
  );
};

export default BusinessSettings;
