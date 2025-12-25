import { useState, useEffect } from 'react';
import { useGame } from '../lib/store';
import { api, Character, Skill, Quest, ShopItem } from '../lib/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/components/ui/Toaster';
import { Shield, Users, Zap, Scroll, Package, Plus, Trash2, Skull, Heart, Edit2, Save, X, Award, Gem, Clock } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function AdminPanel({ open, onClose }: Props) {
  const { user } = useGame();
  const [characters, setCharacters] = useState<Character[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [quests, setQuests] = useState<Quest[]>([]);
  const [items, setItems] = useState<ShopItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmKill, setConfirmKill] = useState<Character | null>(null);
  const [confirmRevive, setConfirmRevive] = useState<Character | null>(null);
  const [deathCause, setDeathCause] = useState('');
  const [revivePassword, setRevivePassword] = useState('');
  const [editingChar, setEditingChar] = useState<string | null>(null);
  const [charEdits, setCharEdits] = useState<Partial<Character>>({});
  
  // New item forms
  const [newSkill, setNewSkill] = useState({ name: '', description: '', cost: '50', currencyType: 'merit', requiredLevel: '1' });
  const [newQuest, setNewQuest] = useState({ name: '', description: '', difficulty: 'normal', rewardMerit: '50', rewardEon: '0', rewardExp: '100' });
  const [newItem, setNewItem] = useState({ name: '', description: '', price: '25', currencyType: 'merit', category: 'consumable' });

  useEffect(() => {
    if (open && user?.isAdmin) {
      loadData();
    }
  }, [open, user]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [c, s, q, i] = await Promise.all([
        api.characters.getAll(),
        api.skills.getAll(),
        api.quests.getAll(),
        api.shop.getAll(),
      ]);
      setCharacters(c);
      setSkills(s);
      setQuests(q);
      setItems(i);
    } catch (e) {
      console.error('Failed to load admin data:', e);
    } finally {
      setLoading(false);
    }
  };

  // Character actions
  const handleKill = async () => {
    if (!confirmKill) return;
    if (!deathCause.trim()) {
      toast('Please enter a cause of death', 'error');
      return;
    }
    try {
      await api.characters.kill(confirmKill.id, deathCause);
      toast(`${confirmKill.name} has been declared fallen`, 'info');
      await loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to kill character', 'error');
    }
    setConfirmKill(null);
    setDeathCause('');
  };

  const handleRevive = async () => {
    if (!confirmRevive) return;
    // Hardcoded password by user request
    if (revivePassword !== '251225') {
      toast('Invalid revival password', 'error');
      return;
    }
    try {
      await api.characters.revive(confirmRevive.id);
      toast(`${confirmRevive.name} has been revived!`, 'success');
      await loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to revive character', 'error');
    }
    setConfirmRevive(null);
    setRevivePassword('');
  };

  const handleDeleteCharacter = async (id: string) => {
    try {
      await api.characters.delete(id);
      toast('Character deleted', 'info');
      await loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to delete', 'error');
    }
  };

  const startEditChar = (char: Character) => {
    setEditingChar(char.id);
    setCharEdits({
      class: char.class || '',
      perk: char.perk || '',
      eon: char.eon || '',
      meritPoints: char.meritPoints,
      eonPoints: char.eonPoints,
      eonXP: char.eonXP,
      level: char.level,
      experience: char.experience,
    });
  };

  const saveCharEdits = async (charId: string) => {
    try {
      await api.characters.update(charId, charEdits);
      toast('Character updated!', 'success');
      setEditingChar(null);
      setCharEdits({});
      await loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to update', 'error');
    }
  };

  // Skill actions
  const handleCreateSkill = async () => {
    if (!newSkill.name || !newSkill.description) return;
    try {
      await api.skills.create({
        name: newSkill.name,
        description: newSkill.description,
        cost: parseInt(newSkill.cost),
        requiredLevel: parseInt(newSkill.requiredLevel),
      });
      toast('Skill created!', 'success');
      setNewSkill({ name: '', description: '', cost: '50', currencyType: 'merit', requiredLevel: '1' });
      await loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to create', 'error');
    }
  };

  const handleDeleteSkill = async (id: string) => {
    try {
      await api.skills.delete(id);
      toast('Skill deleted', 'info');
      await loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to delete', 'error');
    }
  };

  // Quest actions
  const handleCreateQuest = async () => {
    if (!newQuest.name || !newQuest.description) return;
    try {
      await api.quests.create({
        name: newQuest.name,
        description: newQuest.description,
        difficulty: newQuest.difficulty,
        rewardMerit: parseInt(newQuest.rewardMerit),
        rewardEon: parseInt(newQuest.rewardEon),
        rewardExp: parseInt(newQuest.rewardExp),
      } as any);
      toast('Quest created!', 'success');
      setNewQuest({ name: '', description: '', difficulty: 'normal', rewardMerit: '50', rewardEon: '0', rewardExp: '100' });
      await loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to create', 'error');
    }
  };

  const handleDeleteQuest = async (id: string) => {
    try {
      await api.quests.delete(id);
      toast('Quest deleted', 'info');
      await loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to delete', 'error');
    }
  };

  // Item actions
  const handleCreateItem = async () => {
    if (!newItem.name || !newItem.description) return;
    try {
      await api.shop.create({
        name: newItem.name,
        description: newItem.description,
        price: parseInt(newItem.price),
        category: newItem.category,
      });
      toast('Item created!', 'success');
      setNewItem({ name: '', description: '', price: '25', currencyType: 'merit', category: 'consumable' });
      await loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to create', 'error');
    }
  };

  const handleDeleteItem = async (id: string) => {
    try {
      await api.shop.delete(id);
      toast('Item deleted', 'info');
      await loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to delete', 'error');
    }
  };

  if (!user?.isAdmin) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-hidden bg-card border-[#ff00ff]">
        <div className="absolute inset-0 bg-gradient-to-br from-[#ff00ff]/5 to-transparent rounded-lg pointer-events-none" />
        
        <DialogHeader className="relative">
          <DialogTitle className="text-xl text-[#ff00ff] flex items-center gap-2">
            <Shield className="w-5 h-5" />
            ADMIN CONTROL PANEL
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="cyber-spinner" />
          </div>
        ) : (
          <div className="relative">
            <Tabs defaultValue="characters" className="h-full">
              <TabsList className="w-full grid grid-cols-4 bg-secondary/30">
                <TabsTrigger value="characters" className="data-[state=active]:bg-[#ff00ff]/20">
                  <Users className="w-4 h-4 mr-2" />
                  Characters
                </TabsTrigger>
                <TabsTrigger value="skills" className="data-[state=active]:bg-primary/20">
                  <Zap className="w-4 h-4 mr-2" />
                  Skills
                </TabsTrigger>
                <TabsTrigger value="quests" className="data-[state=active]:bg-[#ff00ff]/20">
                  <Scroll className="w-4 h-4 mr-2" />
                  Quests
                </TabsTrigger>
                <TabsTrigger value="items" className="data-[state=active]:bg-[#00ff88]/20">
                  <Package className="w-4 h-4 mr-2" />
                  Items
                </TabsTrigger>
              </TabsList>

              <ScrollArea className="h-[500px] mt-4 pr-4">
                {/* Characters Tab */}
                <TabsContent value="characters" className="mt-0 space-y-3">
                  {characters.map(char => (
                    <Card key={char.id} className={`p-4 ${char.isAlive ? 'bg-secondary/30' : 'bg-[#ff3366]/10 border-[#ff3366]/30'}`}>
                      {editingChar === char.id ? (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="font-bold text-lg">{char.name}</h4>
                            <div className="flex gap-2">
                              <Button size="sm" onClick={() => saveCharEdits(char.id)} className="bg-[#00ff88] text-black">
                                <Save className="w-4 h-4 mr-1" /> Save
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => setEditingChar(null)}>
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                            <div>
                              <label className="text-xs text-muted-foreground">Class</label>
                              <Input
                                value={charEdits.class || ''}
                                onChange={(e) => setCharEdits({ ...charEdits, class: e.target.value })}
                                placeholder="Class"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-muted-foreground">Perk</label>
                              <Input
                                value={charEdits.perk || ''}
                                onChange={(e) => setCharEdits({ ...charEdits, perk: e.target.value })}
                                placeholder="Perk"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-muted-foreground">Eon (Admin)</label>
                              <Input
                                value={charEdits.eon || ''}
                                onChange={(e) => setCharEdits({ ...charEdits, eon: e.target.value })}
                                placeholder="Eon"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-muted-foreground">Level</label>
                              <Input
                                type="number"
                                value={charEdits.level || 1}
                                onChange={(e) => setCharEdits({ ...charEdits, level: parseInt(e.target.value) })}
                              />
                            </div>
                            <div>
                              <label className="text-xs text-muted-foreground">Experience</label>
                              <Input
                                type="number"
                                value={charEdits.experience || 0}
                                onChange={(e) => setCharEdits({ ...charEdits, experience: parseInt(e.target.value) })}
                              />
                            </div>
                            <div>
                              <label className="text-xs text-muted-foreground flex items-center gap-1">
                                <Award className="w-3 h-3 text-[#f0ff00]" /> Merit Points
                              </label>
                              <Input
                                type="number"
                                value={charEdits.meritPoints || 0}
                                onChange={(e) => setCharEdits({ ...charEdits, meritPoints: parseInt(e.target.value) })}
                              />
                            </div>
                            <div>
                              <label className="text-xs text-muted-foreground flex items-center gap-1">
                                <Gem className="w-3 h-3 text-[#ff00ff]" /> Eon Points
                              </label>
                              <Input
                                type="number"
                                value={charEdits.eonPoints || 0}
                                onChange={(e) => setCharEdits({ ...charEdits, eonPoints: parseInt(e.target.value) })}
                              />
                            </div>
                            <div>
                              <label className="text-xs text-muted-foreground flex items-center gap-1">
                                <Clock className="w-3 h-3 text-[#00ddff]" /> Eon XP
                              </label>
                              <Input
                                type="number"
                                value={charEdits.eonXP || 0}
                                onChange={(e) => setCharEdits({ ...charEdits, eonXP: parseInt(e.target.value) })}
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${char.isAlive ? 'bg-primary/20' : 'bg-[#ff3366]/20'}`}>
                              {char.isAlive ? char.name[0].toUpperCase() : <Skull className="w-5 h-5 text-[#ff3366]" />}
                            </div>
                            <div>
                              <h4 className="font-bold">{char.name}</h4>
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge variant="outline">Lv.{char.level}</Badge>
                                {char.class && <Badge variant="outline">{char.class}</Badge>}
                                <span className="text-sm text-[#f0ff00]">{char.meritPoints} ◈</span>
                                <span className="text-sm text-[#ff00ff]">{char.eonPoints} ◆</span>
                              </div>
                              {!char.isAlive && char.deathCause && (
                                <p className="text-xs text-[#ff3366] italic mt-1">† {char.deathCause}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => startEditChar(char)}>
                              <Edit2 className="w-4 h-4" />
                            </Button>
                            {char.isAlive ? (
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => setConfirmKill(char)}
                              >
                                <Skull className="w-4 h-4 mr-1" />
                                Kill
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                className="bg-[#00ff88] hover:bg-[#00ff88]/80 text-black"
                                onClick={() => setConfirmRevive(char)}
                              >
                                <Heart className="w-4 h-4 mr-1" />
                                Revive
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDeleteCharacter(char.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      )}
                    </Card>
                  ))}
                </TabsContent>

                {/* Skills Tab */}
                <TabsContent value="skills" className="mt-0 space-y-4">
                  <Card className="p-4 bg-primary/10 border-primary/30">
                    <h4 className="font-bold mb-3 flex items-center gap-2">
                      <Plus className="w-4 h-4" /> Create New Skill
                    </h4>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Input
                        value={newSkill.name}
                        onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
                        placeholder="Skill name"
                      />
                      <Input
                        value={newSkill.description}
                        onChange={(e) => setNewSkill({ ...newSkill, description: e.target.value })}
                        placeholder="Description"
                      />
                      <Input
                        type="number"
                        value={newSkill.cost}
                        onChange={(e) => setNewSkill({ ...newSkill, cost: e.target.value })}
                        placeholder="Cost"
                      />
                      <select
                        value={newSkill.currencyType}
                        onChange={(e) => setNewSkill({ ...newSkill, currencyType: e.target.value })}
                        className="bg-background border border-border rounded px-3 py-2"
                      >
                        <option value="merit">Merit Points ◈</option>
                        <option value="eon">Eon Points ◆</option>
                      </select>
                      <Input
                        type="number"
                        value={newSkill.requiredLevel}
                        onChange={(e) => setNewSkill({ ...newSkill, requiredLevel: e.target.value })}
                        placeholder="Required Level"
                      />
                    </div>
                    <Button onClick={handleCreateSkill} className="mt-3 w-full bg-primary">
                      Create Skill
                    </Button>
                  </Card>

                  {skills.map(skill => (
                    <Card key={skill.id} className="p-4 bg-secondary/30">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-bold">{skill.name}</h4>
                          <p className="text-sm text-muted-foreground">{skill.description}</p>
                          <div className="flex gap-2 mt-1">
                            <Badge variant="outline" className={skill.currencyType === 'eon' ? 'text-[#ff00ff]' : 'text-[#f0ff00]'}>
                              {skill.cost} {skill.currencyType === 'eon' ? '◆' : '◈'}
                            </Badge>
                            <Badge variant="outline">Lv.{skill.requiredLevel}+</Badge>
                          </div>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => handleDeleteSkill(skill.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </Card>
                  ))}
                </TabsContent>

                {/* Quests Tab */}
                <TabsContent value="quests" className="mt-0 space-y-4">
                  <Card className="p-4 bg-[#ff00ff]/10 border-[#ff00ff]/30">
                    <h4 className="font-bold mb-3 flex items-center gap-2">
                      <Plus className="w-4 h-4" /> Create New Quest
                    </h4>
                    <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                      <Input
                        value={newQuest.name}
                        onChange={(e) => setNewQuest({ ...newQuest, name: e.target.value })}
                        placeholder="Quest name"
                      />
                      <Input
                        value={newQuest.description}
                        onChange={(e) => setNewQuest({ ...newQuest, description: e.target.value })}
                        placeholder="Description"
                      />
                      <select
                        value={newQuest.difficulty}
                        onChange={(e) => setNewQuest({ ...newQuest, difficulty: e.target.value })}
                        className="bg-background border border-border rounded px-3 py-2"
                      >
                        <option value="easy">Easy</option>
                        <option value="normal">Normal</option>
                        <option value="hard">Hard</option>
                        <option value="legendary">Legendary</option>
                      </select>
                      <Input
                        type="number"
                        value={newQuest.rewardMerit}
                        onChange={(e) => setNewQuest({ ...newQuest, rewardMerit: e.target.value })}
                        placeholder="Merit Reward"
                      />
                      <Input
                        type="number"
                        value={newQuest.rewardEon}
                        onChange={(e) => setNewQuest({ ...newQuest, rewardEon: e.target.value })}
                        placeholder="Eon Reward"
                      />
                      <Input
                        type="number"
                        value={newQuest.rewardExp}
                        onChange={(e) => setNewQuest({ ...newQuest, rewardExp: e.target.value })}
                        placeholder="XP Reward"
                      />
                    </div>
                    <Button onClick={handleCreateQuest} className="mt-3 w-full bg-[#ff00ff] hover:bg-[#ff00ff]/80">
                      Create Quest
                    </Button>
                  </Card>

                  {quests.map(quest => (
                    <Card key={quest.id} className="p-4 bg-secondary/30">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-bold">{quest.name}</h4>
                          <p className="text-sm text-muted-foreground">{quest.description}</p>
                          <div className="flex flex-wrap gap-2 mt-1">
                            <Badge variant="outline">{quest.difficulty}</Badge>
                            {quest.rewardMerit > 0 && (
                              <Badge variant="outline" className="text-[#f0ff00]">{quest.rewardMerit} ◈</Badge>
                            )}
                            {quest.rewardEon > 0 && (
                              <Badge variant="outline" className="text-[#ff00ff]">{quest.rewardEon} ◆</Badge>
                            )}
                            <Badge variant="outline">{quest.rewardExp} XP</Badge>
                          </div>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => handleDeleteQuest(quest.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </Card>
                  ))}
                </TabsContent>

                {/* Items Tab */}
                <TabsContent value="items" className="mt-0 space-y-4">
                  <Card className="p-4 bg-[#00ff88]/10 border-[#00ff88]/30">
                    <h4 className="font-bold mb-3 flex items-center gap-2">
                      <Plus className="w-4 h-4" /> Create New Item
                    </h4>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Input
                        value={newItem.name}
                        onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                        placeholder="Item name"
                      />
                      <Input
                        value={newItem.description}
                        onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                        placeholder="Description"
                      />
                      <Input
                        type="number"
                        value={newItem.price}
                        onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                        placeholder="Price"
                      />
                      <select
                        value={newItem.currencyType}
                        onChange={(e) => setNewItem({ ...newItem, currencyType: e.target.value })}
                        className="bg-background border border-border rounded px-3 py-2"
                      >
                        <option value="merit">Merit Points ◈</option>
                        <option value="eon">Eon Points ◆</option>
                      </select>
                      <select
                        value={newItem.category}
                        onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                        className="bg-background border border-border rounded px-3 py-2"
                      >
                        <option value="consumable">Consumable</option>
                        <option value="equipment">Equipment</option>
                        <option value="material">Material</option>
                      </select>
                    </div>
                    <Button onClick={handleCreateItem} className="mt-3 w-full bg-[#00ff88] hover:bg-[#00ff88]/80 text-black">
                      Create Item
                    </Button>
                  </Card>

                  {items.map(item => (
                    <Card key={item.id} className="p-4 bg-secondary/30">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-bold">{item.name}</h4>
                          <p className="text-sm text-muted-foreground">{item.description}</p>
                          <div className="flex gap-2 mt-1">
                            <Badge variant="outline" className={item.currencyType === 'eon' ? 'text-[#ff00ff]' : 'text-[#f0ff00]'}>
                              {item.price} {item.currencyType === 'eon' ? '◆' : '◈'}
                            </Badge>
                            <Badge variant="outline">{item.category}</Badge>
                          </div>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => handleDeleteItem(item.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </Card>
                  ))}
                </TabsContent>
              </ScrollArea>
            </Tabs>
          </div>
        )}

        {/* Kill Confirmation with Death Cause */}
        {confirmKill && (
          <div className="fixed inset-0 flex items-center justify-center z-50 modal-backdrop">
            <Card className="bg-card border-[#ff3366] glow-red max-w-md p-6">
              <div className="text-center">
                <Skull className="w-16 h-16 mx-auto text-[#ff3366] mb-4" />
                <h2 className="text-xl font-bold text-[#ff3366] mb-2">CONFIRM DEATH</h2>
                <p className="text-muted-foreground mb-4">
                  Are you sure you want to declare <strong>{confirmKill.name}</strong> as fallen?
                  <br />
                  <span className="text-[#ff3366]">This action is serious and will mark the character as dead.</span>
                </p>
                <Input
                  value={deathCause}
                  onChange={(e) => setDeathCause(e.target.value)}
                  placeholder="Cause of death (required)"
                  className="mb-4 border-[#ff3366]/50"
                />
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => { setConfirmKill(null); setDeathCause(''); }}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={handleKill}
                    className="flex-1"
                    disabled={!deathCause.trim()}
                  >
                    <Skull className="w-4 h-4 mr-2" />
                    CONFIRM DEATH
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Revive Confirmation with Password */}
        {confirmRevive && (
          <div className="fixed inset-0 flex items-center justify-center z-50 modal-backdrop">
            <Card className="bg-card border-[#00ff88] glow-green max-w-md p-6">
              <div className="text-center">
                <Heart className="w-16 h-16 mx-auto text-[#00ff88] mb-4" />
                <h2 className="text-xl font-bold text-[#00ff88] mb-2">CONFIRM REVIVAL</h2>
                <p className="text-muted-foreground mb-4">
                  Are you sure you want to revive <strong>{confirmRevive.name}</strong>?
                  <br />
                  <span className="text-[#00ff88]">Enter the revival password to proceed.</span>
                </p>
                {/* Hardcoded password by user request: 251225 */}
                <Input
                  type="password"
                  value={revivePassword}
                  onChange={(e) => setRevivePassword(e.target.value)}
                  placeholder="Revival password"
                  className="mb-4 border-[#00ff88]/50"
                />
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => { setConfirmRevive(null); setRevivePassword(''); }}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    className="flex-1 bg-[#00ff88] hover:bg-[#00ff88]/80 text-black"
                    onClick={handleRevive}
                  >
                    <Heart className="w-4 h-4 mr-2" />
                    REVIVE
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
