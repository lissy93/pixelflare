import { logger } from './logger';

export class AppError extends Error {
  code?: string;
  status?: number;
  details?: Record<string, unknown>;

  constructor(
    message: string,
    opts?: { code?: string; status?: number; details?: Record<string, unknown>; cause?: unknown }
  ) {
    super(message, { cause: opts?.cause });
    this.name = 'PixelflareError';
    this.code = opts?.code;
    this.status = opts?.status;
    this.details = opts?.details;
  }
}

export interface HandleErrorContext {
  operation?: string;
  component?: string;
  severity?: 'error' | 'warn';
  toast?: boolean | string;
  meta?: Record<string, unknown>;
}

function toError(err: unknown): Error {
  if (err instanceof Error) return err;
  if (typeof err === 'object' && err !== null && 'message' in err) {
    const obj = err as Record<string, unknown>;
    return new AppError(String(obj.message), {
      code: obj.code as string | undefined,
      status: obj.status as number | undefined,
      details: obj.details as Record<string, unknown> | undefined,
    });
  }
  if (typeof err === 'string') return new Error(err);
  return new Error(String(err));
}

// Pluggable handlers — wired up in app init, no circular imports
let onToast: ((message: string, level: 'error' | 'warn') => void) | null = null;
let onReport: ((error: Error, context?: Record<string, unknown>) => void) | null = null;

export function setToastHandler(handler: typeof onToast) {
  onToast = handler;
}
export function setReportHandler(handler: typeof onReport) {
  onReport = handler;
}

export function handleError(err: unknown, context?: HandleErrorContext): Error {
  const error = toError(err);
  const severity = context?.severity ?? 'error';
  const { toast: toastOpt, severity: _s, ...logCtx } = context ?? {};

  const message = context?.operation ? `${context.operation}: ${error.message}` : error.message;

  if (severity === 'warn') {
    logger.warn(message, logCtx);
  } else {
    logger.error(message, error, logCtx);
  }

  try {
    onReport?.(error, logCtx);
  } catch {
    /* never break error handling */
  }

  if (toastOpt) {
    const toastMsg = typeof toastOpt === 'string' ? toastOpt : getUserMessage(error);
    try {
      onToast?.(toastMsg, severity);
    } catch {
      /* never break error handling */
    }
  }

  return error;
}

export function handleWarn(err: unknown, context?: HandleErrorContext): Error {
  return handleError(err, { ...context, severity: 'warn' });
}

const STATUS_MESSAGES: Record<number, string> = {
  400: 'Invalid request — please check your input and try again',
  401: 'You need to be logged in to perform this action',
  403: 'You do not have permission to perform this action',
  404: 'The requested resource was not found',
  413: 'File is too large — please choose a smaller file',
  415: 'Unsupported file type',
  422: 'Invalid data — the file may be corrupted',
  429: 'Too many requests — please wait a moment and try again',
  500: 'A server error occurred — please try again later',
  502: 'Service temporarily unavailable — please try again',
  503: 'Service unavailable — this feature may not yet be configured on this instance',
  504: 'Request timed out — please try again',
};

export function getUserMessage(error: unknown): string {
  if (error instanceof AppError) {
    if (error.status && STATUS_MESSAGES[error.status]) return STATUS_MESSAGES[error.status];
    if (error.code === 'UNAUTHORIZED') return STATUS_MESSAGES[401];
    if (error.code === 'FORBIDDEN') return STATUS_MESSAGES[403];
    if (error.code === 'NOT_FOUND') return STATUS_MESSAGES[404];
    if (error.code === 'RATE_LIMITED') return STATUS_MESSAGES[429];
    if (error.status && error.status >= 500) return STATUS_MESSAGES[500];
  }
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return 'An error occurred';
}
