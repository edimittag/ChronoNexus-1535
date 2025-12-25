import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { drizzle } from 'drizzle-orm/d1';
import { eq, and, or, desc, isNull, ne, sql } from 'drizzle-orm';
import * as schema from './database/schema';

type Bindings = {
  DB: D1Database;
  BUCKET: R2Bucket;
  ADMIN_PASSWORD?: string;
  VITE_BASE_URL?: string;
}

type Variables = {
  db: ReturnType<typeof drizzle<typeof schema>>;
}

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>()
  .basePath('api');

// Middleware
app.use(cors({ origin: '*' }));

app.use('*', async (c, next) => {
  const db = drizzle(c.env.DB, { schema });
  c.set('db', db);
  await next();
});

// Helper to generate IDs
const generateId = () => crypto.randomUUID();

// ============ AUTH ROUTES ============

// Register
app.post('/auth/register', async (c) => {
  const db = c.get('db');
  const { username, password } = await c.req.json();
  
  if (!username || !password) {
    return c.json({ error: 'Username and password required' }, 400);
  }
  
  const existing = await db.select().from(schema.users).where(eq(schema.users.username, username)).get();
  if (existing) {
    return c.json({ error: 'Username already exists' }, 400);
  }
  
  const user = {
    id: generateId(),
    username,
    password, // In production, hash this!
    isAdmin: false,
  };
  
  await db.insert(schema.users).values(user);
  return c.json({ id: user.id, username: user.username, isAdmin: user.isAdmin });
});

// Login
app.post('/auth/login', async (c) => {
  const db = c.get('db');
  const { username, password } = await c.req.json();
  
  const user = await db.select().from(schema.users)
    .where(and(eq(schema.users.username, username), eq(schema.users.password, password)))
    .get();
    
  if (!user) {
    return c.json({ error: 'Invalid credentials' }, 401);
  }
  
  return c.json({ id: user.id, username: user.username, isAdmin: user.isAdmin });
});

// Admin login
// NOTE: Password '101223' is hardcoded by explicit user request
app.post('/auth/admin', async (c) => {
  const db = c.get('db');
  const { userId, password } = await c.req.json();
  // Hardcoded password by user request
  const adminPassword = '101223';
  
  if (password !== adminPassword) {
    return c.json({ error: 'Invalid admin password' }, 401);
  }
  
  await db.update(schema.users).set({ isAdmin: true }).where(eq(schema.users.id, userId));
  return c.json({ success: true });
});

// ============ USER ROUTES ============

app.get('/users', async (c) => {
  const db = c.get('db');
  const users = await db.select({
    id: schema.users.id,
    username: schema.users.username,
    isAdmin: schema.users.isAdmin,
    createdAt: schema.users.createdAt,
  }).from(schema.users);
  return c.json(users);
});

app.get('/users/:id', async (c) => {
  const db = c.get('db');
  const user = await db.select({
    id: schema.users.id,
    username: schema.users.username,
    isAdmin: schema.users.isAdmin,
    createdAt: schema.users.createdAt,
  }).from(schema.users).where(eq(schema.users.id, c.req.param('id'))).get();
  
  if (!user) return c.json({ error: 'User not found' }, 404);
  return c.json(user);
});

// ============ CHARACTER ROUTES ============

app.get('/characters', async (c) => {
  const db = c.get('db');
  const userId = c.req.query('userId');
  
  let query = db.select().from(schema.characters);
  if (userId) {
    const chars = await db.select().from(schema.characters).where(eq(schema.characters.userId, userId));
    return c.json(chars);
  }
  
  const characters = await query;
  return c.json(characters);
});

app.get('/characters/:id', async (c) => {
  const db = c.get('db');
  const character = await db.select().from(schema.characters)
    .where(eq(schema.characters.id, c.req.param('id'))).get();
  
  if (!character) return c.json({ error: 'Character not found' }, 404);
  return c.json(character);
});

