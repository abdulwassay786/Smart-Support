/**
 * Centralized error handling with user-friendly error messages
 */

import { ERROR_TYPES, STATUS_CODES } from '../constants';
import { logger } from './logger';

class ErrorHandler {
  constructor() {
    this.errorMessages = {
      [ERROR_TYPES.NETWORK]: {
        title: 'Connection Problem',
        message: 'Unable to connect to the server. Please check your internet connection.',
        action: 'Try again',
      },
      [ERROR_TYPES.WEBSOCKET]: {
        title: 'Real-time Connection Issue',
        message: 'Live chat features may not work properly. Messages will still be delivered.',
        action: 'Continue',
      },
      [ERROR_TYPES.API]: {
        title: 'Service Error',
        message: 'Something went wrong with our chat service. Please try again.',
        action: 'Retry',
      },
      [ERROR_TYPES.VALIDATION]: {
        title: 'Invalid Input',
        message: 'Please check your input and try again.',
        action: 'Fix',
      },
      [ERROR_TYPES.PERMISSION]: {
        title: 'Access Denied',
        message: 'You don\'t have permission to perform this action.',
        action: 'Contact Support',
      },
    };
  }

  /**
   * Handle different types of errors
   * @param {Error|string} error - Error object or message
   * @param {string} context - Context where error occurred
   * @returns {object} - Formatted error object
   */
  handle(error, context = 'Unknown') {
    const errorInfo = this.parseError(error);
    
    // Log the error
    logger.error(`Error in ${context}:`, errorInfo);

    return {
      id: this.generateErrorId(),
      type: errorInfo.type,
      context,
      timestamp: new Date().toISOString(),
      original: error,
      user: this.getUserFriendlyError(errorInfo),
      technical: errorInfo,
    };
  }

  /**
   * Parse error to determine type and details
   * @param {Error|string} error - Error to parse
   * @returns {object} - Parsed error information
   */
  parseError(error) {
    if (typeof error === 'string') {
      return {
        type: ERROR_TYPES.API,
        message: error,
        code: null,
        details: null,
      };
    }

    if (error instanceof TypeError && error.message.includes('fetch')) {
      return {
        type: ERROR_TYPES.NETWORK,
        message: 'Network request failed',
        code: null,
        details: error.message,
      };
    }

    if (error.name === 'WebSocketError' || error.message?.includes('WebSocket')) {
      return {
        type: ERROR_TYPES.WEBSOCKET,
        message: 'WebSocket connection failed',
        code: error.code || null,
        details: error.message,
      };
    }

    if (error.status || error.response?.status) {
      const status = error.status || error.response.status;
      return {
        type: this.getErrorTypeFromStatus(status),
        message: error.message || `HTTP ${status} error`,
        code: status,
        details: error.response?.data || null,
      };
    }

    return {
      type: ERROR_TYPES.API,
      message: error.message || 'Unknown error occurred',
      code: null,
      details: error.stack || null,
    };
  }

  /**
   * Get error type from HTTP status code
   * @param {number} status - HTTP status code
   * @returns {string} - Error type
   */
  getErrorTypeFromStatus(status) {
    if (status >= 400 && status < 500) {
      if (status === STATUS_CODES.UNAUTHORIZED || status === STATUS_CODES.FORBIDDEN) {
        return ERROR_TYPES.PERMISSION;
      }
      if (status === STATUS_CODES.BAD_REQUEST) {
        return ERROR_TYPES.VALIDATION;
      }
      return ERROR_TYPES.API;
    }

    if (status >= 500) {
      return ERROR_TYPES.API;
    }

    return ERROR_TYPES.NETWORK;
  }

  /**
   * Get user-friendly error message
   * @param {object} errorInfo - Parsed error information
   * @returns {object} - User-friendly error object
   */
  getUserFriendlyError(errorInfo) {
    const defaultError = this.errorMessages[errorInfo.type] || {
      title: 'Something went wrong',
      message: 'An unexpected error occurred. Please try again.',
      action: 'Retry',
    };

    return {
      ...defaultError,
      technical: errorInfo.details ? `Details: ${errorInfo.details}` : null,
    };
  }

  /**
   * Generate unique error ID for tracking
   * @returns {string} - Unique error ID
   */
  generateErrorId() {
    return `err_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Check if error should be shown to user
   * @param {object} error - Error object
   * @returns {boolean} - Whether to show to user
   */
  shouldShowToUser(error) {
    // Don't show WebSocket errors to users as they're handled gracefully
    if (error.type === ERROR_TYPES.WEBSOCKET) {
      return false;
    }

    return true;
  }

  /**
   * Get retry strategy for error type
   * @param {string} errorType - Error type
   * @returns {object|null} - Retry strategy or null if no retry
   */
  getRetryStrategy(errorType) {
    const strategies = {
      [ERROR_TYPES.NETWORK]: {
        maxRetries: 3,
        delay: 1000,
        backoff: 'exponential',
      },
      [ERROR_TYPES.API]: {
        maxRetries: 2,
        delay: 500,
        backoff: 'linear',
      },
      [ERROR_TYPES.WEBSOCKET]: {
        maxRetries: 5,
        delay: 3000,
        backoff: 'exponential',
      },
    };

    return strategies[errorType] || null;
  }

  /**
   * Format error for display
   * @param {object} error - Error object
   * @returns {string} - Formatted error message
   */
  formatForDisplay(error) {
    if (!error.user) return 'An error occurred';
    
    return `${error.user.title}: ${error.user.message}`;
  }

  /**
   * Report error to monitoring service (placeholder)
   * @param {object} error - Error object
   */
  report(error) {
    // In a real application, this would send to error tracking service
    logger.error('Error reported:', error);
  }
}

// Create singleton instance
export const errorHandler = new ErrorHandler();

// Convenience functions
export const handleError = (error, context) => errorHandler.handle(error, context);
export const shouldShowError = (error) => errorHandler.shouldShowToUser(error);
export const getRetryStrategy = (errorType) => errorHandler.getRetryStrategy(errorType);
export const formatError = (error) => errorHandler.formatForDisplay(error);
export const reportError = (error) => errorHandler.report(error);

export default ErrorHandler;
