const API_BASE = '/api';

async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || 'Request failed');
  }
  
  return res.json();
}

// Auth
export const api = {
  auth: {
    register: (username: string, password: string) =>
      fetchApi<{ id: string; username: string; isAdmin: boolean }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      }),
    login: (username: string, password: string) =>
      fetchApi<{ id: string; username: string; isAdmin: boolean }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      }),
    adminLogin: (userId: string, password: string) =>
      fetchApi<{ success: boolean }>('/auth/admin', {
        method: 'POST',
        body: JSON.stringify({ userId, password }),
      }),
  },
  
  users: {
    getAll: () => fetchApi<User[]>('/users'),
    get: (id: string) => fetchApi<User>(`/users/${id}`),
  },
  
  characters: {
    getAll: (userId?: string) =>
      fetchApi<Character[]>(userId ? `/characters?userId=${userId}` : '/characters'),
    get: (id: string) => fetchApi<Character>(`/characters/${id}`),
    create: (data: { userId: string; name: string }) =>
      fetchApi<Character>('/characters', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<Character>) =>
      fetchApi<Character>(`/characters/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) =>
      fetchApi<{ success: boolean }>(`/characters/${id}`, { method: 'DELETE' }),
    kill: (id: string, deathCause?: string) =>
      fetchApi<{ success: boolean }>(`/characters/${id}/kill`, { 
        method: 'POST', 
        body: JSON.stringify({ deathCause }) 
      }),
    revive: (id: string) =>
      fetchApi<{ success: boolean }>(`/characters/${id}/revive`, { method: 'POST' }),
    uploadImage: async (id: string, file: File) => {
      const formData = new FormData();
      formData.append('image', file);
      const res = await fetch(`${API_BASE}/characters/${id}/image`, {
        method: 'POST',
        body: formData,
      });
      return res.json();
    },
    getSkills: (id: string) => fetchApi<Skill[]>(`/characters/${id}/skills`),
    buySkill: (charId: string, skillId: string) =>
      fetchApi<{ success: boolean }>(`/characters/${charId}/skills/${skillId}/buy`, { method: 'POST' }),
    getQuests: (id: string) => fetchApi<CharacterQuest[]>(`/characters/${id}/quests`),
    acceptQuest: (charId: string, questId: string) =>
      fetchApi<{ success: boolean }>(`/characters/${charId}/quests/${questId}/accept`, { method: 'POST' }),
    completeQuest: (charId: string, questId: string) =>
      fetchApi<{ success: boolean; newExp: number; newGold: number; newLevel: number }>(
        `/characters/${charId}/quests/${questId}/complete`, { method: 'POST' }),
    failQuest: (charId: string, questId: string) =>
      fetchApi<{ success: boolean }>(`/characters/${charId}/quests/${questId}/fail`, { method: 'POST' }),
    getInventory: (id: string) => fetchApi<InventoryItem[]>(`/characters/${id}/inventory`),
    buyShopItem: (charId: string, itemId: string) =>
      fetchApi<{ success: boolean }>(`/characters/${charId}/shop/${itemId}/buy`, { method: 'POST' }),
  },
  
  skills: {
    getAll: () => fetchApi<Skill[]>('/skills'),
    create: (data: { name: string; description: string; cost?: number; requiredLevel?: number }) =>
      fetchApi<Skill>('/skills', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<Skill>) =>
      fetchApi<{ success: boolean }>(`/skills/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) =>
      fetchApi<{ success: boolean }>(`/skills/${id}`, { method: 'DELETE' }),
  },
  
  quests: {
    getAll: () => fetchApi<Quest[]>('/quests'),
    create: (data: { name: string; description: string; difficulty?: string; rewardGold?: number; rewardExp?: number }) =>
      fetchApi<Quest>('/quests', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<Quest>) =>
      fetchApi<{ success: boolean }>(`/quests/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) =>
      fetchApi<{ success: boolean }>(`/quests/${id}`, { method: 'DELETE' }),
  },
  
  shop: {
    getAll: () => fetchApi<ShopItem[]>('/shop'),
    create: (data: { name: string; description: string; price?: number; category?: string }) =>
      fetchApi<ShopItem>('/shop', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<ShopItem>) =>
      fetchApi<{ success: boolean }>(`/shop/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) =>
      fetchApi<{ success: boolean }>(`/shop/${id}`, { method: 'DELETE' }),
  },
  
  market: {
    getAll: () => fetchApi<MarketListing[]>('/market'),
    create: (data: { sellerId: string; itemId: string; quantity: number; price: number }) =>
      fetchApi<MarketListing>('/market', { method: 'POST', body: JSON.stringify(data) }),
    buy: (listingId: string, buyerId: string) =>
      fetchApi<{ success: boolean }>(`/market/${listingId}/buy`, { method: 'POST', body: JSON.stringify({ buyerId }) }),
    cancel: (id: string) =>
      fetchApi<{ success: boolean }>(`/market/${id}`, { method: 'DELETE' }),
  },
  
  trades: {
    getAll: (characterId?: string) =>
      fetchApi<Trade[]>(characterId ? `/trades?characterId=${characterId}` : '/trades'),
    create: (data: { fromCharacterId: string; toCharacterId: string; items?: { inventoryId: string; fromSender: boolean }[] }) =>
      fetchApi<Trade>('/trades', { method: 'POST', body: JSON.stringify(data) }),
    accept: (id: string) =>
      fetchApi<{ success: boolean }>(`/trades/${id}/accept`, { method: 'POST' }),
    reject: (id: string) =>
      fetchApi<{ success: boolean }>(`/trades/${id}/reject`, { method: 'POST' }),
    cancel: (id: string) =>
      fetchApi<{ success: boolean }>(`/trades/${id}`, { method: 'DELETE' }),
  },
  
  messages: {
    getGlobal: () => fetchApi<Message[]>('/messages?type=global'),
    getPrivate: (charId: string, withId: string) =>
      fetchApi<Message[]>(`/messages?type=private&characterId=${charId}&withId=${withId}`),
    getForCharacter: (charId: string) => fetchApi<Message[]>(`/messages?characterId=${charId}`),
    send: (data: { senderId: string; receiverId?: string; content: string; imageUrl?: string; replyToId?: string }) =>
      fetchApi<Message>('/messages', { method: 'POST', body: JSON.stringify(data) }),
    markRead: (id: string) =>
      fetchApi<{ success: boolean }>(`/messages/${id}/read`, { method: 'POST' }),
    markAllRead: (characterId: string, senderId: string) =>
      fetchApi<{ success: boolean }>('/messages/read-all', { method: 'POST', body: JSON.stringify({ characterId, senderId }) }),
    getUnreadCount: (characterId: string) =>
      fetchApi<{ count: number }>(`/messages/unread?characterId=${characterId}`),
  },
  
  friendships: {
    getAll: (characterId: string) => fetchApi<Friendship[]>(`/friendships?characterId=${characterId}`),
    request: (requesterId: string, addresseeId: string) =>
      fetchApi<Friendship>('/friendships', { method: 'POST', body: JSON.stringify({ requesterId, addresseeId }) }),
    accept: (id: string) =>
      fetchApi<{ success: boolean }>(`/friendships/${id}/accept`, { method: 'POST' }),
    reject: (id: string) =>
      fetchApi<{ success: boolean }>(`/friendships/${id}/reject`, { method: 'POST' }),
    remove: (id: string) =>
      fetchApi<{ success: boolean }>(`/friendships/${id}`, { method: 'DELETE' }),
  },
};

