import { useState, useEffect } from 'react';
import { useGame } from '../lib/store';
import { api, Quest, CharacterQuest } from '../lib/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/components/ui/Toaster';
import { Scroll, Target, Check, X, Coins, Star, Swords } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function QuestBoard({ open, onClose }: Props) {
  const { character, refreshCharacter } = useGame();
  const [allQuests, setAllQuests] = useState<Quest[]>([]);
  const [myQuests, setMyQuests] = useState<CharacterQuest[]>([]);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState<string | null>(null);

  useEffect(() => {
    if (open && character) {
      loadData();
    }
  }, [open, character]);

  const loadData = async () => {
    if (!character) return;
    setLoading(true);
    try {
      const [quests, charQuests] = await Promise.all([
        api.quests.getAll(),
        api.characters.getQuests(character.id),
      ]);
      setAllQuests(quests.filter(q => q.isActive));
      setMyQuests(charQuests);
    } catch (e) {
      console.error('Failed to load quests:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (quest: Quest) => {
    if (!character) return;
    setAccepting(quest.id);
    try {
      await api.characters.acceptQuest(character.id, quest.id);
      await loadData();
      toast(`Accepted: ${quest.name}`, 'success');
    } catch (err: any) {
      toast(err.message || 'Failed to accept quest', 'error');
    } finally {
      setAccepting(null);
    }
  };

  const getQuestStatus = (questId: string): CharacterQuest | undefined => {
    return myQuests.find(q => q.id === questId);
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'text-[#00ff88]';
      case 'normal': return 'text-[#00f0ff]';
      case 'hard': return 'text-[#ff6600]';
      case 'legendary': return 'text-[#ff00ff]';
      default: return 'text-foreground';
    }
  };

  const availableQuests = allQuests.filter(q => !myQuests.some(mq => mq.id === q.id));
  const activeQuests = myQuests.filter(q => q.status === 'in_progress');
  const completedQuests = myQuests.filter(q => q.status === 'completed' || q.status === 'failed');

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-xl text-[#ff00ff] flex items-center gap-2">
            <Scroll className="w-5 h-5" />
            QUEST BOARD
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="cyber-spinner" />
          </div>
        ) : (
          <Tabs defaultValue="available" className="h-full">
            <TabsList className="w-full grid grid-cols-3 bg-secondary/30">
              <TabsTrigger value="available" className="data-[state=active]:bg-[#ff00ff]/20">
                Available ({availableQuests.length})
              </TabsTrigger>
              <TabsTrigger value="active" className="data-[state=active]:bg-primary/20">
                Active ({activeQuests.length})
              </TabsTrigger>
              <TabsTrigger value="history" className="data-[state=active]:bg-[#00ff88]/20">
                History ({completedQuests.length})
              </TabsTrigger>
            </TabsList>

            <ScrollArea className="h-[400px] mt-4 pr-4">
              <TabsContent value="available" className="mt-0 space-y-3">
                {availableQuests.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Target className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    No quests available
                  </div>
                ) : (
                  availableQuests.map(quest => (
                    <Card key={quest.id} className="p-4 bg-secondary/30 cyber-card">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold">{quest.name}</h4>
                            <Badge className={getDifficultyColor(quest.difficulty)} variant="outline">
                              {quest.difficulty.toUpperCase()}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">{quest.description}</p>
                          <div className="flex gap-3 mt-2">
                            <span className="flex items-center gap-1 text-sm text-[#f0ff00]">
                              <Coins className="w-4 h-4" /> {quest.rewardGold}
                            </span>
                            <span className="flex items-center gap-1 text-sm text-primary">
                              <Star className="w-4 h-4" /> {quest.rewardExp} XP
                            </span>
                          </div>
                        </div>
                        <Button
                          onClick={() => handleAccept(quest)}
                          disabled={accepting === quest.id}
                          className="bg-[#ff00ff] hover:bg-[#ff00ff]/80 text-white"
                        >
                          {accepting === quest.id ? (
                            <span className="cyber-spinner w-4 h-4" />
                          ) : (
                            <>
                              <Swords className="w-4 h-4 mr-2" />
                              ACCEPT
                            </>
                          )}
                        </Button>
                      </div>
                    </Card>
                  ))
                )}
              </TabsContent>

              <TabsContent value="active" className="mt-0 space-y-3">
                {activeQuests.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Target className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    No active quests
                  </div>
                ) : (
                  activeQuests.map(quest => (
                    <Card key={quest.id} className="p-4 bg-primary/10 border-primary/30 cyber-card">
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                          <Target className="w-5 h-5 text-primary" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold">{quest.name}</h4>
                            <Badge variant="secondary">IN PROGRESS</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">{quest.description}</p>
                          <div className="flex gap-3 mt-2">
                            <span className="flex items-center gap-1 text-sm text-[#f0ff00]">
                              <Coins className="w-4 h-4" /> {quest.rewardGold}
                            </span>
                            <span className="flex items-center gap-1 text-sm text-primary">
                              <Star className="w-4 h-4" /> {quest.rewardExp} XP
                            </span>
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))
                )}
              </TabsContent>

              <TabsContent value="history" className="mt-0 space-y-3">
                {completedQuests.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Scroll className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    No quest history
                  </div>
                ) : (
                  completedQuests.map(quest => (
                    <Card
                      key={quest.id}
                      className={`p-4 ${quest.status === 'completed' ? 'bg-[#00ff88]/10 border-[#00ff88]/30' : 'bg-[#ff3366]/10 border-[#ff3366]/30'}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                          quest.status === 'completed' ? 'bg-[#00ff88]/20' : 'bg-[#ff3366]/20'
                        }`}>
                          {quest.status === 'completed' ? (
                            <Check className="w-5 h-5 text-[#00ff88]" />
                          ) : (
                            <X className="w-5 h-5 text-[#ff3366]" />
                          )}
                        </div>
                        <div className="flex-1">
                          <h4 className="font-bold">{quest.name}</h4>
                          <p className="text-sm text-muted-foreground">{quest.description}</p>
                        </div>
                        <Badge variant={quest.status === 'completed' ? 'default' : 'destructive'}>
                          {quest.status.toUpperCase()}
                        </Badge>
                      </div>
                    </Card>
                  ))
                )}
              </TabsContent>
            </ScrollArea>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
