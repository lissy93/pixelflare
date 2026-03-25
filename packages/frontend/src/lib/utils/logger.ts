// src/lib/utils/logger.ts
import { browser, dev } from '$app/environment';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';
const ORDER: Record<LogLevel, number> = { debug: 0, info: 1, warn: 2, error: 3 };

function coerceLevel(v: unknown): LogLevel | undefined {
  if (typeof v !== 'string') return;
  const s = v.toLowerCase() as LogLevel;
  return s in ORDER ? s : undefined;
}

// Single source of truth for level selection
function resolveEnvLogLevel(): LogLevel | undefined {
  // In browser, only use PUBLIC_LOG_LEVEL if it exists
  // Use dynamic import to avoid build-time errors if the variable isn't defined
  try {
    const publicEnv = import.meta.env.PUBLIC_LOG_LEVEL;
    return coerceLevel(publicEnv);
  } catch {
    return undefined;
  }
}

let currentLevel: LogLevel | null = null;

export function getLevel(): LogLevel {
  if (currentLevel) return currentLevel;
  const fromEnv = resolveEnvLogLevel();
  currentLevel = fromEnv ?? (dev ? 'debug' : 'warn');
  return currentLevel;
}

export function setLevel(level: LogLevel) {
  currentLevel = level;
}

export function refreshLevel() {
  currentLevel = null;
}

function shouldLog(level: LogLevel) {
  const active = getLevel();
  return ORDER[level] >= ORDER[active];
}

const STYLES = {
  debug: {
    badge: 'background:#6366f1;color:#fff;padding:0.1rem 0.25rem;border-radius:4px;font-weight:600',
    text: 'font-size:11px;color:#818cf8',
  },
  info: {
    badge: 'background:#3b82f6;color:#fff;padding:0.1rem 0.25rem;border-radius:4px;font-weight:600',
    text: 'font-size:11px;color:#60a5fa',
  },
  warn: {
    badge: 'background:#f59e0b;color:#fff;padding:0.1rem 0.25rem;border-radius:4px;font-weight:600',
    text: 'font-size:11px;color:#fbbf24',
  },
  error: {
    badge: 'background:#ef4444;color:#fff;padding:0.1rem 0.25rem;border-radius:4px;font-weight:600',
    text: 'font-size:11px;color:#f87171',
  },
} as const;

function ts() {
  const d = new Date();
  const time = `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`;
  const date = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return `at ${time} on ${date}`;
}

function printBrowser(
  level: LogLevel,
  message: string,
  context?: Record<string, unknown>,
  err?: unknown
) {
  const s = STYLES[level];
  const where = (context?.component as string) || (context?.url as string) || 'application';
  // eslint-disable-next-line no-console
  console.groupCollapsed(`%c${level.toUpperCase()}`, s.badge, message);
  if (err) (err instanceof Error ? console.error : console.warn)(err);
  if (context && Object.keys(context).length)
    console.warn('%cContext:', 'font-weight:600;color:#888', context);
  console.warn(`%cLogged ${ts()} in ${where}`, s.text);
  // eslint-disable-next-line no-console
  console.groupEnd();
}

function printServer(
  level: LogLevel,
  message: string,
  context?: Record<string, unknown>,
  err?: unknown
) {
  if (!dev) {
    // Production: structured JSON logging
    const logData = {
      level,
      message,
      timestamp: new Date().toISOString(),
      ...(context || {}),
      ...(err instanceof Error && {
        error: {
          name: err.name,
          message: err.message,
          stack: err.stack,
        },
      }),
    };
    writeToConsole(level, JSON.stringify(logData));
  } else {
    // Development: simple console logging
    const ctx =
      err instanceof Error
        ? { ...context, errorName: err.name, errorMessage: err.message }
        : context;
    writeToConsole(level, message, ctx ?? undefined);
    if (err instanceof Error && err.stack) console.error(err.stack);
  }
}

function writeToConsole(level: LogLevel, ...args: unknown[]): void {
  // Call console methods directly (not pre-bound) to allow test spying
  switch (level) {
    case 'debug':
      // eslint-disable-next-line no-console
      console.debug(...args);
      break;
    case 'info':
      console.info(...args);
      break;
    case 'warn':
      console.warn(...args);
      break;
    case 'error':
      console.error(...args);
      break;
  }
}

export type ErrorHook = (
  level: LogLevel,
  message: string,
  error?: unknown,
  context?: Record<string, unknown>
) => void;

let errorHook: ErrorHook | null = null;

function log(level: LogLevel, message: string, context?: Record<string, unknown>, err?: unknown) {
  if (!shouldLog(level)) return;
  if (browser) {
    printBrowser(level, message, context, err);
  } else {
    printServer(level, message, context, err);
  }
  if (errorHook && ORDER[level] >= ORDER['warn']) {
    try {
      errorHook(level, message, err, context);
    } catch {
      // Never let the hook break logging
    }
  }
}

// Public API
export const logger = {
  debug: (msg: string, ctx?: Record<string, unknown>) => log('debug', msg, ctx),
  info: (msg: string, ctx?: Record<string, unknown>) => log('info', msg, ctx),
  warn: (msg: string, ctx?: Record<string, unknown>) => log('warn', msg, ctx),
  error: (msg: string, err?: unknown, ctx?: Record<string, unknown>) => log('error', msg, ctx, err),
  getLevel,
  setLevel,
  refreshLevel,
  /** Register a hook for remote error reporting (Sentry, Glitchtip, etc.) */
  onError(hook: ErrorHook | null) {
    errorHook = hook;
  },
};