app.post('/characters', async (c) => {
  const db = c.get('db');
  const data = await c.req.json();
  
  const existing = await db.select().from(schema.characters)
    .where(eq(schema.characters.name, data.name)).get();
  if (existing) {
    return c.json({ error: 'Character name already taken' }, 400);
  }
  
  const character = {
    id: generateId(),
    userId: data.userId,
    name: data.name,
    level: 1,
    experience: 0,
    class: data.class || null,
    perk: data.perk || null,
    eon: null, // Admin-assigned
    meritPoints: 0,
    eonPoints: 0,
    eonXP: 0,
    isAlive: true,
  };
  
  await db.insert(schema.characters).values(character);
  return c.json(character);
});

app.patch('/characters/:id', async (c) => {
  const db = c.get('db');
  const data = await c.req.json();
  
  await db.update(schema.characters).set(data).where(eq(schema.characters.id, c.req.param('id')));
  const updated = await db.select().from(schema.characters)
    .where(eq(schema.characters.id, c.req.param('id'))).get();
  return c.json(updated);
});

app.delete('/characters/:id', async (c) => {
  const db = c.get('db');
  await db.delete(schema.characters).where(eq(schema.characters.id, c.req.param('id')));
  return c.json({ success: true });
});

// Kill character - now accepts deathCause and can be called by character owner
app.post('/characters/:id/kill', async (c) => {
  const db = c.get('db');
  const { deathCause } = await c.req.json().catch(() => ({}));
  await db.update(schema.characters)
    .set({ isAlive: false, deathCause: deathCause || null })
    .where(eq(schema.characters.id, c.req.param('id')));
  return c.json({ success: true });
});

// Revive character (admin only)
app.post('/characters/:id/revive', async (c) => {
  const db = c.get('db');
  await db.update(schema.characters)
    .set({ isAlive: true, deathCause: null })
    .where(eq(schema.characters.id, c.req.param('id')));
  return c.json({ success: true });
});

// Upload character image
app.post('/characters/:id/image', async (c) => {
  const formData = await c.req.formData();
  const file = formData.get('image') as File;
  
  if (!file) {
    return c.json({ error: 'No image provided' }, 400);
  }
  
  const charId = c.req.param('id');
  const ext = file.name.split('.').pop();
  const key = `characters/${charId}.${ext}`;
  
  await c.env.BUCKET.put(key, await file.arrayBuffer(), {
    httpMetadata: { contentType: file.type },
  });
  
  const imageUrl = `/api/images/${key}`;
  const db = c.get('db');
  await db.update(schema.characters).set({ imageUrl }).where(eq(schema.characters.id, charId));
  
  return c.json({ imageUrl });
});

// Serve images from R2
app.get('/images/*', async (c) => {
  const path = c.req.path.replace('/api/images/', '');
  const object = await c.env.BUCKET.get(path);
  
  if (!object) {
    return c.json({ error: 'Image not found' }, 404);
  }
  
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  
  return new Response(object.body, { headers });
});

// ============ SKILLS ROUTES ============

app.get('/skills', async (c) => {
  const db = c.get('db');
  const skills = await db.select().from(schema.skills);
  return c.json(skills);
});

app.post('/skills', async (c) => {
  const db = c.get('db');
  const data = await c.req.json();
  
  const skill = {
    id: generateId(),
    name: data.name,
    description: data.description,
    cost: data.cost || 50,
    requiredLevel: data.requiredLevel || 1,
    isActive: true,
  };
  
  await db.insert(schema.skills).values(skill);
  return c.json(skill);
});

app.patch('/skills/:id', async (c) => {
  const db = c.get('db');
  const data = await c.req.json();
  await db.update(schema.skills).set(data).where(eq(schema.skills.id, c.req.param('id')));
  return c.json({ success: true });
});

app.delete('/skills/:id', async (c) => {
  const db = c.get('db');
  await db.delete(schema.skills).where(eq(schema.skills.id, c.req.param('id')));
  return c.json({ success: true });
});

