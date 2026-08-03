CREATE TABLE `ab_campaign_metrics` (
	`id` text PRIMARY KEY NOT NULL,
	`campaign_id` text NOT NULL,
	`variant` text NOT NULL,
	`sent` integer DEFAULT 0,
	`opened` integer DEFAULT 0,
	`clicked` integer DEFAULT 0,
	`replied` integer DEFAULT 0,
	`bounced` integer DEFAULT 0,
	`revenue` real DEFAULT 0,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_ab_metrics_cv` ON `ab_campaign_metrics` (`campaign_id`,`variant`);--> statement-breakpoint
CREATE TABLE `ab_campaigns` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`status` text DEFAULT 'draft',
	`variants_json` text NOT NULL,
	`test_metric` text DEFAULT 'open_rate',
	`winner_threshold` real DEFAULT 95,
	`winning_variant` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `attachments` (
	`id` text PRIMARY KEY NOT NULL,
	`message_id` text NOT NULL,
	`thread_id` text NOT NULL,
	`account_id` text NOT NULL,
	`filename` text NOT NULL,
	`content_type` text NOT NULL,
	`size` integer,
	`disk_path` text NOT NULL,
	`hash` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `auto_responder_rules` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`name` text NOT NULL,
	`enabled` integer DEFAULT 1 NOT NULL,
	`match_subject` text,
	`match_from` text,
	`response_subject` text NOT NULL,
	`response_body` text NOT NULL,
	`response_body_html` text,
	`cooldown_hours` integer DEFAULT 168,
	`last_responded_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `browser_extensions` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`version` text NOT NULL,
	`folder_path` text NOT NULL,
	`enabled` integer DEFAULT true,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `browser_profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`user_agent` text NOT NULL,
	`proxy_enabled` integer DEFAULT false,
	`proxy_host` text,
	`proxy_port` integer,
	`proxy_protocol` text DEFAULT 'http',
	`proxy_user` text,
	`proxy_pass` text,
	`cookies_json` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `credentials_vault` (
	`id` text PRIMARY KEY NOT NULL,
	`label` text NOT NULL,
	`secret_type` text NOT NULL,
	`encrypted_payload` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `crm_sync_configs` (
	`id` text PRIMARY KEY NOT NULL,
	`provider` text NOT NULL,
	`name` text NOT NULL,
	`credentials` text NOT NULL,
	`sync_direction` text DEFAULT 'two-way',
	`field_mapping` text,
	`auto_sync` integer DEFAULT true,
	`sync_interval_minutes` integer DEFAULT 30,
	`last_sync_at` integer,
	`last_sync_status` text DEFAULT 'idle',
	`last_sync_error` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_crm_provider` ON `crm_sync_configs` (`provider`);--> statement-breakpoint
CREATE TABLE `crm_sync_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`config_id` text NOT NULL,
	`operation` text NOT NULL,
	`entity_type` text,
	`entity_id` text,
	`status` text NOT NULL,
	`error` text,
	`started_at` integer NOT NULL,
	`completed_at` integer,
	`item_count` integer
);
--> statement-breakpoint
CREATE INDEX `idx_crm_sync_config` ON `crm_sync_logs` (`config_id`);--> statement-breakpoint
CREATE INDEX `idx_crm_sync_time` ON `crm_sync_logs` (`started_at`);--> statement-breakpoint
CREATE INDEX `idx_crm_sync_status` ON `crm_sync_logs` (`status`);--> statement-breakpoint
CREATE TABLE `cron_schedules` (
	`id` text PRIMARY KEY NOT NULL,
	`schedule_name` text NOT NULL,
	`cron_expression` text NOT NULL,
	`task_type` text NOT NULL,
	`payload_json` text,
	`enabled` integer DEFAULT true,
	`last_run_at` integer,
	`next_run_at` integer
);
--> statement-breakpoint
CREATE TABLE `dashboard_widgets` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`chart_type` text NOT NULL,
	`target_table` text NOT NULL,
	`group_column` text,
	`aggregate_function` text DEFAULT 'count',
	`layout_x` integer NOT NULL,
	`layout_y` integer NOT NULL,
	`layout_w` integer NOT NULL,
	`layout_h` integer NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `directory_watcher` (
	`id` text PRIMARY KEY NOT NULL,
	`local_folder_path` text NOT NULL,
	`auto_import_enabled` integer DEFAULT true,
	`target_schema` text DEFAULT 'leads',
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `drafts` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`lead_id` text,
	`to` text,
	`subject` text,
	`body` text NOT NULL,
	`body_html` text,
	`save_count` integer DEFAULT 0 NOT NULL,
	`last_saved_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `email_bounces` (
	`id` text PRIMARY KEY NOT NULL,
	`message_id` text NOT NULL,
	`thread_id` text NOT NULL,
	`account_id` text NOT NULL,
	`lead_id` text,
	`bounce_type` text NOT NULL,
	`bounce_code` text,
	`bounce_reason` text,
	`recipient` text NOT NULL,
	`diagnostic` text,
	`suppressed` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `email_sequences` (
	`id` text PRIMARY KEY NOT NULL,
	`lead_id` text NOT NULL,
	`account_id` text NOT NULL,
	`name` text NOT NULL,
	`steps` text NOT NULL,
	`current_step` integer DEFAULT 0,
	`status` text DEFAULT 'active',
	`started_at` integer NOT NULL,
	`last_touch_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `email_signatures` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`name` text NOT NULL,
	`signature_html` text NOT NULL,
	`signature_text` text NOT NULL,
	`is_default` integer DEFAULT 0 NOT NULL,
	`variables` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `email_templates` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`category` text DEFAULT 'general',
	`subject` text NOT NULL,
	`body` text NOT NULL,
	`body_html` text,
	`variables` text,
	`rating` real DEFAULT 0,
	`usage_count` integer DEFAULT 0,
	`is_public` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `email_tracking` (
	`id` text PRIMARY KEY NOT NULL,
	`message_id` text NOT NULL,
	`thread_id` text NOT NULL,
	`account_id` text NOT NULL,
	`lead_id` text,
	`tracking_pixel_url` text NOT NULL,
	`click_redirect_base` text NOT NULL,
	`opened` integer DEFAULT 0 NOT NULL,
	`opened_at` integer,
	`clicked` integer DEFAULT 0 NOT NULL,
	`clicked_at` integer,
	`click_urls` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `email_tracking_events` (
	`id` text PRIMARY KEY NOT NULL,
	`message_id` text NOT NULL,
	`lead_id` text,
	`event_type` text NOT NULL,
	`tracking_url` text,
	`ip_address` text,
	`user_agent` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_tracking_message` ON `email_tracking_events` (`message_id`);--> statement-breakpoint
CREATE INDEX `idx_tracking_type` ON `email_tracking_events` (`event_type`);--> statement-breakpoint
CREATE INDEX `idx_tracking_time` ON `email_tracking_events` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_tracking_lead` ON `email_tracking_events` (`lead_id`);--> statement-breakpoint
CREATE TABLE `email_unsubscribes` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`lead_id` text,
	`source` text,
	`reason` text,
	`unsubscribed_at` integer NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `execution_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`job_id` text,
	`task_type` text NOT NULL,
	`status` text NOT NULL,
	`log_message` text NOT NULL,
	`screenshot_path` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `external_webhooks` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`target_url` text NOT NULL,
	`event_types` text NOT NULL,
	`auth_type` text DEFAULT 'none',
	`auth_value` text,
	`active` integer DEFAULT true,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_ext_webhook_active` ON `external_webhooks` (`active`);--> statement-breakpoint
CREATE TABLE `imap_folders` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`name` text NOT NULL,
	`path` text NOT NULL,
	`delimiter` text,
	`type` text,
	`message_count` integer DEFAULT 0,
	`unread_count` integer DEFAULT 0,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `lead_assignments` (
	`id` text PRIMARY KEY NOT NULL,
	`lead_id` text NOT NULL,
	`assignee` text NOT NULL,
	`assigned_at` integer NOT NULL,
	`assigned_by` text NOT NULL,
	`rule_id` text
);
--> statement-breakpoint
CREATE INDEX `idx_assign_lead` ON `lead_assignments` (`lead_id`);--> statement-breakpoint
CREATE INDEX `idx_assign_assignee` ON `lead_assignments` (`assignee`);--> statement-breakpoint
CREATE TABLE `lead_reminders` (
	`id` text PRIMARY KEY NOT NULL,
	`lead_id` text NOT NULL,
	`title` text NOT NULL,
	`due_at` integer NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `lead_routing_rules` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`field` text NOT NULL,
	`operator` text NOT NULL,
	`value` text NOT NULL,
	`assign_to` text NOT NULL,
	`priority` integer DEFAULT 0,
	`active` integer DEFAULT true,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_routing_field` ON `lead_routing_rules` (`field`);--> statement-breakpoint
CREATE INDEX `idx_routing_active` ON `lead_routing_rules` (`active`);--> statement-breakpoint
CREATE TABLE `proxy_pool` (
	`id` text PRIMARY KEY NOT NULL,
	`host` text NOT NULL,
	`port` integer NOT NULL,
	`username` text,
	`password` text,
	`status` text DEFAULT 'active',
	`failure_count` integer DEFAULT 0,
	`cooldown_until` integer,
	`last_checked_at` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_proxy_host_port` ON `proxy_pool` (`host`,`port`);--> statement-breakpoint
CREATE TABLE `read_receipts` (
	`id` text PRIMARY KEY NOT NULL,
	`message_id` text NOT NULL,
	`thread_id` text NOT NULL,
	`account_id` text NOT NULL,
	`lead_id` text,
	`recipient` text NOT NULL,
	`read` integer DEFAULT 0 NOT NULL,
	`read_at` integer,
	`user_agent` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `retry_policies` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`strategy` text DEFAULT 'exponential',
	`max_attempts` integer DEFAULT 5,
	`base_delay_ms` integer DEFAULT 5000,
	`max_delay_ms` integer DEFAULT 3600000,
	`jitter` integer DEFAULT true,
	`retryable_errors` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `revenue_attribution` (
	`id` text PRIMARY KEY NOT NULL,
	`lead_id` text,
	`campaign_id` text,
	`source` text,
	`rep` text,
	`deal_value` real DEFAULT 0,
	`status` text DEFAULT 'open',
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_revenue_source` ON `revenue_attribution` (`source`);--> statement-breakpoint
CREATE INDEX `idx_revenue_campaign` ON `revenue_attribution` (`campaign_id`);--> statement-breakpoint
CREATE INDEX `idx_revenue_rep` ON `revenue_attribution` (`rep`);--> statement-breakpoint
CREATE INDEX `idx_revenue_lead` ON `revenue_attribution` (`lead_id`);--> statement-breakpoint
CREATE TABLE `saved_views` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`filters_json` text NOT NULL,
	`columns_json` text NOT NULL,
	`sort_json` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `scheduled_sends` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`lead_id` text,
	`to` text NOT NULL,
	`subject` text NOT NULL,
	`body` text NOT NULL,
	`body_html` text,
	`send_at` integer NOT NULL,
	`timezone` text DEFAULT 'UTC',
	`status` text DEFAULT 'scheduled',
	`sent_at` integer,
	`error` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `sender_reputation` (
	`id` text PRIMARY KEY NOT NULL,
	`domain` text NOT NULL,
	`account_id` text NOT NULL,
	`ip_address` text,
	`spf_status` text,
	`dkim_status` text,
	`dmarc_status` text,
	`spam_trap_hits` integer DEFAULT 0,
	`complaint_rate` real DEFAULT 0,
	`bounce_rate` real DEFAULT 0,
	`reputation_score` real DEFAULT 100,
	`last_checked_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `sentiment_analyses` (
	`id` text PRIMARY KEY NOT NULL,
	`message_id` text,
	`lead_id` text,
	`sentiment` text NOT NULL,
	`confidence` real,
	`raw_text` text,
	`analyzed_at` integer NOT NULL,
	`model_used` text
);
--> statement-breakpoint
CREATE INDEX `idx_sentiment_message` ON `sentiment_analyses` (`message_id`);--> statement-breakpoint
CREATE INDEX `idx_sentiment_lead` ON `sentiment_analyses` (`lead_id`);--> statement-breakpoint
CREATE INDEX `idx_sentiment_time` ON `sentiment_analyses` (`analyzed_at`);--> statement-breakpoint
CREATE TABLE `sla_escalations` (
	`id` text PRIMARY KEY NOT NULL,
	`sla_timer_id` text NOT NULL,
	`lead_id` text NOT NULL,
	`triggered_at` integer NOT NULL,
	`due_at` integer NOT NULL,
	`escalated` integer DEFAULT false,
	`escalated_at` integer,
	`status` text DEFAULT 'pending'
);
--> statement-breakpoint
CREATE INDEX `idx_sla_esc_sla` ON `sla_escalations` (`sla_timer_id`);--> statement-breakpoint
CREATE INDEX `idx_sla_esc_due` ON `sla_escalations` (`due_at`);--> statement-breakpoint
CREATE INDEX `idx_sla_esc_status` ON `sla_escalations` (`status`);--> statement-breakpoint
CREATE INDEX `idx_sla_esc_lead` ON `sla_escalations` (`lead_id`);--> statement-breakpoint
CREATE TABLE `sla_timers` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`lead_status` text NOT NULL,
	`trigger_event` text NOT NULL,
	`response_hours` integer DEFAULT 24,
	`escalation_action` text NOT NULL,
	`escalation_target` text,
	`active` integer DEFAULT true,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_sla_status` ON `sla_timers` (`lead_status`);--> statement-breakpoint
CREATE INDEX `idx_sla_active` ON `sla_timers` (`active`);--> statement-breakpoint
CREATE TABLE `slack_notifications` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`webhook_url` text NOT NULL,
	`channel` text,
	`event_types` text NOT NULL,
	`active` integer DEFAULT true,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_slack_active` ON `slack_notifications` (`active`);--> statement-breakpoint
CREATE TABLE `spam_scores` (
	`id` text PRIMARY KEY NOT NULL,
	`message_id` text NOT NULL,
	`account_id` text NOT NULL,
	`score` integer NOT NULL,
	`grade` text NOT NULL,
	`flags` text,
	`suggestions` text,
	`spam_trap_hit` integer DEFAULT 0 NOT NULL,
	`deliverability_risk` text DEFAULT 'low',
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `template_analytics` (
	`id` text PRIMARY KEY NOT NULL,
	`template_id` text NOT NULL,
	`sent_count` integer DEFAULT 0 NOT NULL,
	`opened_count` integer DEFAULT 0 NOT NULL,
	`clicked_count` integer DEFAULT 0 NOT NULL,
	`replied_count` integer DEFAULT 0 NOT NULL,
	`bounced_count` integer DEFAULT 0 NOT NULL,
	`unsubscribed_count` integer DEFAULT 0 NOT NULL,
	`open_rate` real DEFAULT 0,
	`click_rate` real DEFAULT 0,
	`reply_rate` real DEFAULT 0,
	`bounce_rate` real DEFAULT 0,
	`period_start` integer NOT NULL,
	`period_end` integer NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `webhook_deliveries` (
	`id` text PRIMARY KEY NOT NULL,
	`endpoint_id` text NOT NULL,
	`payload` text,
	`response_status` integer,
	`response_body` text,
	`success` integer DEFAULT false,
	`delivered_at` integer NOT NULL,
	`error` text
);
--> statement-breakpoint
CREATE INDEX `idx_webhook_deliv_endpoint` ON `webhook_deliveries` (`endpoint_id`);--> statement-breakpoint
CREATE INDEX `idx_webhook_deliv_time` ON `webhook_deliveries` (`delivered_at`);--> statement-breakpoint
CREATE TABLE `webhook_endpoints` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`event_type` text NOT NULL,
	`workflow_id` text,
	`secret` text,
	`active` integer DEFAULT true,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_webhook_event` ON `webhook_endpoints` (`event_type`);--> statement-breakpoint
CREATE UNIQUE INDEX `idx_webhook_name` ON `webhook_endpoints` (`name`);--> statement-breakpoint
CREATE TABLE `workflow_execution_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`execution_id` text NOT NULL,
	`node_id` text,
	`level` text NOT NULL,
	`message` text NOT NULL,
	`timestamp` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_wf_logs_execution` ON `workflow_execution_logs` (`execution_id`);--> statement-breakpoint
CREATE INDEX `idx_wf_logs_time` ON `workflow_execution_logs` (`timestamp`);--> statement-breakpoint
CREATE TABLE `workflow_executions` (
	`id` text PRIMARY KEY NOT NULL,
	`workflow_id` text NOT NULL,
	`status` text NOT NULL,
	`triggered_by` text NOT NULL,
	`trigger_data` text,
	`start_time` integer NOT NULL,
	`end_time` integer,
	`context_json` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_wf_exec_workflow` ON `workflow_executions` (`workflow_id`);--> statement-breakpoint
CREATE INDEX `idx_wf_exec_status` ON `workflow_executions` (`status`);--> statement-breakpoint
CREATE INDEX `idx_wf_exec_created` ON `workflow_executions` (`created_at`);--> statement-breakpoint
CREATE TABLE `workflow_templates` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL,
	`description` text,
	`nodes_json` text NOT NULL,
	`connections_json` text NOT NULL,
	`is_built_in` integer DEFAULT false,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_wf_template_category` ON `workflow_templates` (`category`);--> statement-breakpoint
CREATE TABLE `workflows` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`nodes_json` text NOT NULL,
	`connections_json` text NOT NULL,
	`active` integer DEFAULT false,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE `email_accounts` ADD `display_name` text;--> statement-breakpoint
ALTER TABLE `email_accounts` ADD `signature` text;--> statement-breakpoint
ALTER TABLE `email_accounts` ADD `imap_host` text;--> statement-breakpoint
ALTER TABLE `email_accounts` ADD `imap_port` integer;--> statement-breakpoint
ALTER TABLE `email_accounts` ADD `smtp_host` text;--> statement-breakpoint
ALTER TABLE `email_accounts` ADD `smtp_port` integer;--> statement-breakpoint
ALTER TABLE `leads` ADD `territory` text;--> statement-breakpoint
ALTER TABLE `leads` ADD `do_not_contact` integer DEFAULT false;--> statement-breakpoint
ALTER TABLE `leads` ADD `next_follow_up_at` integer;--> statement-breakpoint
ALTER TABLE `leads` ADD `engagement_score` integer;--> statement-breakpoint
ALTER TABLE `leads` ADD `nurturing_score` integer;--> statement-breakpoint
ALTER TABLE `leads` ADD `forecast_value` integer;--> statement-breakpoint
ALTER TABLE `leads` ADD `win_loss_reason` text;--> statement-breakpoint
ALTER TABLE `leads` ADD `referral_source` text;--> statement-breakpoint
CREATE INDEX `idx_leads_territory` ON `leads` (`territory`);--> statement-breakpoint
CREATE INDEX `idx_leads_owner` ON `leads` (`owner`);--> statement-breakpoint
CREATE INDEX `idx_leads_next_follow_up` ON `leads` (`next_follow_up_at`);--> statement-breakpoint
ALTER TABLE `messages` ADD `body_html` text;--> statement-breakpoint
ALTER TABLE `messages` ADD `message_id` text;--> statement-breakpoint
ALTER TABLE `messages` ADD `in_reply_to` text;--> statement-breakpoint
ALTER TABLE `messages` ADD `references` text;--> statement-breakpoint
ALTER TABLE `messages` ADD `uid` integer;