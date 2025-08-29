import { Conversation } from '../types';

// Type guard to check if agent is an object
export const isAgentObject = (agent: any): agent is { id: string; name: string; username?: string; full_name?: string; email?: string } => {
  return agent && typeof agent === 'object' && agent.id;
};

// Helper function to get agent ID from various possible agent structures
export const getAgentId = (agent: Conversation['agent']): string | null => {
  if (!agent) return null;
  
  // If agent is a string (agent ID), return it
  if (typeof agent === 'string') {
    return agent;
  }
  
  // If agent is an object, return its ID
  if (isAgentObject(agent)) {
    return agent.id;
  }
  
  return null;
};

// Helper function to get agent display name from conversation or agent data
export const getAgentDisplayName = (conversationOrAgent: Conversation | Conversation['agent']): string | null => {
  // If it's a conversation object, prioritize agent_data
  if (conversationOrAgent && typeof conversationOrAgent === 'object' && 'id' in conversationOrAgent && 'business_id' in conversationOrAgent) {
    const conversation = conversationOrAgent as Conversation;
    
    // Try agent_data first (new API structure)
    if (conversation.agent_data) {
      const agent = conversation.agent_data;
      if (agent.first_name && agent.last_name) {
        return `${agent.first_name} ${agent.last_name}`;
      }
      if (agent.username) return agent.username;
      if (agent.email) return agent.email;
      return `Agent ID: ${agent.id}`;
    }
    
    // Fallback to agent field
    if (conversation.agent) {
      return getAgentDisplayName(conversation.agent);
    }
    
    // Fallback to agent_id
    if (conversation.agent_id) {
      return `Agent ID: ${conversation.agent_id}`;
    }
    
    return null;
  }
  
  // Handle direct agent data (legacy support)
  const agent = conversationOrAgent as Conversation['agent'];
  if (!agent) return null;
  
  // If agent is a string (agent ID), return it with label
  if (typeof agent === 'string') {
    return `Agent ID: ${agent}`;
  }
  
  // If agent is an object, try various name fields
  if (isAgentObject(agent)) {
    if (agent.name) return agent.name;
    if (agent.full_name) return agent.full_name;
    if (agent.username) return agent.username;
    if (agent.email) return agent.email;
    return `Agent ID: ${agent.id}`;
  }
  
  return null;
};

// Helper function to get agent username/secondary info from conversation or agent data
export const getAgentSecondaryInfo = (conversationOrAgent: Conversation | Conversation['agent']): string | null => {
  // If it's a conversation object, prioritize agent_data
  if (conversationOrAgent && typeof conversationOrAgent === 'object' && 'id' in conversationOrAgent && 'business_id' in conversationOrAgent) {
    const conversation = conversationOrAgent as Conversation;
    
    // Try agent_data first (new API structure)
    if (conversation.agent_data) {
      const agent = conversation.agent_data;
      // If we showed full name, show username; if we showed username, show email
      if (agent.first_name && agent.last_name && agent.username) {
        return `@${agent.username}`;
      }
      if (agent.first_name && agent.last_name && agent.email) {
        return agent.email;
      }
      if (agent.username && agent.email) {
        return agent.email;
      }
      return null;
    }
    
    // Fallback to agent field
    if (conversation.agent) {
      return getAgentSecondaryInfo(conversation.agent);
    }
    
    return null;
  }
  
  // Handle direct agent data (legacy support)
  const agent = conversationOrAgent as Conversation['agent'];
  if (!agent || !isAgentObject(agent)) return null;
  
  // If we showed name, show username; if we showed username, show email, etc.
  if (agent.name && agent.username) return `@${agent.username}`;
  if (agent.name && agent.email) return agent.email;
  if (agent.full_name && agent.username) return `@${agent.username}`;
  if (agent.full_name && agent.email) return agent.email;
  
  return null;
};

// Helper function to get agent name for search purposes
export const getAgentSearchableText = (conversationOrAgent: Conversation | Conversation['agent']): string => {
  // If it's a conversation object, prioritize agent_data
  if (conversationOrAgent && typeof conversationOrAgent === 'object' && 'id' in conversationOrAgent && 'business_id' in conversationOrAgent) {
    const conversation = conversationOrAgent as Conversation;
    
    // Try agent_data first (new API structure)
    if (conversation.agent_data) {
      const agent = conversation.agent_data;
      return [
        agent.first_name,
        agent.last_name,
        agent.username,
        agent.email,
        agent.id
      ].filter(Boolean).join(' ').toLowerCase();
    }
    
    // Fallback to agent field
    if (conversation.agent) {
      return getAgentSearchableText(conversation.agent);
    }
    
    // Fallback to agent_id
    if (conversation.agent_id) {
      return conversation.agent_id.toLowerCase();
    }
    
    return '';
  }
  
  // Handle direct agent data (legacy support)
  const agent = conversationOrAgent as Conversation['agent'];
  if (!agent) return '';
  
  // If agent is a string (agent ID), return it
  if (typeof agent === 'string') {
    return agent;
  }
  
  // If agent is an object, combine all searchable fields
  if (isAgentObject(agent)) {
    return [
      agent.name,
      agent.full_name,
      agent.username,
      agent.email,
      agent.id
    ].filter(Boolean).join(' ').toLowerCase();
  }
  
  return '';
};

// Helper function to check if a conversation is assigned to a specific user
export const isConversationAssignedToUser = (conversation: Conversation, userId: string): boolean => {
  // Check agent_id field first (direct agent ID)
  if (conversation.agent_id === userId) {
    return true;
  }
  
  // Check agent field
  const agentId = getAgentId(conversation.agent);
  return agentId === userId;
};

// Helper function to check if conversation has an assigned agent
export const hasAssignedAgent = (conversation: Conversation): boolean => {
  return !!(conversation.agent_data || conversation.agent_id || conversation.agent);
};
