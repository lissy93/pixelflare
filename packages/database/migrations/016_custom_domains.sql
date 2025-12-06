-- Custom Domains Table
-- Stores user custom domain configurations for Cloudflare for SaaS
-- Allows users to serve images from their own subdomain (e.g., cdn.example.com)

CREATE TABLE IF NOT EXISTS custom_domains (
  id                TEXT PRIMARY KEY NOT NULL,
  owner             TEXT NOT NULL UNIQUE,  -- One domain per user
  hostname          TEXT NOT NULL UNIQUE,  -- The custom subdomain (e.g., cdn.example.com)
  status            TEXT NOT NULL,         -- 'pending' | 'active' | 'blocked' | 'error'

  -- Cloudflare custom hostname details
  cf_id             TEXT,                  -- Cloudflare custom hostname ID
  verification_method TEXT,                -- 'txt' | 'http'

  -- DNS verification details (provided by Cloudflare)
  cname_target      TEXT,                  -- CNAME value for http/CNAME verification
  txt_name          TEXT,                  -- TXT record name for txt verification
  txt_value         TEXT,                  -- TXT record value for txt verification

  -- Error tracking
  last_error        TEXT,                  -- Last error message from verification

  -- Timestamps
  created_at        TEXT NOT NULL,
  updated_at        TEXT NOT NULL,

  FOREIGN KEY (owner) REFERENCES users(owner) ON DELETE CASCADE
);

-- Index for hostname lookups (critical for CDN routing performance)
CREATE INDEX IF NOT EXISTS custom_domains_hostname_idx ON custom_domains(hostname);

-- Index for owner lookups (already UNIQUE, but explicit index helps)
CREATE INDEX IF NOT EXISTS custom_domains_owner_idx ON custom_domains(owner);

-- Index for status filtering (useful for finding pending domains)
CREATE INDEX IF NOT EXISTS custom_domains_status_idx ON custom_domains(status);
