// Chat service for API communication
export const chatService = {
  // Start a new conversation
  async startConversation(baseUrl, businessId, sessionId) {
    try {
      const response = await fetch(`${baseUrl}/api/chat/conversations/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          business_id: businessId,
          session_id: sessionId
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.status) {
        throw new Error(data.message || 'Failed to start conversation');
      }

      return data;
    } catch (error) {
      console.error('Error starting conversation:', error);
      throw error;
    }
  },

  // Send a message
  async sendMessage(baseUrl, conversationId, senderId, text) {
    try {
      const response = await fetch(`${baseUrl}/api/chat/message/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          conversation_id: conversationId,
          sender_type: 'visitor',
          sender_id: senderId,
          text: text
        })
      });

      console.log(conversationId)
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.status) {
        throw new Error(data.message || 'Failed to send message');
      }

      return data;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  },

  // Fetch conversation details (if needed)
  async getConversation(baseUrl, conversationId, sessionId) {
    try {
      const response = await fetch(
        `${baseUrl}/api/chat/conversations/${conversationId}/?session_id=${sessionId}`
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching conversation:', error);
      throw error;
    }
  },

  // End conversation
  async endConversation(baseUrl, conversationId) {
    try {
      const response = await fetch(`${baseUrl}/api/chat/conversations/${conversationId}/`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          end_conversation: true
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.status) {
        throw new Error(data.message || 'Failed to end conversation');
      }

      return data;
    } catch (error) {
      console.error('Error ending conversation:', error);
      throw error;
    }
  },

  // Submit conversation rating
  async submitRating(baseUrl, conversationId, rating, comment = '') {
    try {
      const response = await fetch(`${baseUrl}/api/chat/conversations/${conversationId}/`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          rating: rating,
          rating_comment: comment
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.status) {
        throw new Error(data.message || 'Failed to submit rating');
      }

      return data;
    } catch (error) {
      console.error('Error submitting rating:', error);
      throw error;
    }
  },

  // Mark a single message as read (uses the bulk endpoint with single ID)
  async markMessageAsRead(baseUrl, messageId) {
    try {
      const response = await fetch(`${baseUrl}/api/chat/message/read/`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message_ids: [messageId]
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.status) {
        throw new Error(data.message || 'Failed to mark message as read');
      }

      // Return the first (and only) message from the response
      return {
        ...data,
        data: data.data[0] // Extract the single message from the array
      };
    } catch (error) {
      console.error('Error marking message as read:', error);
      throw error;
    }
  },

  // Mark multiple messages as read (bulk operation)
  async markMessagesAsRead(baseUrl, messageIds) {
    try {
      const response = await fetch(`${baseUrl}/api/chat/message/read/`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message_ids: messageIds
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.status) {
        throw new Error(data.message || 'Failed to mark messages as read');
      }

      return data;
    } catch (error) {
      console.error('Error marking messages as read:', error);
      throw error;
    }
  }
};
