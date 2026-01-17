-- Add support for 'sponsor' plan tier
-- GitHub sponsors of the project owner get access to Starter plan features
-- Valid plan_tier values: 'free', 'sponsor', 'starter', 'pro'
-- No schema changes needed - 'sponsor' is a valid TEXT value for the existing plan_tier column
-- This migration serves as documentation of the new plan tier

-- Note: The plan_tier column was added in migration 014 as TEXT with default 'free'
-- The 'sponsor' tier is equivalent to 'starter' in terms of limits (1000 images)
-- but is granted through GitHub Sponsors rather than Stripe billing
