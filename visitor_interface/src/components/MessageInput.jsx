import { useEffect, useRef } from 'preact/hooks';
import { SendIcon } from './Icons';
import '../styles/MessageInput.css';

const MessageInput = ({ value, onChange, onSend, disabled, isLoading }) => {
  const inputRef = useRef(null);

  // Handle input key press
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      const currentValue = e.target.value; // Get current value from input element
      e.preventDefault();
      if (!disabled && currentValue.trim()) {
        // Clear the input field immediately
        onChange('');
        // Clear the actual input element value
        e.target.value = '';
        onSend(currentValue); // Pass the current value to onSend
      } else {
      }
    }
  };

  // Auto-focus the input when it becomes enabled
  useEffect(() => {
    if (!disabled && inputRef.current) {
      inputRef.current.focus();
    }
  }, [disabled]);

  return (
    <div className="input-container">
      <div className="input-wrapper">
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type your message..."
          disabled={disabled}
          className={`message-input ${disabled ? 'disabled' : ''}`}
          maxLength={1000}
        />
        <button
          onClick={() => {
            if (!disabled && value.trim()) {
              onSend(value);
            }
          }}
          className={`send-button ${disabled ? 'disabled' : ''}`}
          disabled={disabled}
          title="Send message"
        >
          {isLoading ? (
            <div className="button-spinner" />
          ) : (
            <SendIcon />
          )}
        </button>
      </div>
    </div>
  );
};

export default MessageInput;
