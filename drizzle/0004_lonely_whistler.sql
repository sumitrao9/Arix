CREATE TABLE `scoring_rules` (
	`id` text PRIMARY KEY NOT NULL,
	`condition_type` text NOT NULL,
	`value` text,
	`tag` text NOT NULL,
	`priority` text NOT NULL,
	`points` integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE `leads` ADD `screenshot_path` text;