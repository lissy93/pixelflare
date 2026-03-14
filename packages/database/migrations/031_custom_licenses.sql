-- Custom Licenses table for user-created license definitions
CREATE TABLE custom_licenses (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL REFERENCES users(owner) ON DELETE CASCADE,
  name TEXT NOT NULL,
  spdx_identifier TEXT,
  copyright_notice TEXT,
  author TEXT,
  attribution_required INTEGER NOT NULL DEFAULT 0,
  commercial_use INTEGER NOT NULL DEFAULT 0,
  derivatives_allowed INTEGER NOT NULL DEFAULT 0,
  share_alike INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX idx_custom_licenses_owner ON custom_licenses(owner);
CREATE UNIQUE INDEX idx_custom_licenses_owner_name ON custom_licenses(owner, name);

-- Add embed_license flag to images table
ALTER TABLE images ADD COLUMN embed_license INTEGER NOT NULL DEFAULT 0;
