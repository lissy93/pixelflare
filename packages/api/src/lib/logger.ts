/**
 * Pixelflare CDN - Structured Logging
 *
 * Production-ready structured logging for Cloudflare Workers
 * Outputs JSON logs that can be parsed by log aggregators
 */

import { SLOW_REQUEST_THRESHOLD_MS, LOG_REQUEST_ID_LENGTH } from '@pixflare/config';

// Global environment storage (set by worker initialization)
let globalEnvironment: string | undefined;

export function setGlobalEnvironment(env: string) {
  globalEnvironment = env;
}

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogContext {
  requestId?: string;
  userId?: string;
  path?: string;
  method?: string;
  statusCode?: number;
  duration?: number;
  [key: string]: unknown;
}

interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: string;
  context?: LogContext;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
}

/**
 * Logger class for structured logging
 */
export class Logger {
  private context: LogContext;
  private environment?: string;

  constructor(context: LogContext = {}, environment?: string) {
    this.context = context;
    this.environment = environment;
  }

  /**
   * Create a child logger with additional context
   */
  child(additionalContext: LogContext): Logger {
    return new Logger({ ...this.context, ...additionalContext }, this.environment);
  }

  /**
   * Log a debug message
   */
  debug(message: string, meta?: LogContext): void {
    this.log('debug', message, meta);
  }

  /**
   * Log an info message
   */
  info(message: string, meta?: LogContext): void {
    this.log('info', message, meta);
  }

  /**
   * Log a warning message
   */
  warn(message: string, meta?: LogContext): void {
    this.log('warn', message, meta);
  }

  /**
   * Log an error message
   */
  error(message: string, error?: Error | unknown, meta?: LogContext): void {
    const errorInfo =
      error instanceof Error
        ? {
            name: error.name,
            message: error.message,
            stack: error.stack,
          }
        : error
          ? { name: 'Error', message: String(error) }
          : undefined;

    this.log('error', message, meta, errorInfo);
  }

  /**
   * Internal log method
   */
  private log(
    level: LogLevel,
    message: string,
    meta?: LogContext,
    error?: LogEntry['error']
  ): void {
    // Determine environment (prefer instance environment, fall back to global)
    const environment = this.environment || globalEnvironment;
    const isProd = environment && environment !== 'development';

    // Skip debug logs in production to reduce log volume and costs
    if (isProd && level === 'debug') {
      return;
    }

    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date().toISOString(),
      context: { ...this.context, ...meta },
    };

    if (error) {
      entry.error = error;
    }

    // Use JSON format in production (wrangler dev always sets ENVIRONMENT to "development")
    // Environment is passed from middleware which has access to c.env
    if (isProd) {
      this.formatJsonLog(entry);
    } else {
      this.formatDevLog(entry);
    }
  }

  /**
   * Format log entry as JSON for production (structured logging)
   */
  private formatJsonLog(entry: LogEntry): void {
    // Flatten context for easier parsing
    const logData = {
      level: entry.level,
      message: entry.message,
      timestamp: entry.timestamp,
      // Flatten context fields to top level for easier querying
      ...(entry.context || {}),
      // Include error details if present
      ...(entry.error && {
        error: {
          name: entry.error.name,
          message: entry.error.message,
          stack: entry.error.stack,
        },
      }),
    };

    this.writeToConsole(entry.level, JSON.stringify(logData));
  }

  /**
   * Write to appropriate console method based on log level
   */
  private writeToConsole(level: LogLevel, output: string): void {
    // Call console methods directly (not pre-bound) to allow test spying
    switch (level) {
      case 'debug':
        // eslint-disable-next-line no-console
        console.debug(output);
        break;
      case 'info':
        console.info(output);
        break;
      case 'warn':
        console.warn(output);
        break;
      case 'error':
        console.error(output);
        break;
    }
  }

  /**
   * Format log entry for development with colors and concise output
   */
  private formatDevLog(entry: LogEntry): void {
    // ANSI color codes
    const colors = {
      reset: '\x1b[0m',
      gray: '\x1b[90m',
      blue: '\x1b[34m',
      green: '\x1b[32m',
      yellow: '\x1b[33m',
      red: '\x1b[31m',
      cyan: '\x1b[36m',
      magenta: '\x1b[35m',
    };

    const levelColors = {
      debug: colors.gray,
      info: colors.blue,
      warn: colors.yellow,
      error: colors.red,
    };

    const time = new Date(entry.timestamp).toLocaleTimeString('en-US', { hour12: false });
    const levelColor = levelColors[entry.level];
    const levelStr = entry.level.toUpperCase().padEnd(5);

    // Build context string (compact key-value pairs)
    const contextParts: string[] = [];
    if (entry.context) {
      const ctx = entry.context;
      if (ctx.requestId) contextParts.push(`req=${ctx.requestId.slice(0, LOG_REQUEST_ID_LENGTH)}`);
      if (ctx.method) contextParts.push(`${ctx.method}`);
      if (ctx.path) contextParts.push(`${ctx.path}`);
      if (ctx.operation) contextParts.push(`op=${ctx.operation}`);
      if (ctx.owner) contextParts.push(`owner=${ctx.owner}`);
      if (ctx.statusCode) contextParts.push(`status=${ctx.statusCode}`);
      if (ctx.duration) contextParts.push(`${ctx.duration}ms`);
    }
    const contextStr =
      contextParts.length > 0 ? ` ${colors.gray}[${contextParts.join(' ')}]${colors.reset}` : '';

    // Build main log line
    const mainLine = `${colors.gray}${time}${colors.reset} ${levelColor}${levelStr}${colors.reset} ${entry.message}${contextStr}`;

    // For errors, show full details with stack trace
    if (entry.level === 'error' && entry.error) {
      this.writeToConsole('error', mainLine);
      console.error(`${colors.red}  ↳ ${entry.error.name}: ${entry.error.message}${colors.reset}`);
      if (entry.error.stack) {
        const stackLines = entry.error.stack.split('\n').slice(1, 4); // First 3 lines
        stackLines.forEach((line) => {
          console.error(`${colors.gray}    ${line.trim()}${colors.reset}`);
        });
      }
    } else {
      // Concise one-line output for non-errors
      this.writeToConsole(entry.level, mainLine);
    }
  }
}

/**
 * Create a logger instance
 * @param context - Additional context to include in logs
 * @param environment - Environment name (from c.env.ENVIRONMENT or global)
 */
export function createLogger(context?: LogContext, environment?: string): Logger {
  // Use provided environment, fallback to global, then default to undefined
  const env = environment || globalEnvironment;
  return new Logger(context, env);
}

/**
 * Default logger instance
 */
export const logger = createLogger();

/**
 * Helper function to measure execution time
 */
export async function measureTime<T>(
  fn: () => Promise<T>,
  logger: Logger,
  operation: string
): Promise<T> {
  const start = Date.now();
  try {
    const result = await fn();
    const duration = Date.now() - start;

    if (duration > SLOW_REQUEST_THRESHOLD_MS) {
      logger.warn('Slow operation detected', { operation, duration });
    }

    return result;
  } catch (error) {
    const duration = Date.now() - start;
    logger.error(`Operation failed: ${operation}`, error, { operation, duration });
    throw error;
  }
}
