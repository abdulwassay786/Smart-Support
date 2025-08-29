/**
 * Robust WebSocket service with better error handling and state management
 */

import { useRef, useCallback, useState, useEffect } from 'preact/hooks';
import { CONNECTION_STATES, CONNECTION, ERROR_TYPES } from '../constants';
import { wsLogger } from '../utils/logger';
import { handleError } from '../utils/errorHandler';
import { processMessage } from './messageProcessor';

class WebSocketService {
  constructor() {
    this.ws = null;
    this.url = null;
    this.state = CONNECTION_STATES.DISCONNECTED;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = CONNECTION.MAX_RETRY_ATTEMPTS;
    this.reconnectTimeout = null;
    this.pingInterval = null;
    this.lastPingTime = null;
    this.listeners = new Map();
    
    // Bind methods to maintain context
    this.connect = this.connect.bind(this);
    this.disconnect = this.disconnect.bind(this);
    this.send = this.send.bind(this);
    this.handleOpen = this.handleOpen.bind(this);
    this.handleMessage = this.handleMessage.bind(this);
    this.handleError = this.handleError.bind(this);
    this.handleClose = this.handleClose.bind(this);
  }

  /**
   * Add event listener
   * @param {string} event - Event name
   * @param {function} callback - Callback function
   * @returns {function} - Unsubscribe function
   */
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(callback);

