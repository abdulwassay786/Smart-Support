import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  Box,
  TextField,
  IconButton,
  Chip,
  Tooltip,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  Send as SendIcon,
  AttachFile as AttachFileIcon,
  EmojiEmotions as EmojiIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
} from '@mui/icons-material';
import { QuickReply } from './types';
import { validateMessage } from './utils';

export interface MessageInputProps {
  value: string;
  onChange: (value: string) => void;
  onSend: (message: string) => Promise<void> | void;
  disabled?: boolean;
  sending?: boolean;
  placeholder?: string;
  maxLength?: number;
  quickReplies?: QuickReply[];
  onQuickReply?: (reply: QuickReply) => void;
  showQuickReplies?: boolean;
  showAttachment?: boolean;
  showEmoji?: boolean;
  multiline?: boolean;
  maxRows?: number;
  colors?: {
    primary: string;
    secondary: string;
  };
}

const MessageInput: React.FC<MessageInputProps> = ({
  value,
  onChange,
  onSend,
  disabled = false,
  sending = false,
  placeholder = 'Type your message...',
  maxLength = 2000,
  quickReplies = [],
  onQuickReply,
  showQuickReplies = false,
  showAttachment = false,
  showEmoji = false,
  multiline = true,
  maxRows = 3,
  colors = {
    primary: '#0066cc',
    secondary: '#667eea',
  },
}) => {
  const [error, setError] = useState<string | null>(null);
  const [showScrollArrows, setShowScrollArrows] = useState({ left: false, right: false });
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const handleSend = useCallback(async () => {
    const validation = validateMessage(value);
    
    if (!validation.valid) {
      setError(validation.error || 'Invalid message');
      return;
    }

    setError(null);
    
    try {
      await onSend(value.trim());
      onChange(''); // Clear input after successful send
    } catch (error) {
      setError('Failed to send message. Please try again.');
    }
  }, [value, onSend, onChange]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!disabled && !sending && value.trim()) {
        handleSend();
      }
    }
  }, [handleSend, disabled, sending, value]);

  const handleQuickReplyClick = useCallback((reply: QuickReply) => {
    onChange(reply.text);
    onQuickReply?.(reply);
    
    // Focus input after selecting quick reply
    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  }, [onChange, onQuickReply]);

  const checkScrollArrows = useCallback(() => {
    if (scrollContainerRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
      setShowScrollArrows({
        left: scrollLeft > 0,
        right: scrollLeft < scrollWidth - clientWidth - 5
      });
    }
  }, []);

  const scrollQuickReplies = useCallback((direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
      const scrollAmount = 200;
      scrollContainerRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
      setTimeout(checkScrollArrows, 100);
    }
  }, [checkScrollArrows]);

  // Check scroll arrows on mount and when quick replies change
  useEffect(() => {
    // Small delay to ensure DOM is ready
    const timer = setTimeout(() => {
      checkScrollArrows();
    }, 100);
    
    // Also check on window resize
    const handleResize = () => checkScrollArrows();
    window.addEventListener('resize', handleResize);
    
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', handleResize);
    };
  }, [quickReplies, checkScrollArrows]);

  const isValidToSend = !disabled && !sending && value.trim() && !error;

  return (
    <Box
      sx={{
        bgcolor: 'white',
        borderTop: '1px solid #e1e4e8',
      }}
    >
      {/* Quick Replies */}
      {showQuickReplies && quickReplies.length > 0 && (
        <Box 
          sx={{ 
            position: 'relative',
            width: '100%',
            px: 2, 
            pt: 1.5, 
            pb: 0.5,
            display: 'flex',
            alignItems: 'center',
            gap: 1,
          }}
        >
          {/* Left scroll arrow */}
          <IconButton
            size="small"
            onClick={() => scrollQuickReplies('left')}
            disabled={!showScrollArrows.left}
            sx={{
              minWidth: 28,
              width: 28,
              height: 28,
              bgcolor: '#f0f4f8',
              opacity: showScrollArrows.left ? 1 : 0,
              transition: 'opacity 0.2s',
              pointerEvents: showScrollArrows.left ? 'auto' : 'none',
              '&:hover': {
                bgcolor: '#e2e8f0',
              },
            }}
          >
            <ChevronLeftIcon sx={{ fontSize: 16 }} />
          </IconButton>

          {/* Scrollable container */}
          <Box
            ref={scrollContainerRef}
            onScroll={checkScrollArrows}
            sx={{
              display: 'flex',
              gap: 0.75,
              overflowX: 'auto',
              overflowY: 'hidden',
              flex: 1,
              pb: 0.5,
              // Custom thin scrollbar
              scrollbarWidth: 'thin',
              scrollbarColor: '#c1c1c1 #f1f1f1',
              '&::-webkit-scrollbar': {
                height: 6,
              },
              '&::-webkit-scrollbar-track': {
                backgroundColor: '#f1f1f1',
                borderRadius: 3,
              },
              '&::-webkit-scrollbar-thumb': {
                backgroundColor: '#c1c1c1',
                borderRadius: 3,
                '&:hover': {
                  backgroundColor: '#a1a1a1',
                },
              },
              // Enable smooth touch scrolling
              WebkitOverflowScrolling: 'touch',
              scrollBehavior: 'smooth',
            }}
          >
            {quickReplies.map((reply) => (
              <Chip
                key={reply.id}
                label={reply.text}
                title={reply.text.length > 40 ? reply.text : undefined}
                size="small"
                onClick={() => handleQuickReplyClick(reply)}
                disabled={disabled || sending}
                sx={{
                  flexShrink: 0,
                  borderRadius: 2,
                  bgcolor: '#f0f4f8',
                  color: 'text.secondary',
                  fontSize: '0.8rem',
                  fontWeight: 500,
                  height: 28,
                  px: 1.5,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  border: '1px solid #e1e4e8',
                  whiteSpace: 'nowrap',
                  maxWidth: '280px',
                  '& .MuiChip-label': {
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    px: 0.5,
                  },
                  '&:hover': {
                    bgcolor: colors.primary,
                    color: 'white',
                    borderColor: colors.primary,
                    transform: 'translateY(-1px)',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                  },
                  '&:active': {
                    transform: 'translateY(0)',
                  },
                  '&.Mui-disabled': {
                    opacity: 0.5,
                    cursor: 'not-allowed',
                  },
                }}
              />
            ))}
          </Box>

          {/* Right scroll arrow */}
          <IconButton
            size="small"
            onClick={() => scrollQuickReplies('right')}
            disabled={!showScrollArrows.right}
            sx={{
              minWidth: 28,
              width: 28,
              height: 28,
              bgcolor: '#f0f4f8',
              opacity: showScrollArrows.right ? 1 : 0,
              transition: 'opacity 0.2s',
              pointerEvents: showScrollArrows.right ? 'auto' : 'none',
              '&:hover': {
                bgcolor: '#e2e8f0',
              },
            }}
          >
            <ChevronRightIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Box>
      )}

      {/* Error Message */}
      {error && (
        <Box sx={{ px: 2, py: 1 }}>
          <Alert 
            severity="error" 
            onClose={() => setError(null)}
            sx={{ 
              py: 0.5, 
              '& .MuiAlert-message': { py: 0.5 }
            }}
          >
            {error}
          </Alert>
        </Box>
      )}

      {/* Input Area */}
      <Box sx={{ p: 2, pt: showQuickReplies && quickReplies.length > 0 ? 0 : 2 }}>
        <Box display="flex" alignItems="flex-end" gap={1}>
          {/* Attachment Button */}
          {showAttachment && (
            <Tooltip title="Attach file">
              <IconButton
                size="small"
                disabled={disabled || sending}
                sx={{ 
                  color: 'text.secondary',
                  '&:hover': { color: colors.primary }
                }}
              >
                <AttachFileIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}

          {/* Text Input */}
          <TextField
            fullWidth
            multiline={multiline}
            maxRows={maxRows}
            placeholder={placeholder}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            inputRef={inputRef}
            disabled={disabled}
            error={!!error}
            inputProps={{
              maxLength,
            }}
            helperText={
              value.length > maxLength * 0.8 
                ? `${value.length}/${maxLength}` 
                : undefined
            }
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
                bgcolor: '#f8f9fa',
                transition: 'all 0.2s ease',
                '& fieldset': { 
                  border: '1px solid #e1e4e8',
                  transition: 'border-color 0.2s ease',
                },
                '&:hover fieldset': { 
                  borderColor: '#c7d2fe' 
                },
                '&.Mui-focused fieldset': { 
                  borderColor: colors.primary,
                  borderWidth: '2px',
                },
                '&.Mui-error fieldset': {
                  borderColor: '#ef4444',
                },
              },
              '& .MuiInputBase-input': {
                fontSize: '0.9rem',
                lineHeight: 1.5,
              },
              '& .MuiFormHelperText-root': {
                fontSize: '0.75rem',
                textAlign: 'right',
                marginTop: '4px',
              }
            }}
          />

          {/* Emoji Button */}
          {showEmoji && (
            <Tooltip title="Add emoji">
              <IconButton
                size="small"
                disabled={disabled || sending}
                sx={{ 
                  color: 'text.secondary',
                  '&:hover': { color: colors.primary }
                }}
              >
                <EmojiIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}

          {/* Send Button */}
          <Tooltip title={isValidToSend ? "Send message" : "Enter a message to send"}>
            <span>
              <IconButton
                color="primary"
                onClick={handleSend}
                disabled={!isValidToSend}
                sx={{
                  bgcolor: colors.primary,
                  color: 'white',
                  width: 40,
                  height: 40,
                  transition: 'all 0.2s ease',
                  '&:hover': { 
                    bgcolor: colors.secondary,
                    transform: 'scale(1.05)',
                  },
                  '&:active': {
                    transform: 'scale(0.95)',
                  },
                  '&:disabled': { 
                    bgcolor: '#e5e7eb', 
                    color: '#9ca3af',
                    transform: 'none',
                  }
                }}
              >
                {sending ? (
                  <CircularProgress size={18} color="inherit" />
                ) : (
                  <SendIcon fontSize="small" />
                )}
              </IconButton>
            </span>
          </Tooltip>
        </Box>
      </Box>
    </Box>
  );
};

export default MessageInput;
