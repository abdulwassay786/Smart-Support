import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Box,
  Paper,
  Typography,
  Avatar,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Badge,
  TextField,
  IconButton,
  InputAdornment,
  Chip,
  Button,
  Stack,
  Alert,
  Menu,
  MenuItem,
  Snackbar,
  alpha,
} from '@mui/material';
import {
  Search as SearchIcon,
  Refresh as RefreshIcon,
  Person as PersonIcon,
  Circle as CircleIcon,
  Chat as ChatIcon,
  MoreVert as MoreVertIcon,
  Close as CloseIcon,
  Schedule as ScheduleIcon,
  Star as StarIcon,
  ArrowBack as ArrowBackIcon,
} from '@mui/icons-material';

// Internal imports
import { useAuth } from '../../contexts/AuthContext';
import { useCustomTheme } from '../../contexts/ThemeContext';
import { Conversation, ConversationMessage } from '../../types';
import { conversationService, messageService } from '../../services/api';
import { agentWebSocketService, WebSocketMessage } from '../../services/websocket';
import { conversationWebSocketService, ConversationWebSocketMessage } from '../../services/conversationWebsocket';
import PageHeader from '../common/PageHeader';
import ErrorBoundary from '../common/ErrorBoundary';
import { ConversationListSkeleton } from '../common/SkeletonLoaders';
import MessageBubble from './MessageBubble';
import MessageInput from './MessageInput';
import {
  QuickReply,
  ConversationFilter,
  NotificationConfig,
  ChatConfig,
} from './types';
import {
  formatConversationTime,
  getConversationStatus,
  getLastMessage,
  getUnreadCount,
  getVisitorDisplayName,
  sortConversations,
  filterConversations,
  debounce,
} from './utils';

interface AgentChatInterfaceProps {
  config?: Partial<ChatConfig>;
}

const DEFAULT_CONFIG: ChatConfig = {
  businessName: 'SmartSupport',
  theme: {
    primaryColor: '#0066cc',
    secondaryColor: '#667eea',
    accentColor: '#764ba2',
  },
  websocket: {
    enabled: true,
    reconnectAttempts: 5,
    reconnectDelay: 2000,
  },
  features: {
    quickReplies: true,
    fileUpload: false,
    typing: true,
    readReceipts: true,
    messagePagination: false,
  },
};

const DEFAULT_QUICK_REPLIES: QuickReply[] = [
  { id: '1', text: 'Hi! How can I help you today?', category: 'greeting' },
  { id: '2', text: 'Thank you for contacting us!', category: 'greeting' },
  { id: '3', text: 'Let me check that for you...', category: 'working' },
  { id: '4', text: "I've found the information you need.", category: 'solution' },
  { id: '5', text: 'Is there anything else I can help you with?', category: 'closing' },
  { id: '6', text: 'Thank you for your patience!', category: 'courtesy' },
];

