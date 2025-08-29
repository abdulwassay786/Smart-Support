import { Conversation } from '../../types';
import { ChatMessage, ConversationStatus } from './types';
import { 
  formatDate, 
  formatMessageTime, 
  formatConversationTime,
  formatDateTime,
  getRelativeTime 
} from '../../utils/dateUtils';

// Re-export date utilities for backward compatibility
export { formatDate, formatMessageTime, formatConversationTime, formatDateTime, getRelativeTime };

/**
 * Get conversation status info
 */
export const getConversationStatus = (
  conversation: Conversation, 
  currentUserId?: string
): {
  status: ConversationStatus;
  label: string;
  color: 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning';
  icon?: string;
} => {
  if (!conversation.is_active) {
    return { status: 'ended', label: 'Ended', color: 'default' };
  }
  
  if (conversation.agent_id === currentUserId) {
    return { status: 'assigned', label: 'Assigned', color: 'success' };
  }
  
  if (conversation.agent_id) {
    return { status: 'active', label: 'Busy', color: 'info' };
  }
  
  return { status: 'waiting', label: 'Waiting', color: 'warning' };
};

/**
 * Get last message preview
 */
export const getLastMessage = (conversation: Conversation): string => {
  if (conversation.conversation_messages.length === 0) {
    return 'No messages yet';
  }
  
  const lastMessage = conversation.conversation_messages[conversation.conversation_messages.length - 1];
  if (!lastMessage) {
    return 'No messages yet';
  }
  
  const maxLength = 60;
  
  return lastMessage.text.length > maxLength 
    ? lastMessage.text.substring(0, maxLength) + '...' 
    : lastMessage.text;
};

/**
 * Get unread message count
 */
export const getUnreadCount = (conversation: Conversation): number => {
  return conversation.conversation_messages.filter(msg => 
    !msg.is_read && msg.sender_type === 'visitor'
  ).length;
};

/**
 * Sort conversations for display
 */
export const sortConversations = (conversations: Conversation[], currentUserId?: string): Conversation[] => {
  return conversations.sort((a, b) => {
    // First priority: assigned to current agent
    const aAssigned = a.agent_id === currentUserId && a.is_active;
    const bAssigned = b.agent_id === currentUserId && b.is_active;
    if (aAssigned && !bAssigned) return -1;
    if (!aAssigned && bAssigned) return 1;
    
    // Second priority: active conversations
    if (a.is_active && !b.is_active) return -1;
    if (!a.is_active && b.is_active) return 1;
    
    // Finally by start time (newest first)
    return new Date(b.started_at).getTime() - new Date(a.started_at).getTime();
  });
};

/**
 * Filter conversations by search term
 */
export const filterConversations = (
  conversations: Conversation[], 
  searchTerm: string
): Conversation[] => {
  if (!searchTerm.trim()) return conversations;
  
  const term = searchTerm.toLowerCase();
  return conversations.filter(conv =>
    conv.visitor_session_id.toLowerCase().includes(term) ||
    conv.conversation_messages?.some(msg => 
      msg.text.toLowerCase().includes(term)
    )
  );
};

/**
 * Group messages by date
 */
export const groupMessagesByDate = (messages: ChatMessage[]): Array<{date: string, messages: ChatMessage[]}> => {
  const groups: Record<string, ChatMessage[]> = {};
  
  messages.forEach(message => {
    const date = formatDate(message.sent_at);
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date]!.push(message);
  });
  
  return Object.entries(groups).map(([date, messages]) => ({ date, messages }));
};

/**
 * Check if messages should be grouped together
 */
export const shouldGroupMessages = (
  current: ChatMessage, 
  previous?: ChatMessage
): boolean => {
  if (!previous) return false;
  
  // Group if same sender and sent within 2 minutes
  if (current.sender_id !== previous.sender_id) return false;
  
  const timeDiff = new Date(current.sent_at).getTime() - new Date(previous.sent_at).getTime();
  return timeDiff < 2 * 60 * 1000; // 2 minutes
};

/**
 * Generate visitor display name
 */
export const getVisitorDisplayName = (visitorSessionId: string): string => {
  return `Visitor ${visitorSessionId.slice(-8)}`;
};

/**
 * Debounce function for search and other operations
 */
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout;
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(null, args), wait);
  };
};

/**
 * Throttle function for API calls
 */
export const throttle = <T extends (...args: any[]) => any>(
  func: T,
  limit: number
): ((...args: Parameters<T>) => void) => {
  let inThrottle: boolean;
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func.apply(null, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
};

/**
 * Safe JSON parse with fallback
 */
export const safeJsonParse = <T>(json: string, fallback: T): T => {
  try {
    return JSON.parse(json) as T;
  } catch {
    return fallback;
  }
};

/**
 * Generate unique ID for temporary messages
 */
export const generateTempId = (): string => {
  return `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Validate message content
 */
export const validateMessage = (content: string): { valid: boolean; error?: string } => {
  if (!content.trim()) {
    return { valid: false, error: 'Message cannot be empty' };
  }
  
  if (content.length > 2000) {
    return { valid: false, error: 'Message is too long (max 2000 characters)' };
  }
  
  return { valid: true };
};
