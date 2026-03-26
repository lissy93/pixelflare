/**
 * Pixelflare CDN - Custom Domain Queue Consumer
 *
 * Processes custom domain verification checks from the queue.
 */

import { VERIFICATION_MAX_RETRIES, VERIFICATION_POLL_INTERVAL_MS } from '@pixflare/config';
import type { Env, CustomDomainQueueMessage } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import { logger } from '@/lib/logger';
import { updateVerificationStatus } from '@/services/custom-domains/verification';

/**
 * Queue message handler for custom domain verification
 */
export async function handleCustomDomainQueue(
  batch: MessageBatch<CustomDomainQueueMessage>,
  env: Env
): Promise<void> {
  for (const message of batch.messages) {
    try {
      await processVerificationCheck(message.body, env);
      message.ack();
    } catch (error) {
      logger.error('Error processing custom domain verification', error, { messageId: message.id });
      message.retry();
    }
  }
}

/**
 * Process a single custom domain verification check
 */
async function processVerificationCheck(
  message: CustomDomainQueueMessage,
  env: Env
): Promise<void> {
  const { owner, hostname, retry_count = 0 } = message;

  logger.info('Checking custom domain verification status', { owner, hostname, retry_count });

  const result = await updateVerificationStatus(getDb(env.DB), env, owner);

  if (!result.success) {
    logger.error('Verification check failed', { owner, hostname, error: result.error });

    if (retry_count < VERIFICATION_MAX_RETRIES) {
      if (env.CUSTOM_DOMAIN_QUEUE) {
        const nextMessage: CustomDomainQueueMessage = {
          owner,
          hostname,
          retry_count: retry_count + 1,
        };
        await env.CUSTOM_DOMAIN_QUEUE.send(nextMessage);
        logger.info('Re-queued verification check', {
          owner,
          hostname,
          nextRetry: retry_count + 1,
        });
      }
    } else {
      logger.warn('Max retries reached for custom domain verification', {
        owner,
        hostname,
        retry_count,
      });
    }
    return;
  }

  if (result.status === 'active') {
    logger.info('Custom domain verified and active', { owner, hostname });
    return;
  }

  if (result.status === 'pending' && retry_count < VERIFICATION_MAX_RETRIES) {
    if (env.CUSTOM_DOMAIN_QUEUE) {
      setTimeout(() => {
        const nextMessage: CustomDomainQueueMessage = {
          owner,
          hostname,
          retry_count: retry_count + 1,
        };
        void env.CUSTOM_DOMAIN_QUEUE!.send(nextMessage);
      }, VERIFICATION_POLL_INTERVAL_MS);
      logger.info('Custom domain still pending, will check again', {
        owner,
        hostname,
        nextRetry: retry_count + 1,
        nextCheckIn: `${VERIFICATION_POLL_INTERVAL_MS / 1000}s`,
      });
    }
    return;
  }

  if (result.status === 'error' || result.status === 'blocked') {
    logger.error('Custom domain verification failed', {
      owner,
      hostname,
      status: result.status,
    });
    return;
  }

  logger.warn('Unexpected verification status', { owner, hostname, status: result.status });
}
