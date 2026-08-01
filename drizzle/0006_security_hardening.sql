ALTER TABLE `messages` ADD `body_html` text;--> statement-breakpoint
ALTER TABLE `messages` ADD `references` text;--> statement-breakpoint
CREATE TABLE `browser_profiles` (`id` text PRIMARY KEY NOT NULL, `name` text NOT NULL, `user_agent` text NOT NULL, `proxy_enabled` integer DEFAULT 0 NOT NULL, `proxy_host` text, `proxy_port` integer, `proxy_protocol` text DEFAULT 'http' NOT NULL, `proxy_user` text, `proxy_pass` text, `cookies_json` text, `created_at` integer NOT NULL, `updated_at` integer NOT NULL);--> statement-breakpoint
CREATE TABLE `browser_extensions` (`id` text PRIMARY KEY NOT NULL, `name` text NOT NULL, `version` text NOT NULL, `folder_path` text NOT NULL, `enabled` integer DEFAULT 1 NOT NULL, `created_at` integer NOT NULL);--> statement-breakpoint
CREATE TABLE `proxy_pool` (`id` text PRIMARY KEY NOT NULL, `host` text NOT NULL, `port` integer NOT NULL, `username` text, `password` text, `status` text DEFAULT 'active' NOT NULL, `failure_count` integer DEFAULT 0 NOT NULL, `cooldown_until` integer, `last_checked_at` integer);--> statement-breakpoint
CREATE TABLE `dashboard_widgets` (`id` text PRIMARY KEY NOT NULL, `title` text NOT NULL, `chart_type` text NOT NULL, `target_table` text NOT NULL, `group_column` text, `aggregate_function` text DEFAULT 'count' NOT NULL, `layout_x` integer NOT NULL, `layout_y` integer NOT NULL, `layout_w` integer NOT NULL, `layout_h` integer NOT NULL, `created_at` integer NOT NULL);--> statement-breakpoint
CREATE TABLE `credentials_vault` (`id` text PRIMARY KEY NOT NULL, `label` text NOT NULL, `secret_type` text NOT NULL, `encrypted_payload` text NOT NULL, `created_at` integer NOT NULL, `updated_at` integer NOT NULL);--> statement-breakpoint
CREATE TABLE `directory_watcher` (`id` text PRIMARY KEY NOT NULL, `local_folder_path` text NOT NULL, `auto_import_enabled` integer DEFAULT 1 NOT NULL, `target_schema` text DEFAULT 'leads' NOT NULL, `created_at` integer NOT NULL);--> statement-breakpoint
CREATE TABLE `execution_logs` (`id` text PRIMARY KEY NOT NULL, `job_id` text, `task_type` text NOT NULL, `status` text NOT NULL, `log_message` text NOT NULL, `screenshot_path` text, `created_at` integer NOT NULL);--> statement-breakpoint
CREATE TABLE `cron_schedules` (`id` text PRIMARY KEY NOT NULL, `schedule_name` text NOT NULL, `cron_expression` text NOT NULL, `task_type` text NOT NULL, `payload_json` text, `enabled` integer DEFAULT 1 NOT NULL, `last_run_at` integer, `next_run_at` integer);--> statement-breakpoint
CREATE TABLE `attachments` (`id` text PRIMARY KEY NOT NULL, `message_id` text NOT NULL, `thread_id` text NOT NULL, `account_id` text NOT NULL, `filename` text NOT NULL, `content_type` text NOT NULL, `size` integer, `disk_path` text NOT NULL, `hash` text NOT NULL, `created_at` integer NOT NULL);--> statement-breakpoint
CREATE UNIQUE INDEX `idx_proxy_host_port` ON `proxy_pool` (`host`, `port`);--> statement-breakpoint
CREATE INDEX `idx_execution_logs_job_id` ON `execution_logs` (`job_id`);--> statement-breakpoint
CREATE INDEX `idx_execution_logs_task_type` ON `execution_logs` (`task_type`);--> statement-breakpoint
CREATE INDEX `idx_execution_logs_status` ON `execution_logs` (`status`);--> statement-breakpoint
CREATE INDEX `idx_execution_logs_created_at` ON `execution_logs` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_cron_schedules_enabled` ON `cron_schedules` (`enabled`);--> statement-breakpoint
CREATE INDEX `idx_cron_schedules_next_run` ON `cron_schedules` (`next_run_at`);--> statement-breakpoint
CREATE INDEX `idx_attachments_message_id` ON `attachments` (`message_id`);--> statement-breakpoint
CREATE INDEX `idx_attachments_thread_id` ON `attachments` (`thread_id`);--> statement-breakpoint
CREATE INDEX `idx_attachments_account_id` ON `attachments` (`account_id`);--> statement-breakpoint
CREATE VIRTUAL TABLE `history_index` USING fts5(url, title, visited_at);

