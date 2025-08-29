// Session management utility with persistence across page refreshes

const SESSION_STORAGE_KEY = 'chat_session_data';
const SESSION_DURATION = 30 * 60 * 1000; // 30 minutes in milliseconds

// Generate a unique session ID
export const generateSessionId = () => {
  const timestamp = Date.now();
  const randomPart = Math.random().toString(36).substring(2, 11);
  return `session_${timestamp}_${randomPart}`;
};

// Generate a unique visitor ID (more persistent than session)
export const generateVisitorId = () => {
  const timestamp = Date.now();
  const randomPart = Math.random().toString(36).substring(2, 15);
  return `visitor_${timestamp}_${randomPart}`;
};

// Get or create session data with persistence
export const getOrCreateSession = () => {
  try {
    // Try to get existing session from localStorage
    const storedSession = localStorage.getItem(SESSION_STORAGE_KEY);
    
    if (storedSession) {
      const sessionData = JSON.parse(storedSession);
      
      // Check if session is still valid (not expired)
      const now = Date.now();
      const sessionAge = now - sessionData.createdAt;
      
      if (sessionAge < SESSION_DURATION) {
        console.log('📦 Restored existing session:', sessionData.sessionId);
        // Update last activity
        sessionData.lastActivity = now;
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionData));
        return sessionData;
      } else {
        console.log('⏰ Session expired, creating new one');
        // Clear expired session
        localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    }
  } catch (error) {
    console.warn('⚠️ Error reading session from localStorage:', error);
    // Clear corrupted data
    localStorage.removeItem(SESSION_STORAGE_KEY);
  }
  
  // Create new session
  const newSession = {
    sessionId: generateSessionId(),
    visitorId: generateVisitorId(),
    createdAt: Date.now(),
    lastActivity: Date.now(),
    conversationId: null,
    messages: []
  };
  
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(newSession));
    console.log('✨ Created new session:', newSession.sessionId);
  } catch (error) {
    console.warn('⚠️ Could not save session to localStorage:', error);
    // Continue without persistence
  }
  
  return newSession;
};

// Update session with conversation data
export const updateSessionConversation = (conversationId, visitorId) => {
  try {
    const storedSession = localStorage.getItem(SESSION_STORAGE_KEY);
    if (storedSession) {
      const sessionData = JSON.parse(storedSession);
      sessionData.conversationId = conversationId;
      sessionData.visitorId = visitorId; // Use server-provided visitor ID
      sessionData.lastActivity = Date.now();
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionData));
      console.log('💾 Updated session with conversation:', conversationId);
    }
  } catch (error) {
    console.warn('⚠️ Error updating session:', error);
  }
};

// Update session with new messages (optional - for offline persistence)
export const updateSessionMessages = (messages) => {
  try {
    const storedSession = localStorage.getItem(SESSION_STORAGE_KEY);
    if (storedSession) {
      const sessionData = JSON.parse(storedSession);
      sessionData.messages = messages;
      sessionData.lastActivity = Date.now();
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionData));
    }
  } catch (error) {
    console.warn('⚠️ Error updating session messages:', error);
  }
};

// Clear session (logout/reset)
export const clearSession = () => {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    console.log('🗑️ Session cleared');
  } catch (error) {
    console.warn('⚠️ Error clearing session:', error);
  }
};

// Get current session info (for debugging)
export const getSessionInfo = () => {
  try {
    const storedSession = localStorage.getItem(SESSION_STORAGE_KEY);
    if (storedSession) {
      const sessionData = JSON.parse(storedSession);
      const age = Date.now() - sessionData.createdAt;
      const ageMinutes = Math.floor(age / (1000 * 60));
      
      return {
        ...sessionData,
        ageMinutes,
        isExpired: age >= SESSION_DURATION
      };
    }
  } catch (error) {
    console.warn('⚠️ Error getting session info:', error);
  }
  return null;
};

// Check if there's an active conversation that can be resumed
export const hasActiveConversation = () => {
  const session = getOrCreateSession();
  return session.conversationId !== null;
};
