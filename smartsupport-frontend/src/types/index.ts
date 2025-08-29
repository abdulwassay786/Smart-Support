export interface User {
  id: string;
  username: string;
  email: string;
  full_name: string;
  role: 'super_admin' | 'business_admin' | 'support_agent';
  business: string | null;
  business_name: string | null;
  first_name: string;
  last_name: string;
  phone_number?: string;
  avatar?: string | null;
  timezone?: string;
  email_notifications?: boolean;
  desktop_notifications?: boolean;
  sound_notifications?: boolean;
  is_active: boolean;
  is_active_agent?: boolean;
  last_activity?: string;
  created_at: string;
}

export interface BusinessSettings {
  id: number;
  business: string;
  theme_color?: string;
  logo_url?: string | null;
  font_family?: string;
  widget_position?: string;
}

export interface Business {
  id: string;
  name: string;
  email: string;
  phone?: string;
  website?: string;
  domain?: string;
  owner?: string;
  widget_token?: string;
  is_active?: boolean;
  settings?: BusinessSettings;
  created_at: string;
  updated_at: string;
}

export interface Agent {
  id: string;
  name: string;
  email: string;
  status: 'online' | 'offline' | 'away' | 'busy' | 'break';
  active_conversations: number;
  total_today: number;
  avg_response_time: number;
  business: string;
  last_seen?: string;
}

export interface AgentStatus {
  id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  phone_number?: string;
  avatar?: string | null;
  role: 'support_agent' | 'business_admin';
  is_active_agent: boolean;
  timezone: string;
  email_notifications: boolean;
  desktop_notifications: boolean;
  sound_notifications: boolean;
  created_at: string;
  updated_at: string;
  business_name: string;
  agent_status: {
    status: 'online' | 'offline' | 'away' | 'busy' | 'break';
    status_message: string;
    max_concurrent_chats: number;
    current_chat_count: number;
    auto_away_minutes: number;
    last_status_change: string;
    last_seen: string;
    is_available: boolean;
  };
}

export interface AgentListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: AgentStatus[];
}

export interface Conversation {
  id: string;
  business_id: string;
  visitor_id: string;
  visitor_session_id: string;
  agent_id?: string;
  agent?: {
    id: string;
    name: string;
    username?: string;
    full_name?: string;
    email?: string;
  } | string | null; // Can be object, string ID, or null
  agent_data?: {
    id: string;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
    phone_number: string;
    avatar?: string | null;
    role: string;
    is_active_agent: boolean;
    timezone: string;
    email_notifications: boolean;
    desktop_notifications: boolean;
    sound_notifications: boolean;
    created_at: string;
    updated_at: string;
    business_name: string;
    agent_status: {
      status: 'online' | 'offline' | 'away' | 'busy' | 'break';
      status_message: string;
      max_concurrent_chats: number;
      current_chat_count: number;
      auto_away_minutes: number;
      last_status_change: string;
      last_seen: string;
      is_available: boolean;
    };
  };
  started_at: string;
  ended_at?: string | null;
  is_active: boolean;
  conversation_messages: ConversationMessage[];
  // Rating fields
  rating?: number | null;
  rating_display?: string;
  rating_comment?: string;
  rated_at?: string | null;
  // Additional fields for frontend compatibility
  message_count?: number;
  last_message?: string;
  status?: 'active' | 'waiting' | 'ended';
}

export interface ConversationMessage {
  id: string;
  conversation_id: string;
  sender_type: 'visitor' | 'agent';
  sender_id: string;
  text: string;
  sent_at: string;
  is_read: boolean;
  read_at?: string;
}

export interface ConversationListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Conversation[];
}

export interface Message {
  id: string;
  conversation: string;
  sender_type: 'agent' | 'visitor';
  sender_id: string;
  text: string;
  sent_at: string;
  is_read: boolean;
  read_at?: string;
}

export interface Visitor {
  id: string;
  business: string;
  session_id: string;
  name?: string;
  email?: string;
  user_agent: string;
  ip_address: string;
  last_seen: string;
  created_at: string;
  // Additional fields for frontend
  location?: string;
  status?: 'active' | 'idle';
  page_views?: number;
  time_on_site?: number;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  status: boolean;
  status_code: number;
  message: string;
  data: {
    token: string;
    user: User;
  };
}

export interface ApiResponse<T = any> {
  status: boolean;
  status_code: number;
  message: string;
  data: T;
}

export interface DashboardStats {
  totalConversations: number;
  activeConversations: number;
  totalAgents: number;
  onlineAgents: number;
  totalVisitors: number;
  avgResponseTime: string;
  resolutionRate: string;
  satisfactionRate: string;
}

export interface Activity {
  id: string;
  type: 'conversation' | 'agent' | 'visitor';
  text: string;
  timestamp: string;
  icon: string;
}
