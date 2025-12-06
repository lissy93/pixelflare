/**
 * Cloudflare Custom Hostnames API
 * Manages custom hostnames via Cloudflare for SaaS
 */

import type { CustomDomainStatus, CustomDomainVerificationMethod } from '@pixflare/shared/types';
import { createLogger } from '../../lib/logger';

const CLOUDFLARE_API_BASE = 'https://api.cloudflare.com/client/v4';

interface CloudflareCustomHostname {
  id: string;
  hostname: string;
  status: 'pending' | 'active' | 'moved' | 'pending_migration' | 'pending_deletion' | 'deleted' | 'blocked';
  verification_errors?: string[];
  ssl: {
    status: string;
    method: string;
    type: string;
    validation_errors?: Array<{ message: string }>;
    validation_records?: Array<{
      status: string;
      txt_name?: string;
      txt_value?: string;
      http_url?: string;
      http_body?: string;
    }>;
  };
  ownership_verification?: {
    type: 'txt' | 'http';
    name?: string;
    value?: string;
  };
  ownership_verification_http?: {
    http_url: string;
    http_body: string;
  };
}

interface CloudflareAPIResponse {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: string[];
  result?: CloudflareCustomHostname;
}

interface CreateCustomHostnameParams {
  hostname: string;
  fallbackOrigin: string;
}

interface CustomHostnameStatusResult {
  status: CustomDomainStatus;
  verificationMethod?: CustomDomainVerificationMethod;
  cnameTarget?: string;
  txtName?: string;
  txtValue?: string;
  errors?: string[];
}

/**
 * Create a custom hostname in Cloudflare
 */
export async function createCustomHostname(
  zoneId: string,
  apiToken: string,
  params: CreateCustomHostnameParams
): Promise<{ success: boolean; cfId?: string; result?: CustomHostnameStatusResult; error?: string }> {
  const logger = createLogger({ operation: 'createCustomHostname' });

  try {
    const response = await fetch(
      `${CLOUDFLARE_API_BASE}/zones/${zoneId}/custom_hostnames`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          hostname: params.hostname,
          ssl: {
            method: 'http',
            type: 'dv',
            settings: {
              http2: 'on',
              min_tls_version: '1.2',
              tls_1_3: 'on',
            },
          },
          custom_origin_server: params.fallbackOrigin,
          // Note: custom_origin_sni requires Enterprise plan - omitting it uses custom_origin_server as SNI
        }),
      }
    );

    const data = await response.json<CloudflareAPIResponse>();

    if (!data.success || !data.result) {
      const errorMsg = data.errors?.[0]?.message || 'Unknown API error';
      logger.error('Failed to create custom hostname', { hostname: params.hostname, errors: data.errors });
      return { success: false, error: errorMsg };
    }

    const cfHostname = data.result;
    const statusResult = mapCloudflareStatus(cfHostname);

    // Set CNAME target to the fallback origin
    statusResult.cnameTarget = params.fallbackOrigin;

    return {
      success: true,
      cfId: cfHostname.id,
      result: statusResult,
    };
  } catch (error) {
    logger.error('Exception creating custom hostname', error, { hostname: params.hostname });
    return { success: false, error: 'Failed to communicate with Cloudflare API' };
  }
}

/**
 * Get status of a custom hostname
 */
export async function getCustomHostnameStatus(
  zoneId: string,
  apiToken: string,
  cfId: string
): Promise<{ success: boolean; result?: CustomHostnameStatusResult; error?: string }> {
  const logger = createLogger({ operation: 'getCustomHostnameStatus' });

  try {
    const response = await fetch(
      `${CLOUDFLARE_API_BASE}/zones/${zoneId}/custom_hostnames/${cfId}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiToken}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data = await response.json<CloudflareAPIResponse>();

    if (!data.success || !data.result) {
      const errorMsg = data.errors?.[0]?.message || 'Unknown API error';
      logger.error('Failed to get custom hostname status', { cfId, errors: data.errors });
      return { success: false, error: errorMsg };
    }

    const statusResult = mapCloudflareStatus(data.result);

    return {
      success: true,
      result: statusResult,
    };
  } catch (error) {
    logger.error('Exception getting custom hostname status', error, { cfId });
    return { success: false, error: 'Failed to communicate with Cloudflare API' };
  }
}

/**
 * Delete a custom hostname from Cloudflare
 */
export async function deleteCustomHostname(
  zoneId: string,
  apiToken: string,
  cfId: string
): Promise<{ success: boolean; error?: string }> {
  const logger = createLogger({ operation: 'deleteCustomHostname' });

  try {
    const response = await fetch(
      `${CLOUDFLARE_API_BASE}/zones/${zoneId}/custom_hostnames/${cfId}`,
      {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${apiToken}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data = await response.json<CloudflareAPIResponse>();

    if (!data.success) {
      const errorMsg = data.errors?.[0]?.message || 'Unknown API error';
      logger.error('Failed to delete custom hostname', { cfId, errors: data.errors });
      return { success: false, error: errorMsg };
    }

    return { success: true };
  } catch (error) {
    logger.error('Exception deleting custom hostname', error, { cfId });
    return { success: false, error: 'Failed to communicate with Cloudflare API' };
  }
}

/**
 * Map Cloudflare custom hostname status to our domain status
 */
function mapCloudflareStatus(cfHostname: CloudflareCustomHostname): CustomHostnameStatusResult {
  const result: CustomHostnameStatusResult = {
    status: 'pending',
  };

  if (cfHostname.status === 'active' && cfHostname.ssl?.status === 'active') {
    result.status = 'active';
  } else if (cfHostname.status === 'blocked') {
    result.status = 'blocked';
  } else if (cfHostname.verification_errors && cfHostname.verification_errors.length > 0) {
    result.status = 'error';
    result.errors = cfHostname.verification_errors;
  } else {
    result.status = 'pending';
  }

  // Determine verification method and details
  const validationRecord = cfHostname.ssl?.validation_records?.[0];
  if (validationRecord) {
    if (validationRecord.txt_name && validationRecord.txt_value) {
      result.verificationMethod = 'txt';
      result.txtName = validationRecord.txt_name;
      result.txtValue = validationRecord.txt_value;
    } else if (validationRecord.http_url) {
      result.verificationMethod = 'http';
    }
  }

  if (cfHostname.ssl?.method === 'http') {
    result.verificationMethod = 'http';
  }

  const ownershipVerif = cfHostname.ownership_verification;
  if (ownershipVerif) {
    result.verificationMethod = ownershipVerif.type;
    if (ownershipVerif.type === 'txt' && ownershipVerif.name && ownershipVerif.value) {
      result.txtName = ownershipVerif.name;
      result.txtValue = ownershipVerif.value;
    }
  }

  if (cfHostname.ssl?.validation_errors && cfHostname.ssl.validation_errors.length > 0) {
    result.errors = cfHostname.ssl.validation_errors.map(e => e.message);
  }

  return result;
}
