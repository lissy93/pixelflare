/**
 * PixelFlare CDN - Turnstile Verification
 *
 * Cloudflare Turnstile CAPTCHA verification.
 */

import { createLogger } from './logger';

interface TurnstileResponse {
  success: boolean;
  'error-codes'?: string[];
  challenge_ts?: string;
  hostname?: string;
}

/**
 * Verify a Turnstile token
 */
export async function verifyTurnstileToken(
  token: string,
  secretKey: string,
  remoteIp?: string
): Promise<{ success: boolean; errors?: string[] }> {
  try {
    const formData = new FormData();
    formData.append('secret', secretKey);
    formData.append('response', token);

    if (remoteIp) {
      formData.append('remoteip', remoteIp);
    }

    const response = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        body: formData,
      }
    );

    const data = await response.json<TurnstileResponse>();

    if (!data.success) {
      return {
        success: false,
        errors: data['error-codes'] || ['Verification failed'],
      };
    }

    return { success: true };
  } catch (error) {
    const logger = createLogger({ operation: 'verifyTurnstileToken' });
    logger.error('Turnstile verification failed', error, { remoteIp });
    return {
      success: false,
      errors: ['Verification request failed'],
    };
  }
}
