-- Add unique index to prevent duplicate audit log entries
-- This prevents the same event from being logged multiple times due to retries or middleware re-execution

-- First, remove duplicates by keeping only the earliest entry for each unique event
DELETE FROM `audit_logs`
WHERE `id` NOT IN (
  SELECT MIN(`id`)
  FROM `audit_logs`
  GROUP BY `owner`, `action`, `resource_type`, `resource_id`, `status`, `created_at`
);

-- Now create the unique index to prevent future duplicates
CREATE UNIQUE INDEX `idx_audit_logs_unique_event` ON `audit_logs` (`owner`,`action`,`resource_type`,`resource_id`,`status`,`created_at`);
