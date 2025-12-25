import { useState, useEffect } from 'react';
import { useLocation, Link } from 'wouter';
import { useGame } from '../lib/store';
import { api, Character, Skill, Quest, InventoryItem } from '../lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/components/ui/Toaster';
import CharacterSelection from '../components/CharacterSelection';
import CharacterCreation from '../components/CharacterCreation';
import CharacterSheet from '../components/CharacterSheet';
import SkillShop from '../components/SkillShop';
import QuestBoard from '../components/QuestBoard';
import Marketplace from '../components/Marketplace';
import TradeSystem from '../components/TradeSystem';
import AdminPanel from '../components/AdminPanel';
import AdminLogin from '../components/AdminLogin';
import Header from '../components/Header';
import { Skull, Zap, Scroll, Store, Users, Settings, ShoppingCart, RefreshCw } from 'lucide-react';

export default function Home() {
  const [, navigate] = useLocation();
  const { user, character, logout, refreshCharacter, selectCharacter } = useGame();
  const [showCharSelect, setShowCharSelect] = useState(false);
  const [showCharCreate, setShowCharCreate] = useState(false);
  const [showSheet, setShowSheet] = useState(false);
  const [showSkillShop, setShowSkillShop] = useState(false);
  const [showQuestBoard, setShowQuestBoard] = useState(false);
  const [showMarketplace, setShowMarketplace] = useState(false);
  const [showTradeSystem, setShowTradeSystem] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [lastDeath, setLastDeath] = useState<string | null>(null);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!user) {
      navigate('/login');
    }
  }, [user, navigate]);

  // Polling for character updates
  useEffect(() => {
    if (!character) return;
    
    const interval = setInterval(async () => {
      try {
        const updated = await api.characters.get(character.id);
        if (!updated.isAlive && character.isAlive) {
          setLastDeath(character.name);
          toast(`${character.name} has fallen!`, 'error');
        }
        selectCharacter(updated);
      } catch (e) {
        // Character might be deleted
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [character?.id]);

  // Show character selection if no character
  useEffect(() => {
    if (user && !character) {
      setShowCharSelect(true);
    }
  }, [user, character]);

  if (!user) return null;

  const handleRefresh = async () => {
    setIsLoading(true);
    try {
      await refreshCharacter();
      toast('Data refreshed', 'success');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      <Header
        onCharacterSelect={() => setShowCharSelect(true)}
        onAdminClick={() => user.isAdmin ? setShowAdminPanel(true) : setShowAdminLogin(true)}
      />

      <main className="container mx-auto px-4 py-6 max-w-7xl">
        {!character ? (
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
            <div className="cyber-spinner w-12 h-12 mb-4" />
            <p className="text-muted-foreground">Select a character to continue...</p>
            <Button
              onClick={() => setShowCharSelect(true)}
              className="mt-4 bg-primary text-primary-foreground"
            >
              Select Character
            </Button>
          </div>
        ) : (
          <div className="space-y-6 fade-in">
            {/* Character Overview */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {/* Character Card */}
              <Card className="md:col-span-2 cyber-card bg-card/80">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-16 h-16 rounded-full overflow-hidden border-2 ${character.isAlive ? 'border-primary' : 'border-[#ff3366]'}`}>
                      {character.imageUrl ? (
                        <img src={character.imageUrl} alt={character.name} className={`w-full h-full object-cover ${!character.isAlive ? 'dead-character' : ''}`} />
                      ) : (
                        <div className={`w-full h-full flex items-center justify-center text-2xl font-bold ${character.isAlive ? 'bg-primary/20' : 'bg-[#ff3366]/20'}`}>
                          {character.isAlive ? character.name[0].toUpperCase() : <Skull className="w-8 h-8 text-[#ff3366]" />}
                        </div>
                      )}
                    </div>
                    <div>
                      <h2 className={`text-2xl font-bold ${!character.isAlive ? 'text-[#ff3366] glitch-text' : ''}`} data-text={character.name}>
                        {character.name}
                      </h2>
                      <div className="flex items-center gap-2">
                        <Badge variant={character.isAlive ? 'default' : 'destructive'}>
                          {character.isAlive ? `Level ${character.level}` : 'FALLEN'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={handleRefresh} disabled={isLoading}>
                    <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-muted-foreground mb-1">HEALTH</div>
                      <div className="h-3 bg-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#ff3366] to-[#ff6600] progress-bar"
                          style={{ width: `${(character.health / character.maxHealth) * 100}%` }}
                        />
                      </div>
                      <div className="text-xs mt-1">{character.health} / {character.maxHealth}</div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground mb-1">EXPERIENCE</div>
                      <div className="h-3 bg-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#00f0ff] to-[#00ff88] progress-bar"
                          style={{ width: `${(character.experience % 1000) / 10}%` }}
                        />
                      </div>
                      <div className="text-xs mt-1">{character.experience % 1000} / 1000 XP</div>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[#f0ff00]">◆</span>
                      <span className="font-bold">{character.gold}</span>
                      <span className="text-muted-foreground">CREDITS</span>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => setShowSheet(true)}>
                      View Sheet
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Quick Stats */}
              <Card className="cyber-card bg-card/80">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-muted-foreground">TOTAL XP</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-primary">{character.experience}</div>
                </CardContent>
              </Card>

              <Card className="cyber-card bg-card/80">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-muted-foreground">STATUS</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className={`text-3xl font-bold ${character.isAlive ? 'text-[#00ff88]' : 'text-[#ff3366]'}`}>
                    {character.isAlive ? 'ACTIVE' : 'FALLEN'}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Action Buttons */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Button
                onClick={() => setShowSkillShop(true)}
                className="h-20 bg-gradient-to-br from-[#00f0ff]/20 to-[#00f0ff]/5 border border-[#00f0ff]/30 hover:border-[#00f0ff] text-foreground"
              >
                <div className="flex items-center gap-3">
                  <Zap className="w-8 h-8 text-[#00f0ff]" />
                  <div className="text-left">
                    <div className="font-bold">SKILL SHOP</div>
                    <div className="text-xs text-muted-foreground">Learn new abilities</div>
                  </div>
                </div>
              </Button>

              <Button
                onClick={() => setShowQuestBoard(true)}
                className="h-20 bg-gradient-to-br from-[#ff00ff]/20 to-[#ff00ff]/5 border border-[#ff00ff]/30 hover:border-[#ff00ff] text-foreground"
              >
                <div className="flex items-center gap-3">
                  <Scroll className="w-8 h-8 text-[#ff00ff]" />
                  <div className="text-left">
                    <div className="font-bold">QUEST BOARD</div>
                    <div className="text-xs text-muted-foreground">Find missions</div>
                  </div>
                </div>
              </Button>

              <Button
                onClick={() => setShowMarketplace(true)}
                className="h-20 bg-gradient-to-br from-[#00ff88]/20 to-[#00ff88]/5 border border-[#00ff88]/30 hover:border-[#00ff88] text-foreground"
              >
                <div className="flex items-center gap-3">
                  <Store className="w-8 h-8 text-[#00ff88]" />
                  <div className="text-left">
                    <div className="font-bold">MARKETPLACE</div>
                    <div className="text-xs text-muted-foreground">Trade with players</div>
                  </div>
                </div>
              </Button>

              <Button
                onClick={() => setShowTradeSystem(true)}
                className="h-20 bg-gradient-to-br from-[#f0ff00]/20 to-[#f0ff00]/5 border border-[#f0ff00]/30 hover:border-[#f0ff00] text-foreground"
              >
                <div className="flex items-center gap-3">
                  <ShoppingCart className="w-8 h-8 text-[#f0ff00]" />
                  <div className="text-left">
                    <div className="font-bold">TRADES</div>
                    <div className="text-xs text-muted-foreground">Direct exchanges</div>
                  </div>
                </div>
              </Button>
            </div>

            {/* Quick Links */}
            <div className="flex flex-wrap gap-4">
              <Link href="/characters">
                <Button variant="outline" className="gap-2">
                  <Users className="w-4 h-4" />
                  All Characters
                </Button>
              </Link>
              <Link href="/social">
                <Button variant="outline" className="gap-2">
                  <Users className="w-4 h-4" />
                  Social Hub
                </Button>
              </Link>
            </div>
          </div>
        )}
      </main>

      {/* Modals */}
      <CharacterSelection
        open={showCharSelect}
        onClose={() => setShowCharSelect(false)}
        onCreateNew={() => {
          setShowCharSelect(false);
          setShowCharCreate(true);
        }}
      />

      <CharacterCreation
        open={showCharCreate}
        onClose={() => setShowCharCreate(false)}
        onSuccess={() => {
          setShowCharCreate(false);
        }}
      />

      <CharacterSheet
        open={showSheet}
        onClose={() => setShowSheet(false)}
      />

      <SkillShop
        open={showSkillShop}
        onClose={() => setShowSkillShop(false)}
      />

      <QuestBoard
        open={showQuestBoard}
        onClose={() => setShowQuestBoard(false)}
      />

      <Marketplace
        open={showMarketplace}
        onClose={() => setShowMarketplace(false)}
      />

      <TradeSystem
        open={showTradeSystem}
        onClose={() => setShowTradeSystem(false)}
      />

      <AdminPanel
        open={showAdminPanel}
        onClose={() => setShowAdminPanel(false)}
      />

      <AdminLogin
        open={showAdminLogin}
        onClose={() => setShowAdminLogin(false)}
        onSuccess={() => {
          setShowAdminLogin(false);
          setShowAdminPanel(true);
        }}
      />

      {/* Death Alert */}
      {lastDeath && (
        <div className="fixed inset-0 flex items-center justify-center z-50 modal-backdrop">
          <Card className="bg-card border-[#ff3366] glow-red max-w-md">
            <CardContent className="pt-6 text-center">
              <Skull className="w-16 h-16 mx-auto text-[#ff3366] mb-4" />
              <h2 className="text-2xl font-bold text-[#ff3366] glitch-text mb-2" data-text="CHARACTER FALLEN">
                CHARACTER FALLEN
              </h2>
              <p className="text-muted-foreground mb-4">
                {lastDeath} has met their end in the Chrono Nexus.
              </p>
              <Button
                onClick={() => setLastDeath(null)}
                variant="outline"
                className="border-[#ff3366] text-[#ff3366] hover:bg-[#ff3366]/10"
              >
                ACKNOWLEDGE
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