    // Return unsubscribe function
    return () => {
      const eventListeners = this.listeners.get(event);
      if (eventListeners) {
        eventListeners.delete(callback);
      }
    };
  }

  /**
   * Emit event to all listeners
   * @param {string} event - Event name
   * @param {any} data - Event data
   */
  emit(event, data) {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          wsLogger.error(`Error in ${event} listener:`, error);
        }
      });
    }
  }

  /**
   * Connect to WebSocket
   * @param {string} url - WebSocket URL
   * @returns {Promise} - Connection promise
   */
  async connect(url) {
    if (this.state === CONNECTION_STATES.CONNECTED) {
      wsLogger.debug('Already connected to WebSocket');
      return Promise.resolve();
    }

    if (this.state === CONNECTION_STATES.CONNECTING) {
      wsLogger.debug('WebSocket connection already in progress');
      return this.getConnectionPromise();
    }

    this.url = url;
    this.setState(CONNECTION_STATES.CONNECTING);
    
    wsLogger.info(`Connecting to WebSocket: ${url}`);

    return new Promise((resolve, reject) => {
      this.connectionResolve = resolve;
      this.connectionReject = reject;

      try {
        this.ws = new WebSocket(url);
        this.setupEventHandlers();
        this.setupConnectionTimeout();
      } catch (error) {
        this.handleConnectionError(error);
        reject(error);
      }
    });
  }

  /**
   * Disconnect from WebSocket
   * @param {number} code - Close code
   * @param {string} reason - Close reason
   */
  disconnect(code = 1000, reason = 'Client disconnect') {
    wsLogger.info('Disconnecting WebSocket');
    
    this.clearTimeouts();
    this.setState(CONNECTION_STATES.DISCONNECTED);
    this.reconnectAttempts = 0;

    if (this.ws) {
      this.ws.close(code, reason);
      this.ws = null;
    }
  }

  /**
   * Send message through WebSocket
   * @param {any} data - Data to send
   * @returns {boolean} - Success status
   */
  send(data) {
    if (this.state !== CONNECTION_STATES.CONNECTED || !this.ws) {
      wsLogger.warn('Cannot send message - WebSocket not connected');
      return false;
    }

    try {
      const message = typeof data === 'string' ? data : JSON.stringify(data);
      this.ws.send(message);
      wsLogger.debug('Message sent:', data);
      return true;
    } catch (error) {
      wsLogger.error('Failed to send message:', error);
      this.emit('error', handleError(error, 'WebSocket.send'));
      return false;
    }
  }

  /**
   * Get current connection state
   * @returns {string} - Connection state
   */
  getState() {
    return this.state;
  }

  /**
   * Check if connected
   * @returns {boolean} - Connection status
   */
  isConnected() {
    return this.state === CONNECTION_STATES.CONNECTED;
  }

  /**
   * Setup WebSocket event handlers
   */
  setupEventHandlers() {
    if (!this.ws) return;

    this.ws.onopen = this.handleOpen;
    this.ws.onmessage = this.handleMessage;
    this.ws.onerror = this.handleError;
    this.ws.onclose = this.handleClose;
  }

  /**
   * Setup connection timeout
   */
  setupConnectionTimeout() {
    this.connectionTimeout = setTimeout(() => {
      if (this.state === CONNECTION_STATES.CONNECTING) {
        wsLogger.warn('WebSocket connection timeout');
        this.handleConnectionError(new Error('Connection timeout'));
      }
    }, CONNECTION.WEBSOCKET_TIMEOUT);
  }

  /**
   * Handle WebSocket open event
   */
  handleOpen() {
    wsLogger.info('WebSocket connected successfully');
    
    this.clearTimeouts();
    this.setState(CONNECTION_STATES.CONNECTED);
    this.reconnectAttempts = 0;
    
    this.setupPing();
    this.emit('open');
    
    if (this.connectionResolve) {
      this.connectionResolve();
      this.connectionResolve = null;
      this.connectionReject = null;
    }
  }

  /**
   * Handle WebSocket message event
   * @param {MessageEvent} event - Message event
   */
  handleMessage(event) {
    try {
      const data = JSON.parse(event.data);
      wsLogger.debug('Raw WebSocket message received:', data);

      // Process message through message processor
      const result = processMessage(data);
      
      if (result.success) {
        if (result.message) {
          this.emit('message', result.message);
        } else if (result.update) {
          this.emit('update', result.update);
        }
      } else {
        wsLogger.warn('Message processing failed:', result.error);
        this.emit('message_error', result);
      }

    } catch (error) {
      wsLogger.error('Failed to parse WebSocket message:', error);
      this.emit('message_error', {
        error: 'Failed to parse message',
        originalData: event.data,
      });
    }
  }

  /**
   * Handle WebSocket error event
   * @param {Event} event - Error event
   */
  handleError(event) {
    wsLogger.error('WebSocket error occurred:', event);
    
    const error = handleError(
      new Error('WebSocket connection error'),
      'WebSocket.error'
    );
    
    this.emit('error', error);
  }

  /**
   * Handle WebSocket close event
   * @param {CloseEvent} event - Close event
   */
  handleClose(event) {
    wsLogger.info(`WebSocket closed: code=${event.code}, reason=${event.reason}`);
    
    this.clearTimeouts();
    this.setState(CONNECTION_STATES.DISCONNECTED);
    
    this.emit('close', {
      code: event.code,
      reason: event.reason,
      wasClean: event.wasClean,
    });

    // Attempt reconnection for unexpected closes
    if (event.code !== 1000 && this.shouldReconnect(event.code)) {
      this.scheduleReconnect();
    } else {
      if (this.connectionReject) {
        this.connectionReject(new Error(`Connection closed: ${event.reason}`));
        this.connectionResolve = null;
        this.connectionReject = null;
      }
    }
  }

  /**
   * Handle connection errors
   * @param {Error} error - Connection error
   */
  handleConnectionError(error) {
    wsLogger.error('Connection error:', error);
    
    this.clearTimeouts();
    this.setState(CONNECTION_STATES.ERROR);
    
    const handledError = handleError(error, 'WebSocket.connect');
    this.emit('error', handledError);
    
    if (this.connectionReject) {
      this.connectionReject(handledError);
      this.connectionResolve = null;
      this.connectionReject = null;
    }
  }

  /**
   * Check if should attempt reconnection
   * @param {number} closeCode - WebSocket close code
   * @returns {boolean} - Whether to reconnect
   */
  shouldReconnect(closeCode) {
    // Don't reconnect for normal closure or policy violations
    const noReconnectCodes = [1000, 1001, 1002, 1003, 1007, 1008, 1009, 1010, 1011];
    return !noReconnectCodes.includes(closeCode) && 
           this.reconnectAttempts < this.maxReconnectAttempts;
  }

  /**
   * Schedule reconnection attempt
   */
  scheduleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      wsLogger.error('Max reconnection attempts reached');
      this.emit('max_reconnect_attempts');
      return;
    }

    this.reconnectAttempts++;
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts - 1), 30000);
    
    wsLogger.info(`Scheduling reconnection attempt ${this.reconnectAttempts} in ${delay}ms`);
    
    this.setState(CONNECTION_STATES.RECONNECTING);
    
    this.reconnectTimeout = setTimeout(() => {
      if (this.url) {
        this.connect(this.url).catch(error => {
          wsLogger.error('Reconnection failed:', error);
        });
      }
    }, delay);
  }

  /**
   * Setup ping mechanism for connection health
   */
  setupPing() {
    this.pingInterval = setInterval(() => {
      if (this.isConnected()) {
        this.lastPingTime = Date.now();
        this.send({ type: 'ping', timestamp: this.lastPingTime });
      }
    }, 30000); // Ping every 30 seconds
  }

  /**
   * Clear all timeouts and intervals
   */
  clearTimeouts() {
    if (this.connectionTimeout) {
      clearTimeout(this.connectionTimeout);
      this.connectionTimeout = null;
    }
    
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
    
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  /**
   * Set connection state and emit state change
   * @param {string} newState - New connection state
   */
  setState(newState) {
    if (this.state !== newState) {
      const oldState = this.state;
      this.state = newState;
      wsLogger.debug(`State changed: ${oldState} -> ${newState}`);
      this.emit('state_change', { oldState, newState });
    }
  }

  /**
   * Get connection promise for ongoing connection
   * @returns {Promise} - Connection promise
   */
  getConnectionPromise() {
    return new Promise((resolve, reject) => {
      if (this.state === CONNECTION_STATES.CONNECTED) {
        resolve();
        return;
      }
      
      const unsubscribe = this.on('open', () => {
        unsubscribe();
        resolve();
      });
      
      const unsubscribeError = this.on('error', (error) => {
        unsubscribe();
        unsubscribeError();
        reject(error);
      });
    });
  }
}

