import { useState, useEffect, useRef } from 'preact/hooks';
import { MessageCircleIcon, XIcon, SendIcon } from './Icons';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import RatingComponent from './RatingComponent';
import { chatService } from '../services/chatService';
import { useWebSocket } from '../hooks/useWebSocket';
import { config, getWebSocketUrl, validateConfiguration } from '../config/config';
import { getOrCreateSession, updateSessionConversation, updateSessionMessages, clearSession } from '../utils/sessionManager';
import '../styles/ChatWidget.css';

const ChatWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [sessionId, setSessionId] = useState('');
  const [visitorId, setVisitorId] = useState('');
  const [error, setError] = useState(null);
  const [isFirstMessage, setIsFirstMessage] = useState(true);
  const [isEndingConversation, setIsEndingConversation] = useState(false);
  const [showEndConfirmation, setShowEndConfirmation] = useState(false);
  const [isConversationEnded, setIsConversationEnded] = useState(false);
  const [showRating, setShowRating] = useState(false);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);
  const reconnectIntervalRef = useRef(null);
  const [isWidgetVisible, setIsWidgetVisible] = useState(false);

  // Simple WebSocket connection attempt
  const attemptWebSocketConnection = (conversationId) => {
    const wsUrl = getWebSocketUrl(conversationId);
    console.log('🔌 Attempting WebSocket connection...');
    connectWebSocket(wsUrl);
  };

  // Custom hook for WebSocket management
  const { connectWebSocket, disconnectWebSocket, isConnected } = useWebSocket({
    onMessage: (data) => {
      console.log('📨 WebSocket message received:', data);
      
      // Handle different message formats from your API
      let messageToAdd = null;
      
      // Handle conversation updates (like conversation ended)
      if (data.type === 'conversation_update' && data.data) {
        console.log('🔄 Processing conversation update:', data.data);
        const { update_type, conversation, timestamp } = data.data;
        
        if (update_type === 'conversation_ended') {
          console.log('📵 Conversation ended via WebSocket');
          // Update conversation state to reflect it's ended
          setIsConversationEnded(true);
          
          // Show rating component after a short delay
          setTimeout(() => {
            setShowRating(true);
          }, 1000);
        }
        return; // Don't process as a regular message
      }
      
      // Handle conversation rating notifications
      if (data.type === 'conversation_rating' && data.data) {
        console.log('⭐ Processing conversation rating:', data.data);
        // This would be useful if you want to show rating confirmation via WebSocket
        // For now, we'll just log it as the rating is handled locally
        return; // Don't process as a regular message
      }
      
      if (data.type === 'message' && data.message) {
        // Format: {type: 'message', message: {...}}
        messageToAdd = data.message;
        console.log('✅ Processing typed message:', messageToAdd);
      } else if (data.type === 'agent_message' && data.data) {
        // Format: {type: 'agent_message', data: {...}}
        messageToAdd = data.data;
        console.log('✅ Processing agent message:', messageToAdd);
      } else if (data.message && typeof data.message === 'object' && data.message.id) {
        // Format: {message: {id, text, sender_type, ...}} - Your current format
        messageToAdd = data.message;
        console.log('✅ Processing direct message object:', messageToAdd);
      } else if (data.id && data.text && data.sender_type) {
        // Format: Direct message object {id, text, sender_type, ...}
        messageToAdd = data;
        console.log('✅ Processing direct message:', messageToAdd);
      } else {
        console.warn('⚠️ Unknown message format:', data);
        return;
      }
      
      if (messageToAdd && messageToAdd.id) {
        setMessages(prev => {
          console.log('📋 Current messages in state:', prev.length, prev);
          
          // Prevent duplicate messages
          const messageExists = prev.some(msg => msg.id === messageToAdd.id);
          if (messageExists) {
            console.log('🔄 Message already exists:', messageToAdd.id);
            return prev;
          }
          
          const newMessages = [...prev, messageToAdd];
          console.log('➕ Adding new message to chat. New total:', newMessages.length);
          console.log('📨 New message details:', messageToAdd);
          
          // Update persistent storage with new messages
          updateSessionMessages(newMessages);
          
          return newMessages;
        });
      } else {
        console.error('❌ Invalid message - missing required fields (id):', messageToAdd);
      }
    },
    onError: (error) => {
      console.error('WebSocket error:', error);
      // Only show error to user if it's not a server unavailable error
      if (!error.message?.includes('Connection timeout')) {
        console.log('💬 WebSocket not available - messages will be sent via HTTP only');
        // Don't show error message for development mode when WS server is not running
      } else {
        setError('Connection error. Please try again.');
      }
    }
  });

  // Fetch conversation details from server
  const fetchConversationFromServer = async (conversationId, sessionId) => {
    try {
      console.log('🔍 Fetching conversation from server:', conversationId);
      const response = await fetch(
        `${config.BASE_URL}/api/chat/conversations/${conversationId}/?session_id=${sessionId}`
      );
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.id && data.conversation_messages) {
        console.log('✅ Server conversation data:', data);
        return {
          success: true,
          conversation: data.id,
          messages: data.conversation_messages || [],
          isEnded: !data.is_active && data.ended_at
        };
      } else {
        throw new Error(data.message || 'Failed to fetch conversation');
      }
    } catch (error) {
      console.error('❌ Error fetching conversation:', error);
      return { success: false, error };
    }
  };

  // Initialize session with persistence
  useEffect(() => {
    const initializeSession = async () => {
      const session = getOrCreateSession();
      setSessionId(session.sessionId);
      setVisitorId(session.visitorId);
      
      // If there's an existing conversation, try to restore it from server
      if (session.conversationId) {
        console.log('🔄 Restoring previous conversation:', session.conversationId);
        
        // Try to fetch latest conversation data from server
        const serverData = await fetchConversationFromServer(session.conversationId, session.sessionId);
        
        if (serverData.success) {
          // Check if the conversation is ended
          if (serverData.isEnded) {
            console.log('🧹 Conversation is ended - creating new session for fresh start');
            
            // Clear the old session data since conversation is ended
            clearSession();
            
            // Create a completely new session
            const newSession = getOrCreateSession();
            setSessionId(newSession.sessionId);
            setVisitorId(newSession.visitorId);
            
            // Reset conversation state
            setConversation(null);
            setMessages([]);
            setIsConversationEnded(false);
            setIsFirstMessage(true);
            setShowRating(false);
            setRatingSubmitted(false);
            setIsSubmittingRating(false);
            
            console.log('✨ New session created:', newSession.sessionId, 'Old ended conversation cleared');
            return; // Exit early since we've reset everything
          }
          
          // Use server data (most up-to-date) for active conversations
          setConversation(serverData.conversation);
          setMessages(serverData.messages);
          setIsConversationEnded(false); // Conversation is active
          
          // Update local storage with latest messages
          updateSessionMessages(serverData.messages);
          
          // If there are messages, automatically open the chat
          if (serverData.messages && serverData.messages.length > 0) {
            console.log('💬 Auto-opening chat with', serverData.messages.length, 'messages');
            setIsOpen(true);
            setIsFirstMessage(false); // Not first message if we have existing messages
            
            // Check WebSocket connection on page restart for existing conversations
            console.log('🔄 Page restart detected - checking WebSocket connection...');
            setTimeout(() => {
              if (!isConnected) {
                console.log('🔌 WebSocket not connected on restart - attempting connection...');
                attemptWebSocketConnection(serverData.conversation);
              }
            }, 1000); // Small delay to let everything initialize
          }
        } else {
          // Fallback to local storage data if server fetch fails
          console.log('💾 Falling back to local session data');
          setConversation({
            id: session.conversationId,
            visitor_id: session.visitorId
          });
          
          // Restore messages from local storage
          if (session.messages && session.messages.length > 0) {
            setMessages(session.messages);
            // Auto-open if there are local messages
            console.log('💬 Auto-opening chat with', session.messages.length, 'local messages');
            setIsOpen(true);
            setIsFirstMessage(false); // Not first message if we have existing messages
          }
        }
      }
    };
    
    initializeSession();
  }, []);


  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (reconnectIntervalRef.current) {
        clearInterval(reconnectIntervalRef.current);
      }
      disconnectWebSocket();
    };
  }, [disconnectWebSocket]);

  // Start conversation
  const startConversation = async () => {
    setIsConnecting(true);
    setError(null);
    
    try {
      const data = await chatService.startConversation(config.BASE_URL, config.BUSINESS_ID, sessionId);
      
      if (data.status) {
        setConversation(data.data);
        setVisitorId(data.data.visitor_id);
        setMessages(data.data.conversation_messages || []);
        
        // Update persistent session with conversation details
        updateSessionConversation(data.data.id, data.data.visitor_id);
        
        // Note: WebSocket connection will be established when first message is sent
        console.log('Conversation started. WebSocket will connect when first message is sent.', data.data);
      } else {
        throw new Error(data.message || 'Failed to start conversation');
      }
    } catch (error) {
      console.error('Error starting conversation:', error);
      setError('Failed to start conversation. Please try again.');
    } finally {
      setIsConnecting(false);
    }
  };

  // Send message
  const sendMessage = async (messageValue = null) => {
    // Use passed value or fallback to state
    const textToSend = messageValue || inputMessage;
    console.log('sendMessage called! passed value:', messageValue, 'inputMessage state:', inputMessage, 'using text:', textToSend, 'conversation:', !!conversation, 'isLoading:', isLoading);
    if (!textToSend.trim() || !conversation || isLoading) {
      console.log('Early return from sendMessage - empty input:', !textToSend.trim(), 'no conversation:', !conversation, 'loading:', isLoading);
      return;
    }

    const messageText = textToSend.trim();
    setInputMessage('');
    setIsLoading(true);
    setError(null);

    try {
      console.log(conversation)
      const data = await chatService.sendMessage(
        config.BASE_URL,
        typeof conversation === 'object' && conversation?.id ? conversation.id : conversation,
        visitorId,
        messageText
      );
      

      if (data.status) {
        // Add the sent message immediately for better UX
        setMessages(prev => {
          const messageExists = prev.some(msg => msg.id === data.data.id);
          if (messageExists) return prev;
          const newMessages = [...prev, data.data];
          
          // Update persistent storage with new messages
          updateSessionMessages(newMessages);
          
          return newMessages;
        });

        // Attempt WebSocket connection after every message
        if (conversation && conversation.id) {
          if (!isConnected) {
            console.log('💬 Message sent successfully - attempting WebSocket connection...');
            attemptWebSocketConnection(conversation.id);
            if (isFirstMessage) {
              setIsFirstMessage(false);
            }
          } else {
            console.log('✅ WebSocket already connected and ready for responses');
          }
        }
      } else {
        throw new Error(data.message || 'Failed to send message');
      }
    } catch (error) {
      console.error('Error sending message:', error);
      setInputMessage(messageText); // Restore message on error
      setError('Failed to send message. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle chat toggle
  const toggleChat = () => {
    if (!isOpen && !conversation) {
      startConversation();
    }
    setIsOpen(!isOpen);
  };

  // Handle end conversation
  const handleEndConversation = async () => {
    if (!conversation) return;
    
    setIsEndingConversation(true);
    setError(null);
    
    try {
      const conversationId = typeof conversation === 'object' && conversation?.id ? conversation.id : conversation;
      const data = await chatService.endConversation(config.BASE_URL, conversationId);
      
      if (data.status) {
        console.log('✅ Conversation ended successfully');
        
        // Disconnect WebSocket (no more real-time messages)
        disconnectWebSocket();
        
        // Set conversation as ended (this will show the "ended" indicator and disable input)
        setIsConversationEnded(true);
        
        // Close the confirmation dialog
        setShowEndConfirmation(false);
        
        // Show rating component after a short delay
        setTimeout(() => {
          setShowRating(true);
        }, 1000);
        
        // Keep the chat open so user can see past messages and the "ended" state
        // DO NOT: close chat, clear session, or reset messages
        // The session and messages will be cleared only on page refresh (handled in initialization)
        
        console.log('📵 Conversation ended - showing ended state with message history');
      } else {
        throw new Error(data.message || 'Failed to end conversation');
      }
    } catch (error) {
      console.error('❌ Error ending conversation:', error);
      setError('Failed to end conversation. Please try again.');
    } finally {
      setIsEndingConversation(false);
    }
  };

  // Start a new conversation after ending the current one
  const startNewConversation = async () => {
    console.log('🆕 Starting new conversation after ending previous one');
    
    // Clear the old session
    clearSession();
    
    // Create a completely new session
    const newSession = getOrCreateSession();
    setSessionId(newSession.sessionId);
    setVisitorId(newSession.visitorId);
    
    // Reset all conversation state
    setConversation(null);
    setMessages([]);
    setIsConversationEnded(false);
    setIsFirstMessage(true);
    setError(null);
    setShowRating(false);
    setRatingSubmitted(false);
    setIsSubmittingRating(false);
    
    // Disconnect any existing WebSocket
    disconnectWebSocket();
    
    console.log('✨ New session created:', newSession.sessionId);
    
    // Start a new conversation
    await startConversation();
  };

  // Show confirmation dialog
  const showEndConversationDialog = () => {
    setShowEndConfirmation(true);
  };

  // Cancel end conversation
  const cancelEndConversation = () => {
    setShowEndConfirmation(false);
  };

  // Handle rating submission
  const handleRatingSubmit = async ({ rating, comment }) => {
    if (!conversation) return;
    
    setIsSubmittingRating(true);
    setError(null);
    
    try {
      const conversationId = typeof conversation === 'object' && conversation?.id ? conversation.id : conversation;
      const data = await chatService.submitRating(config.BASE_URL, conversationId, rating, comment);
      
      if (data.status) {
        console.log('✅ Rating submitted successfully:', data);
        setRatingSubmitted(true);
        setShowRating(false);
        
        // Hide rating success message after 3 seconds and show new conversation button
        setTimeout(() => {
          setRatingSubmitted(false);
        }, 3000);
      } else {
        throw new Error(data.message || 'Failed to submit rating');
      }
    } catch (error) {
      console.error('❌ Error submitting rating:', error);
      setError('Failed to submit rating. Please try again.');
    } finally {
      setIsSubmittingRating(false);
    }
  };
  
  // Handle rating skip/cancel - just close the modal, no API call needed
  const handleRatingCancel = () => {
    console.log('✋ User skipped rating - closing rating modal');
    setShowRating(false);
    // No API call needed when skipping rating
  };

  // Mark message as read function (single message)
  const markMessageAsRead = async (messageId) => {
    try {
      const response = await chatService.markMessageAsRead(config.BASE_URL, messageId);
      if (response.status && response.data) {
        // Update message in current messages
        setMessages(prev => prev.map(msg => 
          msg.id === messageId 
            ? { ...msg, is_read: true, read_at: response.data.read_at || new Date().toISOString() }
            : msg
        ));

        // Update persistent storage
        const updatedMessages = messages.map(msg => 
          msg.id === messageId 
            ? { ...msg, is_read: true, read_at: response.data.read_at || new Date().toISOString() }
            : msg
        );
        updateSessionMessages(updatedMessages);
      }
    } catch (error) {
      console.error('Error marking message as read:', error);
    }
  };

  // Mark multiple messages as read function (bulk operation)
  const markMessagesAsRead = async (messageIds) => {
    if (messageIds.length === 0) return;
    
    try {
      const response = await chatService.markMessagesAsRead(config.BASE_URL, messageIds);
      if (response.status && response.data) {
        const readTimestamp = new Date().toISOString();
        
        // Create a Set for faster lookup
        const readMessageIds = new Set(messageIds);
        
        // Update messages in current message list
        setMessages(prev => prev.map(msg => 
          readMessageIds.has(msg.id)
            ? { ...msg, is_read: true, read_at: response.data.find(m => m.id === msg.id)?.read_at || readTimestamp }
            : msg
        ));

        // Update persistent storage
        const updatedMessages = messages.map(msg => 
          readMessageIds.has(msg.id)
            ? { ...msg, is_read: true, read_at: response.data.find(m => m.id === msg.id)?.read_at || readTimestamp }
            : msg
        );
        updateSessionMessages(updatedMessages);
      }
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  };

  // Auto-mark agent messages as read when chat is open
  const markUnreadAgentMessagesAsRead = () => {
    if (!isOpen || !conversation) return;
    
    const unreadAgentMessages = messages.filter(
      msg => !msg.is_read && msg.sender_type === 'agent'
    );
    
    if (unreadAgentMessages.length > 0) {
      console.log('📖 Auto-marking', unreadAgentMessages.length, 'agent messages as read');
      const messageIds = unreadAgentMessages.map(msg => msg.id);
      markMessagesAsRead(messageIds);
    }
  };

  // Auto-mark agent messages as read when chat opens or when new agent messages arrive
  useEffect(() => {
    if (isOpen && messages.length > 0) {
      // Small delay to ensure the chat is visible to the user
      const timer = setTimeout(() => {
        markUnreadAgentMessagesAsRead();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isOpen, messages]);

  // Auto-mark agent messages as read when receiving new agent messages via WebSocket
  useEffect(() => {
    if (isOpen && messages.length > 0) {
      const latestMessage = messages[messages.length - 1];
      if (latestMessage && latestMessage.sender_type === 'agent' && !latestMessage.is_read) {
        console.log('📖 Auto-marking new agent message as read:', latestMessage.id);
        setTimeout(() => {
          markMessageAsRead(latestMessage.id);
        }, 1000); // 1 second delay to simulate reading time
      }
    }
  }, [messages]);

  // Document visibility change - mark messages as read when user comes back to tab
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && isOpen && messages.length > 0) {
        console.log('👀 Document became visible - checking for unread messages');
        setTimeout(() => {
          markUnreadAgentMessagesAsRead();
        }, 500);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [isOpen, messages]);

  // Clear error after some time
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  return (
    <div className="chat-widget">
      {/* Chat Button */}
      {!isOpen && (
        <button
          className={`chat-button ${isConnecting ? 'connecting' : ''}`}
          onClick={toggleChat}
          disabled={isConnecting}
          title="Start a conversation"
        >
          {isConnecting ? (
            <div className="spinner" />
          ) : (
            <MessageCircleIcon />
          )}
        </button>
      )}

      {/* Chat Interface */}
      {isOpen && (
        <div className="chat-container">
          {/* Header */}
          <div className="chat-header">
            <div className="header-content">
              <h3 className="header-title">Chat Support</h3>
              <div className="connection-status">
                {isConnected ? (
                  <span className="status-indicator connected" title="Connected">●</span>
                ) : conversation ? (
                  <span className="status-indicator ready" title="Ready to connect">●</span>
                ) : (
                  <span className="status-indicator disconnected" title="Starting...">●</span>
                )}
              </div>
            </div>
            <div className="header-actions">
              {/* End Conversation Button - Only show if conversation exists, has messages, and is not ended */}
              {conversation && messages.length > 0 && !isConversationEnded && (
                <button
                  className="end-conversation-button"
                  onClick={showEndConversationDialog}
                  disabled={isEndingConversation}
                  title="End conversation"
                >
                  {isEndingConversation ? (
                    <div className="button-spinner" />
                  ) : (
                    <span>End</span>
                  )}
                </button>
              )}
              <button
                className="close-button"
                onClick={() => setIsOpen(false)}
                title="Close chat"
              >
                <XIcon />
              </button>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="error-message">
              <span>{error}</span>
              <button 
                className="error-close"
                onClick={() => setError(null)}
              >
                ×
              </button>
            </div>
          )}

          {/* Messages */}
          <MessageList messages={messages} />

          {/* Rating Component */}
          {showRating && !ratingSubmitted && (
            <RatingComponent 
              onSubmitRating={handleRatingSubmit}
              isSubmitting={isSubmittingRating}
              onCancel={handleRatingCancel}
            />
          )}
          
          {/* Rating Success Message */}
          {ratingSubmitted && (
            <div className="rating-success">
              <div className="rating-success-icon">
                ✓
              </div>
              <h4>Thank you for your feedback!</h4>
              <p>Your rating helps us improve our service.</p>
            </div>
          )}

          {/* Conversation Ended Indicator */}
          {isConversationEnded && !showRating && !ratingSubmitted && (
            <div className="conversation-ended-indicator">
              <div className="ended-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <path d="M8 12h8"></path>
                </svg>
              </div>
              <span>This conversation has been ended</span>
              <button 
                className="start-new-conversation-button"
                onClick={startNewConversation}
                disabled={isConnecting}
              >
                {isConnecting ? (
                  <>
                    <div className="button-spinner" />
                    <span>Starting...</span>
                  </>
                ) : (
                  'Start New Conversation'
                )}
              </button>
            </div>
          )}

          {/* Input */}
          <MessageInput
            value={inputMessage}
            onChange={setInputMessage}
            onSend={(messageValue) => {
              console.log('MessageInput onSend called with value:', messageValue, 'conversation:', !!conversation, 'isLoading:', isLoading);
              sendMessage(messageValue);
            }}
            disabled={!conversation || isLoading || isConversationEnded}
            isLoading={isLoading}
          />

          {/* End Conversation Confirmation Dialog */}
          {showEndConfirmation && (
            <div className="confirmation-overlay">
              <div className="confirmation-dialog">
                <h4>End Conversation?</h4>
                <p>Are you sure you want to end this conversation? This action cannot be undone.</p>
                <div className="confirmation-actions">
                  <button
                    className="cancel-button"
                    onClick={cancelEndConversation}
                    disabled={isEndingConversation}
                  >
                    Cancel
                  </button>
                  <button
                    className="confirm-button"
                    onClick={handleEndConversation}
                    disabled={isEndingConversation}
                  >
                    {isEndingConversation ? (
                      <>
                        <div className="button-spinner" />
                        <span>Ending...</span>
                      </>
                    ) : (
                      'End Conversation'
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ChatWidget;
