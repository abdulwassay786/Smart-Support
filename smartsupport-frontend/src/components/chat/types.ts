// Shared types for chat components
export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_type: 'visitor' | 'agent';
  sender_id: string;
  text: string;
  sent_at: string;
  is_read: boolean;
  read_at?: string;
}

export interface ChatUser {
  id: string;
  name?: string;
  avatar?: string;
  type: 'visitor' | 'agent';
  status?: 'online' | 'offline' | 'busy' | 'away';
}

export interface QuickReply {
  id: string;
  text: string;
  category: string;
}

export interface ConversationFilter {
  id: string;
  label: string;
  count: number;
  color: 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning';
}

export interface NotificationConfig {
  open: boolean;
  message: string;
  severity: 'success' | 'error' | 'info' | 'warning';
}

export interface WebSocketConfig {
  enabled: boolean;
  reconnectAttempts: number;
  reconnectDelay: number;
}

export interface ChatConfig {
  businessName: string;
  businessLogo?: string;
  theme: {
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
  };
  websocket: WebSocketConfig;
  features: {
    quickReplies: boolean;
    fileUpload: boolean;
    typing: boolean;
    readReceipts: boolean;
    messagePagination: boolean;
  };
}

export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

export type ConversationStatus = 'active' | 'waiting' | 'ended' | 'assigned';

export interface ChatError {
  code: string;
  message: string;
  timestamp: Date;
}