// Types
export interface User {
  id: string;
  username: string;
  isAdmin: boolean;
  createdAt?: Date;
}

export interface Character {
  id: string;
  userId: string;
  name: string;
  level: number;
  experience: number;
  class?: string;
  perk?: string;
  eon?: string;
  meritPoints: number;
  eonPoints: number;
  eonXP: number;
  imageUrl?: string;
  isAlive: boolean;
  deathCause?: string;
  createdAt?: Date;
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  cost: number;
  currencyType: 'merit' | 'eon';
  requiredLevel: number;
  isActive: boolean;
  acquiredAt?: Date;
}

export interface Quest {
  id: string;
  name: string;
  description: string;
  difficulty: string;
  rewardMerit: number;
  rewardEon: number;
  rewardExp: number;
  isActive: boolean;
}

export interface CharacterQuest extends Quest {
  status: 'in_progress' | 'completed' | 'failed';
  startedAt?: Date;
}

export interface ShopItem {
  id: string;
  name: string;
  description: string;
  price: number;
  currencyType: 'merit' | 'eon';
  category: string;
  isActive: boolean;
}

export interface InventoryItem {
  id: string;
  itemId: string;
  name: string;
  description: string;
  category: string;
  quantity: number;
}

export interface MarketListing {
  id: string;
  sellerId: string;
  sellerName: string;
  itemId: string;
  itemName: string;
  itemDescription: string;
  quantity: number;
  price: number;
  currencyType: 'merit' | 'eon';
  createdAt?: Date;
}

export interface Trade {
  id: string;
  fromCharacterId: string;
  toCharacterId: string;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  createdAt?: Date;
}

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  receiverId?: string;
  content: string;
  imageUrl?: string;
  replyToId?: string;
  isRead: boolean;
  createdAt?: Date;
}

export interface Friendship {
  id: string;
  requesterId: string;
  addresseeId: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt?: Date;
}
