-- Initial schema migration
CREATE TABLE IF NOT EXISTS `users` (
  `id` text PRIMARY KEY NOT NULL,
  `username` text NOT NULL,
  `password` text NOT NULL,
  `is_admin` integer DEFAULT false,
  `created_at` integer
);

CREATE UNIQUE INDEX IF NOT EXISTS `users_username_unique` ON `users` (`username`);

CREATE TABLE IF NOT EXISTS `characters` (
  `id` text PRIMARY KEY NOT NULL,
  `user_id` text NOT NULL,
  `name` text NOT NULL,
  `level` integer DEFAULT 1,
  `experience` integer DEFAULT 0,
  `class` text,
  `perk` text,
  `eon` text,
  `merit_points` integer DEFAULT 0,
  `eon_points` integer DEFAULT 0,
  `eon_xp` integer DEFAULT 0,
  `image_url` text,
  `is_alive` integer DEFAULT true,
  `death_cause` text,
  `created_at` integer,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);

CREATE UNIQUE INDEX IF NOT EXISTS `characters_name_unique` ON `characters` (`name`);

CREATE TABLE IF NOT EXISTS `skills` (
  `id` text PRIMARY KEY NOT NULL,
  `name` text NOT NULL,
  `description` text NOT NULL,
  `cost` integer DEFAULT 50,
  `currency_type` text DEFAULT 'merit',
  `required_level` integer DEFAULT 1,
  `is_active` integer DEFAULT true
);

CREATE UNIQUE INDEX IF NOT EXISTS `skills_name_unique` ON `skills` (`name`);

CREATE TABLE IF NOT EXISTS `character_skills` (
  `id` text PRIMARY KEY NOT NULL,
  `character_id` text NOT NULL,
  `skill_id` text NOT NULL,
  `acquired_at` integer,
  FOREIGN KEY (`character_id`) REFERENCES `characters`(`id`) ON UPDATE no action ON DELETE no action,
  FOREIGN KEY (`skill_id`) REFERENCES `skills`(`id`) ON UPDATE no action ON DELETE no action
);

CREATE TABLE IF NOT EXISTS `quests` (
  `id` text PRIMARY KEY NOT NULL,
  `name` text NOT NULL,
  `description` text NOT NULL,
  `difficulty` text DEFAULT 'normal',
  `reward_merit` integer DEFAULT 50,
  `reward_eon` integer DEFAULT 0,
  `reward_exp` integer DEFAULT 100,
  `is_active` integer DEFAULT true
);

CREATE TABLE IF NOT EXISTS `character_quests` (
  `id` text PRIMARY KEY NOT NULL,
  `character_id` text NOT NULL,
  `quest_id` text NOT NULL,
  `status` text DEFAULT 'in_progress',
  `started_at` integer,
  `completed_at` integer,
  FOREIGN KEY (`character_id`) REFERENCES `characters`(`id`) ON UPDATE no action ON DELETE no action,
  FOREIGN KEY (`quest_id`) REFERENCES `quests`(`id`) ON UPDATE no action ON DELETE no action
);

CREATE TABLE IF NOT EXISTS `shop_items` (
  `id` text PRIMARY KEY NOT NULL,
  `name` text NOT NULL,
  `description` text NOT NULL,
  `price` integer DEFAULT 25,
  `currency_type` text DEFAULT 'merit',
  `category` text DEFAULT 'consumable',
  `is_active` integer DEFAULT true
);

CREATE TABLE IF NOT EXISTS `character_inventory` (
  `id` text PRIMARY KEY NOT NULL,
  `character_id` text NOT NULL,
  `item_id` text NOT NULL,
  `quantity` integer DEFAULT 1,
  FOREIGN KEY (`character_id`) REFERENCES `characters`(`id`) ON UPDATE no action ON DELETE no action,
  FOREIGN KEY (`item_id`) REFERENCES `shop_items`(`id`) ON UPDATE no action ON DELETE no action
);

CREATE TABLE IF NOT EXISTS `market_listings` (
  `id` text PRIMARY KEY NOT NULL,
  `seller_id` text NOT NULL,
  `item_id` text NOT NULL,
  `quantity` integer DEFAULT 1,
  `price` integer NOT NULL,
  `currency_type` text DEFAULT 'merit',
  `is_active` integer DEFAULT true,
  `created_at` integer,
  FOREIGN KEY (`seller_id`) REFERENCES `characters`(`id`) ON UPDATE no action ON DELETE no action,
  FOREIGN KEY (`item_id`) REFERENCES `shop_items`(`id`) ON UPDATE no action ON DELETE no action
);

CREATE TABLE IF NOT EXISTS `trades` (
  `id` text PRIMARY KEY NOT NULL,
  `from_character_id` text NOT NULL,
  `to_character_id` text NOT NULL,
  `status` text DEFAULT 'pending',
  `created_at` integer,
  FOREIGN KEY (`from_character_id`) REFERENCES `characters`(`id`) ON UPDATE no action ON DELETE no action,
  FOREIGN KEY (`to_character_id`) REFERENCES `characters`(`id`) ON UPDATE no action ON DELETE no action
);

CREATE TABLE IF NOT EXISTS `trade_items` (
  `id` text PRIMARY KEY NOT NULL,
  `trade_id` text NOT NULL,
  `inventory_id` text NOT NULL,
  `from_sender` integer DEFAULT true,
  FOREIGN KEY (`trade_id`) REFERENCES `trades`(`id`) ON UPDATE no action ON DELETE no action,
  FOREIGN KEY (`inventory_id`) REFERENCES `character_inventory`(`id`) ON UPDATE no action ON DELETE no action
);

CREATE TABLE IF NOT EXISTS `messages` (
  `id` text PRIMARY KEY NOT NULL,
  `sender_id` text NOT NULL,
  `receiver_id` text,
  `content` text NOT NULL,
  `image_url` text,
  `reply_to_id` text,
  `is_read` integer DEFAULT false,
  `created_at` integer,
  FOREIGN KEY (`sender_id`) REFERENCES `characters`(`id`) ON UPDATE no action ON DELETE no action,
  FOREIGN KEY (`receiver_id`) REFERENCES `characters`(`id`) ON UPDATE no action ON DELETE no action
);

CREATE TABLE IF NOT EXISTS `friendships` (
  `id` text PRIMARY KEY NOT NULL,
  `requester_id` text NOT NULL,
  `addressee_id` text NOT NULL,
  `status` text DEFAULT 'pending',
  `created_at` integer,
  FOREIGN KEY (`requester_id`) REFERENCES `characters`(`id`) ON UPDATE no action ON DELETE no action,
  FOREIGN KEY (`addressee_id`) REFERENCES `characters`(`id`) ON UPDATE no action ON DELETE no action
);