// Character skills
app.get('/characters/:id/skills', async (c) => {
  const db = c.get('db');
  const charId = c.req.param('id');
  
  const skills = await db.select({
    id: schema.skills.id,
    name: schema.skills.name,
    description: schema.skills.description,
    acquiredAt: schema.characterSkills.acquiredAt,
  })
  .from(schema.characterSkills)
  .innerJoin(schema.skills, eq(schema.characterSkills.skillId, schema.skills.id))
  .where(eq(schema.characterSkills.characterId, charId));
  
  return c.json(skills);
});

app.post('/characters/:id/skills/:skillId/buy', async (c) => {
  const db = c.get('db');
  const charId = c.req.param('id');
  const skillId = c.req.param('skillId');
  
  const character = await db.select().from(schema.characters).where(eq(schema.characters.id, charId)).get();
  const skill = await db.select().from(schema.skills).where(eq(schema.skills.id, skillId)).get();
  
  if (!character || !skill) {
    return c.json({ error: 'Character or skill not found' }, 404);
  }
  
  if (character.level! < skill.requiredLevel!) {
    return c.json({ error: 'Level too low' }, 400);
  }
  
  // Check currency based on skill's currency type
  const currencyType = skill.currencyType || 'merit';
  const characterFunds = currencyType === 'eon' ? character.eonPoints! : character.meritPoints!;
  
  if (characterFunds < skill.cost!) {
    return c.json({ error: `Not enough ${currencyType === 'eon' ? 'Eon Points' : 'Merit Points'}` }, 400);
  }
  
  const existing = await db.select().from(schema.characterSkills)
    .where(and(eq(schema.characterSkills.characterId, charId), eq(schema.characterSkills.skillId, skillId))).get();
  
  if (existing) {
    return c.json({ error: 'Skill already owned' }, 400);
  }
  
  // Deduct from appropriate currency
  const updateData = currencyType === 'eon' 
    ? { eonPoints: character.eonPoints! - skill.cost! }
    : { meritPoints: character.meritPoints! - skill.cost! };
  
  await db.update(schema.characters)
    .set(updateData)
    .where(eq(schema.characters.id, charId));
    
  await db.insert(schema.characterSkills).values({
    id: generateId(),
    characterId: charId,
    skillId,
  });
  
  return c.json({ success: true });
});

// ============ QUESTS ROUTES ============

app.get('/quests', async (c) => {
  const db = c.get('db');
  const quests = await db.select().from(schema.quests);
  return c.json(quests);
});

app.post('/quests', async (c) => {
  const db = c.get('db');
  const data = await c.req.json();
  
  const quest = {
    id: generateId(),
    name: data.name,
    description: data.description,
    difficulty: data.difficulty || 'normal',
    rewardMerit: data.rewardMerit || 50,
    rewardEon: data.rewardEon || 0,
    rewardExp: data.rewardExp || 100,
    isActive: true,
  };
  
  await db.insert(schema.quests).values(quest);
  return c.json(quest);
});

app.patch('/quests/:id', async (c) => {
  const db = c.get('db');
  const data = await c.req.json();
  await db.update(schema.quests).set(data).where(eq(schema.quests.id, c.req.param('id')));
  return c.json({ success: true });
});

app.delete('/quests/:id', async (c) => {
  const db = c.get('db');
  await db.delete(schema.quests).where(eq(schema.quests.id, c.req.param('id')));
  return c.json({ success: true });
});

// Character quests
app.get('/characters/:id/quests', async (c) => {
  const db = c.get('db');
  const charId = c.req.param('id');
  
  const quests = await db.select({
    id: schema.quests.id,
    name: schema.quests.name,
    description: schema.quests.description,
    difficulty: schema.quests.difficulty,
    rewardMerit: schema.quests.rewardMerit,
    rewardEon: schema.quests.rewardEon,
    rewardExp: schema.quests.rewardExp,
    status: schema.characterQuests.status,
    startedAt: schema.characterQuests.startedAt,
  })
  .from(schema.characterQuests)
  .innerJoin(schema.quests, eq(schema.characterQuests.questId, schema.quests.id))
  .where(eq(schema.characterQuests.characterId, charId));
  
  return c.json(quests);
});

