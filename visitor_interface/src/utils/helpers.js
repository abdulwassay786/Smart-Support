// Utility functions for the chat application

// Generate unique session ID
export const generateSessionId = () => {
  const timestamp = Date.now();
  const randomPart = Math.random().toString(36).substring(2, 11);
  return `session_${timestamp}_${randomPart}`;
};

// Generate unique message ID (fallback if server doesn't provide one)
export const generateMessageId = () => {
  const timestamp = Date.now();
  const randomPart = Math.random().toString(36).substring(2, 11);
  return `msg_${timestamp}_${randomPart}`;
};

// Format timestamp for display
export const formatMessageTime = (timestamp) => {
  if (!timestamp) return '';
  
  try {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    // If less than a minute ago, show "Just now"
    if (diff < 60000) {
      return 'Just now';
    }
    
    // If today, show time only
    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString('en-US', { 
        hour12: true, 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    }
    
    // If yesterday, show "Yesterday at HH:MM"
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) {
      const timeStr = date.toLocaleTimeString('en-US', { 
        hour12: true, 
        hour: '2-digit', 
        minute: '2-digit' 
      });
      return `Yesterday at ${timeStr}`;
    }
    
    // For older messages, show date and time
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour12: true,
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (error) {
    console.error('Error formatting timestamp:', error);
    return '';
  }
};

// Validate message text
export const validateMessage = (text) => {
  if (!text || typeof text !== 'string') {
    return { isValid: false, error: 'Message cannot be empty' };
  }
  
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return { isValid: false, error: 'Message cannot be empty' };
  }
  
  if (trimmed.length > 1000) {
    return { isValid: false, error: 'Message is too long (max 1000 characters)' };
  }
  
  return { isValid: true, message: trimmed };
};

// Debounce function for API calls
export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

// Check if a message is a duplicate
export const isDuplicateMessage = (messages, newMessage) => {
  if (!newMessage.id) return false;
  return messages.some(msg => msg.id === newMessage.id);
};

// Sanitize message text (basic XSS prevention)
export const sanitizeMessageText = (text) => {
  if (!text) return '';
  
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
};

// Parse WebSocket message
export const parseWebSocketMessage = (event) => {
  try {
    const data = JSON.parse(event.data);
    return { success: true, data };
  } catch (error) {
    console.error('Failed to parse WebSocket message:', error, event.data);
    return { success: false, error, rawData: event.data };
  }
};

// Configuration validation
export const validateConfig = (config) => {
  const required = ['BASE_URL', 'BUSINESS_ID'];
  const missing = required.filter(key => !config[key]);
  
  if (missing.length > 0) {
    throw new Error(`Missing required configuration: ${missing.join(', ')}`);
  }
  
  // Validate URL format
  try {
    new URL(config.BASE_URL);
  } catch (error) {
    throw new Error('Invalid BASE_URL format');
  }
  
  // Validate UUID format for BUSINESS_ID
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(config.BUSINESS_ID)) {
    throw new Error('Invalid BUSINESS_ID format (must be UUID)');
  }
  
  return true;
};
