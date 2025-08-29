// Export all chat components and utilities
export { default as AgentChatInterface } from './AgentChatInterface';
export { default as MessageBubble } from './MessageBubble';
export { default as MessageInput } from './MessageInput';

// Export types
export type {
  ChatMessage,
  ChatUser,
  QuickReply,
  ConversationFilter,
  NotificationConfig,
  WebSocketConfig,
  ChatConfig,
  MessageStatus,
  ConversationStatus,
  ChatError,
} from './types';

// Export utilities
export {
  formatMessageTime,
  formatConversationTime,
  formatDate,
  getConversationStatus,
  getLastMessage,
  getUnreadCount,
  getVisitorDisplayName,
  sortConversations,
  filterConversations,
  groupMessagesByDate,
  shouldGroupMessages,
  debounce,
  throttle,
  validateMessage,
  generateTempId,
} from './utils';
