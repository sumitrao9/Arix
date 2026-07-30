CREATE TABLE `blacklist` (
	`id` text PRIMARY KEY NOT NULL,
	`match_type` text NOT NULL,
	`value` text NOT NULL,
	`reason` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_blacklist_match` ON `blacklist` (`match_type`,`value`);--> statement-breakpoint
CREATE TABLE `email_accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`provider` text NOT NULL,
	`auth_type` text NOT NULL,
	`credentials` text NOT NULL,
	`status` text DEFAULT 'active',
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `job_queue` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`payload` text NOT NULL,
	`status` text DEFAULT 'queued' NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`max_attempts` integer DEFAULT 3 NOT NULL,
	`run_at` integer NOT NULL,
	`locked_at` integer,
	`locked_by` text,
	`last_error` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_job_status_run` ON `job_queue` (`status`,`run_at`);--> statement-breakpoint
CREATE TABLE `leads` (
	`id` text PRIMARY KEY NOT NULL,
	`business_name` text NOT NULL,
	`category` text,
	`website` text,
	`phone` text,
	`email` text,
	`address` text,
	`google_maps_url` text,
	`rating` text,
	`review_count` integer,
	`tags` text,
	`priority` text DEFAULT 'B',
	`lead_source` text DEFAULT 'chrome-extension',
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`status` text DEFAULT 'New',
	`owner` text,
	`notes` text,
	`history` text,
	`custom_fields` text,
	`dedupe_key` text NOT NULL,
	`decision_maker` text,
	`company_size` text,
	`enrichment_score` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_leads_dedupe` ON `leads` (`dedupe_key`);--> statement-breakpoint
CREATE INDEX `idx_leads_status` ON `leads` (`status`);--> statement-breakpoint
CREATE INDEX `idx_leads_created` ON `leads` (`created_at`);