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
import { Shield, Users, Zap, Scroll, Package, Plus, Trash2, Skull, Heart, Edit2, Save, X } from 'lucide-react';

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
  
  // New item forms
  const [newSkill, setNewSkill] = useState({ name: '', description: '', cost: '50', requiredLevel: '1' });
  const [newQuest, setNewQuest] = useState({ name: '', description: '', difficulty: 'normal', rewardGold: '50', rewardExp: '100' });
  const [newItem, setNewItem] = useState({ name: '', description: '', price: '25', category: 'consumable' });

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
    try {
      await api.characters.kill(confirmKill.id);
      toast(`${confirmKill.name} has been declared fallen`, 'info');
      await loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to kill character', 'error');
    }
    setConfirmKill(null);
  };

  const handleRevive = async () => {
    if (!confirmRevive) return;
    try {
      await api.characters.revive(confirmRevive.id);
      toast(`${confirmRevive.name} has been revived!`, 'success');
      await loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to revive character', 'error');
    }
    setConfirmRevive(null);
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
      setNewSkill({ name: '', description: '', cost: '50', requiredLevel: '1' });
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
        rewardGold: parseInt(newQuest.rewardGold),
        rewardExp: parseInt(newQuest.rewardExp),
      });
      toast('Quest created!', 'success');
      setNewQuest({ name: '', description: '', difficulty: 'normal', rewardGold: '50', rewardExp: '100' });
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
      setNewItem({ name: '', description: '', price: '25', category: 'consumable' });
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
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden bg-card border-[#ff00ff]">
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
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${char.isAlive ? 'bg-primary/20' : 'bg-[#ff3366]/20'}`}>
                            {char.isAlive ? char.name[0].toUpperCase() : <Skull className="w-5 h-5 text-[#ff3366]" />}
                          </div>
                          <div>
                            <h4 className="font-bold">{char.name}</h4>
                            <div className="flex items-center gap-2">
                              <Badge variant="outline">Lv.{char.level}</Badge>
                              <span className="text-sm text-muted-foreground">{char.gold} ◆</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2">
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
                            <Badge variant="outline">{skill.cost} ◆</Badge>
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
                    <div className="grid gap-3 sm:grid-cols-2">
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
                        value={newQuest.rewardGold}
                        onChange={(e) => setNewQuest({ ...newQuest, rewardGold: e.target.value })}
                        placeholder="Gold Reward"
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
                          <div className="flex gap-2 mt-1">
                            <Badge variant="outline">{quest.difficulty}</Badge>
                            <Badge variant="outline">{quest.rewardGold} ◆</Badge>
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
                            <Badge variant="outline">{item.price} ◆</Badge>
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

        {/* Kill Confirmation */}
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
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setConfirmKill(null)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={handleKill}
                    className="flex-1"
                  >
                    <Skull className="w-4 h-4 mr-2" />
                    CONFIRM DEATH
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Revive Confirmation */}
        {confirmRevive && (
          <div className="fixed inset-0 flex items-center justify-center z-50 modal-backdrop">
            <Card className="bg-card border-[#00ff88] glow-green max-w-md p-6">
              <div className="text-center">
                <Heart className="w-16 h-16 mx-auto text-[#00ff88] mb-4" />
                <h2 className="text-xl font-bold text-[#00ff88] mb-2">CONFIRM REVIVAL</h2>
                <p className="text-muted-foreground mb-4">
                  Are you sure you want to revive <strong>{confirmRevive.name}</strong>?
                </p>
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setConfirmRevive(null)}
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
