import { useState, useEffect, useRef } from 'react';
import { useGame } from '../lib/store';
import { api, Skill, CharacterQuest, InventoryItem } from '../lib/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from '@/components/ui/Toaster';
import { Camera, Zap, Scroll, Package, Skull, Star, Shield, Sparkles, Clock, Award, Gem } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function CharacterSheet({ open, onClose }: Props) {
  const { character, refreshCharacter } = useGame();
  const [skills, setSkills] = useState<Skill[]>([]);
  const [quests, setQuests] = useState<CharacterQuest[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open && character) {
      loadData();
    }
  }, [open, character]);

  const loadData = async () => {
    if (!character) return;
    setLoading(true);
    try {
      const [sk, qu, inv] = await Promise.all([
        api.characters.getSkills(character.id),
        api.characters.getQuests(character.id),
        api.characters.getInventory(character.id),
      ]);
      setSkills(sk);
      setQuests(qu);
      setInventory(inv);
    } catch (e) {
      console.error('Failed to load character data:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !character) return;

    try {
      await api.characters.uploadImage(character.id, file);
      await refreshCharacter();
      toast('Image updated!', 'success');
    } catch (err: any) {
      toast(err.message || 'Failed to upload image', 'error');
    }
  };

  if (!character) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-xl text-primary">CHARACTER SHEET</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="cyber-spinner" />
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-6 max-h-[70vh] overflow-y-auto pr-2">
            {/* Left: Character Info */}
            <div className="space-y-4">
              {/* Avatar */}
              <div className="relative">
                <div className={`w-full aspect-square rounded-lg overflow-hidden border-2 ${character.isAlive ? 'border-primary glow-cyan' : 'border-[#ff3366] glow-red'}`}>
                  {character.imageUrl ? (
                    <img
                      src={character.imageUrl}
                      alt={character.name}
                      className={`w-full h-full object-cover ${!character.isAlive ? 'dead-character' : ''}`}
                    />
                  ) : (
                    <div className={`w-full h-full flex items-center justify-center text-6xl font-bold ${character.isAlive ? 'bg-primary/20' : 'bg-[#ff3366]/20'}`}>
                      {character.isAlive ? character.name[0].toUpperCase() : <Skull className="w-16 h-16 text-[#ff3366]" />}
                    </div>
                  )}
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  className="absolute bottom-2 right-2"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Camera className="w-4 h-4" />
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                />
              </div>

              {/* Name & Level */}
              <div className="text-center">
                <h2 className={`text-2xl font-bold ${!character.isAlive ? 'text-[#ff3366]' : ''}`}>
                  {character.name}
                </h2>
                <Badge variant={character.isAlive ? 'default' : 'destructive'} className="mt-1">
                  {character.isAlive ? `Level ${character.level}` : 'FALLEN'}
                </Badge>
                {!character.isAlive && character.deathCause && (
                  <p className="text-sm text-[#ff3366] mt-2 italic">
                    † {character.deathCause}
                  </p>
                )}
              </div>

              {/* Stats */}
              <Card className="p-4 bg-secondary/30">
                <div className="space-y-3">
                  {/* Class & Perk */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2 rounded bg-background/50">
                      <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                        <Shield className="w-3 h-3" /> Class
                      </div>
                      <span className="font-semibold text-sm">{character.class || '—'}</span>
                    </div>
                    <div className="p-2 rounded bg-background/50">
                      <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                        <Sparkles className="w-3 h-3" /> Perk
                      </div>
                      <span className="font-semibold text-sm">{character.perk || '—'}</span>
                    </div>
                  </div>

                  {/* Experience */}
                  <div>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="flex items-center gap-1 text-primary">
                        <Star className="w-4 h-4" /> Experience
                      </span>
                      <span>{character.experience % 1000}/1000</span>
                    </div>
                    <div className="h-2 bg-background rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#00f0ff] to-[#00ff88]"
                        style={{ width: `${(character.experience % 1000) / 10}%` }}
                      />
                    </div>
                  </div>

                  {/* Currency Points */}
                  <div className="pt-2 border-t border-border space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1 text-[#f0ff00]">
                        <Award className="w-4 h-4" /> Merit Points
                      </span>
                      <span className="font-bold text-[#f0ff00]">{character.meritPoints} ◈</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1 text-[#ff00ff]">
                        <Gem className="w-4 h-4" /> Eon Points
                      </span>
                      <span className="font-bold text-[#ff00ff]">{character.eonPoints} ◆</span>
                    </div>
                  </div>

                  {/* Admin-assigned fields */}
                  <div className="pt-2 border-t border-border space-y-2">
                    <div className="text-xs text-muted-foreground mb-1">Admin Assigned</div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-1 text-[#00ff88]">
                        <Clock className="w-4 h-4" /> Eon
                      </span>
                      <span className="font-medium">{character.eon || '—'}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-1 text-[#00ddff]">
                        <Star className="w-4 h-4" /> Eon XP
                      </span>
                      <span className="font-medium">{character.eonXP}</span>
                    </div>
                  </div>
                </div>
              </Card>
            </div>

            {/* Right: Tabs */}
            <div className="md:col-span-2">
              <Tabs defaultValue="skills" className="h-full">
                <TabsList className="w-full grid grid-cols-3 bg-secondary/30">
                  <TabsTrigger value="skills" className="data-[state=active]:bg-primary/20">
                    <Zap className="w-4 h-4 mr-2" />
                    Skills ({skills.length})
                  </TabsTrigger>
                  <TabsTrigger value="quests" className="data-[state=active]:bg-[#ff00ff]/20">
                    <Scroll className="w-4 h-4 mr-2" />
                    Quests ({quests.filter(q => q.status === 'in_progress').length})
                  </TabsTrigger>
                  <TabsTrigger value="inventory" className="data-[state=active]:bg-[#00ff88]/20">
                    <Package className="w-4 h-4 mr-2" />
                    Items ({inventory.length})
                  </TabsTrigger>
                </TabsList>

                <ScrollArea className="h-[400px] mt-4">
                  <TabsContent value="skills" className="mt-0 space-y-2">
                    {skills.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <Zap className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        No skills acquired yet
                      </div>
                    ) : (
                      skills.map(skill => (
                        <Card key={skill.id} className="p-3 bg-secondary/30">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded bg-primary/20 flex items-center justify-center">
                              <Zap className="w-5 h-5 text-primary" />
                            </div>
                            <div className="flex-1">
                              <h4 className="font-bold">{skill.name}</h4>
                              <p className="text-sm text-muted-foreground">{skill.description}</p>
                            </div>
                          </div>
                        </Card>
                      ))
                    )}
                  </TabsContent>

                  <TabsContent value="quests" className="mt-0 space-y-2">
                    {quests.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <Scroll className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        No active quests
                      </div>
                    ) : (
                      quests.map(quest => (
                        <Card key={quest.id} className={`p-3 ${
                          quest.status === 'completed' ? 'bg-[#00ff88]/10' :
                          quest.status === 'failed' ? 'bg-[#ff3366]/10' : 'bg-secondary/30'
                        }`}>
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="font-bold">{quest.name}</h4>
                              <p className="text-sm text-muted-foreground">{quest.description}</p>
                              <div className="flex gap-2 mt-1">
                                {quest.rewardMerit > 0 && (
                                  <Badge variant="outline" className="text-xs text-[#f0ff00]">
                                    {quest.rewardMerit} ◈ Merit
                                  </Badge>
                                )}
                                {quest.rewardEon > 0 && (
                                  <Badge variant="outline" className="text-xs text-[#ff00ff]">
                                    {quest.rewardEon} ◆ Eon
                                  </Badge>
                                )}
                                <Badge variant="outline" className="text-xs">
                                  {quest.rewardExp} XP
                                </Badge>
                              </div>
                            </div>
                            <Badge variant={
                              quest.status === 'completed' ? 'default' :
                              quest.status === 'failed' ? 'destructive' : 'secondary'
                            }>
                              {quest.status.toUpperCase()}
                            </Badge>
                          </div>
                        </Card>
                      ))
                    )}
                  </TabsContent>

                  <TabsContent value="inventory" className="mt-0 space-y-2">
                    {inventory.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <Package className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        Inventory is empty
                      </div>
                    ) : (
                      inventory.map(item => (
                        <Card key={item.id} className="p-3 bg-secondary/30">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded bg-[#00ff88]/20 flex items-center justify-center">
                                <Package className="w-5 h-5 text-[#00ff88]" />
                              </div>
                              <div>
                                <h4 className="font-bold">{item.name}</h4>
                                <p className="text-sm text-muted-foreground">{item.description}</p>
                              </div>
                            </div>
                            <Badge variant="secondary">x{item.quantity}</Badge>
                          </div>
                        </Card>
                      ))
                    )}
                  </TabsContent>
                </ScrollArea>
              </Tabs>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
