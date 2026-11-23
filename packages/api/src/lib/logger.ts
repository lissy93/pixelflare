/**
 * Pixelflare's API structured logging util
 * In dev, prints logs to the console
 * In prod, can output JSON logs to be parsed by connected aggregators
 */

import {
  ERROR_CAUSE_MAX_DEPTH,
  LOG_REQUEST_ID_LENGTH,
  SLOW_REQUEST_THRESHOLD_MS,
} from '@pixflare/config';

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

export interface SerializedError {
  name: string;
  message: string;
  stack?: string;
  cause?: SerializedError;
}

interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: string;
  context?: LogContext;
  error?: SerializedError;
}

/* Turn an error and its causes into plain fields, as wrapped errors hide the real reason */
export function serializeError(error: unknown, depth = 0): SerializedError {
  if (!(error instanceof Error)) {
    return { name: 'Error', message: String(error) };
  }

  const serialized: SerializedError = {
    name: error.name,
    message: error.message,
    stack: error.stack,
  };
  if (error.cause !== undefined && depth < ERROR_CAUSE_MAX_DEPTH) {
    serialized.cause = serializeError(error.cause, depth + 1);
  }
  return serialized;
}

/* Errors in log context would otherwise stringify to {} */
function jsonLogReplacer(_key: string, value: unknown): unknown {
  return value instanceof Error ? serializeError(value) : value;
}

export class Logger {
  private context: LogContext;
  private environment?: string;

  constructor(context: LogContext = {}, environment?: string) {
    this.context = context;
    this.environment = environment;
  }

  /* Create a child logger with additional context */
  child(additionalContext: LogContext): Logger {
    return new Logger({ ...this.context, ...additionalContext }, this.environment);
  }

  /* Log a debug message */
  debug(message: string, meta?: LogContext): void {
    this.log('debug', message, meta);
  }

  /* Log an info message */
  info(message: string, meta?: LogContext): void {
    this.log('info', message, meta);
  }

  /* Log a warning message */
  warn(message: string, meta?: LogContext): void {
    this.log('warn', message, meta);
  }

  /* Log an error message */
  error(message: string, error?: Error | unknown, meta?: LogContext): void {
    this.log('error', message, meta, error ? serializeError(error) : undefined);
  }

  /**
   * Internal log method
   * Checks the environment to determine the log level and log format to use
   */
  private log(
    level: LogLevel,
    message: string,
    meta?: LogContext,
    error?: LogEntry['error']
  ): void {
    const environment = this.environment || globalEnvironment;
    const isProd = environment && environment !== 'development';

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

    if (isProd) {
      this.formatJsonLog(entry);
    } else {
      this.formatDevLog(entry);
    }
  }

  /* Format log entry as JSON for production (structured logging) */
  private formatJsonLog(entry: LogEntry): void {
    // Flatten context for easier parsing
    const logData = {
      level: entry.level,
      message: entry.message,
      timestamp: entry.timestamp,
      // Flatten context fields to top level for easier querying
      ...(entry.context || {}),
      // Include error details if present
      ...(entry.error && { error: entry.error }),
    };

    this.writeToConsole(entry.level, JSON.stringify(logData, jsonLogReplacer));
  }

  /* Write to appropriate console method based on log level */
  private writeToConsole(level: LogLevel, output: string): void {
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

  /* Format log entry for development with pretty colors */
  private formatDevLog(entry: LogEntry): void {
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
      for (let cause = entry.error.cause; cause; cause = cause.cause) {
        console.error(`${colors.red}    caused by ${cause.name}: ${cause.message}${colors.reset}`);
      }
    } else {
      // Concise one-line output for non-errors
      this.writeToConsole(entry.level, mainLine);
    }
  }
}

/**
 * Create a logger instance (based on env)
 * @param context - Additional context to include in logs
 * @param environment - Environment name (from c.env.ENVIRONMENT or global)
 */
export function createLogger(context?: LogContext, environment?: string): Logger {
  const env = environment || globalEnvironment;
  return new Logger(context, env);
}

/* Default logger instance  */
export const logger = createLogger();

/* Helper function to measure execution time */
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
