/**
 * Centralized logging utility with different levels and better debugging
 */

import { LOG_LEVELS } from '../constants';

class Logger {
  constructor(context = 'ChatApp') {
    this.context = context;
    this.isEnabled = true;
    this.level = LOG_LEVELS.DEBUG; // Default to debug in development
  }

  /**
   * Set the logging level
   * @param {string} level - The logging level
   */
  setLevel(level) {
    this.level = level;
  }

  /**
   * Enable or disable logging
   * @param {boolean} enabled - Whether logging is enabled
   */
  setEnabled(enabled) {
    this.isEnabled = enabled;
  }

  /**
   * Check if a log level should be output
   * @param {string} level - The log level to check
   * @returns {boolean} - Whether this level should be logged
   */
  shouldLog(level) {
    if (!this.isEnabled) return false;

    const levels = {
      [LOG_LEVELS.ERROR]: 0,
      [LOG_LEVELS.WARN]: 1,
      [LOG_LEVELS.INFO]: 2,
      [LOG_LEVELS.DEBUG]: 3,
      [LOG_LEVELS.TRACE]: 4,
    };

    return levels[level] <= levels[this.level];
  }

  /**
   * Format log message with context and timestamp
   * @param {string} level - Log level
   * @param {string} message - Log message
   * @param {...any} args - Additional arguments
   */
  formatMessage(level, message, ...args) {
    const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
    const emoji = this.getEmoji(level);
    return [`${emoji} [${timestamp}] [${this.context}] ${message}`, ...args];
  }

  /**
   * Get emoji for log level
   * @param {string} level - Log level
   * @returns {string} - Emoji
   */
  getEmoji(level) {
    const emojis = {
      [LOG_LEVELS.ERROR]: '❌',
      [LOG_LEVELS.WARN]: '⚠️',
      [LOG_LEVELS.INFO]: 'ℹ️',
      [LOG_LEVELS.DEBUG]: '🔧',
      [LOG_LEVELS.TRACE]: '🔍',
    };
    return emojis[level] || '📝';
  }

  /**
   * Error level logging
   * @param {string} message - Log message
   * @param {...any} args - Additional arguments
   */
  error(message, ...args) {
    if (this.shouldLog(LOG_LEVELS.ERROR)) {
      console.error(...this.formatMessage(LOG_LEVELS.ERROR, message, ...args));
    }
  }

  /**
   * Warning level logging
   * @param {string} message - Log message
   * @param {...any} args - Additional arguments
   */
  warn(message, ...args) {
    if (this.shouldLog(LOG_LEVELS.WARN)) {
      console.warn(...this.formatMessage(LOG_LEVELS.WARN, message, ...args));
    }
  }

  /**
   * Info level logging
   * @param {string} message - Log message
   * @param {...any} args - Additional arguments
   */
  info(message, ...args) {
    if (this.shouldLog(LOG_LEVELS.INFO)) {
      console.info(...this.formatMessage(LOG_LEVELS.INFO, message, ...args));
    }
  }

  /**
   * Debug level logging
   * @param {string} message - Log message
   * @param {...any} args - Additional arguments
   */
  debug(message, ...args) {
    if (this.shouldLog(LOG_LEVELS.DEBUG)) {
      console.log(...this.formatMessage(LOG_LEVELS.DEBUG, message, ...args));
    }
  }

  /**
   * Trace level logging
   * @param {string} message - Log message
   * @param {...any} args - Additional arguments
   */
  trace(message, ...args) {
    if (this.shouldLog(LOG_LEVELS.TRACE)) {
      console.trace(...this.formatMessage(LOG_LEVELS.TRACE, message, ...args));
    }
  }

  /**
   * WebSocket specific logging
   * @param {string} event - WebSocket event
   * @param {any} data - Event data
   */
  websocket(event, data) {
    this.debug(`WebSocket ${event}:`, data);
  }

  /**
   * API call logging
   * @param {string} method - HTTP method
   * @param {string} url - API URL
   * @param {any} data - Request/response data
   */
  api(method, url, data) {
    this.debug(`API ${method} ${url}:`, data);
  }

  /**
   * Message processing logging
   * @param {string} type - Message type
   * @param {any} message - Message data
   */
  message(type, message) {
    this.debug(`Processing ${type} message:`, message);
  }

  /**
   * Connection state logging
   * @param {string} state - Connection state
   * @param {string} details - Additional details
   */
  connection(state, details) {
    this.info(`Connection state: ${state}`, details);
  }

  /**
   * Performance timing
   * @param {string} operation - Operation name
   * @param {number} duration - Duration in milliseconds
   */
  performance(operation, duration) {
    this.debug(`Performance: ${operation} took ${duration}ms`);
  }

  /**
   * Create a child logger with additional context
   * @param {string} childContext - Additional context
   * @returns {Logger} - Child logger instance
   */
  child(childContext) {
    const childLogger = new Logger(`${this.context}:${childContext}`);
    childLogger.setLevel(this.level);
    childLogger.setEnabled(this.isEnabled);
    return childLogger;
  }
}

// Create default logger instances
export const logger = new Logger('ChatWidget');
export const wsLogger = logger.child('WebSocket');
export const apiLogger = logger.child('API');
export const messageLogger = logger.child('Message');

// Configure based on environment
if (process.env.NODE_ENV === 'production') {
  logger.setLevel(LOG_LEVELS.WARN);
} else {
  logger.setLevel(LOG_LEVELS.DEBUG);
}

export default Logger;
