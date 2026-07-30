CREATE TABLE `messages` (
	`id` text PRIMARY KEY NOT NULL,
	`thread_id` text NOT NULL,
	`account_id` text NOT NULL,
	`lead_id` text,
	`direction` text NOT NULL,
	`from_addr` text NOT NULL,
	`to_addr` text NOT NULL,
	`subject` text,
	`body_text` text,
	`snippet` text,
	`status` text DEFAULT 'sent',
	`at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `threads` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`lead_id` text,
	`subject` text,
	`last_message_at` integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE `email_accounts` ADD `daily_send_count` integer DEFAULT 0;--> statement-breakpoint
ALTER TABLE `email_accounts` ADD `daily_send_date` text;--> statement-breakpoint
ALTER TABLE `email_accounts` ADD `last_sync_uid` integer DEFAULT 0;--> statement-breakpoint
ALTER TABLE `email_accounts` ADD `last_error` text;