const AgentChatInterface: React.FC<AgentChatInterfaceProps> = ({ config: userConfig = {} }) => {
  // Merge user config with defaults
  const config = useMemo(() => ({
    ...DEFAULT_CONFIG,
    ...userConfig,
    theme: { ...DEFAULT_CONFIG.theme, ...userConfig.theme },
    websocket: { ...DEFAULT_CONFIG.websocket, ...userConfig.websocket },
    features: { ...DEFAULT_CONFIG.features, ...userConfig.features },
  }), [userConfig]);

  const { colors } = useCustomTheme();
  const { user } = useAuth();

  // Core state
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');

  // UI state
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);

  // WebSocket state
  const [wsConnected, setWsConnected] = useState(false);
  const [conversationWsConnected, setConversationWsConnected] = useState(false);

  // Notification state
  const [notification, setNotification] = useState<NotificationConfig>({
    open: false,
    message: '',
    severity: 'info',
  });

  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Utility functions
  const showNotification = useCallback((message: string, severity: NotificationConfig['severity']) => {
    setNotification({ open: true, message, severity });
  }, []);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  // API functions
  const loadConversations = useCallback(async (showLoading = true) => {
    if (!user) return;

    try {
      if (showLoading) setLoading(true);
      const response = await conversationService.getConversations();

      let allConversations: Conversation[] = [];
      if ('results' in response) {
        allConversations = response.results;
      } else if (Array.isArray(response)) {
        allConversations = response;
      }

      const sortedConversations = sortConversations(allConversations, user.id);
      setConversations(sortedConversations);
    } catch (error) {
      console.error('Error loading conversations:', error);
      showNotification('Failed to load conversations', 'error');
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [user, showNotification]);

  const markMessageAsRead = useCallback(async (messageId: string) => {
    try {
      const response = await messageService.markMessageAsRead(messageId);
      if (response.status && response.data) {
        // Update message in current messages
        setMessages(prev => prev.map(msg =>
          msg.id === messageId
            ? { ...msg, is_read: true, read_at: response.data.read_at || new Date().toISOString() }
            : msg
        ));

        // Update message in conversations list
        setConversations(prev => prev.map(conv => ({
          ...conv,
          conversation_messages: conv.conversation_messages.map(msg =>
            msg.id === messageId
              ? { ...msg, is_read: true, read_at: response.data.read_at || new Date().toISOString() }
              : msg
          )
        })));
      }
    } catch (error) {
      console.error('Error marking message as read:', error);
    }
  }, []);

  const markMessagesAsRead = useCallback(async (messageIds: string[]) => {
    if (messageIds.length === 0) return;

    try {
      const response = await messageService.markMessagesAsRead(messageIds);
      if (response.status && response.data) {
        const readTimestamp = new Date().toISOString();
        const readMessageIds = new Set(messageIds);

        // Update messages in current message list
        setMessages(prev => prev.map(msg =>
          readMessageIds.has(msg.id)
            ? { ...msg, is_read: true, read_at: response.data.find(m => m.id === msg.id)?.read_at || readTimestamp }
            : msg
        ));

        // Update messages in conversations list
        setConversations(prev => prev.map(conv => ({
          ...conv,
          conversation_messages: conv.conversation_messages.map(msg =>
            readMessageIds.has(msg.id)
              ? { ...msg, is_read: true, read_at: response.data.find(m => m.id === msg.id)?.read_at || readTimestamp }
              : msg
          )
        })));
      }
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  }, []);

  // Event handlers
  const handleConversationSelect = useCallback(async (conversation: Conversation) => {
    setSelectedConversation(conversation);

    try {
      const conversationData = conversations.find(c => c.id === conversation.id);
      if (conversationData?.conversation_messages) {
        setMessages(conversationData.conversation_messages);

        // Auto-mark unread visitor messages as read if agent is assigned to this conversation
        if (conversation.agent_id === user?.id) {
          const unreadVisitorMessages = conversationData.conversation_messages.filter(
            msg => !msg.is_read && msg.sender_type === 'visitor'
          );

          if (unreadVisitorMessages.length > 0) {
            const messageIds = unreadVisitorMessages.map(msg => msg.id);
            await markMessagesAsRead(messageIds);
          }
        }
      }
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  }, [conversations, user?.id, markMessagesAsRead]);

  const handleSendMessage = useCallback(async (messageText: string) => {
    if (!selectedConversation || !user) {
      throw new Error('No conversation selected or user not authenticated');
    }

    setSending(true);
    try {
      const messageData = {
        conversation_id: selectedConversation.id,
        sender_type: 'agent' as const,
        sender_id: user.id,
        text: messageText,
      };

      const response = await messageService.sendMessage(messageData);

      if (!response.status || !response.data) {
        throw new Error('Failed to send message');
      }

      // Don't add the message directly to state - let WebSocket handle it to avoid duplicates
    } catch (error) {
      console.error('Error sending message:', error);
      throw error; // Re-throw to let MessageInput handle the error
    } finally {
      setSending(false);
    }
  }, [selectedConversation, user]);

  const handleAssignConversation = useCallback(async (conversationId: string) => {
    try {
      const response = await conversationService.assignConversation(conversationId);
      if (response.status) {
        await loadConversations(false);
        showNotification('Conversation assigned successfully', 'success');
      }
    } catch (error) {
      console.error('Error assigning conversation:', error);
      showNotification('Failed to assign conversation', 'error');
    }
  }, [loadConversations, showNotification]);

  const handleEndConversation = useCallback(async (conversationId: string) => {
    try {
      const response = await conversationService.endConversation(conversationId);
      if (response.status) {
        await loadConversations(false);
        if (selectedConversation?.id === conversationId) {
          setSelectedConversation(null);
          setMessages([]);
        }
        showNotification('Conversation ended successfully', 'success');
      }
    } catch (error) {
      console.error('Error ending conversation:', error);
      showNotification('Failed to end conversation', 'error');
    }
  }, [loadConversations, selectedConversation?.id, showNotification]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadConversations(false);
    if (selectedConversation) {
      const conversationData = conversations.find(c => c.id === selectedConversation.id);
      if (conversationData?.conversation_messages) {
        setMessages(conversationData.conversation_messages);
      }
    }
    setRefreshing(false);
    showNotification('Data refreshed', 'info');
  }, [loadConversations, selectedConversation, conversations, showNotification]);

  // Debounced search
  const debouncedSearch = useMemo(() => debounce(setSearchTerm, 300), []);

  // Filtered and sorted conversations
  const filteredConversations = useMemo(() => {
    let filtered = conversations;

    // Apply status filter
    switch (activeFilter) {
      case 'assigned':
        filtered = filtered.filter(conv => conv.agent_id === user?.id && conv.is_active);
        break;
      case 'waiting':
        filtered = filtered.filter(conv => !conv.agent_id && conv.is_active);
        break;
      case 'ended':
        filtered = filtered.filter(conv => !conv.is_active);
        break;
      default:
        // 'all' - show all conversations
        break;
    }

    // Apply search filter
    return filterConversations(filtered, searchTerm);
  }, [conversations, activeFilter, searchTerm, user?.id]);

  // Filter options
  const filterOptions: ConversationFilter[] = useMemo(() => [
    {
      id: 'all',
      label: 'All Conversations',
      count: conversations.length,
      color: 'default'
    },
    {
      id: 'assigned',
      label: 'My Active Chats',
      count: conversations.filter(c => c.agent_id === user?.id && c.is_active).length,
      color: 'success'
    },
    {
      id: 'waiting',
      label: 'Waiting Queue',
      count: conversations.filter(c => !c.agent_id && c.is_active).length,
      color: 'warning'
    },
    {
      id: 'ended',
      label: 'Ended Conversations',
      count: conversations.filter(c => !c.is_active).length,
      color: 'default'
    }
  ], [conversations, user?.id]);

  // Unread count for badge
  const unreadChatCount = useMemo(() =>
    conversations.filter(c => c.agent_id === user?.id && getUnreadCount(c) > 0).length,
    [conversations, user?.id]
  );

  // WebSocket effects
  useEffect(() => {
    if (!user?.id) return;

    const handleNewConversation = async (message: WebSocketMessage) => {
      console.log('🆕 New conversation event:', message);
      await loadConversations(false);
      showNotification('New conversation available', 'info');
    };

    const handleConversationAssigned = (message: WebSocketMessage) => {
      console.log('👤 Conversation assigned event:', message);
      setConversations(prev => prev.map(conv =>
        conv.id === message.conversation_id
          ? { ...conv, agent_id: message.agent_id || conv.agent_id || '' }
          : conv
      ));
    };

    const handleConversationEnded = (message: WebSocketMessage) => {
      console.log('🏁 Conversation ended - updating conversation list:', message);
      
      // Agent WebSocket responsibility: Update the conversation list (global scope)
      setConversations(prev => prev.map(conv =>
        conv.id === message.conversation_id
          ? { ...conv, is_active: false }
          : conv
      ));
      
      // Note: Don't clear selected conversation here - let conversation WebSocket handle active chat interface
      console.log('📊 Updated conversation list - conversation marked as inactive');
    };


    const handleNewMessage = (message: WebSocketMessage) => {
      console.log('💬 New message event from agent WebSocket:', message);

      if (selectedConversation?.id === message.conversation_id) {
        console.log('Skipping message - belongs to selected conversation, will be handled by conversation WebSocket');
        return;
      }

      // Update conversation list for non-selected conversations
      setConversations(prevConversations =>
        prevConversations.map(conv => {
          if (conv.id === message.conversation_id) {
            const newMsg: ConversationMessage = {
              id: message.message_id || Date.now().toString(),
              conversation_id: message.conversation_id,
              sender_type: message.sender_type || 'visitor',
              sender_id: message.sender_id || '',
              text: message.text || message.message || '',
              sent_at: message.timestamp || new Date().toISOString(),
              is_read: false
            };

            const messageExists = conv.conversation_messages.find(m => m.id === newMsg.id);
            if (messageExists) return conv;

            return {
              ...conv,
              conversation_messages: [...conv.conversation_messages, newMsg]
            };
          }
          return conv;
        })
      );
    };

    const handleConnectionStatus = (connected: boolean) => {
      setWsConnected(connected);
      if (connected) {
        showNotification('Real-time updates connected', 'success');
      }
    };

    // Connect to WebSocket
    console.log('🔌 Connecting to WebSocket for agent:', user.id);
    agentWebSocketService.connect(user.id);

    // Add event listeners
    agentWebSocketService.addEventListener('new_conversation', handleNewConversation);
    agentWebSocketService.addEventListener('conversation_assigned', handleConversationAssigned);
    agentWebSocketService.addEventListener('conversation_ended', handleConversationEnded);
    agentWebSocketService.addEventListener('new_message', handleNewMessage);
    agentWebSocketService.onConnectionStatusChange(handleConnectionStatus);

    return () => {
      console.log('🔌 Disconnecting WebSocket for agent:', user.id);
      agentWebSocketService.removeEventListener('new_conversation', handleNewConversation);
      agentWebSocketService.removeEventListener('conversation_assigned', handleConversationAssigned);
      agentWebSocketService.removeEventListener('conversation_ended', handleConversationEnded);
      agentWebSocketService.removeEventListener('new_message', handleNewMessage);
      agentWebSocketService.removeConnectionStatusCallback(handleConnectionStatus);
      agentWebSocketService.disconnect();
    };
  }, [user?.id, loadConversations, showNotification, selectedConversation?.id]);

  // Conversation-specific WebSocket effect
  useEffect(() => {
    if (!selectedConversation || selectedConversation.agent_id !== user?.id || !selectedConversation.is_active) {
      if (conversationWebSocketService.getCurrentConversationId()) {
        conversationWebSocketService.disconnect();
        setConversationWsConnected(false);
      }
      return;
    }

    const handleChatMessage = (message: ConversationWebSocketMessage) => {
      console.log('💬 Chat message received:', message);

      if (message.type === 'chat_message' && message.message) {
        const newMsg: ConversationMessage = {
          id: message.message.id,
          conversation_id: message.message.conversation_id,
          sender_type: message.message.sender_type,
          sender_id: message.message.sender_id,
          text: message.message.text,
          sent_at: message.message.sent_at,
          is_read: message.message.is_read,
          read_at: message.message.read_at || ''
        };

        // Add message to current conversation view
        setMessages(prev => {
          if (prev.find(m => m.id === newMsg.id)) return prev;
          return [...prev, newMsg];
        });

        // Update conversation in list
        setConversations(prev => prev.map(conv =>
          conv.id === message.message!.conversation_id
            ? {
                ...conv,
                conversation_messages: conv.conversation_messages.find(m => m.id === newMsg.id)
                  ? conv.conversation_messages
                  : [...conv.conversation_messages, newMsg]
              }
            : conv
        ));

        // Auto-mark visitor message as read
        if (message.message.sender_type === 'visitor' &&
            !message.message.is_read &&
            selectedConversation?.id === message.message.conversation_id &&
            selectedConversation.agent_id === user?.id) {
          markMessageAsRead(message.message.id);
        }
      }
    };

    const handleConversationUpdate = (message: ConversationWebSocketMessage) => {
      console.log('🔄 Conversation update received via conversation WebSocket:', message);
      
      if (message.type === 'conversation_update' && message.data) {
        const updateType = message.data.update_type;
        console.log('📝 Update type:', updateType);
        
        if (updateType === 'conversation_ended') {
          console.log('🏁 Active conversation ended - clearing chat interface');
          
          // Conversation WebSocket responsibility: Handle the active conversation interface only
          if (selectedConversation && message.data.conversation && 
              selectedConversation.id === message.data.conversation.id) {
            
            // Clear the active chat interface
            setSelectedConversation(null);
            setMessages([]);
            
            // Show notification to user
            showNotification('Conversation has ended', 'info');
            
            console.log('📏 Cleared active chat interface - conversation ended');
          }
          
          // Note: Don't update conversation list here - let Agent WebSocket handle that (global scope)
        }
      }
    };

    const handleConversationConnectionStatus = (connected: boolean) => {
      setConversationWsConnected(connected);
    };

    console.log('🔌 Connecting to conversation WebSocket:', selectedConversation.id);
    conversationWebSocketService.connect(selectedConversation.id);

    conversationWebSocketService.addEventListener('chat_message', handleChatMessage);
    conversationWebSocketService.addEventListener('conversation_update', handleConversationUpdate);
    conversationWebSocketService.onConnectionStatusChange(handleConversationConnectionStatus);

    return () => {
      console.log('🔌 Disconnecting conversation WebSocket for:', selectedConversation.id);
      conversationWebSocketService.removeEventListener('chat_message', handleChatMessage);
      conversationWebSocketService.removeEventListener('conversation_update', handleConversationUpdate);
      conversationWebSocketService.removeConnectionStatusCallback(handleConversationConnectionStatus);
      conversationWebSocketService.disconnect();
      setConversationWsConnected(false);
    };
  }, [selectedConversation?.id, selectedConversation?.agent_id, selectedConversation?.is_active, user?.id, markMessageAsRead, showNotification, loadConversations]);

  // Auto-scroll effect
  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Initial load
  useEffect(() => {
    if (user?.id) {
      loadConversations();
    }
  }, [user?.id, loadConversations]);

  // Render conversation user avatars
  const renderUserAvatar = useCallback((conversation: Conversation) => {
    const status = getConversationStatus(conversation, user?.id);
    
    return (
      <Avatar
        sx={{
          width: 40,
          height: 40,
          bgcolor: status.color === 'success' ? '#e7f5e7' :
                   status.color === 'warning' ? '#fff4e6' : '#f0f0f0',
          color: status.color === 'success' ? '#2d5a2d' :
                 status.color === 'warning' ? '#cc8800' : '#666'
        }}
      >
        <PersonIcon fontSize="small" />
      </Avatar>
    );
  }, [user?.id]);

  // Render message avatar
  const renderMessageAvatar = useCallback((isAgent: boolean) => {
    if (isAgent) {
      return (
        <Avatar
          sx={{
            width: 28,
            height: 28,
            bgcolor: colors.status?.success || config.theme.primaryColor,
            color: 'white',
            fontSize: '0.75rem',
            fontWeight: 600
          }}
        >
          {user?.full_name?.[0] || user?.username?.[0] || 'A'}
        </Avatar>
      );
    }

    return (
      <Avatar
        sx={{
          width: 28,
          height: 28,
          bgcolor: config.theme.secondaryColor,
          color: 'white',
          fontSize: '0.75rem',
          fontWeight: 600
        }}
      >
        V
      </Avatar>
    );
  }, [colors, config.theme, user]);

  return (
    <>
      <ErrorBoundary resetKeys={[selectedConversation?.id]}>
        <PageHeader
          title="Chat Interface"
          subtitle="Manage customer conversations and provide real-time support"
          onRefresh={handleRefresh}
          refreshing={refreshing}
          {...(unreadChatCount > 0 && {
            badge: {
              label: `${unreadChatCount} Unread`,
              color: 'error' as const
            }
          })}
          actions={
            <Box display="flex" alignItems="center" gap={1}>
              <Chip
                label={wsConnected ? 'Live' : 'Offline'}
                color={wsConnected ? 'success' : 'default'}
                size="small"
                variant="outlined"
                sx={{
                  fontSize: '0.7rem',
                  height: 20,
                  '& .MuiChip-label': { px: 0.5 }
                }}
              />
              {selectedConversation && selectedConversation.agent_id === user?.id && selectedConversation.is_active && (
                <Chip
                  label={conversationWsConnected ? 'Chat Live' : 'Chat Offline'}
                  color={conversationWsConnected ? 'success' : 'warning'}
                  size="small"
                  variant="outlined"
                  sx={{
                    fontSize: '0.7rem',
                    height: 20,
                    '& .MuiChip-label': { px: 0.5 }
                  }}
                />
              )}
            </Box>
          }
        />

        <Box sx={{
          height: { xs: 'calc(100vh - 160px)', md: 'calc(100vh - 120px)' },
          display: 'flex',
          bgcolor: '#f8f9fa',
          borderRadius: { xs: 0, md: 2 },
          overflow: 'hidden',
          boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
          flexDirection: { xs: 'row', md: 'row' },
          position: 'relative'
        }}>
          {/* Left Sidebar - Conversations List */}
          <Box
            sx={{
              width: { 
                xs: selectedConversation ? '280px' : '100%', 
                sm: selectedConversation ? '300px' : '380px',
                md: selectedConversation ? '350px' : '420px'
              },
              minWidth: { 
                xs: '280px',
                md: selectedConversation ? '300px' : '380px'
              },
              maxWidth: { 
                xs: selectedConversation ? '320px' : 'none',
                md: selectedConversation ? '380px' : '480px'
              },
              bgcolor: 'white',
              borderRight: '1px solid #e1e4e8',
              borderBottom: { xs: '1px solid #e1e4e8', md: 'none' },
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '2px 0 8px rgba(0,0,0,0.04)',
              height: '100%',
              overflow: 'auto',
              transition: 'all 0.3s ease-in-out',
              flexShrink: 0
            }}
          >
            {/* Header */}
            <Box sx={{ p: 2, borderBottom: '1px solid #e1e4e8', bgcolor: 'white' }}>
              <Box display="flex" alignItems="center" justifyContent="space-between" mb={1.5}>
                <Typography variant="h6" fontWeight={600} fontSize="1rem">
                  {config.businessName}
                </Typography>
                <IconButton
                  size="small"
                  onClick={handleRefresh}
                  disabled={refreshing}
                  sx={{
                    color: refreshing ? 'primary.main' : 'text.secondary',
                    animation: refreshing ? 'spin 1s linear infinite' : 'none',
                    '@keyframes spin': {
                      '0%': { transform: 'rotate(0deg)' },
                      '100%': { transform: 'rotate(360deg)' },
                    }
                  }}
                >
                  <RefreshIcon fontSize="small" />
                </IconButton>
              </Box>

              {/* Search */}
              <TextField
                fullWidth
                size="small"
                placeholder="Search conversations..."
                value={searchTerm}
                onChange={(e) => debouncedSearch(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: 'text.secondary', fontSize: 18 }} />
                    </InputAdornment>
                  ),
                  sx: {
                    borderRadius: 1.5,
                    bgcolor: '#f8f9fa',
                    '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
                    '&:hover .MuiOutlinedInput-notchedOutline': { border: '1px solid #e1e4e8' },
                    '&.Mui-focused .MuiOutlinedInput-notchedOutline': { border: '1px solid #0066cc' }
                  }
                }}
              />
            </Box>

            {/* Filters */}
            <Box sx={{ px: 2, py: 1, borderBottom: '1px solid #e1e4e8', bgcolor: '#fafbfc' }}>
              <Stack direction="row" spacing={0.5} sx={{ overflowX: 'auto' }}>
                {filterOptions.map((filter) => (
                  <Chip
                    key={filter.id}
                    label={`${filter.label.split(' ')[0]} (${filter.count})`}
                    onClick={() => setActiveFilter(filter.id)}
                    color={activeFilter === filter.id ? 'primary' : 'default'}
                    variant={activeFilter === filter.id ? 'filled' : 'outlined'}
                    size="small"
                    sx={{
                      borderRadius: 1.5,
                      height: 26,
                      fontSize: '0.7rem',
                      fontWeight: activeFilter === filter.id ? 600 : 400,
                      '& .MuiChip-label': { px: 1 },
                      flexShrink: 0,
                      cursor: 'pointer',
                    }}
                  />
                ))}
              </Stack>
            </Box>

            {/* Conversations List */}
            <Box sx={{ flex: 1, overflow: 'auto' }}>
              {loading ? (
                <ConversationListSkeleton count={6} />
              ) : filteredConversations.length === 0 ? (
                <Box p={3} textAlign="center">
                  <ChatIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
                  <Typography variant="body2" color="text.secondary">
                    {searchTerm ? 'No conversations found' : 'No conversations available'}
                  </Typography>
                </Box>
              ) : (
                <List sx={{ p: 0 }}>
                  {filteredConversations.map((conversation) => {
                    const status = getConversationStatus(conversation, user?.id);
                    const isSelected = selectedConversation?.id === conversation.id;
                    const unreadCount = getUnreadCount(conversation);
                    const lastMessage = getLastMessage(conversation);

                    return (
                      <ListItemButton
                        key={conversation.id}
                        selected={isSelected}
                        onClick={() => handleConversationSelect(conversation)}
                        sx={{
                          py: 2,
                          px: 2,
                          borderRadius: 0,
                          borderLeft: isSelected ? '3px solid #0066cc' : '3px solid transparent',
                          bgcolor: isSelected ? alpha('#0066cc', 0.04) : 'transparent',
                          '&:hover': {
                            bgcolor: isSelected ? alpha('#0066cc', 0.08) : alpha('#000', 0.02)
                          },
                          '&.Mui-selected': {
                            bgcolor: alpha('#0066cc', 0.04)
                          },
                          minWidth: 0,
                          overflow: 'hidden'
                        }}
                      >
                        <ListItemIcon sx={{ minWidth: 48 }}>
                          <Badge
                            badgeContent={unreadCount}
                            color="error"
                            sx={{
                              '& .MuiBadge-badge': {
                                fontSize: '0.7rem',
                                height: 18,
                                minWidth: 18
                              }
                            }}
                          >
                            {renderUserAvatar(conversation)}
                          </Badge>
                        </ListItemIcon>
                        <ListItemText
                          primaryTypographyProps={{
                            fontWeight: unreadCount > 0 ? 600 : 400,
                            fontSize: '0.9rem',
                            sx: {
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              pr: 1
                            }
                          }}
                          secondaryTypographyProps={{
                            fontSize: '0.8rem',
                            color: 'text.secondary',
                            sx: {
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical'
                            }
                          }}
                          primary={
                            <Box display="flex" justifyContent="space-between" alignItems="center" gap={1}>
                              <Typography 
                                component="span" 
                                variant="body2" 
                                fontWeight={unreadCount > 0 ? 600 : 400}
                                sx={{
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                  flexShrink: 1,
                                  minWidth: 0
                                }}
                                title={getVisitorDisplayName(conversation.visitor_session_id)}
                              >
                                {getVisitorDisplayName(conversation.visitor_session_id)}
                              </Typography>
                              <Box display="flex" alignItems="center" gap={0.5} flexShrink={0}>
                                <CircleIcon
                                  sx={{
                                    fontSize: 8,
                                    color: status.color === 'success' ? '#22c55e' :
                                           status.color === 'warning' ? '#f59e0b' :
                                           status.color === 'info' ? '#3b82f6' : '#9ca3af'
                                  }}
                                />
                                <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
                                  {formatConversationTime(conversation.started_at)}
                                </Typography>
                              </Box>
                            </Box>
                          }
                          secondary={
                            <Box>
                              <Typography
                                variant="caption"
                                display="block"
                                sx={{
                                  color: unreadCount > 0 ? 'text.primary' : 'text.secondary',
                                  fontWeight: unreadCount > 0 ? 500 : 400,
                                  lineHeight: 1.3,
                                  mt: 0.5,
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  display: '-webkit-box',
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: 'vertical'
                                }}
                              >
                                {lastMessage}
                              </Typography>
                              <Box display="flex" alignItems="center" justifyContent="space-between" mt={0.5} gap={1}>
                                <Chip
                                  label={status.label}
                                  size="small"
                                  color={status.color}
                                  variant="outlined"
                                  sx={{
                                    height: 20,
                                    fontSize: '0.7rem',
                                    '& .MuiChip-label': { px: 0.75 },
                                    minWidth: 0,
                                    maxWidth: '60%'
                                  }}
                                />
                                {conversation.rating && (
                                  <Box display="flex" alignItems="center" gap={0.5} flexShrink={0}>
                                    <StarIcon sx={{ fontSize: 12, color: '#fbbf24' }} />
                                    <Typography variant="caption" color="text.secondary">
                                      {conversation.rating}/5
                                    </Typography>
                                  </Box>
                                )}
                              </Box>
                            </Box>
                          }
                        />
                      </ListItemButton>
                    );
                  })}
                </List>
              )}
            </Box>
          </Box>

          {/* Main Chat Area */}
          <Box sx={{ 
            flex: 1, 
            display: selectedConversation ? 'flex' : 'none',
            flexDirection: 'column',
            bgcolor: 'white',
            minWidth: 0 // Prevent flex item from growing beyond container
          }}>
            {selectedConversation ? (
              <>
                {/* Chat Header */}
                <Box
                  sx={{
                    bgcolor: 'white',
                    borderBottom: '1px solid #e1e4e8',
                    p: 2
                  }}
                >
                  <Box display="flex" alignItems="center" justifyContent="space-between">
                    <Box display="flex" alignItems="center" gap={2}>
                      {/* Mobile Back Button */}
                      <IconButton
                        sx={{
                          display: { xs: 'flex', md: 'none' },
                          color: 'text.secondary',
                          p: 0.5
                        }}
                        onClick={() => setSelectedConversation(null)}
                      >
                        <ArrowBackIcon fontSize="small" />
                      </IconButton>
                      
                      <Avatar sx={{ width: 32, height: 32, bgcolor: '#e7f5e7', color: '#2d5a2d' }}>
                        <PersonIcon fontSize="small" />
                      </Avatar>
                      <Box>
                        <Typography variant="subtitle1" fontWeight={600}>
                          {getVisitorDisplayName(selectedConversation.visitor_session_id)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {selectedConversation.is_active ? 'Online' : 'Ended'}
                        </Typography>
                      </Box>
                    </Box>

                    <Box display="flex" alignItems="center" gap={1}>
                      {selectedConversation.agent_id !== user?.id && selectedConversation.is_active && (
                        <Button
                          variant="contained"
                          size="small"
                          onClick={() => handleAssignConversation(selectedConversation.id)}
                          sx={{ borderRadius: 1.5, fontSize: '0.75rem' }}
                        >
                          Assign
                        </Button>
                      )}
                      <IconButton
                        size="small"
                        onClick={(e) => setMenuAnchor(e.currentTarget)}
                        sx={{ color: 'text.secondary' }}
                      >
                        <MoreVertIcon fontSize="small" />
                      </IconButton>
                      <Menu
                        anchorEl={menuAnchor}
                        open={Boolean(menuAnchor)}
                        onClose={() => setMenuAnchor(null)}
                        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                      >
                        {selectedConversation.is_active && (
                          <MenuItem
                            onClick={() => {
                              handleEndConversation(selectedConversation.id);
                              setMenuAnchor(null);
                            }}
                          >
                            <CloseIcon sx={{ mr: 1, fontSize: 18 }} />
                            End Chat
                          </MenuItem>
                        )}
                        <MenuItem onClick={() => setMenuAnchor(null)}>
                          <ScheduleIcon sx={{ mr: 1, fontSize: 18 }} />
                          History
                        </MenuItem>
                      </Menu>
                    </Box>
                  </Box>
                </Box>

                {/* Messages Area */}
                <Box
                  sx={{
                    flex: 1,
                    overflow: 'auto',
                    p: 3,
                    bgcolor: '#fafbfc'
                  }}
                >
                  <ErrorBoundary>
                    {messages.length === 0 ? (
                      <Box
                        display="flex"
                        flexDirection="column"
                        alignItems="center"
                        justifyContent="center"
                        height="100%"
                      >
                        <ChatIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
                        <Typography variant="h6" color="text.secondary" gutterBottom>
                          No messages yet
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Start the conversation by sending a message
                        </Typography>
                      </Box>
                    ) : (
                      <Stack spacing={0}>
                        {messages
                          .filter((message, index, self) =>
                            // Remove duplicates by ID
                            index === self.findIndex(m => m.id === message.id)
                          )
                          .map((message, index, filteredArray) => {
                            const isAgent = message.sender_type === 'agent';
                            const previousMessage = index > 0 ? filteredArray[index - 1] : undefined;

                            return (
                              <MessageBubble
                                key={`${message.id}-${message.sent_at}-${index}`}
                                message={message}
                                {...(previousMessage && { previousMessage })}
                                isFromCurrentUser={isAgent}
                                userAvatar={renderMessageAvatar(isAgent)}
                                colors={{
                                  primary: config.theme.primaryColor,
                                  secondary: config.theme.secondaryColor,
                                  success: '#22c55e',
                                  error: '#ef4444',
                                }}
                                showReadStatus={config.features.readReceipts}
                              />
                            );
                          })}
                        <div ref={messagesEndRef} />
                      </Stack>
                    )}
                  </ErrorBoundary>
                </Box>

                {/* Message Input */}
                {selectedConversation.is_active && selectedConversation.agent_id === user?.id ? (
                  <MessageInput
                    value={newMessage}
                    onChange={setNewMessage}
                    onSend={handleSendMessage}
                    sending={sending}
                    quickReplies={config.features.quickReplies ? DEFAULT_QUICK_REPLIES : []}
                    showQuickReplies={config.features.quickReplies}
                    showAttachment={config.features.fileUpload}
                    colors={{
                      primary: config.theme.primaryColor,
                      secondary: config.theme.secondaryColor,
                    }}
                  />
                ) : (
                  <Box
                    sx={{
                      p: 2,
                      bgcolor: 'white',
                      borderTop: '1px solid #e1e4e8'
                    }}
                  >
                    <Alert
                      severity={selectedConversation.is_active ? "warning" : "info"}
                      sx={{ borderRadius: 1.5 }}
                    >
                      {selectedConversation.is_active
                        ? "Assign this conversation to start chatting"
                        : "This conversation has ended"
                      }
                    </Alert>
                  </Box>
                )}
              </>
            ) : (
              <Box
                sx={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: 'white',
                  textAlign: 'center',
                  p: 4
                }}
              >
                <ChatIcon sx={{ fontSize: 80, color: 'text.disabled', mb: 3 }} />
                <Typography variant="h5" color="text.secondary" gutterBottom fontWeight={500}>
                  Welcome to {config.businessName}
                </Typography>
                <Typography variant="body1" color="text.secondary" mb={4}>
                  Select a conversation from the sidebar to start chatting with customers
                </Typography>
                <Paper sx={{ maxWidth: 400, p: 3, bgcolor: '#f8f9fa', border: '1px solid #e1e4e8' }}>
                  <Stack spacing={2}>
                    <Box display="flex" alignItems="center" gap={2}>
                      <Box
                        sx={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          bgcolor: '#22c55e'
                        }}
                      />
                      <Typography variant="body2">
                        {conversations.filter(c => c.agent_id === user?.id && c.is_active).length} active conversations
                      </Typography>
                    </Box>
                    <Box display="flex" alignItems="center" gap={2}>
                      <Box
                        sx={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          bgcolor: '#f59e0b'
                        }}
                      />
                      <Typography variant="body2">
                        {conversations.filter(c => !c.agent_id && c.is_active).length} waiting for assignment
                      </Typography>
                    </Box>
                  </Stack>
                </Paper>
              </Box>
            )}
          </Box>
        </Box>

        {/* Notification Snackbar */}
        <Snackbar
          open={notification.open}
          autoHideDuration={4000}
          onClose={() => setNotification(prev => ({ ...prev, open: false }))}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        >
          <Alert
            onClose={() => setNotification(prev => ({ ...prev, open: false }))}
            severity={notification.severity}
            sx={{ borderRadius: 2 }}
          >
            {notification.message}
          </Alert>
        </Snackbar>
      </ErrorBoundary>
    </>
  );
};

export default AgentChatInterface;
