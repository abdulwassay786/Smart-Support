export interface WebSocketMessage {
  event: string;
  business_id: string;
  conversation_id: string;
  visitor_id: string;
  message: string;
  // Extended properties for different event types
  agent_id?: string;
  message_id?: string;
  sender_type?: 'visitor' | 'agent';
  sender_id?: string;
  text?: string;
  timestamp?: string;
}

export type WebSocketEventHandler = (message: WebSocketMessage) => void;

export class AgentWebSocketService {
  private ws: WebSocket | null = null;
  private agentId: string | null = null;
  private eventHandlers: Map<string, WebSocketEventHandler[]> = new Map();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000; // Start with 1 second
  private isConnecting = false;
  private connectionStatusCallbacks: ((connected: boolean) => void)[] = [];

  private getWebSocketUrl(): string {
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
    
    return wsBaseUrl;
  }

  connect(agentId: string): void {
    if (this.isConnecting || (this.ws && this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.agentId = agentId;
    this.isConnecting = true;

    // Add a small delay for initial connection to let backend fully initialize
    const connectDelay = this.reconnectAttempts === 0 ? 500 : 0;
    
    setTimeout(() => {
      if (!this.agentId) return; // Check if disconnect was called during delay
      
      try {
        const wsBaseUrl = this.getWebSocketUrl();
        const wsUrl = `${wsBaseUrl}/ws/agent/${agentId}/`;
        console.log('Attempting WebSocket connection:', wsUrl);
        
        this.ws = new WebSocket(wsUrl);

        this.ws.onopen = () => {
          console.log('✅ WebSocket connected successfully for agent:', agentId);
          this.reconnectAttempts = 0;
          this.reconnectDelay = 1000;
          this.isConnecting = false;
          this.notifyConnectionStatus(true);
        };

        this.ws.onmessage = (event) => {
          try {
            const data: WebSocketMessage = JSON.parse(event.data);
            console.log('📨 WebSocket message received:', data);
            this.handleMessage(data);
          } catch (error) {
            console.error('Error parsing WebSocket message:', error);
          }
        };

        this.ws.onclose = (event) => {
          console.log('WebSocket connection closed:', {
            code: event.code,
            reason: event.reason,
            wasClean: event.wasClean
          });
          this.isConnecting = false;
          this.ws = null;
          this.notifyConnectionStatus(false);
          
          // Only attempt to reconnect if it wasn't a manual disconnect and we haven't exceeded max attempts
          if (event.code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
            console.log('Scheduling WebSocket reconnection...');
            this.scheduleReconnect();
          } else if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            console.warn('⚠️ Max WebSocket reconnection attempts reached. Real-time updates disabled.');
          }
        };

        this.ws.onerror = (_event) => {
          // Only log detailed error on repeated failures to reduce console noise
          if (this.reconnectAttempts > 0) {
            console.warn('⚠️ WebSocket connection failed:', {
              readyState: this.ws?.readyState,
              url: wsUrl,
              attempts: this.reconnectAttempts
            });
          } else {
            console.log('WebSocket initial connection attempt failed, will retry...');
          }
          this.isConnecting = false;
          this.notifyConnectionStatus(false);
          
          // Provide helpful information only after multiple attempts
          if (this.reconnectAttempts >= 2) {
            console.info('💡 WebSocket server may be unavailable. The app will continue to work without real-time updates.');
            console.info('💡 Users can still use the manual refresh button to get latest data.');
          }
        };

      } catch (error) {
        console.error('Error creating WebSocket connection:', error);
        this.isConnecting = false;
        this.notifyConnectionStatus(false);
      }
    }, connectDelay);
  }

  private notifyConnectionStatus(connected: boolean): void {
    this.connectionStatusCallbacks.forEach(callback => {
      try {
        callback(connected);
      } catch (error) {
        console.error('Error in connection status callback:', error);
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
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1); // Exponential backoff
    
    console.log(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
    
    setTimeout(() => {
      if (this.agentId) {
        this.connect(this.agentId);
      }
    }, delay);
  }

  private handleMessage(message: WebSocketMessage): void {
    const handlers = this.eventHandlers.get(message.event) || [];
    handlers.forEach(handler => {
      try {
        handler(message);
      } catch (error) {
        console.error('Error in WebSocket event handler:', error);
      }
    });
  }

  addEventListener(event: string, handler: WebSocketEventHandler): void {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, []);
    }
    this.eventHandlers.get(event)!.push(handler);
  }

  removeEventListener(event: string, handler: WebSocketEventHandler): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close(1000, 'Manual disconnect');
      this.ws = null;
    }
    this.agentId = null;
    this.reconnectAttempts = 0;
    this.isConnecting = false;
  }

  isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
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
export const agentWebSocketService = new AgentWebSocketService();
