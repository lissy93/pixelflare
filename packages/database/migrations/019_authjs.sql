-- Migration: Replace Better Auth with Auth.js
-- Drop Better Auth tables (if they exist)
DROP TABLE IF EXISTS auth_verification;
DROP TABLE IF EXISTS auth_account;
DROP TABLE IF EXISTS auth_session;
DROP TABLE IF EXISTS auth_user;

-- Rename ba_user_id to authjs_user_id in users table
-- ALTER TABLE users RENAME COLUMN ba_user_id TO authjs_user_id;

-- Create Auth.js tables
CREATE TABLE `authjs_users` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text,
	`email` text NOT NULL,
	`emailVerified` integer,
	`image` text
);

CREATE UNIQUE INDEX `authjs_users_email_unique` ON `authjs_users` (`email`);

CREATE TABLE `authjs_accounts` (
	`userId` text NOT NULL,
	`type` text NOT NULL,
	`provider` text NOT NULL,
	`providerAccountId` text NOT NULL,
	`refresh_token` text,
	`access_token` text,
	`expires_at` integer,
	`token_type` text,
	`scope` text,
	`id_token` text,
	`session_state` text,
	PRIMARY KEY(`provider`, `providerAccountId`),
	FOREIGN KEY (`userId`) REFERENCES `authjs_users`(`id`) ON UPDATE no action ON DELETE cascade
);

CREATE TABLE `authjs_sessions` (
	`sessionToken` text PRIMARY KEY NOT NULL,
	`userId` text NOT NULL,
	`expires` integer NOT NULL,
	FOREIGN KEY (`userId`) REFERENCES `authjs_users`(`id`) ON UPDATE no action ON DELETE cascade
);

CREATE TABLE `authjs_verification_tokens` (
	`identifier` text NOT NULL,
	`token` text NOT NULL,
	`expires` integer NOT NULL,
	PRIMARY KEY(`identifier`, `token`)
);
