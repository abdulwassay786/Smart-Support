import { useEffect, useRef } from 'preact/hooks';
import { UserIcon, BotIcon } from './Icons';
import '../styles/MessageList.css';

// Read status icons
const CheckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M20 6L9 17l-5-5"></path>
  </svg>
);

const DoubleCheckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M20 6L9 17l-5-5"></path>
    <path d="m16 10 2 2 4-4"></path>
  </svg>
);

const MessageList = ({ messages }) => {
  const messagesEndRef = useRef(null);

  // Debug logging for messages
  useEffect(() => {
    console.log('🗨️ MessageList received messages:', messages.length, messages);
  }, [messages]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Format timestamp
  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    
    try {
      const date = new Date(timestamp);
      return date.toLocaleTimeString('en-US', { 
        hour12: true, 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    } catch (error) {
      console.error('Error formatting timestamp:', error);
      return '';
    }
  };

  return (
    <div className="messages-container">
      {messages.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
            </svg>
          </div>
          <p>Start a conversation!</p>
          <small>Send a message to begin chatting with our support team</small>
        </div>
      ) : (
        <div className="messages-list">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`message-wrapper ${message.sender_type}`}
            >
              <div className="message-avatar">
                {message.sender_type === 'visitor' ? <UserIcon /> : <BotIcon />}
              </div>
              
              <div className={`message ${message.sender_type}`}>
                <div className="message-content">
                  <p className="message-text">{message.text}</p>
                </div>
                
                <div className="message-meta">
                  {message.sent_at && (
                    <div className="message-time">
                      {formatTime(message.sent_at)}
                    </div>
                  )}
                  
                  {/* Read status indicators - only show for visitor messages */}
                  {message.sender_type === 'visitor' && (
                    <div className="read-status">
                      {message.is_read ? (
                        <div className="read-indicator read" title="Read">
                          <DoubleCheckIcon />
                        </div>
                      ) : (
                        <div className="read-indicator sent" title="Sent">
                          <CheckIcon />
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* Read status for agent messages - show if visitor has read them */}
                  {message.sender_type === 'agent' && message.is_read && (
                    <div className="read-status">
                      <div className="read-indicator read agent-read" title={`Read at ${message.read_at ? formatTime(message.read_at) : 'now'}`}>
                        <DoubleCheckIcon />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      )}
    </div>
  );
};

export default MessageList;
