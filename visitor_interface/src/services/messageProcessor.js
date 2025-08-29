/**
 * Unified message processing service for consistent data handling
 */

import { WS_MESSAGE_FORMATS, MESSAGE_TYPES } from '../constants';
import { messageLogger } from '../utils/logger';
import { handleError } from '../utils/errorHandler';

class MessageProcessor {
  constructor() {
    this.handlers = new Map();
    this.validators = new Map();
    this.transformers = new Map();
    
    this.setupDefaultHandlers();
    this.setupDefaultValidators();
    this.setupDefaultTransformers();
  }

  /**
   * Setup default message handlers
   */
  setupDefaultHandlers() {
    // Handle typed messages: {type: 'message', message: {...}}
    this.handlers.set(WS_MESSAGE_FORMATS.TYPED_MESSAGE, (data) => {
      if (data.message && typeof data.message === 'object') {
        return {
          success: true,
          message: this.normalizeMessage(data.message),
          format: WS_MESSAGE_FORMATS.TYPED_MESSAGE,
        };
      }
      return { success: false, error: 'Invalid typed message format' };
    });

    // Handle agent messages: {type: 'agent_message', data: {...}}
    this.handlers.set(WS_MESSAGE_FORMATS.AGENT_MESSAGE, (data) => {
      if (data.data && typeof data.data === 'object') {
        return {
          success: true,
          message: this.normalizeMessage(data.data),
          format: WS_MESSAGE_FORMATS.AGENT_MESSAGE,
        };
      }
      return { success: false, error: 'Invalid agent message format' };
    });

    // Handle direct messages: {id, text, sender_type, ...}
    this.handlers.set(WS_MESSAGE_FORMATS.DIRECT_MESSAGE, (data) => {
      if (data.id && data.text && data.sender_type) {
        return {
          success: true,
          message: this.normalizeMessage(data),
          format: WS_MESSAGE_FORMATS.DIRECT_MESSAGE,
        };
      }
      return { success: false, error: 'Invalid direct message format' };
    });

    // Handle conversation updates
    this.handlers.set(WS_MESSAGE_FORMATS.CONVERSATION_UPDATE, (data) => {
      return {
        success: true,
        update: data,
        format: WS_MESSAGE_FORMATS.CONVERSATION_UPDATE,
      };
    });
  }

  /**
   * Setup default message validators
   */
  setupDefaultValidators() {
    this.validators.set('required_fields', (message) => {
      const required = ['id', 'text', 'sender_type', 'created_at'];
      const missing = required.filter(field => !message[field]);
      
      if (missing.length > 0) {
        return {
          valid: false,
          errors: [`Missing required fields: ${missing.join(', ')}`],
        };
      }
      
      return { valid: true };
    });

    this.validators.set('sender_type', (message) => {
      const validTypes = Object.values(MESSAGE_TYPES);
      if (!validTypes.includes(message.sender_type)) {
        return {
          valid: false,
          errors: [`Invalid sender_type: ${message.sender_type}`],
        };
      }
      return { valid: true };
    });

    this.validators.set('message_length', (message) => {
      if (message.text && message.text.length > 10000) {
        return {
          valid: false,
          errors: ['Message text too long (max 10000 characters)'],
        };
      }
      return { valid: true };
    });
  }

  /**
   * Setup default message transformers
   */
  setupDefaultTransformers() {
    this.transformers.set('normalize_timestamps', (message) => {
      if (message.created_at && typeof message.created_at === 'string') {
        try {
          message.timestamp = new Date(message.created_at).toISOString();
        } catch (error) {
          messageLogger.warn('Invalid timestamp format:', message.created_at);
        }
      }
      return message;
    });

    this.transformers.set('sanitize_text', (message) => {
      if (message.text && typeof message.text === 'string') {
        // Basic XSS protection
        message.text = message.text
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
          .replace(/javascript:/gi, '')
          .trim();
      }
      return message;
    });

    this.transformers.set('add_metadata', (message) => {
      return {
        ...message,
        processed_at: new Date().toISOString(),
        processor_version: '1.0.0',
      };
    });
  }

