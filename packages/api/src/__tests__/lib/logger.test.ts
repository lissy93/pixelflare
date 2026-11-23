/**
 * Tests for logger functionality
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ERROR_CAUSE_MAX_DEPTH } from '@pixflare/config';
import { createLogger, Logger, serializeError } from '@/lib/logger';

describe('Logger', () => {
  let logger: Logger;
  let consoleInfoSpy: any;
  let consoleDebugSpy: any;
  let consoleErrorSpy: any;
  let consoleWarnSpy: any;

  beforeEach(() => {
    consoleInfoSpy = vi.spyOn(console, 'info').mockImplementation(() => {});
    consoleDebugSpy = vi.spyOn(console, 'debug').mockImplementation(() => {});
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    logger = createLogger();
  });

  afterEach(() => {
    consoleInfoSpy.mockRestore();
    consoleDebugSpy.mockRestore();
    consoleErrorSpy.mockRestore();
    consoleWarnSpy.mockRestore();
  });

  describe('info', () => {
    it('should log info messages', () => {
      logger.info('Test message');
      expect(consoleInfoSpy).toHaveBeenCalled();
    });

    it('should log info messages with context', () => {
      logger.info('Test message', { user: 'test' });
      expect(consoleInfoSpy).toHaveBeenCalled();
    });
  });

  describe('warn', () => {
    it('should log warning messages', () => {
      logger.warn('Warning message');
      expect(consoleWarnSpy).toHaveBeenCalled();
    });

    it('should log warning messages with context', () => {
      logger.warn('Warning message', { user: 'test' });
      expect(consoleWarnSpy).toHaveBeenCalled();
    });
  });

  describe('error', () => {
    it('should log error messages', () => {
      const error = new Error('Test error');
      logger.error('Error occurred', error);
      expect(consoleErrorSpy).toHaveBeenCalled();
    });

    it('should log error messages with context', () => {
      const error = new Error('Test error');
      logger.error('Error occurred', error, { operation: 'test' });
      expect(consoleErrorSpy).toHaveBeenCalled();
    });

    it('should handle errors without Error object', () => {
      logger.error('Error occurred', undefined, { operation: 'test' });
      expect(consoleErrorSpy).toHaveBeenCalled();
    });
  });

  describe('debug', () => {
    it('should log debug messages', () => {
      logger.debug('Debug message');
      expect(consoleDebugSpy).toHaveBeenCalled();
    });

    it('should log debug messages with context', () => {
      logger.debug('Debug message', { detail: 'test' });
      expect(consoleDebugSpy).toHaveBeenCalled();
    });
  });

  describe('createLogger with context', () => {
    it('should create logger with default context', () => {
      const contextLogger = createLogger({ requestId: 'test-123' });
      contextLogger.info('Test message');
      expect(consoleInfoSpy).toHaveBeenCalled();
    });

    it('should merge context with log-specific context', () => {
      const contextLogger = createLogger({ requestId: 'test-123' });
      contextLogger.info('Test message', { additional: 'data' });
      expect(consoleInfoSpy).toHaveBeenCalled();
    });
  });

  describe('error formatting', () => {
    it('should format error with stack trace', () => {
      const error = new Error('Test error');
      error.stack = 'Error: Test error\n    at test.js:1:1';
      logger.error('Error occurred', error);
      expect(consoleErrorSpy).toHaveBeenCalled();
    });

    it('should handle error without stack trace', () => {
      const error = new Error('Test error');
      delete (error as any).stack;
      logger.error('Error occurred', error);
      expect(consoleErrorSpy).toHaveBeenCalled();
    });
  });

  describe('production mode', () => {
    it('should use JSON output in production', () => {
      const prodLogger = createLogger({ env: 'production' }, 'production');
      prodLogger.info('Test message');
      expect(consoleInfoSpy).toHaveBeenCalled();
    });

    it('should log errors with full details in production', () => {
      const prodLogger = createLogger({ env: 'production' }, 'production');
      const error = new Error('Test error');
      prodLogger.error('Error occurred', error);
      expect(consoleErrorSpy).toHaveBeenCalled();
    });

    it('should include the cause of a wrapped error', () => {
      const prodLogger = createLogger({}, 'production');
      const d1Error = new Error('D1_ERROR: D1 DB is overloaded');
      prodLogger.error('Query failed', new Error('Failed query: select 1', { cause: d1Error }));

      const logged = JSON.parse(consoleErrorSpy.mock.calls[0][0]);
      expect(logged.error.message).toBe('Failed query: select 1');
      expect(logged.error.cause.message).toBe('D1_ERROR: D1 DB is overloaded');
    });

    it('should log errors passed in context, rather than an empty object', () => {
      const prodLogger = createLogger({}, 'production');
      prodLogger.warn('Side job failed', { error: new Error('Network connection lost') });

      const logged = JSON.parse(consoleWarnSpy.mock.calls[0][0]);
      expect(logged.error).toMatchObject({ name: 'Error', message: 'Network connection lost' });
    });
  });
});

describe('serializeError', () => {
  it('should follow the cause chain', () => {
    const error = new Error('outer', { cause: new Error('middle', { cause: 'inner' }) });

    expect(serializeError(error)).toMatchObject({
      message: 'outer',
      cause: { message: 'middle', cause: { name: 'Error', message: 'inner' } },
    });
  });

  it('should stop following causes after a few levels', () => {
    const looped = new Error('looped');
    looped.cause = looped;

    let depth = 0;
    for (let level = serializeError(looped); level.cause; level = level.cause) depth++;

    expect(depth).toBe(ERROR_CAUSE_MAX_DEPTH);
  });
});
