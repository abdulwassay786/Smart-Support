// Configuration for the chat widget
export const config = {
  // API Configuration
  BASE_URL: 'http://127.0.0.1:8000',
  BUSINESS_ID: '51a0ad4b-fb0c-4569-9956-f7bec83a76d3',
  
  // WebSocket Configuration
  WS_PROTOCOL: 'ws',
  WS_HOST: '127.0.0.1:8000',
  
  // UI Configuration
  WIDGET: {
    position: {
      bottom: '16px',
      right: '16px',
    },
    colors: {
      primary: '#3b82f6',
      primaryHover: '#2563eb',
      success: '#10b981',
      warning: '#fbbf24',
      error: '#dc2626',
      background: '#ffffff',
      text: '#374151',
      textLight: '#6b7280',
      border: '#e5e7eb',
    },
    animation: {
      duration: '0.3s',
      easing: 'ease-out',
    },
    dimensions: {
      widgetWidth: '360px',
      widgetHeight: '500px',
      buttonSize: '60px',
    },
  },
  
  // Message Configuration
  MESSAGE: {
    maxLength: 1000,
    autoReconnectAttempts: 5,
    reconnectDelay: 1000, // Base delay in ms for exponential backoff
    errorDisplayDuration: 5000, // Auto-hide errors after 5 seconds
  },
  
  // Development/Debug Configuration
  DEBUG: {
    enabled: true,
    logWebSocketMessages: true,
    logApiCalls: true,
    mockMode: false, // Set to true to enable mock responses for testing
  },
};
// Generate WebSocket URL
export const getWebSocketUrl = (conversationId) => {
  console.log(`${config.WS_PROTOCOL}://${config.WS_HOST}/ws/chat/${conversationId}/`);
  return `${config.WS_PROTOCOL}://${config.WS_HOST}/ws/chat/${conversationId}/`;
};

// Generate API URLs
export const getApiUrls = (baseUrl = config.BASE_URL) => {
  return {
    conversations: `${baseUrl}/api/chat/conversations/`,
    messages: `${baseUrl}/api/chat/message/`,
    getConversation: (id, sessionId) => 
      `${baseUrl}/api/chat/conversations/${id}?session_id=${sessionId}`,
  };
};

// Validate configuration
export const validateConfiguration = () => {
  const errors = [];
  
  if (!config.BASE_URL) {
    errors.push('BASE_URL is required');
  }
  
  if (!config.BUSINESS_ID) {
    errors.push('BUSINESS_ID is required');
  }
  
  // Validate UUID format for BUSINESS_ID
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (config.BUSINESS_ID && !uuidRegex.test(config.BUSINESS_ID)) {
    errors.push('BUSINESS_ID must be a valid UUID');
  }
  
  // Validate URL format
  try {
    new URL(config.BASE_URL);
  } catch (error) {
    errors.push('BASE_URL must be a valid URL');
  }
  
  if (errors.length > 0) {
    throw new Error(`Configuration validation failed: ${errors.join(', ')}`);
  }
  
  return true;
};

export default config;
