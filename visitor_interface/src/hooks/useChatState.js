/**
 * Custom hook for managing chat widget state
 */

import { useState, useEffect, useRef } from 'preact/hooks';
import { WIDGET_STATES, CONNECTION, UI } from '../constants';
import { logger } from '../utils/logger';
import { handleError, shouldShowError } from '../utils/errorHandler';

/**
 * Hook for managing chat widget state
 * @param {object} options - Hook options
 * @returns {object} - Chat state management interface
 */
export function useChatState(options = {}) {
  const [isOpen, setIsOpen] = useState(false);
  const [widgetState, setWidgetState] = useState(WIDGET_STATES.CLOSED);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isFirstMessage, setIsFirstMessage] = useState(true);
  const errorTimeoutRef = useRef(null);

  /**
   * Toggle chat widget open/closed
   */
  const toggleChat = () => {
    const newIsOpen = !isOpen;
    setIsOpen(newIsOpen);
    setWidgetState(newIsOpen ? WIDGET_STATES.OPEN : WIDGET_STATES.CLOSED);
    
    logger.info(`Chat widget ${newIsOpen ? 'opened' : 'closed'}`);
    
    if (options.onToggle) {
      options.onToggle(newIsOpen);
    }
  };

  /**
   * Open chat widget
   */
  const openChat = () => {
    if (!isOpen) {
      setIsOpen(true);
      setWidgetState(WIDGET_STATES.OPEN);
      logger.info('Chat widget opened');
      
      if (options.onOpen) {
        options.onOpen();
      }
    }
  };

  /**
   * Close chat widget
   */
  const closeChat = () => {
    if (isOpen) {
      setIsOpen(false);
      setWidgetState(WIDGET_STATES.CLOSED);
      logger.info('Chat widget closed');
      
      if (options.onClose) {
        options.onClose();
      }
    }
  };

  /**
   * Set loading state
   * @param {boolean} loading - Loading state
   */
  const setLoadingState = (loading) => {
    setIsLoading(loading);
    if (loading) {
      setWidgetState(WIDGET_STATES.LOADING);
    } else {
      setWidgetState(isOpen ? WIDGET_STATES.OPEN : WIDGET_STATES.CLOSED);
    }
  };

  /**
   * Set error state
   * @param {Error|string|object} errorData - Error data
   * @param {string} context - Error context
   */
  const setErrorState = (errorData, context = 'ChatWidget') => {
    let processedError;
    
    if (typeof errorData === 'string') {
      processedError = { user: { message: errorData } };
    } else if (errorData && typeof errorData === 'object' && !errorData.user) {
      processedError = handleError(errorData, context);
    } else {
      processedError = errorData;
    }
    
    // Only show errors that should be visible to users
    if (shouldShowError(processedError)) {
      setError(processedError);
      
      // Auto-hide error after configured time
      if (errorTimeoutRef.current) {
        clearTimeout(errorTimeoutRef.current);
      }
      
      errorTimeoutRef.current = setTimeout(() => {
        setError(null);
      }, UI.ERROR_AUTO_HIDE_DELAY);
    }
    
    logger.error(`Error in ${context}:`, processedError);
  };

  /**
   * Clear error state
   */
  const clearError = () => {
    setError(null);
    if (errorTimeoutRef.current) {
      clearTimeout(errorTimeoutRef.current);
      errorTimeoutRef.current = null;
    }
  };

  /**
   * Mark first message as sent
   */
  const markFirstMessageSent = () => {
    if (isFirstMessage) {
      setIsFirstMessage(false);
      logger.debug('First message marked as sent');
    }
  };

  /**
   * Reset to initial state
   */
  const resetState = () => {
    setIsOpen(false);
    setWidgetState(WIDGET_STATES.CLOSED);
    setIsLoading(false);
    setError(null);
    setIsFirstMessage(true);
    clearError();
    logger.debug('Chat state reset to initial values');
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (errorTimeoutRef.current) {
        clearTimeout(errorTimeoutRef.current);
      }
    };
  }, []);

  return {
    // State
    isOpen,
    widgetState,
    isLoading,
    error,
    isFirstMessage,
    
    // Actions
    toggleChat,
    openChat,
    closeChat,
    setLoadingState,
    setErrorState,
    clearError,
    markFirstMessageSent,
    resetState,
    
    // Computed
    canSendMessage: !isLoading && !error,
    hasError: !!error,
  };
}
