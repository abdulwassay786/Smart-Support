import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Paper,
  Typography,
  Grid,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Button,
  Chip,
  Avatar,
  TextField,
  IconButton,
  Alert,
  LinearProgress,
  Badge,
  InputAdornment,
  Card,
  CardContent,
} from '@mui/material';
import {
  Chat as ChatIcon,
  Person as PersonIcon,
  Send as SendIcon,
  Refresh as RefreshIcon,
  Search as SearchIcon,
  Close as CloseIcon,
  Assignment as AssignmentIcon,
  Schedule as ScheduleIcon,
  Message as MessageIcon,
  Star as StarIcon,
  Wifi as WifiIcon,
  WifiOff as WifiOffIcon
} from '@mui/icons-material';
import { useAuth } from '../../../contexts/AuthContext';
import { Conversation, ConversationMessage } from '../../../types';
import { conversationService, messageService } from '../../../services/api';
import { agentWebSocketService, WebSocketMessage } from '../../../services/websocket';
import { ConversationListSkeleton } from '../../common/SkeletonLoaders';
import ErrorBoundary from '../../common/ErrorBoundary';

interface MessageDisplayProps {
  message: ConversationMessage;
  isAgent: boolean;
}

const MessageDisplay: React.FC<MessageDisplayProps> = ({ message, isAgent }) => {
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: isAgent ? 'flex-end' : 'flex-start',
        mb: 2
      }}
    >
      <Paper
        sx={{
          px: 3,
          py: 2,
          maxWidth: '75%',
          bgcolor: isAgent 
            ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
            : '#f8f9fa',
          color: isAgent ? 'white' : 'text.primary',
          borderRadius: isAgent 
            ? '20px 20px 4px 20px' 
            : '20px 20px 20px 4px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          background: isAgent 
            ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
            : '#f8f9fa',
          border: isAgent ? 'none' : '1px solid #e9ecef'
        }}
      >
        <Typography 
          variant="body2"
          sx={{
            lineHeight: 1.5,
            wordBreak: 'break-word'
          }}
        >
          {message.text}
        </Typography>
        <Typography
          variant="caption"
          sx={{
            opacity: isAgent ? 0.8 : 0.6,
            display: 'block',
            textAlign: 'right',
            mt: 1,
            fontSize: '0.7rem'
          }}
        >
          {new Date(message.sent_at).toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
          })}
        </Typography>
      </Paper>
    </Box>
  );
};

