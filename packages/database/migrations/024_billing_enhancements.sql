-- Add billing cycle and cancellation tracking columns
ALTER TABLE users ADD COLUMN billing_cycle TEXT;
ALTER TABLE users ADD COLUMN cancel_at_period_end INTEGER DEFAULT 0;
