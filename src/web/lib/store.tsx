import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { api, User, Character } from './api';

interface GameState {
  user: User | null;
  character: Character | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string) => Promise<void>;
  logout: () => void;
  selectCharacter: (character: Character | null) => void;
  refreshCharacter: () => Promise<void>;
  promoteToAdmin: (password: string) => Promise<void>;
}

const GameContext = createContext<GameState | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('chrono_user');
    return saved ? JSON.parse(saved) : null;
  });
  
  const [character, setCharacter] = useState<Character | null>(() => {
    const saved = localStorage.getItem('chrono_character');
    return saved ? JSON.parse(saved) : null;
  });
  
  const [isLoading, setIsLoading] = useState(false);

  // Save to localStorage
  useEffect(() => {
    if (user) {
      localStorage.setItem('chrono_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('chrono_user');
    }
  }, [user]);

  useEffect(() => {
    if (character) {
      localStorage.setItem('chrono_character', JSON.stringify(character));
    } else {
      localStorage.removeItem('chrono_character');
    }
  }, [character]);

  const login = async (username: string, password: string) => {
    setIsLoading(true);
    try {
      const u = await api.auth.login(username, password);
      setUser(u);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (username: string, password: string) => {
    setIsLoading(true);
    try {
      const u = await api.auth.register(username, password);
      setUser(u);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setCharacter(null);
  };

  const selectCharacter = (char: Character | null) => {
    setCharacter(char);
  };

  const refreshCharacter = async () => {
    if (!character) return;
    try {
      const updated = await api.characters.get(character.id);
      setCharacter(updated);
    } catch (e) {
      console.error('Failed to refresh character:', e);
    }
  };

  const promoteToAdmin = async (password: string) => {
    if (!user) throw new Error('Not logged in');
    await api.auth.adminLogin(user.id, password);
    setUser({ ...user, isAdmin: true });
  };

  return (
    <GameContext.Provider value={{
      user,
      character,
      isLoading,
      login,
      register,
      logout,
      selectCharacter,
      refreshCharacter,
      promoteToAdmin,
    }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within GameProvider');
  return ctx;
}