const AgentChats: React.FC = () => {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [wsConnected, setWsConnected] = useState(false);
  const [wsConnectionAttempted, setWsConnectionAttempted] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    loadConversations();
  }, [user]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // WebSocket effect for real-time updates
  useEffect(() => {
    if (!user?.id) return;

    const handleNewConversation = (message: WebSocketMessage) => {
      console.log('New conversation event:', message);
      loadConversations();
    };

    const handleConversationAssigned = (message: WebSocketMessage) => {
      console.log('Conversation assigned event:', message);
      loadConversations();
    };

    const handleConversationEnded = (message: WebSocketMessage) => {
      console.log('Conversation ended event:', message);
      loadConversations();
      // Clear selected conversation if it was ended
      if (selectedConversation?.id === message.conversation_id) {
        setSelectedConversation(null);
        setMessages([]);
      }
    };

    const handleNewMessage = (message: WebSocketMessage) => {
      console.log('New message event:', message);
      // Refresh conversations to update last message info
      loadConversations();
      // If the message is for the currently selected conversation, reload messages
      if (selectedConversation?.id === message.conversation_id) {
        loadMessages(message.conversation_id);
      }
    };

    // Connection status callback
    const handleConnectionStatus = (connected: boolean) => {
      setWsConnected(connected);
      setWsConnectionAttempted(true);
    };

    // Connect to WebSocket
    agentWebSocketService.connect(user.id);
    
    // Set a timeout to mark connection as attempted after a reasonable time
    const connectionTimeout = setTimeout(() => {
      setWsConnectionAttempted(true);
    }, 5000); // 5 second timeout
    
    // Add event listeners for different event types
    agentWebSocketService.addEventListener('new_conversation', handleNewConversation);
    agentWebSocketService.addEventListener('conversation_assigned', handleConversationAssigned);
    agentWebSocketService.addEventListener('conversation_ended', handleConversationEnded);
    agentWebSocketService.addEventListener('new_message', handleNewMessage);
    
    // Subscribe to connection status changes
    agentWebSocketService.onConnectionStatusChange(handleConnectionStatus);

    // Cleanup on unmount
    return () => {
      clearTimeout(connectionTimeout);
      agentWebSocketService.removeEventListener('new_conversation', handleNewConversation);
      agentWebSocketService.removeEventListener('conversation_assigned', handleConversationAssigned);
      agentWebSocketService.removeEventListener('conversation_ended', handleConversationEnded);
      agentWebSocketService.removeEventListener('new_message', handleNewMessage);
      agentWebSocketService.removeConnectionStatusCallback(handleConnectionStatus);
      agentWebSocketService.disconnect();
    };
  }, [user?.id, selectedConversation?.id]); // Include selectedConversation.id to handle current conversation updates

  const loadConversations = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const response = await conversationService.getConversations();
      
      // API now returns the data directly in ConversationListResponse format
      let allConversations: Conversation[] = [];
      
      if ('results' in response) {
        allConversations = response.results;
      } else if (Array.isArray(response)) {
        allConversations = response;
      }

      // For agents, show all conversations (assigned and unassigned)
      // But prioritize assigned ones
      const sortedConversations = allConversations.sort((a, b) => {
        // Agent's conversations first
        if (a.agent_id === user.id && b.agent_id !== user.id) return -1;
        if (b.agent_id === user.id && a.agent_id !== user.id) return 1;
        
        // Then by activity status
        if (a.is_active && !b.is_active) return -1;
        if (b.is_active && !a.is_active) return 1;
        
        // Finally by start time (newest first)
        return new Date(b.started_at).getTime() - new Date(a.started_at).getTime();
      });

      setConversations(sortedConversations);
    } catch (error) {
      console.error('Error loading conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshData = async () => {
    setRefreshing(true);
    await loadConversations();
    if (selectedConversation) {
      await loadMessages(selectedConversation.id);
    }
    setRefreshing(false);
  };

  const loadMessages = async (conversationId: string) => {
    try {
      const conversation = conversations.find(c => c.id === conversationId);
      if (conversation && conversation.conversation_messages) {
        setMessages(conversation.conversation_messages);
      }
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const handleConversationSelect = async (conversation: Conversation) => {
    setSelectedConversation(conversation);
    await loadMessages(conversation.id);
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation || !user) return;

    try {
      setSending(true);
      
      const messageData = {
        conversation_id: selectedConversation.id,
        sender_type: 'agent' as const,
        sender_id: user.id,
        text: newMessage.trim()
      };

      const response = await messageService.sendMessage(messageData);
      
      if (response.status && response.data) {
        // Add the new message to the local state using API response data
        const newMsg: ConversationMessage = {
          id: response.data.id,
          conversation_id: response.data.conversation || selectedConversation.id,
          sender_type: response.data.sender_type,
          sender_id: response.data.sender_id,
          text: response.data.text,
          sent_at: response.data.sent_at,
          is_read: response.data.is_read
        };
        
        setMessages(prev => [...prev, newMsg]);
        setNewMessage('');
        
        // Update the conversation's message count
        setConversations(prev => prev.map(conv => 
          conv.id === selectedConversation.id 
            ? { ...conv, conversation_messages: [...conv.conversation_messages, newMsg] }
            : conv
        ));
      }
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setSending(false);
    }
  };

  const handleAssignConversation = async (conversationId: string) => {
    try {
      const response = await conversationService.assignConversation(conversationId);
      if (response.status) {
        await loadConversations();
      }
    } catch (error) {
      console.error('Error assigning conversation:', error);
    }
  };

  const handleEndConversation = async (conversationId: string) => {
    try {
      const response = await conversationService.endConversation(conversationId);
      if (response.status) {
        await loadConversations();
        if (selectedConversation?.id === conversationId) {
          setSelectedConversation(null);
          setMessages([]);
        }
      }
    } catch (error) {
      console.error('Error ending conversation:', error);
    }
  };

  const filteredConversations = conversations.filter(conv =>
    searchTerm === '' || 
    conv.visitor_session_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    conv.conversation_messages.some(msg => 
      msg.text.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  const getConversationStatus = (conversation: Conversation) => {
    if (!conversation.is_active) return { label: 'Ended', color: 'default' as const };
    if (conversation.agent_id === user?.id) return { label: 'Assigned to You', color: 'success' as const };
    if (conversation.agent_id) return { label: 'Assigned', color: 'info' as const };
    return { label: 'Waiting', color: 'warning' as const };
  };

  const getLastMessage = (conversation: Conversation) => {
    if (conversation.conversation_messages.length === 0) return 'No messages yet';
    const lastMessage = conversation.conversation_messages[conversation.conversation_messages.length - 1];
    if (!lastMessage || !lastMessage.text) return 'No message text';
    return lastMessage.text.length > 50 
      ? lastMessage.text.substring(0, 50) + '...' 
      : lastMessage.text;
  };

  const activeConversations = conversations.filter(c => c.is_active);
  const myConversations = conversations.filter(c => c.agent_id === user?.id && c.is_active);
  const waitingConversations = conversations.filter(c => !c.agent_id && c.is_active);

  return (
    <Box>
      {/* Header Section */}
      <Box 
        sx={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          borderRadius: 3,
          p: 3,
          mb: 4,
          color: 'white',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            top: -20,
            right: -20,
            opacity: 0.1,
            fontSize: '4rem'
          }}
        >
          <ChatIcon sx={{ fontSize: 'inherit' }} />
        </Box>
        <Box sx={{ position: 'relative', zIndex: 1 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Box>
              <Typography 
                variant="h4" 
                sx={{
                  fontWeight: 700,
                  mb: 1
                }}
              >
                Agent Conversations
              </Typography>
              <Typography variant="body1" sx={{ opacity: 0.9 }}>
                Manage and respond to customer conversations
              </Typography>
              <Box display="flex" alignItems="center" gap={1} sx={{ mt: 1 }}>
                {wsConnected ? <WifiIcon sx={{ fontSize: 16 }} /> : <WifiOffIcon sx={{ fontSize: 16 }} />}
                <Typography variant="caption" sx={{ opacity: 0.8 }}>
                  {wsConnected 
                    ? 'Real-time updates active' 
                    : wsConnectionAttempted 
                    ? 'Manual refresh mode (use refresh button)' 
                    : 'Connecting...'}
                </Typography>
              </Box>
            </Box>
            <IconButton 
              onClick={refreshData} 
              disabled={refreshing}
              sx={{
                backgroundColor: 'rgba(255,255,255,0.15)',
                color: 'white',
                '&:hover': {
                  backgroundColor: 'rgba(255,255,255,0.25)'
                }
              }}
            >
              <RefreshIcon />
            </IconButton>
          </Box>
        </Box>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={4}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={2}>
                <ChatIcon color="primary" />
                <Box>
                  <Typography variant="h6">{activeConversations.length}</Typography>
                  <Typography variant="caption" color="textSecondary">
                    Active Conversations
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={2}>
                <PersonIcon color="success" />
                <Box>
                  <Typography variant="h6">{myConversations.length}</Typography>
                  <Typography variant="caption" color="textSecondary">
                    Assigned to You
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={2}>
                <ScheduleIcon color="warning" />
                <Box>
                  <Typography variant="h6">{waitingConversations.length}</Typography>
                  <Typography variant="caption" color="textSecondary">
                    Waiting Assignment
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Conversations List */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ height: '70vh', display: 'flex', flexDirection: 'column' }}>
            <Box p={2} borderBottom={1} borderColor="divider">
              <TextField
                fullWidth
                size="small"
                placeholder="Search conversations..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                  )
                }}
              />
              {refreshing && <LinearProgress sx={{ mt: 1 }} />}
            </Box>

            <Box sx={{ flex: 1, overflow: 'auto' }}>
              {loading ? (
                <ConversationListSkeleton count={8} />
              ) : filteredConversations.length === 0 ? (
                <Box p={3} textAlign="center">
                  <Typography color="textSecondary">
                    {searchTerm ? 'No conversations found' : 'No conversations available'}
                  </Typography>
                </Box>
              ) : (
                <List>
                  {filteredConversations.map((conversation) => {
                    const status = getConversationStatus(conversation);
                    const isSelected = selectedConversation?.id === conversation.id;
                    const hasNewMessages = conversation.conversation_messages.some(msg => !msg.is_read && msg.sender_type === 'visitor');

                    return (
                      <ListItem
                        key={conversation.id}
                        onClick={() => handleConversationSelect(conversation)}
                        sx={{
                          cursor: 'pointer',
                          bgcolor: isSelected ? 'action.selected' : 'transparent',
                          '&:hover': { bgcolor: 'action.hover' },
                          borderLeft: conversation.agent_id === user?.id ? '3px solid' : 'none',
                          borderLeftColor: 'primary.main'
                        }}
                        divider
                      >
                        <ListItemIcon>
                          <Badge 
                            badgeContent={hasNewMessages ? '!' : 0} 
                            color="error"
                          >
                            <Avatar>
                              <PersonIcon />
                            </Avatar>
                          </Badge>
                        </ListItemIcon>
                        <ListItemText
                          primaryTypographyProps={{ component: 'div' }}
                          secondaryTypographyProps={{ component: 'div' }}
                          primary={
                            <Box display="flex" justifyContent="space-between" alignItems="center">
                              <Typography variant="subtitle2">
                                Visitor {conversation.visitor_session_id.slice(-8)}
                              </Typography>
                              <Chip
                                label={status.label}
                                size="small"
                                color={status.color}
                                variant="outlined"
                              />
                            </Box>
                          }
                          secondary={
                            <Box>
                              <Typography variant="caption" display="block">
                                {getLastMessage(conversation)}
                              </Typography>
                              <Box display="flex" alignItems="center" justifyContent="space-between">
                                <Typography variant="caption" color="textSecondary">
                                  {new Date(conversation.started_at).toLocaleString()}
                                </Typography>
                                {!conversation.is_active && conversation.rating && (
                                  <Box display="flex" alignItems="center" gap={0.5}>
                                    <StarIcon sx={{ fontSize: 14, color: '#ffc107' }} />
                                    <Typography variant="caption" color="textSecondary">
                                      {conversation.rating}/5
                                    </Typography>
                                  </Box>
                                )}
                              </Box>
                            </Box>
                          }
                        />
                      </ListItem>
                    );
                  })}
                </List>
              )}
            </Box>
          </Paper>
        </Grid>

        {/* Chat Interface */}
        <Grid item xs={12} md={8}>
          <Paper sx={{ height: '70vh', display: 'flex', flexDirection: 'column' }}>
            {selectedConversation ? (
              <>
                {/* Chat Header */}
                <Box p={2} borderBottom={1} borderColor="divider">
                  <Box display="flex" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Typography variant="h6">
                        Visitor {selectedConversation.visitor_session_id.slice(-8)}
                      </Typography>
                      <Box display="flex" alignItems="center" gap={2}>
                        <Typography variant="caption" color="textSecondary">
                          Started: {new Date(selectedConversation.started_at).toLocaleString()}
                        </Typography>
                        {!selectedConversation.is_active && selectedConversation.rating && (
                          <Box display="flex" alignItems="center" gap={0.5} sx={{ bgcolor: 'rgba(255, 193, 7, 0.1)', px: 1, py: 0.5, borderRadius: 1 }}>
                            <StarIcon sx={{ fontSize: 16, color: '#ffc107' }} />
                            <Typography variant="caption" color="textSecondary">
                              {selectedConversation.rating}/5 - {selectedConversation.rating_comment || 'No feedback'}
                            </Typography>
                          </Box>
                        )}
                      </Box>
                    </Box>
                    <Box display="flex" gap={1}>
                      {selectedConversation.agent_id !== user?.id && selectedConversation.is_active && (
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<AssignmentIcon />}
                          onClick={() => handleAssignConversation(selectedConversation.id)}
                        >
                          Assign to Me
                        </Button>
                      )}
                      {selectedConversation.is_active && (
                        <Button
                          size="small"
                          variant="outlined"
                          color="error"
                          startIcon={<CloseIcon />}
                          onClick={() => handleEndConversation(selectedConversation.id)}
                        >
                          End Chat
                        </Button>
                      )}
                    </Box>
                  </Box>
                </Box>

                {/* Messages */}
                <ErrorBoundary>
                  <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
                    {messages.length === 0 ? (
                      <Box textAlign="center" py={4}>
                        <MessageIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                        <Typography color="textSecondary">
                          No messages in this conversation yet
                        </Typography>
                      </Box>
                    ) : (
                      messages.map((message) => (
                        <MessageDisplay
                          key={message.id}
                          message={message}
                          isAgent={message.sender_type === 'agent'}
                        />
                      ))
                    )}
                    <div ref={messagesEndRef} />
                  </Box>
                </ErrorBoundary>

                {/* Message Input */}
                {selectedConversation.is_active && selectedConversation.agent_id === user?.id ? (
                  <Box p={2} borderTop={1} borderColor="divider">
                    <Box display="flex" gap={2}>
                      <TextField
                        fullWidth
                        multiline
                        maxRows={3}
                        placeholder="Type your message..."
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendMessage();
                          }
                        }}
                      />
                      <IconButton
                        color="primary"
                        onClick={handleSendMessage}
                        disabled={!newMessage.trim() || sending}
                      >
                        <SendIcon />
                      </IconButton>
                    </Box>
                  </Box>
                ) : !selectedConversation.is_active ? (
                  <Box p={2} borderTop={1} borderColor="divider">
                    <Alert severity="info">
                      This conversation has ended
                    </Alert>
                  </Box>
                ) : (
                  <Box p={2} borderTop={1} borderColor="divider">
                    <Alert severity="warning">
                      Assign this conversation to yourself to start chatting
                    </Alert>
                  </Box>
                )}
              </>
            ) : (
              <Box 
                display="flex" 
                alignItems="center" 
                justifyContent="center" 
                height="100%"
              >
                <Box textAlign="center">
                  <ChatIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                  <Typography variant="h6" color="textSecondary">
                    Select a conversation to start chatting
                  </Typography>
                </Box>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>

    </Box>
  );
};

export default AgentChats;
