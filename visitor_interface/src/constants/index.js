/**
 * Application-wide constants
 */

// Connection settings
export const CONNECTION = {
  WEBSOCKET_TIMEOUT: 10000,
  PERIODIC_CHECK_INTERVAL: 5000,
  PAGE_RESTART_DELAY: 1000,
  MAX_RETRY_ATTEMPTS: 5,
  RETRY_INTERVAL: 3000,
};

// UI constants
export const UI = {
  ERROR_AUTO_HIDE_DELAY: 5000,
  ANIMATION_DURATION: 300,
  DEBOUNCE_DELAY: 300,
};

// Message types
export const MESSAGE_TYPES = {
  VISITOR: 'visitor',
  AGENT: 'agent',
  SYSTEM: 'system',
};

// WebSocket message formats
export const WS_MESSAGE_FORMATS = {
  TYPED_MESSAGE: 'message',
  AGENT_MESSAGE: 'agent_message',
  DIRECT_MESSAGE: 'direct_message',
  CONVERSATION_UPDATE: 'conversation_update',
};

// Connection states
export const CONNECTION_STATES = {
  DISCONNECTED: 'disconnected',
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  RECONNECTING: 'reconnecting',
  ERROR: 'error',
};

// Chat widget states
export const WIDGET_STATES = {
  CLOSED: 'closed',
  OPEN: 'open',
  MINIMIZED: 'minimized',
  LOADING: 'loading',
};

// Error types
export const ERROR_TYPES = {
  NETWORK: 'network',
  WEBSOCKET: 'websocket',
  API: 'api',
  VALIDATION: 'validation',
  PERMISSION: 'permission',
};

// Local storage keys
export const STORAGE_KEYS = {
  SESSION: 'chat_session',
  MESSAGES: 'chat_messages',
  SETTINGS: 'chat_settings',
  CONVERSATION: 'chat_conversation',
};

// API endpoints
export const ENDPOINTS = {
  CONVERSATIONS: '/api/chat/conversations/',
  MESSAGES: '/api/chat/message/',
  GET_CONVERSATION: (id, sessionId) => `/api/chat/conversations/${id}?session_id=${sessionId}`,
  WEBSOCKET: (conversationId) => `/ws/chat/${conversationId}/`,
};

// Default values
export const DEFAULTS = {
  MAX_MESSAGE_LENGTH: 1000,
  WIDGET_POSITION: { bottom: '16px', right: '16px' },
  WIDGET_DIMENSIONS: { width: '360px', height: '500px' },
  BUTTON_SIZE: '60px',
};

// Regular expressions
export const REGEX = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  URL: /^https?:\/\/.+/,
};

// Status codes
export const STATUS_CODES = {
  SUCCESS: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INTERNAL_ERROR: 500,
};

// Log levels
export const LOG_LEVELS = {
  ERROR: 'error',
  WARN: 'warn',
  INFO: 'info',
  DEBUG: 'debug',
  TRACE: 'trace',
};
