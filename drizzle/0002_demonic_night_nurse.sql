CREATE TABLE `analytics_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventType` varchar(32) NOT NULL,
	`userId` int,
	`guestId` varchar(64),
	`score` int,
	`level` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `analytics_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `guest_leaderboard_entries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`guestId` varchar(64) NOT NULL,
	`name` varchar(40) NOT NULL DEFAULT 'PLAYER',
	`bestScore` int NOT NULL DEFAULT 0,
	`bestLevel` int NOT NULL DEFAULT 1,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `guest_leaderboard_entries_id` PRIMARY KEY(`id`),
	CONSTRAINT `guest_leaderboard_entries_guestId_unique` UNIQUE(`guestId`)
);
--> statement-breakpoint
CREATE INDEX `analytics_events_eventType_idx` ON `analytics_events` (`eventType`);--> statement-breakpoint
CREATE INDEX `analytics_events_createdAt_idx` ON `analytics_events` (`createdAt`);--> statement-breakpoint
CREATE INDEX `guest_leaderboard_guestId_idx` ON `guest_leaderboard_entries` (`guestId`);