app.post('/characters/:id/quests/:questId/accept', async (c) => {
  const db = c.get('db');
  const charId = c.req.param('id');
  const questId = c.req.param('questId');
  
  const existing = await db.select().from(schema.characterQuests)
    .where(and(eq(schema.characterQuests.characterId, charId), eq(schema.characterQuests.questId, questId))).get();
  
  if (existing) {
    return c.json({ error: 'Quest already accepted' }, 400);
  }
  
  await db.insert(schema.characterQuests).values({
    id: generateId(),
    characterId: charId,
    questId,
    status: 'in_progress',
  });
  
  return c.json({ success: true });
});

app.post('/characters/:id/quests/:questId/complete', async (c) => {
  const db = c.get('db');
  const charId = c.req.param('id');
  const questId = c.req.param('questId');
  
  const quest = await db.select().from(schema.quests).where(eq(schema.quests.id, questId)).get();
  const character = await db.select().from(schema.characters).where(eq(schema.characters.id, charId)).get();
  
  if (!quest || !character) {
    return c.json({ error: 'Quest or character not found' }, 404);
  }
  
  await db.update(schema.characterQuests)
    .set({ status: 'completed', completedAt: new Date() })
    .where(and(eq(schema.characterQuests.characterId, charId), eq(schema.characterQuests.questId, questId)));
  
  const newExp = character.experience! + quest.rewardExp!;
  const newMerit = character.meritPoints! + (quest.rewardMerit || 0);
  const newEon = character.eonPoints! + (quest.rewardEon || 0);
  const newLevel = Math.floor(newExp / 1000) + 1;
  
  await db.update(schema.characters)
    .set({ experience: newExp, meritPoints: newMerit, eonPoints: newEon, level: newLevel })
    .where(eq(schema.characters.id, charId));
  
  return c.json({ success: true, newExp, newMerit, newEon, newLevel });
});

app.post('/characters/:id/quests/:questId/fail', async (c) => {
  const db = c.get('db');
  await db.update(schema.characterQuests)
    .set({ status: 'failed' })
    .where(and(
      eq(schema.characterQuests.characterId, c.req.param('id')),
      eq(schema.characterQuests.questId, c.req.param('questId'))
    ));
  return c.json({ success: true });
});

// ============ SHOP ITEMS ROUTES ============

app.get('/shop', async (c) => {
  const db = c.get('db');
  const items = await db.select().from(schema.shopItems).where(eq(schema.shopItems.isActive, true));
  return c.json(items);
});

app.post('/shop', async (c) => {
  const db = c.get('db');
  const data = await c.req.json();
  
  const item = {
    id: generateId(),
    name: data.name,
    description: data.description,
    price: data.price || 25,
    currencyType: data.currencyType || 'merit',
    category: data.category || 'consumable',
    isActive: true,
  };
  
  await db.insert(schema.shopItems).values(item);
  return c.json(item);
});

app.patch('/shop/:id', async (c) => {
  const db = c.get('db');
  const data = await c.req.json();
  await db.update(schema.shopItems).set(data).where(eq(schema.shopItems.id, c.req.param('id')));
  return c.json({ success: true });
});

app.delete('/shop/:id', async (c) => {
  const db = c.get('db');
  await db.delete(schema.shopItems).where(eq(schema.shopItems.id, c.req.param('id')));
  return c.json({ success: true });
});

