export type CustomDomainStatus = 'pending' | 'active' | 'blocked' | 'error';
export type CustomDomainVerificationMethod = 'txt' | 'http';

export interface CustomDomainResource {
  id: string;
  hostname: string;
  status: CustomDomainStatus;
  verification_method?: CustomDomainVerificationMethod;
  cname_target?: string;
  txt_name?: string;
  txt_value?: string;
  last_error?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateCustomDomainRequest {
  hostname: string;
}

export interface UpdateCustomDomainRequest {
  hostname: string;
}

export interface CustomDomainQueueMessage {
  owner: string;
  hostname: string;
  retry_count?: number;
}
