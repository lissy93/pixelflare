-- Add name, expiration, and IP whitelist support to API keys
-- Migration: 002_api_keys_enhancements.sql

ALTER TABLE api_keys ADD COLUMN name TEXT;
ALTER TABLE api_keys ADD COLUMN expires_at TEXT;
ALTER TABLE api_keys ADD COLUMN allowed_ips TEXT;
