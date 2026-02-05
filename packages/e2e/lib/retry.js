/**
 * Retry logic with exponential backoff for resilient operations.
 */

import config from './config.js';
import { debug, warn } from './logger.js';

/**
 * Sleeps for the specified number of milliseconds.
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Retries an async operation with exponential backoff.
 * @param {Function} fn - Async function to retry
 * @param {Object} options - Retry options
 * @param {number} options.maxRetries - Maximum retry attempts (default: config.maxRetries)
 * @param {number} options.backoffMs - Initial backoff in ms (default: config.retryBackoffMs)
 * @param {Function} options.shouldRetry - Predicate to determine if error is retryable
 * @param {string} options.operation - Description of operation for logging
 * @returns {Promise<any>} Result of fn
 */
export async function retry(fn, options = {}) {
  const {
    maxRetries = config.maxRetries,
    backoffMs = config.retryBackoffMs,
    shouldRetry = () => true,
    operation = 'operation',
  } = options;

  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;

      const isRetryable = shouldRetry(err);
      const isLastAttempt = attempt === maxRetries;

      if (!isRetryable || isLastAttempt) {
        throw err;
      }

      const delay = backoffMs * Math.pow(2, attempt);
      warn(`${operation} failed (attempt ${attempt + 1}/${maxRetries + 1}): ${err.message}`);
      debug(`Retrying in ${delay}ms...`);
      await sleep(delay);
    }
  }

  throw lastError;
}

/**
 * Determines if an HTTP error is retryable based on status code.
 */
export function isRetryableHttpError(err) {
  if (!err.status) return false;

  // Retry on 5xx server errors and 429 rate limits
  return err.status >= 500 || err.status === 429;
}

/**
 * Determines if a network error is retryable.
 */
export function isRetryableNetworkError(err) {
  const retryableErrors = [
    'ECONNRESET',
    'ECONNREFUSED',
    'ETIMEDOUT',
    'ENOTFOUND',
    'EAI_AGAIN',
  ];

  return retryableErrors.some((code) => err.code === code || err.message.includes(code));
}

/**
 * Combined check for any retryable error.
 */
export function isRetryableError(err) {
  return isRetryableHttpError(err) || isRetryableNetworkError(err);
}