// Buy from shop
app.post('/characters/:id/shop/:itemId/buy', async (c) => {
  const db = c.get('db');
  const charId = c.req.param('id');
  const itemId = c.req.param('itemId');
  
  const character = await db.select().from(schema.characters).where(eq(schema.characters.id, charId)).get();
  const item = await db.select().from(schema.shopItems).where(eq(schema.shopItems.id, itemId)).get();
  
  if (!character || !item) {
    return c.json({ error: 'Character or item not found' }, 404);
  }
  
  // Check currency based on item's currency type
  const currencyType = item.currencyType || 'merit';
  const characterFunds = currencyType === 'eon' ? character.eonPoints! : character.meritPoints!;
  
  if (characterFunds < item.price!) {
    return c.json({ error: `Not enough ${currencyType === 'eon' ? 'Eon Points' : 'Merit Points'}` }, 400);
  }
  
  // Deduct from appropriate currency
  const updateData = currencyType === 'eon' 
    ? { eonPoints: character.eonPoints! - item.price! }
    : { meritPoints: character.meritPoints! - item.price! };
  
  await db.update(schema.characters)
    .set(updateData)
    .where(eq(schema.characters.id, charId));
  
  const existing = await db.select().from(schema.characterInventory)
    .where(and(eq(schema.characterInventory.characterId, charId), eq(schema.characterInventory.itemId, itemId))).get();
  
  if (existing) {
    await db.update(schema.characterInventory)
      .set({ quantity: existing.quantity! + 1 })
      .where(eq(schema.characterInventory.id, existing.id));
  } else {
    await db.insert(schema.characterInventory).values({
      id: generateId(),
      characterId: charId,
      itemId,
      quantity: 1,
    });
  }
  
  return c.json({ success: true });
});

// Character inventory
app.get('/characters/:id/inventory', async (c) => {
  const db = c.get('db');
  const charId = c.req.param('id');
  
  const inventory = await db.select({
    id: schema.characterInventory.id,
    itemId: schema.shopItems.id,
    name: schema.shopItems.name,
    description: schema.shopItems.description,
    category: schema.shopItems.category,
    quantity: schema.characterInventory.quantity,
  })
  .from(schema.characterInventory)
  .innerJoin(schema.shopItems, eq(schema.characterInventory.itemId, schema.shopItems.id))
  .where(eq(schema.characterInventory.characterId, charId));
  
  return c.json(inventory);
});

// ============ MARKETPLACE ROUTES ============

app.get('/market', async (c) => {
  const db = c.get('db');
  
  const listings = await db.select({
    id: schema.marketListings.id,
    sellerId: schema.marketListings.sellerId,
    sellerName: schema.characters.name,
    itemId: schema.shopItems.id,
    itemName: schema.shopItems.name,
    itemDescription: schema.shopItems.description,
    quantity: schema.marketListings.quantity,
    price: schema.marketListings.price,
    currencyType: schema.marketListings.currencyType,
    createdAt: schema.marketListings.createdAt,
  })
  .from(schema.marketListings)
  .innerJoin(schema.shopItems, eq(schema.marketListings.itemId, schema.shopItems.id))
  .innerJoin(schema.characters, eq(schema.marketListings.sellerId, schema.characters.id))
  .where(eq(schema.marketListings.isActive, true));
  
  return c.json(listings);
});

app.post('/market', async (c) => {
  const db = c.get('db');
  const data = await c.req.json();
  
  const inventory = await db.select().from(schema.characterInventory)
    .where(and(
      eq(schema.characterInventory.characterId, data.sellerId),
      eq(schema.characterInventory.itemId, data.itemId)
    )).get();
  
  if (!inventory || inventory.quantity! < data.quantity) {
    return c.json({ error: 'Not enough items in inventory' }, 400);
  }
  
  const listing = {
    id: generateId(),
    sellerId: data.sellerId,
    itemId: data.itemId,
    quantity: data.quantity,
    price: data.price,
    currencyType: data.currencyType || 'merit',
    isActive: true,
  };
  
  await db.insert(schema.marketListings).values(listing);
  
  if (inventory.quantity! === data.quantity) {
    await db.delete(schema.characterInventory).where(eq(schema.characterInventory.id, inventory.id));
  } else {
    await db.update(schema.characterInventory)
      .set({ quantity: inventory.quantity! - data.quantity })
      .where(eq(schema.characterInventory.id, inventory.id));
  }
  
  return c.json(listing);
});

