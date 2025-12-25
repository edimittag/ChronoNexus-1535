import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core"

// Users table - for authentication
export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  username: text('username').notNull().unique(),
  password: text('password').notNull(),
  isAdmin: integer('is_admin', { mode: 'boolean' }).default(false),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
})

// Characters table
export const characters = sqliteTable('characters', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  name: text('name').notNull().unique(),
  level: integer('level').default(1),
  experience: integer('experience').default(0),
  health: integer('health').default(100),
  maxHealth: integer('max_health').default(100),
  gold: integer('gold').default(100),
  imageUrl: text('image_url'),
  isAlive: integer('is_alive', { mode: 'boolean' }).default(true),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
})

// Skills table - global skills available
export const skills = sqliteTable('skills', {
  id: text('id').primaryKey(),
  name: text('name').notNull().unique(),
  description: text('description').notNull(),
  cost: integer('cost').default(50),
  requiredLevel: integer('required_level').default(1),
  isActive: integer('is_active', { mode: 'boolean' }).default(true),
})

// Character Skills - skills owned by characters
export const characterSkills = sqliteTable('character_skills', {
  id: text('id').primaryKey(),
  characterId: text('character_id').notNull().references(() => characters.id),
  skillId: text('skill_id').notNull().references(() => skills.id),
  acquiredAt: integer('acquired_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
})

// Quests table - global quests
export const quests = sqliteTable('quests', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  difficulty: text('difficulty').default('normal'), // easy, normal, hard, legendary
  rewardGold: integer('reward_gold').default(50),
  rewardExp: integer('reward_exp').default(100),
  isActive: integer('is_active', { mode: 'boolean' }).default(true),
})

// Character Quests - quest progress per character
export const characterQuests = sqliteTable('character_quests', {
  id: text('id').primaryKey(),
  characterId: text('character_id').notNull().references(() => characters.id),
  questId: text('quest_id').notNull().references(() => quests.id),
  status: text('status').default('in_progress'), // in_progress, completed, failed
  startedAt: integer('started_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
  completedAt: integer('completed_at', { mode: 'timestamp' }),
})

// Shop Items - items available in the shop
export const shopItems = sqliteTable('shop_items', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  price: integer('price').default(25),
  category: text('category').default('consumable'), // consumable, equipment, material
  isActive: integer('is_active', { mode: 'boolean' }).default(true),
})

// Character Inventory - items owned by characters
export const characterInventory = sqliteTable('character_inventory', {
  id: text('id').primaryKey(),
  characterId: text('character_id').notNull().references(() => characters.id),
  itemId: text('item_id').notNull().references(() => shopItems.id),
  quantity: integer('quantity').default(1),
})

// Market Listings - player-to-player market
export const marketListings = sqliteTable('market_listings', {
  id: text('id').primaryKey(),
  sellerId: text('seller_id').notNull().references(() => characters.id),
  itemId: text('item_id').notNull().references(() => shopItems.id),
  quantity: integer('quantity').default(1),
  price: integer('price').notNull(),
  isActive: integer('is_active', { mode: 'boolean' }).default(true),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
})

// Trades - player-to-player trades
export const trades = sqliteTable('trades', {
  id: text('id').primaryKey(),
  fromCharacterId: text('from_character_id').notNull().references(() => characters.id),
  toCharacterId: text('to_character_id').notNull().references(() => characters.id),
  status: text('status').default('pending'), // pending, accepted, rejected, cancelled
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
})

// Trade Items - items included in a trade
export const tradeItems = sqliteTable('trade_items', {
  id: text('id').primaryKey(),
  tradeId: text('trade_id').notNull().references(() => trades.id),
  inventoryId: text('inventory_id').notNull().references(() => characterInventory.id),
  fromSender: integer('from_sender', { mode: 'boolean' }).default(true),
})

// Messages - global and private chat
export const messages = sqliteTable('messages', {
  id: text('id').primaryKey(),
  senderId: text('sender_id').notNull().references(() => characters.id),
  receiverId: text('receiver_id').references(() => characters.id), // null for global messages
  content: text('content').notNull(),
  imageUrl: text('image_url'),
  replyToId: text('reply_to_id'),
  isRead: integer('is_read', { mode: 'boolean' }).default(false),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
})

// Friendships - friend relationships
export const friendships = sqliteTable('friendships', {
  id: text('id').primaryKey(),
  requesterId: text('requester_id').notNull().references(() => characters.id),
  addresseeId: text('addressee_id').notNull().references(() => characters.id),
  status: text('status').default('pending'), // pending, accepted, rejected
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
})

// Types for TypeScript
export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert
export type Character = typeof characters.$inferSelect
export type NewCharacter = typeof characters.$inferInsert
export type Skill = typeof skills.$inferSelect
export type Quest = typeof quests.$inferSelect
export type ShopItem = typeof shopItems.$inferSelect
export type Message = typeof messages.$inferSelect
export type Trade = typeof trades.$inferSelect
export type MarketListing = typeof marketListings.$inferSelect
export type Friendship = typeof friendships.$inferSelect
