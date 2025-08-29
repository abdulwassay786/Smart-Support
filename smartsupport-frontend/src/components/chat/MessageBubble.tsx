import React from 'react';
import {
  Box,
  Paper,
  Typography,
  Tooltip,
  CircularProgress,
} from '@mui/material';
import {
  DoneAll as DoneAllIcon,
  Circle as CircleIcon,
  Error as ErrorIcon,
} from '@mui/icons-material';
import { ChatMessage, MessageStatus } from './types';
import { ConversationMessage } from '../../types';
import { formatMessageTime, shouldGroupMessages } from './utils';

// Create a unified message type that works with both interfaces
type UnifiedMessage = ChatMessage | ConversationMessage;

export interface MessageBubbleProps {
  message: UnifiedMessage;
  previousMessage?: UnifiedMessage;
  isFromCurrentUser?: boolean;
  userAvatar?: React.ReactNode;
  status?: MessageStatus;
  colors?: {
    primary: string;
    secondary: string;
    success: string;
    error: string;
  };
  showTimestamp?: boolean;
  showReadStatus?: boolean;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  previousMessage,
  isFromCurrentUser = false,
  userAvatar,
  status = 'sent',
  colors = {
    primary: '#667eea',
    secondary: '#764ba2',
    success: '#22c55e',
    error: '#ef4444',
  },
  showTimestamp = true,
  showReadStatus = true,
}) => {
  const isGrouped = shouldGroupMessages(message, previousMessage);
  const showAvatar = !isGrouped && !isFromCurrentUser;

  const getStatusIcon = () => {
    switch (status) {
      case 'sending':
        return <CircularProgress size={12} color="inherit" />;
      case 'failed':
        return <ErrorIcon sx={{ fontSize: 12, color: colors.error }} />;
      case 'read':
        return <DoneAllIcon sx={{ fontSize: 12, color: colors.success, opacity: 0.8 }} />;
      case 'delivered':
      case 'sent':
        return message.is_read && showReadStatus ? (
          <DoneAllIcon sx={{ fontSize: 12, color: colors.success, opacity: 0.8 }} />
        ) : (
          <CircleIcon sx={{ fontSize: 8, color: '#f59e0b' }} />
        );
      default:
        return null;
    }
  };

  const getStatusTooltip = () => {
    switch (status) {
      case 'sending':
        return 'Sending...';
      case 'failed':
        return 'Failed to send';
      case 'read':
        return `Read at ${message.read_at ? formatMessageTime(message.read_at) : 'Now'}`;
      case 'delivered':
        return 'Delivered';
      case 'sent':
        return message.is_read ? `Read at ${message.read_at ? formatMessageTime(message.read_at) : 'Now'}` : 'Delivered';
      default:
        return '';
    }
  };

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: isFromCurrentUser ? 'flex-end' : 'flex-start',
        alignItems: 'flex-start',
        gap: 1,
        mb: isGrouped ? 0.5 : 1.5,
        px: { xs: 1, sm: 2 },
      }}
    >
      {/* Avatar for non-current user */}
      {!isFromCurrentUser && (
        <Box sx={{ width: 32, display: 'flex', justifyContent: 'center' }}>
          {showAvatar && userAvatar}
        </Box>
      )}

      {/* Message bubble */}
      <Box
        sx={{
          maxWidth: { xs: '85%', sm: '75%', md: '70%' },
          position: 'relative',
        }}
      >
        <Paper
          elevation={0}
          sx={{
            p: { xs: 1.5, sm: 2 },
            bgcolor: isFromCurrentUser ? colors.primary : 'white',
            color: isFromCurrentUser ? 'white' : 'text.primary',
            borderRadius: 2.5,
            border: isFromCurrentUser ? 'none' : '1px solid #e0e4e7',
            boxShadow: isFromCurrentUser
              ? `0 4px 12px rgba(102, 126, 234, 0.15)`
              : '0 2px 8px rgba(0, 0, 0, 0.04)',
            position: 'relative',
            // Message tail
            '&::before': !isGrouped ? (
              isFromCurrentUser ? {
                content: '""',
                position: 'absolute',
                top: 8,
                right: -6,
                width: 0,
                height: 0,
                borderLeft: '6px solid transparent',
                borderRight: '6px solid transparent',
                borderTop: `6px solid ${colors.primary}`,
                transform: 'rotate(45deg)',
              } : {
                content: '""',
                position: 'absolute',
                top: 8,
                left: -6,
                width: 0,
                height: 0,
                borderLeft: '6px solid transparent',
                borderRight: '6px solid transparent',
                borderTop: '6px solid #e0e4e7',
                transform: 'rotate(-45deg)',
              }
            ) : undefined,
          }}
        >
          <Typography
            variant="body2"
            sx={{
              lineHeight: 1.4,
              wordBreak: 'break-word',
              fontSize: { xs: '0.875rem', sm: '0.9rem' },
              fontWeight: 400,
            }}
          >
            {message.text}
          </Typography>

          {/* Timestamp and status */}
          {(showTimestamp || showReadStatus) && (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: isFromCurrentUser ? 'flex-end' : 'flex-start',
                gap: 0.5,
                mt: 0.5,
              }}
            >
              {showTimestamp && (
                <Typography
                  variant="caption"
                  sx={{
                    opacity: isFromCurrentUser ? 0.9 : 0.7,
                    fontSize: '0.7rem',
                    fontWeight: 500,
                  }}
                >
                  {formatMessageTime(message.sent_at)}
                </Typography>
              )}

              {/* Status indicator */}
              {showReadStatus && (
                <Tooltip title={getStatusTooltip()} arrow>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    {getStatusIcon()}
                  </Box>
                </Tooltip>
              )}
            </Box>
          )}
        </Paper>
      </Box>

      {/* Avatar for current user */}
      {isFromCurrentUser && (
        <Box sx={{ width: 32, display: 'flex', justifyContent: 'center' }}>
          {showAvatar && userAvatar}
        </Box>
      )}
    </Box>
  );
};

export default MessageBubble;