app.post('/market/:id/buy', async (c) => {
  const db = c.get('db');
  const listingId = c.req.param('id');
  const { buyerId } = await c.req.json();
  
  const listing = await db.select().from(schema.marketListings)
    .where(and(eq(schema.marketListings.id, listingId), eq(schema.marketListings.isActive, true))).get();
  
  if (!listing) {
    return c.json({ error: 'Listing not found' }, 404);
  }
  
  const buyer = await db.select().from(schema.characters).where(eq(schema.characters.id, buyerId)).get();
  
  // Check currency based on listing's currency type
  const currencyType = listing.currencyType || 'merit';
  const buyerFunds = currencyType === 'eon' ? buyer?.eonPoints! : buyer?.meritPoints!;
  
  if (!buyer || buyerFunds < listing.price) {
    return c.json({ error: `Not enough ${currencyType === 'eon' ? 'Eon Points' : 'Merit Points'}` }, 400);
  }
  
  // Transfer currency - deduct from buyer
  const buyerUpdate = currencyType === 'eon' 
    ? { eonPoints: buyer.eonPoints! - listing.price }
    : { meritPoints: buyer.meritPoints! - listing.price };
  
  await db.update(schema.characters)
    .set(buyerUpdate)
    .where(eq(schema.characters.id, buyerId));
  
  // Transfer currency - add to seller
  const seller = await db.select().from(schema.characters).where(eq(schema.characters.id, listing.sellerId)).get();
  if (seller) {
    const sellerUpdate = currencyType === 'eon' 
      ? { eonPoints: seller.eonPoints! + listing.price }
      : { meritPoints: seller.meritPoints! + listing.price };
    await db.update(schema.characters)
      .set(sellerUpdate)
      .where(eq(schema.characters.id, listing.sellerId));
  }
  
  // Transfer item
  const existing = await db.select().from(schema.characterInventory)
    .where(and(eq(schema.characterInventory.characterId, buyerId), eq(schema.characterInventory.itemId, listing.itemId))).get();
  
  if (existing) {
    await db.update(schema.characterInventory)
      .set({ quantity: existing.quantity! + listing.quantity! })
      .where(eq(schema.characterInventory.id, existing.id));
  } else {
    await db.insert(schema.characterInventory).values({
      id: generateId(),
      characterId: buyerId,
      itemId: listing.itemId,
      quantity: listing.quantity,
    });
  }
  
  await db.update(schema.marketListings).set({ isActive: false }).where(eq(schema.marketListings.id, listingId));
  
  return c.json({ success: true });
});

app.delete('/market/:id', async (c) => {
  const db = c.get('db');
  const listing = await db.select().from(schema.marketListings)
    .where(eq(schema.marketListings.id, c.req.param('id'))).get();
  
  if (listing) {
    // Return item to seller
    const existing = await db.select().from(schema.characterInventory)
      .where(and(eq(schema.characterInventory.characterId, listing.sellerId), eq(schema.characterInventory.itemId, listing.itemId))).get();
    
    if (existing) {
      await db.update(schema.characterInventory)
        .set({ quantity: existing.quantity! + listing.quantity! })
        .where(eq(schema.characterInventory.id, existing.id));
    } else {
      await db.insert(schema.characterInventory).values({
        id: generateId(),
        characterId: listing.sellerId,
        itemId: listing.itemId,
        quantity: listing.quantity,
      });
    }
    
    await db.delete(schema.marketListings).where(eq(schema.marketListings.id, c.req.param('id')));
  }
  
  return c.json({ success: true });
});

// ============ TRADES ROUTES ============