  /**
   * Process incoming WebSocket message
   * @param {any} data - Raw message data
   * @returns {object} - Processed message result
   */
  processIncoming(data) {
    try {
      messageLogger.debug('Processing incoming message:', data);

      // Determine message format
      const format = this.detectMessageFormat(data);
      if (!format) {
        return {
          success: false,
          error: 'Unknown message format',
          originalData: data,
        };
      }

      // Get appropriate handler
      const handler = this.handlers.get(format);
      if (!handler) {
        return {
          success: false,
          error: `No handler for format: ${format}`,
          originalData: data,
        };
      }

      // Process with handler
      const result = handler(data);
      if (!result.success) {
        messageLogger.warn('Handler failed:', result.error);
        return result;
      }

      // Validate if it's a message (not an update)
      if (result.message) {
        const validation = this.validateMessage(result.message);
        if (!validation.valid) {
          messageLogger.warn('Message validation failed:', validation.errors);
          return {
            success: false,
            error: 'Message validation failed',
            details: validation.errors,
            originalData: data,
          };
        }

        // Transform message
        result.message = this.transformMessage(result.message);
      }

      messageLogger.debug('Message processed successfully:', result);
      return result;

    } catch (error) {
      const handledError = handleError(error, 'MessageProcessor.processIncoming');
      return {
        success: false,
        error: 'Message processing failed',
        details: handledError,
        originalData: data,
      };
    }
  }

  /**
   * Detect message format from raw data
   * @param {any} data - Raw message data
   * @returns {string|null} - Detected format or null
   */
  detectMessageFormat(data) {
    if (!data || typeof data !== 'object') {
      return null;
    }

    // Check for conversation update
    if (data.update_type) {
      return WS_MESSAGE_FORMATS.CONVERSATION_UPDATE;
    }

    // Check for typed message format
    if (data.type === 'message' && data.message) {
      return WS_MESSAGE_FORMATS.TYPED_MESSAGE;
    }

    // Check for agent message format
    if (data.type === 'agent_message' && data.data) {
      return WS_MESSAGE_FORMATS.AGENT_MESSAGE;
    }

    // Check for direct message format
    if (data.id && data.text && data.sender_type) {
      return WS_MESSAGE_FORMATS.DIRECT_MESSAGE;
    }

    return null;
  }

  /**
   * Normalize message to standard format
   * @param {object} message - Raw message object
   * @returns {object} - Normalized message
   */
  normalizeMessage(message) {
    return {
      id: message.id,
      text: message.text || message.content || '',
      sender_type: message.sender_type || MESSAGE_TYPES.AGENT,
      sender_name: message.sender_name || message.author || null,
      created_at: message.created_at || message.timestamp || new Date().toISOString(),
      updated_at: message.updated_at || null,
      metadata: message.metadata || {},
      attachments: message.attachments || [],
      reply_to: message.reply_to || null,
      conversation_id: message.conversation_id || null,
    };
  }

  /**
   * Validate message against all validators
   * @param {object} message - Message to validate
   * @returns {object} - Validation result
   */
  validateMessage(message) {
    const errors = [];

    for (const [name, validator] of this.validators) {
      try {
        const result = validator(message);
        if (!result.valid) {
          errors.push(...(result.errors || [`Validation failed: ${name}`]));
        }
      } catch (error) {
        errors.push(`Validator ${name} threw error: ${error.message}`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Transform message using all transformers
   * @param {object} message - Message to transform
   * @returns {object} - Transformed message
   */
  transformMessage(message) {
    let transformed = { ...message };

    for (const [name, transformer] of this.transformers) {
      try {
        transformed = transformer(transformed) || transformed;
      } catch (error) {
        messageLogger.warn(`Transformer ${name} failed:`, error);
      }
    }

    return transformed;
  }

  /**
   * Add custom message handler
   * @param {string} format - Message format identifier
   * @param {function} handler - Handler function
   */
  addHandler(format, handler) {
    this.handlers.set(format, handler);
  }

  /**
   * Add custom message validator
   * @param {string} name - Validator name
   * @param {function} validator - Validator function
   */
  addValidator(name, validator) {
    this.validators.set(name, validator);
  }

  /**
   * Add custom message transformer
   * @param {string} name - Transformer name
   * @param {function} transformer - Transformer function
   */
  addTransformer(name, transformer) {
    this.transformers.set(name, transformer);
  }

  /**
   * Remove handler, validator, or transformer
   * @param {string} type - Type: 'handler', 'validator', or 'transformer'
   * @param {string} name - Name to remove
   */
  remove(type, name) {
    const map = {
      handler: this.handlers,
      validator: this.validators,
      transformer: this.transformers,
    }[type];

    if (map) {
      map.delete(name);
    }
  }
}

// Create singleton instance
export const messageProcessor = new MessageProcessor();

// Convenience functions
export const processMessage = (data) => messageProcessor.processIncoming(data);
export const addMessageHandler = (format, handler) => messageProcessor.addHandler(format, handler);
export const addMessageValidator = (name, validator) => messageProcessor.addValidator(name, validator);
export const addMessageTransformer = (name, transformer) => messageProcessor.addTransformer(name, transformer);

export default MessageProcessor;
