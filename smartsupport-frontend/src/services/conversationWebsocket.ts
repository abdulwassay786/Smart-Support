export interface ConversationWebSocketMessage {
  type: string;
  message?: {
    id: string;
    conversation_id: string;
    sender_type: 'visitor' | 'agent';
    sender_id: string;
    text: string;
    sent_at: string;
    is_read: boolean;
    read_at?: string;
  };
  data?: any;
}

export type ConversationWebSocketEventHandler = (message: ConversationWebSocketMessage) => void;

export class ConversationWebSocketService {
  private ws: WebSocket | null = null;
  private conversationId: string | null = null;
  private eventHandlers: Map<string, ConversationWebSocketEventHandler[]> = new Map();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private isConnecting = false;
  private connectionStatusCallbacks: ((connected: boolean) => void)[] = [];
  private shouldReconnect = true;

  private getWebSocketUrl(conversationId: string): string {
    // Get the API base URL and convert it to WebSocket URL
    const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';
    
    // Extract host and port from API URL
    let wsBaseUrl: string;
    try {
      const url = new URL(apiUrl);
      const protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
      wsBaseUrl = `${protocol}//${url.host}`;
    } catch (error) {
      // Fallback for relative URLs or malformed URLs
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      wsBaseUrl = `${protocol}//${window.location.host}`;
    }
    
    return `${wsBaseUrl}/ws/chat/${conversationId}/`;
  }

  connect(conversationId: string): void {
    if (this.isConnecting || (this.ws && this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    // If already connected to the same conversation, don't reconnect
    if (this.conversationId === conversationId && this.isConnected()) {
      return;
    }

    // Disconnect from previous conversation if needed
    if (this.ws && this.conversationId !== conversationId) {
      this.disconnect();
    }

    this.conversationId = conversationId;
    this.isConnecting = true;
    this.shouldReconnect = true;

    try {
      const wsUrl = this.getWebSocketUrl(conversationId);
      console.log('Connecting to conversation WebSocket:', wsUrl);
      
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('✅ Conversation WebSocket connected for conversation:', conversationId);
        this.reconnectAttempts = 0;
        this.reconnectDelay = 1000;
        this.isConnecting = false;
        this.notifyConnectionStatus(true);
      };

      this.ws.onmessage = (event) => {
        try {
          const data: ConversationWebSocketMessage = JSON.parse(event.data);
          console.log('📨 Conversation WebSocket message received:', data);
          this.handleMessage(data);
        } catch (error) {
          console.error('Error parsing conversation WebSocket message:', error);
        }
      };

      this.ws.onclose = (event) => {
        console.log('Conversation WebSocket connection closed:', {
          code: event.code,
          reason: event.reason,
          wasClean: event.wasClean
        });
        this.isConnecting = false;
        this.ws = null;
        this.notifyConnectionStatus(false);
        
        // Only attempt to reconnect if it wasn't a manual disconnect and we should reconnect
        if (this.shouldReconnect && event.code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
          console.log('Scheduling conversation WebSocket reconnection...');
          this.scheduleReconnect();
        } else if (this.reconnectAttempts >= this.maxReconnectAttempts) {
          console.warn('⚠️ Max conversation WebSocket reconnection attempts reached.');
        }
      };

      this.ws.onerror = (_event) => {
        console.warn('⚠️ Conversation WebSocket connection failed:', {
          readyState: this.ws?.readyState,
          conversationId: this.conversationId,
          attempts: this.reconnectAttempts
        });
        this.isConnecting = false;
        this.notifyConnectionStatus(false);
      };

    } catch (error) {
      console.error('Error creating conversation WebSocket connection:', error);
      this.isConnecting = false;
      this.notifyConnectionStatus(false);
    }
  }

  private notifyConnectionStatus(connected: boolean): void {
    this.connectionStatusCallbacks.forEach(callback => {
      try {
        callback(connected);
      } catch (error) {
        console.error('Error in conversation connection status callback:', error);
      }
    });
  }

  onConnectionStatusChange(callback: (connected: boolean) => void): void {
    this.connectionStatusCallbacks.push(callback);
  }

  removeConnectionStatusCallback(callback: (connected: boolean) => void): void {
    const index = this.connectionStatusCallbacks.indexOf(callback);
    if (index > -1) {
      this.connectionStatusCallbacks.splice(index, 1);
    }
  }

  private scheduleReconnect(): void {
    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
    
    console.log(`Attempting to reconnect conversation WebSocket in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
    
    setTimeout(() => {
      if (this.conversationId && this.shouldReconnect) {
        this.connect(this.conversationId);
      }
    }, delay);
  }

  private handleMessage(message: ConversationWebSocketMessage): void {
    const handlers = this.eventHandlers.get(message.type) || [];
    handlers.forEach(handler => {
      try {
        handler(message);
      } catch (error) {
        console.error('Error in conversation WebSocket event handler:', error);
      }
    });
  }

  addEventListener(event: string, handler: ConversationWebSocketEventHandler): void {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, []);
    }
    const handlers = this.eventHandlers.get(event)!;
    
    // Check if handler already exists to prevent duplicates
    if (!handlers.includes(handler)) {
      handlers.push(handler);
      console.log(`Added event listener for '${event}', total handlers: ${handlers.length}`);
    } else {
      console.warn(`Event listener for '${event}' already exists, skipping duplicate`);
    }
  }

  removeEventListener(event: string, handler: ConversationWebSocketEventHandler): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  disconnect(): void {
    this.shouldReconnect = false;
    if (this.ws) {
      console.log('Closing conversation WebSocket connection');
      this.ws.close(1000, 'Manual disconnect');
      this.ws = null;
    }
    this.conversationId = null;
    this.reconnectAttempts = 0;
    this.isConnecting = false;
    this.eventHandlers.clear();
    this.connectionStatusCallbacks = [];
  }

  isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  getCurrentConversationId(): string | null {
    return this.conversationId;
  }

  getConnectionState(): string {
    if (!this.ws) return 'DISCONNECTED';
    
    switch (this.ws.readyState) {
      case WebSocket.CONNECTING:
        return 'CONNECTING';
      case WebSocket.OPEN:
        return 'CONNECTED';
      case WebSocket.CLOSING:
        return 'CLOSING';
      case WebSocket.CLOSED:
        return 'DISCONNECTED';
      default:
        return 'UNKNOWN';
    }
  }
}

// Create a singleton instance
export const conversationWebSocketService = new ConversationWebSocketService();