app.get('/trades', async (c) => {
  const db = c.get('db');
  const charId = c.req.query('characterId');
  
  if (!charId) {
    const trades = await db.select().from(schema.trades);
    return c.json(trades);
  }
  
  const trades = await db.select().from(schema.trades)
    .where(or(eq(schema.trades.fromCharacterId, charId), eq(schema.trades.toCharacterId, charId)));
  return c.json(trades);
});

app.post('/trades', async (c) => {
  const db = c.get('db');
  const data = await c.req.json();
  
  const trade = {
    id: generateId(),
    fromCharacterId: data.fromCharacterId,
    toCharacterId: data.toCharacterId,
    status: 'pending',
  };
  
  await db.insert(schema.trades).values(trade);
  
  // Add trade items
  if (data.items && data.items.length > 0) {
    for (const item of data.items) {
      await db.insert(schema.tradeItems).values({
        id: generateId(),
        tradeId: trade.id,
        inventoryId: item.inventoryId,
        fromSender: item.fromSender,
      });
    }
  }
  
  return c.json(trade);
});

app.post('/trades/:id/accept', async (c) => {
  const db = c.get('db');
  const tradeId = c.req.param('id');
  
  await db.update(schema.trades).set({ status: 'accepted' }).where(eq(schema.trades.id, tradeId));
  
  // Execute trade logic would go here
  
  return c.json({ success: true });
});

app.post('/trades/:id/reject', async (c) => {
  const db = c.get('db');
  await db.update(schema.trades).set({ status: 'rejected' }).where(eq(schema.trades.id, c.req.param('id')));
  return c.json({ success: true });
});

app.delete('/trades/:id', async (c) => {
  const db = c.get('db');
  await db.update(schema.trades).set({ status: 'cancelled' }).where(eq(schema.trades.id, c.req.param('id')));
  return c.json({ success: true });
});

// ============ MESSAGES ROUTES ============

app.get('/messages', async (c) => {
  const db = c.get('db');
  const type = c.req.query('type'); // 'global' or 'private'
  const charId = c.req.query('characterId');
  const withId = c.req.query('withId');
  
  if (type === 'global') {
    const messages = await db.select({
      id: schema.messages.id,
      senderId: schema.messages.senderId,
      senderName: schema.characters.name,
      content: schema.messages.content,
      imageUrl: schema.messages.imageUrl,
      replyToId: schema.messages.replyToId,
      createdAt: schema.messages.createdAt,
    })
    .from(schema.messages)
    .innerJoin(schema.characters, eq(schema.messages.senderId, schema.characters.id))
    .where(isNull(schema.messages.receiverId))
    .orderBy(desc(schema.messages.createdAt))
    .limit(100);
    
    return c.json(messages.reverse());
  }
  
  if (type === 'private' && charId && withId) {
    const messages = await db.select({
      id: schema.messages.id,
      senderId: schema.messages.senderId,
      senderName: schema.characters.name,
      receiverId: schema.messages.receiverId,
      content: schema.messages.content,
      imageUrl: schema.messages.imageUrl,
      isRead: schema.messages.isRead,
      createdAt: schema.messages.createdAt,
    })
    .from(schema.messages)
    .innerJoin(schema.characters, eq(schema.messages.senderId, schema.characters.id))
    .where(or(
      and(eq(schema.messages.senderId, charId), eq(schema.messages.receiverId, withId)),
      and(eq(schema.messages.senderId, withId), eq(schema.messages.receiverId, charId))
    ))
    .orderBy(desc(schema.messages.createdAt))
    .limit(100);
    
    return c.json(messages.reverse());
  }
  
  // Get all private messages for a character
  if (charId) {
    const messages = await db.select({
      id: schema.messages.id,
      senderId: schema.messages.senderId,
      senderName: schema.characters.name,
      receiverId: schema.messages.receiverId,
      content: schema.messages.content,
      isRead: schema.messages.isRead,
      createdAt: schema.messages.createdAt,
    })
    .from(schema.messages)
    .innerJoin(schema.characters, eq(schema.messages.senderId, schema.characters.id))
    .where(or(eq(schema.messages.senderId, charId), eq(schema.messages.receiverId, charId)))
    .orderBy(desc(schema.messages.createdAt));
    
    return c.json(messages);
  }
  
  return c.json([]);
});

