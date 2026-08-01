ALTER TABLE `email_accounts` ADD `display_name` text;--> statement-breakpoint
ALTER TABLE `email_accounts` ADD `signature` text;--> statement-breakpoint
ALTER TABLE `email_accounts` ADD `imap_host` text;--> statement-breakpoint
ALTER TABLE `email_accounts` ADD `imap_port` integer;--> statement-breakpoint
ALTER TABLE `email_accounts` ADD `smtp_host` text;--> statement-breakpoint
ALTER TABLE `email_accounts` ADD `smtp_port` integer;--> statement-breakpoint
ALTER TABLE `messages` ADD `message_id` text;--> statement-breakpoint
ALTER TABLE `messages` ADD `in_reply_to` text;--> statement-breakpoint
ALTER TABLE `messages` ADD `uid` integer;
