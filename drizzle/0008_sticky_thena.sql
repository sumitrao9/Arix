CREATE TABLE `change_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`priority` text DEFAULT 'medium' NOT NULL,
	`requester` text,
	`approver` text,
	`project_id` text,
	`impact` text,
	`approved_at` integer,
	`implemented_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `cicd_pipelines` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`repo` text,
	`branch` text DEFAULT 'main' NOT NULL,
	`stages` text,
	`last_run` integer,
	`last_status` text,
	`environment` text DEFAULT 'staging' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `client_portals` (
	`id` text PRIMARY KEY NOT NULL,
	`lead_id` text,
	`client_name` text NOT NULL,
	`project_id` text,
	`status` text DEFAULT 'active' NOT NULL,
	`milestones` text,
	`deliverables` text,
	`shared_token` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `crm_sync_queue` (
	`id` text PRIMARY KEY NOT NULL,
	`lead_id` text NOT NULL,
	`crm_type` text NOT NULL,
	`status` text DEFAULT 'queued',
	`attempts` integer DEFAULT 0,
	`last_error` text,
	`result` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `dependency_mappers` (
	`id` text PRIMARY KEY NOT NULL,
	`from_node` text NOT NULL,
	`to_node` text NOT NULL,
	`type` text DEFAULT 'depends_on' NOT NULL,
	`label` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `kickoff_checklists` (
	`id` text PRIMARY KEY NOT NULL,
	`template_id` text,
	`project_id` text,
	`items` text,
	`completed_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `milestones` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`project_id` text,
	`status` text DEFAULT 'planned' NOT NULL,
	`start_date` integer,
	`due_date` integer,
	`completed_at` integer,
	`tags` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `permissions` (
	`id` text PRIMARY KEY NOT NULL,
	`key` text NOT NULL,
	`label` text NOT NULL,
	`module` text,
	`description` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `permissions_key_unique` ON `permissions` (`key`);--> statement-breakpoint
CREATE TABLE `project_templates` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`category` text,
	`checklist` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `renewal_pipelines` (
	`id` text PRIMARY KEY NOT NULL,
	`lead_id` text NOT NULL,
	`contract_end_date` integer,
	`renewal_probability` integer,
	`expansion_opportunity` text,
	`notes` text,
	`status` text DEFAULT 'upcoming' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `replies` (
	`id` text PRIMARY KEY NOT NULL,
	`lead_id` text NOT NULL,
	`account_id` text,
	`email_message_id` text,
	`body` text NOT NULL,
	`subject` text,
	`from` text,
	`sentiment` text DEFAULT 'neutral',
	`processed` integer DEFAULT false,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `risk_registers` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`category` text,
	`likelihood` text DEFAULT 'medium' NOT NULL,
	`impact` text DEFAULT 'medium' NOT NULL,
	`score` integer DEFAULT 0 NOT NULL,
	`mitigation` text,
	`owner` text,
	`status` text DEFAULT 'open' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `roles` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`permissions` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `suppression_list` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text,
	`phone` text,
	`domain` text,
	`reason` text NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer,
	`notes` text,
	`added_by` text
);
--> statement-breakpoint
CREATE TABLE `tasks` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`status` text DEFAULT 'open' NOT NULL,
	`priority` text DEFAULT 'medium' NOT NULL,
	`assignee` text,
	`lead_id` text,
	`project_id` text,
	`due_date` integer,
	`completed_at` integer,
	`tags` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `test_cases` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`module` text,
	`priority` text DEFAULT 'medium' NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`steps` text,
	`expected_result` text,
	`quality_gate` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `tickets` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`status` text DEFAULT 'open' NOT NULL,
	`priority` text DEFAULT 'medium' NOT NULL,
	`assignee` text,
	`lead_id` text,
	`tags` text,
	`resolved_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `time_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`task_id` text,
	`milestone_id` text,
	`lead_id` text,
	`project_id` text,
	`assignee` text,
	`description` text,
	`start_time` integer NOT NULL,
	`end_time` integer,
	`duration_minutes` integer,
	`billable` integer DEFAULT true,
	`tags` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `user_roles` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`role_id` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `vendors` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`contact_email` text,
	`contact_phone` text,
	`website` text,
	`status` text DEFAULT 'active' NOT NULL,
	`sla_hours` integer,
	`notes` text,
	`tags` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
DROP INDEX `idx_ab_metrics_cv`;--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_crm_sync_configs` (
	`id` text PRIMARY KEY NOT NULL,
	`provider` text NOT NULL,
	`name` text NOT NULL,
	`credentials` text NOT NULL,
	`sync_direction` text DEFAULT 'two-way',
	`field_mapping` text,
	`auto_sync` integer DEFAULT 1,
	`sync_interval_minutes` integer DEFAULT 30,
	`last_sync_at` integer,
	`last_sync_status` text DEFAULT 'idle',
	`last_sync_error` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_crm_sync_configs`("id", "provider", "name", "credentials", "sync_direction", "field_mapping", "auto_sync", "sync_interval_minutes", "last_sync_at", "last_sync_status", "last_sync_error", "created_at", "updated_at") SELECT "id", "provider", "name", "credentials", "sync_direction", "field_mapping", "auto_sync", "sync_interval_minutes", "last_sync_at", "last_sync_status", "last_sync_error", "created_at", "updated_at" FROM `crm_sync_configs`;--> statement-breakpoint
DROP TABLE `crm_sync_configs`;--> statement-breakpoint
ALTER TABLE `__new_crm_sync_configs` RENAME TO `crm_sync_configs`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
DROP INDEX `idx_crm_sync_config`;--> statement-breakpoint
DROP INDEX `idx_crm_sync_time`;--> statement-breakpoint
DROP INDEX `idx_crm_sync_status`;--> statement-breakpoint
DROP INDEX `idx_tracking_message`;--> statement-breakpoint
DROP INDEX `idx_tracking_type`;--> statement-breakpoint
DROP INDEX `idx_tracking_time`;--> statement-breakpoint
DROP INDEX `idx_tracking_lead`;--> statement-breakpoint
CREATE TABLE `__new_external_webhooks` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`target_url` text NOT NULL,
	`event_types` text NOT NULL,
	`auth_type` text DEFAULT 'none',
	`auth_value` text,
	`active` integer DEFAULT 1,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_external_webhooks`("id", "name", "target_url", "event_types", "auth_type", "auth_value", "active", "created_at", "updated_at") SELECT "id", "name", "target_url", "event_types", "auth_type", "auth_value", "active", "created_at", "updated_at" FROM `external_webhooks`;--> statement-breakpoint
DROP TABLE `external_webhooks`;--> statement-breakpoint
ALTER TABLE `__new_external_webhooks` RENAME TO `external_webhooks`;--> statement-breakpoint
DROP INDEX `idx_assign_lead`;--> statement-breakpoint
DROP INDEX `idx_assign_assignee`;--> statement-breakpoint
DROP INDEX `idx_routing_field`;--> statement-breakpoint
DROP INDEX `idx_routing_active`;--> statement-breakpoint
DROP INDEX `idx_leads_territory`;--> statement-breakpoint
DROP INDEX `idx_leads_owner`;--> statement-breakpoint
DROP INDEX `idx_leads_next_follow_up`;--> statement-breakpoint
ALTER TABLE `leads` ADD `first_name` text;--> statement-breakpoint
ALTER TABLE `leads` ADD `last_name` text;--> statement-breakpoint
ALTER TABLE `leads` ADD `campaign_id` text;--> statement-breakpoint
ALTER TABLE `leads` ADD `template_id` text;--> statement-breakpoint
ALTER TABLE `leads` ADD `linkedin_url` text;--> statement-breakpoint
DROP INDEX `idx_revenue_source`;--> statement-breakpoint
DROP INDEX `idx_revenue_campaign`;--> statement-breakpoint
DROP INDEX `idx_revenue_rep`;--> statement-breakpoint
DROP INDEX `idx_revenue_lead`;--> statement-breakpoint
DROP INDEX `idx_sentiment_message`;--> statement-breakpoint
DROP INDEX `idx_sentiment_lead`;--> statement-breakpoint
DROP INDEX `idx_sentiment_time`;--> statement-breakpoint
DROP INDEX `idx_sla_esc_sla`;--> statement-breakpoint
DROP INDEX `idx_sla_esc_due`;--> statement-breakpoint
DROP INDEX `idx_sla_esc_status`;--> statement-breakpoint
DROP INDEX `idx_sla_esc_lead`;--> statement-breakpoint
DROP INDEX `idx_sla_status`;--> statement-breakpoint
DROP INDEX `idx_sla_active`;--> statement-breakpoint
ALTER TABLE `sla_timers` ADD `breached_at` integer;--> statement-breakpoint
CREATE TABLE `__new_slack_notifications` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`webhook_url` text NOT NULL,
	`channel` text,
	`event_types` text NOT NULL,
	`active` integer DEFAULT 1,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_slack_notifications`("id", "name", "webhook_url", "channel", "event_types", "active", "created_at", "updated_at") SELECT "id", "name", "webhook_url", "channel", "event_types", "active", "created_at", "updated_at" FROM `slack_notifications`;--> statement-breakpoint
DROP TABLE `slack_notifications`;--> statement-breakpoint
ALTER TABLE `__new_slack_notifications` RENAME TO `slack_notifications`;--> statement-breakpoint
DROP INDEX `idx_webhook_deliv_endpoint`;--> statement-breakpoint
DROP INDEX `idx_webhook_deliv_time`;--> statement-breakpoint
CREATE TABLE `__new_webhook_endpoints` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`event_type` text NOT NULL,
	`workflow_id` text,
	`secret` text,
	`active` integer DEFAULT 1,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_webhook_endpoints`("id", "name", "event_type", "workflow_id", "secret", "active", "created_at") SELECT "id", "name", "event_type", "workflow_id", "secret", "active", "created_at" FROM `webhook_endpoints`;--> statement-breakpoint
DROP TABLE `webhook_endpoints`;--> statement-breakpoint
ALTER TABLE `__new_webhook_endpoints` RENAME TO `webhook_endpoints`;--> statement-breakpoint
DROP INDEX `idx_wf_logs_execution`;--> statement-breakpoint
DROP INDEX `idx_wf_logs_time`;--> statement-breakpoint
DROP INDEX `idx_wf_exec_workflow`;--> statement-breakpoint
DROP INDEX `idx_wf_exec_status`;--> statement-breakpoint
DROP INDEX `idx_wf_exec_created`;--> statement-breakpoint
DROP INDEX `idx_wf_template_category`;--> statement-breakpoint
CREATE TABLE `__new_retry_policies` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`strategy` text DEFAULT 'exponential',
	`max_attempts` integer DEFAULT 5,
	`base_delay_ms` integer DEFAULT 5000,
	`max_delay_ms` integer DEFAULT 3600000,
	`jitter` integer DEFAULT 1,
	`retryable_errors` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_retry_policies`("id", "name", "strategy", "max_attempts", "base_delay_ms", "max_delay_ms", "jitter", "retryable_errors", "created_at") SELECT "id", "name", "strategy", "max_attempts", "base_delay_ms", "max_delay_ms", "jitter", "retryable_errors", "created_at" FROM `retry_policies`;--> statement-breakpoint
DROP TABLE `retry_policies`;--> statement-breakpoint
ALTER TABLE `__new_retry_policies` RENAME TO `retry_policies`;--> statement-breakpoint
ALTER TABLE `email_tracking` ADD `reply_detected` integer DEFAULT false;--> statement-breakpoint
ALTER TABLE `email_tracking` ADD `reply_at` integer;--> statement-breakpoint
ALTER TABLE `email_tracking` ADD `bounce_detected` integer DEFAULT false;--> statement-breakpoint
ALTER TABLE `email_tracking` ADD `bounce_type` text;--> statement-breakpoint
ALTER TABLE `email_tracking` ADD `unsubscribed` integer DEFAULT false;--> statement-breakpoint
ALTER TABLE `email_tracking` ADD `forwarded` integer DEFAULT false;--> statement-breakpoint
ALTER TABLE `email_tracking` ADD `device_info` text;--> statement-breakpoint
ALTER TABLE `email_tracking` ADD `location_info` text;--> statement-breakpoint
ALTER TABLE `email_tracking` ADD `subject` text;--> statement-breakpoint
ALTER TABLE `email_tracking` ADD `body` text;--> statement-breakpoint
CREATE TABLE `__new_attachments` (
	`id` text PRIMARY KEY NOT NULL,
	`message_id` text NOT NULL,
	`thread_id` text NOT NULL,
	`account_id` text NOT NULL,
	`filename` text NOT NULL,
	`content_type` text NOT NULL,
	`size` integer,
	`disk_path` text NOT NULL,
	`hash` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`message_id`) REFERENCES `messages`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`thread_id`) REFERENCES `threads`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`account_id`) REFERENCES `email_accounts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_attachments`("id", "message_id", "thread_id", "account_id", "filename", "content_type", "size", "disk_path", "hash", "created_at") SELECT "id", "message_id", "thread_id", "account_id", "filename", "content_type", "size", "disk_path", "hash", "created_at" FROM `attachments`;--> statement-breakpoint
DROP TABLE `attachments`;--> statement-breakpoint
ALTER TABLE `__new_attachments` RENAME TO `attachments`;--> statement-breakpoint
CREATE INDEX `idx_attachments_message` ON `attachments` (`message_id`);--> statement-breakpoint
CREATE INDEX `idx_attachments_thread` ON `attachments` (`thread_id`);--> statement-breakpoint
CREATE INDEX `idx_attachments_account` ON `attachments` (`account_id`);--> statement-breakpoint
CREATE TABLE `__new_execution_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`job_id` text,
	`task_type` text NOT NULL,
	`status` text NOT NULL,
	`log_message` text NOT NULL,
	`screenshot_path` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`job_id`) REFERENCES `job_queue`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_execution_logs`("id", "job_id", "task_type", "status", "log_message", "screenshot_path", "created_at") SELECT "id", "job_id", "task_type", "status", "log_message", "screenshot_path", "created_at" FROM `execution_logs`;--> statement-breakpoint
DROP TABLE `execution_logs`;--> statement-breakpoint
ALTER TABLE `__new_execution_logs` RENAME TO `execution_logs`;--> statement-breakpoint
CREATE INDEX `idx_execlogs_job` ON `execution_logs` (`job_id`);--> statement-breakpoint
CREATE TABLE `__new_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`thread_id` text NOT NULL,
	`account_id` text NOT NULL,
	`lead_id` text,
	`direction` text NOT NULL,
	`from_addr` text NOT NULL,
	`to_addr` text NOT NULL,
	`subject` text,
	`body_text` text,
	`body_html` text,
	`snippet` text,
	`message_id` text,
	`in_reply_to` text,
	`references` text,
	`uid` integer,
	`status` text DEFAULT 'sent',
	`at` integer NOT NULL,
	FOREIGN KEY (`thread_id`) REFERENCES `threads`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`account_id`) REFERENCES `email_accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`lead_id`) REFERENCES `leads`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_messages`("id", "thread_id", "account_id", "lead_id", "direction", "from_addr", "to_addr", "subject", "body_text", "body_html", "snippet", "message_id", "in_reply_to", "references", "uid", "status", "at") SELECT "id", "thread_id", "account_id", "lead_id", "direction", "from_addr", "to_addr", "subject", "body_text", "body_html", "snippet", "message_id", "in_reply_to", "references", "uid", "status", "at" FROM `messages`;--> statement-breakpoint
DROP TABLE `messages`;--> statement-breakpoint
ALTER TABLE `__new_messages` RENAME TO `messages`;--> statement-breakpoint
CREATE INDEX `idx_messages_thread` ON `messages` (`thread_id`);--> statement-breakpoint
CREATE INDEX `idx_messages_account` ON `messages` (`account_id`);--> statement-breakpoint
CREATE INDEX `idx_messages_lead` ON `messages` (`lead_id`);--> statement-breakpoint
CREATE TABLE `__new_threads` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`lead_id` text,
	`subject` text,
	`last_message_at` integer NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `email_accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`lead_id`) REFERENCES `leads`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_threads`("id", "account_id", "lead_id", "subject", "last_message_at") SELECT "id", "account_id", "lead_id", "subject", "last_message_at" FROM `threads`;--> statement-breakpoint
DROP TABLE `threads`;--> statement-breakpoint
ALTER TABLE `__new_threads` RENAME TO `threads`;--> statement-breakpoint
CREATE INDEX `idx_threads_account` ON `threads` (`account_id`);--> statement-breakpoint
CREATE INDEX `idx_threads_lead` ON `threads` (`lead_id`);