app.post('/messages', async (c) => {
  const db = c.get('db');
  const data = await c.req.json();
  
  const message = {
    id: generateId(),
    senderId: data.senderId,
    receiverId: data.receiverId || null,
    content: data.content,
    imageUrl: data.imageUrl || null,
    replyToId: data.replyToId || null,
    isRead: false,
  };
  
  await db.insert(schema.messages).values(message);
  return c.json(message);
});

app.post('/messages/:id/read', async (c) => {
  const db = c.get('db');
  await db.update(schema.messages).set({ isRead: true }).where(eq(schema.messages.id, c.req.param('id')));
  return c.json({ success: true });
});

// Mark all messages as read
app.post('/messages/read-all', async (c) => {
  const db = c.get('db');
  const { characterId, senderId } = await c.req.json();
  
  await db.update(schema.messages)
    .set({ isRead: true })
    .where(and(eq(schema.messages.receiverId, characterId), eq(schema.messages.senderId, senderId)));
  
  return c.json({ success: true });
});

// Get unread count
app.get('/messages/unread', async (c) => {
  const db = c.get('db');
  const charId = c.req.query('characterId');
  
  if (!charId) {
    return c.json({ count: 0 });
  }
  
  const result = await db.select({ count: sql<number>`count(*)` })
    .from(schema.messages)
    .where(and(eq(schema.messages.receiverId, charId), eq(schema.messages.isRead, false)));
  
  return c.json({ count: result[0]?.count || 0 });
});

// ============ FRIENDSHIPS ROUTES ============

app.get('/friendships', async (c) => {
  const db = c.get('db');
  const charId = c.req.query('characterId');
  
  if (!charId) {
    return c.json([]);
  }
  
  const friendships = await db.select().from(schema.friendships)
    .where(or(eq(schema.friendships.requesterId, charId), eq(schema.friendships.addresseeId, charId)));
  
  return c.json(friendships);
});

app.post('/friendships', async (c) => {
  const db = c.get('db');
  const data = await c.req.json();
  
  const existing = await db.select().from(schema.friendships)
    .where(or(
      and(eq(schema.friendships.requesterId, data.requesterId), eq(schema.friendships.addresseeId, data.addresseeId)),
      and(eq(schema.friendships.requesterId, data.addresseeId), eq(schema.friendships.addresseeId, data.requesterId))
    )).get();
  
  if (existing) {
    return c.json({ error: 'Friendship request already exists' }, 400);
  }
  
  const friendship = {
    id: generateId(),
    requesterId: data.requesterId,
    addresseeId: data.addresseeId,
    status: 'pending',
  };
  
  await db.insert(schema.friendships).values(friendship);
  return c.json(friendship);
});

app.post('/friendships/:id/accept', async (c) => {
  const db = c.get('db');
  await db.update(schema.friendships).set({ status: 'accepted' }).where(eq(schema.friendships.id, c.req.param('id')));
  return c.json({ success: true });
});

app.post('/friendships/:id/reject', async (c) => {
  const db = c.get('db');
  await db.update(schema.friendships).set({ status: 'rejected' }).where(eq(schema.friendships.id, c.req.param('id')));
  return c.json({ success: true });
});

app.delete('/friendships/:id', async (c) => {
  const db = c.get('db');
  await db.delete(schema.friendships).where(eq(schema.friendships.id, c.req.param('id')));
  return c.json({ success: true });
});

// ============ PING ============

app.get('/ping', (c) => c.json({ message: `Pong! ${Date.now()}` }));

export default app;