/**
 * Custom hook for WebSocket functionality
 * @param {object} options - Hook options
 * @returns {object} - WebSocket hook interface
 */
export function useWebSocket(options = {}) {
  const wsServiceRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionState, setConnectionState] = useState(CONNECTION_STATES.DISCONNECTED);
  const [error, setError] = useState(null);

  // Initialize WebSocket service
  if (!wsServiceRef.current) {
    wsServiceRef.current = new WebSocketService();
  }

  const wsService = wsServiceRef.current;

  // Setup event listeners
  useEffect(() => {
    const unsubscribes = [];

    // Connection state changes
    unsubscribes.push(wsService.on('state_change', ({ newState }) => {
      setConnectionState(newState);
      setIsConnected(newState === CONNECTION_STATES.CONNECTED);
    }));

    // Messages
    if (options.onMessage) {
      unsubscribes.push(wsService.on('message', options.onMessage));
    }

    // Errors
    const handleError = (error) => {
      setError(error);
      if (options.onError) {
        options.onError(error);
      }
    };
    unsubscribes.push(wsService.on('error', handleError));

    // Connection events
    if (options.onConnect) {
      unsubscribes.push(wsService.on('open', options.onConnect));
    }

    if (options.onDisconnect) {
      unsubscribes.push(wsService.on('close', options.onDisconnect));
    }

    // Updates
    if (options.onUpdate) {
      unsubscribes.push(wsService.on('update', options.onUpdate));
    }

    // Cleanup
    return () => {
      unsubscribes.forEach(unsubscribe => unsubscribe());
    };
  }, [options.onMessage, options.onError, options.onConnect, options.onDisconnect, options.onUpdate]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      wsService.disconnect();
    };
  }, []);

  const connectWebSocket = useCallback((url) => {
    setError(null);
    return wsService.connect(url);
  }, []);

  const disconnectWebSocket = useCallback((code, reason) => {
    wsService.disconnect(code, reason);
  }, []);

  const sendMessage = useCallback((data) => {
    return wsService.send(data);
  }, []);

  return {
    isConnected,
    connectionState,
    error,
    connectWebSocket,
    disconnectWebSocket,
    sendMessage,
    service: wsService,
  };
}

export default WebSocketService;
