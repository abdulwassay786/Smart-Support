import { useRef, useCallback, useState, useEffect } from 'preact/hooks';

export const useWebSocket = ({ onMessage, onError, onConnect, onDisconnect }) => {
  const wsRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionAttempts, setConnectionAttempts] = useState(0);
  const maxReconnectAttempts = 5;
  const reconnectTimeoutRef = useRef(null);

  const connectWebSocket = useCallback((wsUrl) => {
    // Close existing connection
    if (wsRef.current) {
      wsRef.current.close();
    }

    console.log('Attempting WebSocket connection:', wsUrl);
    
    try {
      wsRef.current = new WebSocket(wsUrl);
    } catch (error) {
      console.error('Failed to create WebSocket:', error);
      setIsConnected(false);
      onError?.(error);
      return;
    }

    // Set a timeout for connection attempt
    const connectionTimeout = setTimeout(() => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.CONNECTING) {
        console.warn('WebSocket connection timeout');
        wsRef.current.close();
        setIsConnected(false);
        onError?.(new Error('Connection timeout'));
      }
    }, 10000); // 10 second timeout

    wsRef.current.onopen = () => {
      console.log('✅ WebSocket connected successfully');
      clearTimeout(connectionTimeout);
      setIsConnected(true);
      setConnectionAttempts(0);
      onConnect?.();
    };

    wsRef.current.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log('📨 WebSocket message received:', data);
        onMessage?.(data);
      } catch (error) {
        console.error('❌ Error parsing WebSocket message:', error, event.data);
      }
    };

    wsRef.current.onerror = (error) => {
      console.warn('⚠️ WebSocket connection failed:', wsUrl);
      console.log('This is normal if the backend WebSocket server is not running');
      clearTimeout(connectionTimeout);
      setIsConnected(false);
      onError?.(error);
    };

    wsRef.current.onclose = (event) => {
      clearTimeout(connectionTimeout);
      console.log('🔌 WebSocket disconnected:', event.code, event.reason);
      setIsConnected(false);
      onDisconnect?.(event);

      // Only auto-reconnect for unexpected closures (not manual close or server unavailable)
      if (event.code !== 1000 && event.code !== 1006 && connectionAttempts < maxReconnectAttempts) {
        const timeout = Math.pow(2, connectionAttempts) * 1000; // Exponential backoff
        console.log(`🔄 Attempting to reconnect in ${timeout}ms... (attempt ${connectionAttempts + 1}/${maxReconnectAttempts})`);
        
        reconnectTimeoutRef.current = setTimeout(() => {
          setConnectionAttempts(prev => prev + 1);
          connectWebSocket(wsUrl);
        }, timeout);
      } else if (event.code === 1006) {
        console.log('💡 WebSocket server appears to be unavailable. This is normal during development.');
      }
    };
  }, [onMessage, onError, onConnect, onDisconnect, connectionAttempts]);

  const disconnectWebSocket = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    
    if (wsRef.current && wsRef.current.readyState !== WebSocket.CLOSED) {
      wsRef.current.close(1000, 'Component unmounting');
    }
    
    setIsConnected(false);
    setConnectionAttempts(0);
  }, []);

  const sendMessage = useCallback((message) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      const messageStr = typeof message === 'string' ? message : JSON.stringify(message);
      wsRef.current.send(messageStr);
      return true;
    } else {
      console.warn('WebSocket is not connected');
      return false;
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnectWebSocket();
    };
  }, [disconnectWebSocket]);

  return {
    connectWebSocket,
    disconnectWebSocket,
    sendMessage,
    isConnected,
    connectionAttempts
  };
};
