import React from 'react';
import { Box, Typography, Paper } from '@mui/material';

const ActiveConversations: React.FC = () => {
  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        Active Conversations
      </Typography>
      <Paper sx={{ p: 3 }}>
        <Typography color="textSecondary">
          Detailed active conversations management will be displayed here.
        </Typography>
      </Paper>
    </Box>
  );
};

export default ActiveConversations;
