# Smart Support Chat Widget

A lightweight, embeddable chat widget built with Preact for real-time customer support. Designed to be easily integrated into any website via iframe.

## 🚀 Features

- **Real-time messaging** via WebSocket connection
- **Lightweight**: Built with Preact for minimal bundle size
- **Responsive design** that works on all devices
- **Easy iframe integration** for any website
- **Modern UI** with smooth animations and transitions
- **Error handling** with user-friendly messages
- **Auto-reconnection** for WebSocket failures
- **Message persistence** during the session
- **Configurable** appearance and behavior
- **Efficient connection management**: WebSocket connects only when first message is sent

## 📋 Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Backend API running (for chat functionality)

## 🛠️ Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure the widget**:
   Edit `src/config/config.js` to set your API endpoints and business ID:
   ```javascript
   export const config = {
     BASE_URL: 'http://your-api-server.com',
     BUSINESS_ID: 'your-business-uuid',
     // ... other configuration options
   };
   ```

3. **Start the development server**:
   ```bash
   npm run dev
   ```

4. **Build for production**:
   ```bash
   npm run build
   ```

5. **Preview the production build**:
   ```bash
   npm run preview
   ```

## 🔧 API Integration

The widget expects the following API endpoints:

### Start Conversation
```http
POST /api/chat/conversations/
Content-Type: application/json

{
  "business_id": "51a0ad4b-fb0c-4569-9956-f7bec83a76d3",
  "session_id": "session_1234567890_abcdef123"
}
```

**Response:**
```json
{
  "status": true,
  "status_code": 200,
  "message": "Conversation Started",
  "data": {
    "id": "7cc7c691-536a-42fc-a9ff-6084326798a7",
    "business_id": "51a0ad4b-fb0c-4569-9956-f7bec83a76d3",
    "visitor_id": "c4b8b3a7-3c1d-4fb4-a165-cb2dbc7ad1d6",
    "visitor_session_id": "e6f8f07f-2a09-45e4-81ce-7b5f26304290",
    "started_at": "2025-08-13T06:57:28.626642Z",
    "ended_at": null,
    "is_active": true,
    "conversation_messages": []
  }
}
```

### Send Message
```http
POST /api/chat/message/
Content-Type: application/json

{
  "conversation_id": "7cc7c691-536a-42fc-a9ff-6084326798a7",
  "sender_type": "visitor",
  "sender_id": "c4b8b3a7-3c1d-4fb4-a165-cb2dbc7ad1d6",
  "text": "Hello"
}
```

### WebSocket Connection
The widget connects to: `ws://your-server/ws/chat/{conversation_id}/`

**Connection Flow:**
1. User clicks chat button → Creates conversation via REST API
2. User types first message → Establishes WebSocket connection + sends message
3. Subsequent messages use existing WebSocket connection
4. Real-time bi-directional communication for agent responses

Expected WebSocket message formats:
```javascript
// Agent message
{
  "type": "message",
  "message": {
    "id": "msg-uuid",
    "text": "Hello! How can I help you?",
    "sender_type": "agent",
    "sender_id": "agent-uuid",
    "sent_at": "2025-08-13T07:00:00Z"
  }
}

// Alternative formats also supported:
{
  "type": "agent_message",
  "data": { /* message object */ }
}
```

## 📦 iframe Integration

To embed the chat widget in any website, add this HTML code:

```html
<!-- Chat Widget iframe -->
<div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1000;">
  <iframe
    src="https://your-widget-domain.com"
    style="width: 100%; height: 100%; border: none; background: transparent; pointer-events: auto;"
    title="Chat Support Widget">
  </iframe>
</div>
```

## 🎨 Customization

### Colors and Branding
Edit `src/config/config.js`:

```javascript
WIDGET: {
  colors: {
    primary: '#3b82f6',        // Main brand color
    primaryHover: '#2563eb',   // Hover state
    success: '#10b981',        // Success messages
    warning: '#fbbf24',        // Warning messages
    error: '#dc2626',          // Error messages
    // ... more color options
  }
}
```

### Position
Change the widget position by modifying the CSS or configuration:

```javascript
WIDGET: {
  position: {
    bottom: '16px',  // Distance from bottom
    right: '16px',   // Distance from right
    // Use 'left' instead of 'right' for left positioning
  }
}
```

### Dimensions
Adjust the widget size:

```javascript
WIDGET: {
  dimensions: {
    widgetWidth: '360px',   // Chat container width
    widgetHeight: '500px',  // Chat container height
    buttonSize: '60px',     // Chat button size
  }
}
```

## 🧪 Testing

1. **Start the development server**: `npm run dev`
2. **Open the test page**: Visit `http://localhost:4173/iframe-test.html`
3. **Test the widget**: Click the chat button to test functionality

## 📁 Project Structure

```
src/
├── components/
│   ├── ChatWidget.jsx      # Main widget component
│   ├── MessageList.jsx     # Message display component
│   ├── MessageInput.jsx    # Message input component
│   └── Icons.jsx           # SVG icons
├── services/
│   └── chatService.js      # API communication
├── hooks/
│   └── useWebSocket.js     # WebSocket management
├── styles/
│   ├── ChatWidget.css      # Main widget styles
│   ├── MessageList.css     # Message list styles
│   └── MessageInput.css    # Input styles
├── config/
│   └── config.js           # Configuration
└── utils/
    └── helpers.js          # Utility functions
```

## 🐛 Troubleshooting

### WebSocket Connection Errors (Expected During Development)

If you see this error in the browser console:
```
WebSocket connection to 'ws://localhost:8000/ws/chat/...' failed:
```

**This is completely normal** when developing the frontend without a backend server. The app handles this gracefully:
- ✅ Chat interface still works
- ✅ No user-facing errors
- ✅ Will connect automatically when backend is available
- ✅ Shows helpful console messages

**Solution**: No action needed for development. Start your backend server for full functionality.

### Messages Not Displaying
1. Check WebSocket connection in browser dev tools
2. Verify the WebSocket message format matches expected structure
3. Ensure the backend is sending messages with correct `type` and `message` fields

### Connection Issues
1. Verify API endpoints are correct in `config.js`
2. Check CORS settings on your backend
3. Ensure WebSocket server is running and accessible
4. Check browser network tab for failed requests

### Styling Issues
1. Check for CSS conflicts with parent page (when using iframe)
2. Verify z-index values for proper layering
3. Test responsive behavior on different screen sizes

## 📝 Notes

- The widget is designed to be completely self-contained for iframe usage
- All styles use CSS classes to avoid conflicts with parent pages
- WebSocket connections include auto-reconnection with exponential backoff
- The widget handles both visitor and agent message types
- Session management is handled automatically via generated session IDs

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.
