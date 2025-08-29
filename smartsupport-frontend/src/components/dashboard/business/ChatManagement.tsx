import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Chip,
  Avatar,
  TextField,
  InputAdornment,
  Grid,
  Card,
  CardContent,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Pagination,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Divider
} from '@mui/material';
import {
  Chat as ChatIcon,
  Person as PersonIcon,
  Search as SearchIcon,
  Visibility as VisibilityIcon,
  FilterList as FilterIcon,
  Schedule as ScheduleIcon,
  Message as MessageIcon,
  Assignment as AssignmentIcon,
  Star as StarIcon,
  StarBorder as StarBorderIcon
} from '@mui/icons-material';
import { Conversation } from '../../../types';
import { conversationService } from '../../../services/api';
import { 
  getAgentDisplayName, 
  getAgentSecondaryInfo, 
  getAgentSearchableText, 
  hasAssignedAgent 
} from '../../../utils/agentUtils';
import PageHeader from '../../common/PageHeader';

interface ChatManagementProps {
  businessId: string;
}

interface ChatViewerProps {
  conversation: Conversation | null;
  open: boolean;
  onClose: () => void;
}

const ChatViewer: React.FC<ChatViewerProps> = ({ conversation, open, onClose }) => {
  // Use messages directly from conversation data instead of separate API call
  const messages = conversation?.conversation_messages || [];


  if (!conversation) return null;
  

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: { height: '80vh', display: 'flex', flexDirection: 'column' }
      }}
    >
      <DialogTitle>
        <Box display="flex" alignItems="center" gap={2}>
          <Avatar>
            <ChatIcon />
          </Avatar>
          <Box>
            <Typography variant="h6">
              Conversation {conversation.id || 'Visitor'}
            </Typography>
            <Typography variant="caption" color="textSecondary">
              Started: {new Date(conversation.started_at).toLocaleString()}
            </Typography>
          </Box>
          <Box ml="auto">
            <Chip
              label={conversation.is_active ? 'Active' : 'Ended'}
              color={conversation.is_active ? 'success' : 'default'}
              variant="outlined"
            />
          </Box>
        </Box>
      </DialogTitle>
      
      <DialogContent sx={{ flex: 1, display: 'flex', flexDirection: 'column', p: 0 }}>
        {/* Conversation Info */}
        <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider', bgcolor: 'grey.50' }}>
          <Grid container spacing={2}>
            <Grid item xs={12} md={4}>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <PersonIcon fontSize="small" />
                <Typography variant="body2" fontWeight="medium">
                  Assigned Agent: {getAgentDisplayName(conversation) || 'Not Assigned'}
                </Typography>
              </Box>
              {getAgentSecondaryInfo(conversation) && (
                <Typography variant="caption" color="textSecondary" ml={3}>
                  {getAgentSecondaryInfo(conversation)}
                </Typography>
              )}
            </Grid>
            <Grid item xs={12} md={4}>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <ScheduleIcon fontSize="small" />
                <Typography variant="body2" fontWeight="medium">
                  Duration: {conversation.ended_at 
                    ? Math.round((new Date(conversation.ended_at).getTime() - new Date(conversation.started_at).getTime()) / 60000) + ' minutes'
                    : 'Ongoing'
                  }
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} md={4}>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <StarIcon fontSize="small" />
                <Typography variant="body2" fontWeight="medium">
                  Rating:
                </Typography>
              </Box>
              <Box ml={3}>
                {(() => {
                  const rating = conversation.rating;
                  const feedbackComment = conversation.rating_comment;
                  
                  if (!rating || rating === null) {
                    return (
                      <Typography variant="caption" color="textSecondary">
                        Not rated yet
                      </Typography>
                    );
                  }
                  const stars = [];
                  const fullStars = Math.floor(rating);
                  for (let i = 0; i < fullStars; i++) {
                    stars.push(<StarIcon key={`star-${i}`} sx={{ color: 'gold', fontSize: 14 }} />);
                  }
                  for (let i = fullStars; i < 5; i++) {
                    stars.push(<StarBorderIcon key={`star-border-${i}`} sx={{ color: 'gold', fontSize: 14 }} />);
                  }
                  return (
                    <Box>
                      <Box display="flex" alignItems="center" gap={0.5} mb={1}>
                        <Box display="flex">{stars}</Box>
                        <Typography variant="caption" color="textSecondary">({rating}/5)</Typography>
                      </Box>
                      {feedbackComment && (
                        <Box sx={{ 
                          p: 1.5, 
                          bgcolor: 'grey.100', 
                          borderRadius: 1, 
                          border: '1px solid',
                          borderColor: 'grey.300',
                          maxWidth: '300px'
                        }}>
                          <Typography variant="caption" color="textSecondary" fontWeight="medium" display="block" mb={0.5}>
                            Feedback:
                          </Typography>
                          <Typography variant="body2" color="textPrimary" sx={{ fontStyle: 'italic' }}>
                            "{feedbackComment}"
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  );
                })()}
              </Box>
            </Grid>
          </Grid>
        </Box>

        {/* Messages */}
        <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
          {messages.length === 0 ? (
            <Typography color="textSecondary" textAlign="center">
              No messages in this conversation yet.
            </Typography>
          ) : (
            <List>
              {messages.map((message) => (
                <React.Fragment key={message.id}>
                  <ListItem
                    alignItems="flex-start"
                    sx={{
                      flexDirection: message.sender_type === 'agent' ? 'row-reverse' : 'row',
                      textAlign: message.sender_type === 'agent' ? 'right' : 'left'
                    }}
                  >
                    <ListItemAvatar sx={{ minWidth: message.sender_type === 'agent' ? 0 : 56, mr: message.sender_type === 'agent' ? 0 : 2, ml: message.sender_type === 'agent' ? 2 : 0 }}>
                      <Avatar sx={{ 
                        bgcolor: message.sender_type === 'agent' ? 'primary.main' : 'grey.400',
                        width: 32, 
                        height: 32 
                      }}>
                        {message.sender_type === 'agent' ? <PersonIcon /> : <MessageIcon />}
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={
                        <Box>
                          <Typography
                            variant="body2"
                            fontWeight="medium"
                            color={message.sender_type === 'agent' ? 'primary.main' : 'text.primary'}
                          >
                            {message.sender_type === 'agent' ? 'Agent' : 'Visitor'}
                          </Typography>
                          <Typography variant="caption" color="textSecondary">
                            {new Date(message.sent_at).toLocaleString()}
                          </Typography>
                        </Box>
                      }
                      secondary={
                        <Typography
                          variant="body1"
                          sx={{
                            mt: 1,
                            p: 2,
                            borderRadius: 2,
                            bgcolor: message.sender_type === 'agent' 
                              ? 'primary.light' 
                              : 'grey.100',
                            color: message.sender_type === 'agent' 
                              ? 'primary.contrastText' 
                              : 'text.primary',
                            display: 'inline-block',
                            maxWidth: '80%',
                            wordBreak: 'break-word'
                          }}
                        >
                          {message.text}
                        </Typography>
                      }
                    />
                  </ListItem>
                  <Divider variant="inset" component="li" />
                </React.Fragment>
              ))}
            </List>
          )}
        </Box>
      </DialogContent>
      
      <DialogActions sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
        <Button onClick={onClose} variant="outlined">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

const ChatManagement: React.FC<ChatManagementProps> = ({ businessId }) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [filteredConversations, setFilteredConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'ended'>('all');
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [chatViewerOpen, setChatViewerOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [rowsPerPage] = useState(10);

  useEffect(() => {
    loadConversations();
  }, [businessId]);

  useEffect(() => {
    filterConversations();
  }, [conversations, searchTerm, statusFilter]);

  const loadConversations = async () => {
    try {
      setLoading(true);
      const response = await conversationService.getConversations();
      let conversationsArray: Conversation[] = [];
      
      if ('results' in response) {
        conversationsArray = response.results;
      } else if (Array.isArray(response)) {
        conversationsArray = response;
      }
      
      // Filter conversations for this business
      const businessConversations = conversationsArray.filter(
        (conv: Conversation) => conv.business_id === businessId
      );
      
      // Debug: Log the first few conversations to see the structure
      if (businessConversations.length > 0) {
        const firstConv = businessConversations[0];
        if (firstConv) {
          console.log('Sample conversation structure:', firstConv);
          console.log('Agent field:', firstConv.agent);
          console.log('Agent ID field:', firstConv.agent_id);
          console.log('Agent data field:', firstConv.agent_data);
          console.log('All conversation keys:', Object.keys(firstConv));
          
          // Check if there are any conversations with agents
          const conversationWithAgent = businessConversations.find(conv => conv.agent_data || conv.agent || conv.agent_id);
          if (conversationWithAgent) {
            console.log('Conversation with agent found:', conversationWithAgent);
          } else {
            console.log('No conversations with agents found in first few results');
          }
        }
      }
      
      setConversations(businessConversations);
    } catch (error) {
      console.error('Error loading conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterConversations = () => {
    let filtered = [...conversations];

    // Search filter
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(conv =>
        conv.visitor_session_id?.toLowerCase().includes(searchLower) ||
        getAgentSearchableText(conv).includes(searchLower)
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(conv =>
        statusFilter === 'active' ? conv.is_active : !conv.is_active
      );
    }

    setFilteredConversations(filtered);
    setPage(1); // Reset to first page when filtering
  };

  const handleViewChat = (conversation: Conversation) => {
    setSelectedConversation(conversation);
    setChatViewerOpen(true);
  };

  const getStatusColor = (isActive: boolean) => {
    return isActive ? 'success' : 'default';
  };

  // Helper function to render rating stars
  const renderRating = (conversation: Conversation) => {
    const rating = conversation.rating;
    
    if (!rating || rating === null) {
      return (
        <Typography variant="body2" color="textSecondary">
          Not Rated
        </Typography>
      );
    }

    const stars = [];
    const fullStars = Math.floor(rating);
    
    // Render filled stars
    for (let i = 0; i < fullStars; i++) {
      stars.push(
        <StarIcon 
          key={`star-${i}`} 
          sx={{ color: 'gold', fontSize: 16 }} 
        />
      );
    }
    
    // Render empty stars for remaining
    for (let i = fullStars; i < 5; i++) {
      stars.push(
        <StarBorderIcon 
          key={`star-border-${i}`} 
          sx={{ color: 'gold', fontSize: 16 }} 
        />
      );
    }

    return (
      <Box display="flex" alignItems="center" gap={0.5}>
        <Box display="flex">
          {stars}
        </Box>
        <Typography variant="caption" color="textSecondary" ml={0.5}>
          ({rating}/5)
        </Typography>
      </Box>
    );
  };

  // Pagination
  const startIndex = (page - 1) * rowsPerPage;
  const endIndex = startIndex + rowsPerPage;
  const paginatedConversations = filteredConversations.slice(startIndex, endIndex);
  const totalPages = Math.ceil(filteredConversations.length / rowsPerPage);

  // Stats for summary cards
  const totalChats = conversations.length;
  const activeChats = conversations.filter(conv => conv.is_active).length;
  const assignedChats = conversations.filter(conv => hasAssignedAgent(conv)).length;
  const unassignedChats = totalChats - assignedChats;

  return (
    <>
      <PageHeader
        title="Chat Management"
        subtitle="View and manage all customer conversations and chat history"
        badge={{
          label: `${activeChats} Active`,
          color: activeChats > 0 ? 'success' : 'default'
        }}
        actions={
          <Button
            variant="outlined"
            startIcon={<FilterIcon />}
            onClick={loadConversations}
            sx={{
              borderRadius: 2,
              textTransform: 'none',
              fontWeight: 600
            }}
          >
            Refresh
          </Button>
        }
        onRefresh={loadConversations}
      />

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={2}>
                <ChatIcon color="primary" />
                <Box>
                  <Typography variant="h5">{totalChats}</Typography>
                  <Typography color="textSecondary">Total Chats</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={2}>
                <MessageIcon color="success" />
                <Box>
                  <Typography variant="h5">{activeChats}</Typography>
                  <Typography color="textSecondary">Active Chats</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={2}>
                <AssignmentIcon color="info" />
                <Box>
                  <Typography variant="h5">{assignedChats}</Typography>
                  <Typography color="textSecondary">Assigned</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={2}>
                <PersonIcon color="warning" />
                <Box>
                  <Typography variant="h5">{unassignedChats}</Typography>
                  <Typography color="textSecondary">Not Assigned</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filters */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={3} alignItems="center">
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              placeholder="Search by visitor ID, agent name, or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>
          <Grid item xs={12} md={3}>
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                value={statusFilter}
                label="Status"
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'ended')}
              >
                <MenuItem value="all">All Chats</MenuItem>
                <MenuItem value="active">Active Only</MenuItem>
                <MenuItem value="ended">Ended Only</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={3}>
            <Typography variant="body2" color="textSecondary">
              Showing {paginatedConversations.length} of {filteredConversations.length} chats
            </Typography>
          </Grid>
        </Grid>
      </Paper>

      {/* Conversations Table */}
      <Paper>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Visitor</TableCell>
                <TableCell>Assigned Agent</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Started</TableCell>
                <TableCell>Duration</TableCell>
                <TableCell>Rating</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    <Typography>Loading conversations...</Typography>
                  </TableCell>
                </TableRow>
              ) : paginatedConversations.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    <Typography color="textSecondary" py={4}>
                      No conversations found.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedConversations.map((conversation) => (
                  <TableRow key={conversation.id}>
                    <TableCell>
                      <Box display="flex" alignItems="center" gap={2}>
                        <Avatar>
                          <MessageIcon />
                        </Avatar>
                        <Box>
                          <Typography fontWeight="medium">
                            {conversation.visitor_session_id || 'Unknown Visitor'}
                          </Typography>
                          <Typography variant="caption" color="textSecondary">
                            ID: {conversation.id.slice(0, 8)}...
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      {(() => {
                        const agentName = getAgentDisplayName(conversation);
                        const agentSecondary = getAgentSecondaryInfo(conversation);
                        
                        if (agentName) {
                          return (
                            <Box>
                              <Typography fontWeight="medium">
                                {agentName}
                              </Typography>
                              {agentSecondary && (
                                <Typography variant="caption" color="textSecondary">
                                  {agentSecondary}
                                </Typography>
                              )}
                            </Box>
                          );
                        } else {
                          return (
                            <Chip
                              label="Not Assigned"
                              size="small"
                              variant="outlined"
                              color="warning"
                            />
                          );
                        }
                      })()} 
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={conversation.is_active ? 'Active' : 'Ended'}
                        size="small"
                        color={getStatusColor(conversation.is_active)}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {new Date(conversation.started_at).toLocaleDateString()}
                      </Typography>
                      <Typography variant="caption" color="textSecondary">
                        {new Date(conversation.started_at).toLocaleTimeString()}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {conversation.ended_at
                          ? Math.round((new Date(conversation.ended_at).getTime() - new Date(conversation.started_at).getTime()) / 60000) + ' min'
                          : 'Ongoing'
                        }
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {renderRating(conversation)}
                    </TableCell>
                    <TableCell align="right">
                      <IconButton
                        size="small"
                        onClick={() => handleViewChat(conversation)}
                        title="View Chat"
                      >
                        <VisibilityIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Pagination */}
        {totalPages > 1 && (
          <Box display="flex" justifyContent="center" p={2}>
            <Pagination
              count={totalPages}
              page={page}
              onChange={(_event, newPage) => setPage(newPage)}
              color="primary"
            />
          </Box>
        )}
      </Paper>

      {/* Chat Viewer Dialog */}
      <ChatViewer
        conversation={selectedConversation}
        open={chatViewerOpen}
        onClose={() => setChatViewerOpen(false)}
      />
    </>
  );
};

export default ChatManagement;
