CREATE TABLE `app_state` (
	`id` integer PRIMARY KEY NOT NULL,
	`version` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
INSERT OR IGNORE INTO `app_state` (`id`, `version`) VALUES (1, 0);
