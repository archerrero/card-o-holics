CREATE TABLE `friendships` (
	`requester_id` varchar(36) NOT NULL,
	`addressee_id` varchar(36) NOT NULL,
	`status` varchar(191) NOT NULL,
	`created_at` datetime(3) NOT NULL,
	CONSTRAINT `friendships_requester_id_addressee_id_pk` PRIMARY KEY(`requester_id`,`addressee_id`)
);
--> statement-breakpoint
CREATE TABLE `identities` (
	`provider` varchar(191) NOT NULL,
	`subject` varchar(255) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	CONSTRAINT `identities_provider_subject_pk` PRIMARY KEY(`provider`,`subject`)
);
--> statement-breakpoint
CREATE TABLE `notices` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`kind` varchar(191) NOT NULL,
	`body` text NOT NULL,
	`created_at` datetime(3) NOT NULL,
	`seen_at` datetime(3),
	CONSTRAINT `notices_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `oidc_logins` (
	`state` varchar(255) NOT NULL,
	`provider` varchar(191) NOT NULL,
	`code_verifier` varchar(255) NOT NULL,
	`nonce` text,
	`redirect_to` text,
	`link_user_id` varchar(36),
	`link_session_id` varchar(255),
	`created_at` datetime(3) NOT NULL,
	`expires_at` datetime(3) NOT NULL,
	CONSTRAINT `oidc_logins_state` PRIMARY KEY(`state`)
);
--> statement-breakpoint
CREATE TABLE `recent_players` (
	`user_id` varchar(36) NOT NULL,
	`other_id` varchar(36) NOT NULL,
	`played_at` datetime(3) NOT NULL,
	CONSTRAINT `recent_players_user_id_other_id_pk` PRIMARY KEY(`user_id`,`other_id`)
);
--> statement-breakpoint
CREATE TABLE `saved_tables` (
	`id` varchar(36) NOT NULL,
	`owner_id` varchar(36) NOT NULL,
	`name` varchar(191) NOT NULL,
	`code` varchar(191) NOT NULL,
	`game_id` varchar(191) NOT NULL,
	`seat_count` int NOT NULL,
	`listed` boolean NOT NULL,
	`created_at` datetime(3) NOT NULL,
	CONSTRAINT `saved_tables_id` PRIMARY KEY(`id`),
	CONSTRAINT `saved_tables_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` varchar(255) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`created_at` datetime(3) NOT NULL,
	`expires_at` datetime(3) NOT NULL,
	`last_active_at` datetime(3) NOT NULL,
	`mfa` enum('pending','verified'),
	`metadata` json,
	CONSTRAINT `sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` varchar(36) NOT NULL,
	`email` varchar(255) NOT NULL,
	`email_verified` boolean NOT NULL DEFAULT false,
	`password_hash` text,
	`nickname` varchar(191) NOT NULL,
	`nickname_lower` varchar(191) GENERATED ALWAYS AS ((lower(`nickname`))) STORED,
	`bio` text,
	`avatar_url` text,
	`admin` boolean NOT NULL DEFAULT false,
	`bot_url` text,
	`created_at` datetime(3) NOT NULL,
	`updated_at` datetime(3) NOT NULL,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_email_unique` UNIQUE(`email`),
	CONSTRAINT `users_nickname_lower_idx` UNIQUE(`nickname_lower`)
);
--> statement-breakpoint
ALTER TABLE `friendships` ADD CONSTRAINT `friendships_requester_id_users_id_fk` FOREIGN KEY (`requester_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `friendships` ADD CONSTRAINT `friendships_addressee_id_users_id_fk` FOREIGN KEY (`addressee_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `identities` ADD CONSTRAINT `identities_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notices` ADD CONSTRAINT `notices_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `recent_players` ADD CONSTRAINT `recent_players_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `recent_players` ADD CONSTRAINT `recent_players_other_id_users_id_fk` FOREIGN KEY (`other_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `friendships_addressee_id_idx` ON `friendships` (`addressee_id`);--> statement-breakpoint
CREATE INDEX `identities_user_id_idx` ON `identities` (`user_id`);--> statement-breakpoint
CREATE INDEX `notices_user_id_idx` ON `notices` (`user_id`);--> statement-breakpoint
CREATE INDEX `oidc_logins_expires_at_idx` ON `oidc_logins` (`expires_at`);--> statement-breakpoint
CREATE INDEX `recent_players_user_id_idx` ON `recent_players` (`user_id`);--> statement-breakpoint
CREATE INDEX `sessions_user_id_idx` ON `sessions` (`user_id`);--> statement-breakpoint
CREATE INDEX `sessions_expires_at_idx` ON `sessions` (`expires_at`);
--> statement-breakpoint
UPDATE `users` SET `admin` = 1 WHERE lower(`email`) = 'argntm@gmail.com';