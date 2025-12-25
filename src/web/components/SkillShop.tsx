import { useState, useEffect } from 'react';
import { useGame } from '../lib/store';
import { api, Skill } from '../lib/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/Toaster';
import { Zap, Search, Lock, Check, Award, Gem } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function SkillShop({ open, onClose }: Props) {
  const { character, refreshCharacter } = useGame();
  const [skills, setSkills] = useState<Skill[]>([]);
  const [ownedSkills, setOwnedSkills] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState<string | null>(null);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    if (open && character) {
      loadData();
    }
  }, [open, character]);

  const loadData = async () => {
    if (!character) return;
    setLoading(true);
    try {
      const [allSkills, charSkills] = await Promise.all([
        api.skills.getAll(),
        api.characters.getSkills(character.id),
      ]);
      setSkills(allSkills.filter(s => s.isActive));
      setOwnedSkills(charSkills.map(s => s.id));
    } catch (e) {
      console.error('Failed to load skills:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleBuy = async (skill: Skill) => {
    if (!character) return;
    setBuying(skill.id);
    try {
      await api.characters.buySkill(character.id, skill.id);
      setOwnedSkills([...ownedSkills, skill.id]);
      await refreshCharacter();
      toast(`Learned ${skill.name}!`, 'success');
    } catch (err: any) {
      toast(err.message || 'Failed to buy skill', 'error');
    } finally {
      setBuying(null);
    }
  };

  const filteredSkills = skills.filter(s =>
    s.name.toLowerCase().includes(filter.toLowerCase()) ||
    s.description.toLowerCase().includes(filter.toLowerCase())
  );

  const getCharacterFunds = (currencyType: 'merit' | 'eon') => {
    if (!character) return 0;
    return currencyType === 'eon' ? character.eonPoints : character.meritPoints;
  };

  const canBuy = (skill: Skill) => {
    if (!character) return false;
    if (ownedSkills.includes(skill.id)) return false;
    if (character.level < skill.requiredLevel) return false;
    const funds = getCharacterFunds(skill.currencyType || 'merit');
    if (funds < skill.cost) return false;
    return true;
  };

  const isAffordable = (skill: Skill) => {
    if (!character) return false;
    const funds = getCharacterFunds(skill.currencyType || 'merit');
    return funds >= skill.cost;
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-xl text-primary flex items-center gap-2">
            <Zap className="w-5 h-5" />
            SKILL SHOP
          </DialogTitle>
        </DialogHeader>

        {/* Currency Display */}
        {character && (
          <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg gap-4">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-[#f0ff00]" />
              <span className="font-bold text-[#f0ff00]">{character.meritPoints}</span>
              <span className="text-xs text-muted-foreground">MERIT</span>
            </div>
            <div className="flex items-center gap-2">
              <Gem className="w-5 h-5 text-[#ff00ff]" />
              <span className="font-bold text-[#ff00ff]">{character.eonPoints}</span>
              <span className="text-xs text-muted-foreground">EON</span>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Search skills..."
            className="pl-10 bg-background/50"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="cyber-spinner" />
          </div>
        ) : (
          <ScrollArea className="h-[400px] pr-4">
            <div className="space-y-3">
              {filteredSkills.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No skills found
                </div>
              ) : (
                filteredSkills.map(skill => {
                  const owned = ownedSkills.includes(skill.id);
                  const locked = character && character.level < skill.requiredLevel;
                  const affordable = isAffordable(skill);
                  const isEon = skill.currencyType === 'eon';

                  return (
                    <Card
                      key={skill.id}
                      className={`p-4 ${owned ? 'bg-[#00ff88]/10 border-[#00ff88]/30' : 'bg-secondary/30'} cyber-card`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                          <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                            owned ? 'bg-[#00ff88]/20' : locked ? 'bg-muted' : 'bg-primary/20'
                          }`}>
                            {owned ? (
                              <Check className="w-6 h-6 text-[#00ff88]" />
                            ) : locked ? (
                              <Lock className="w-6 h-6 text-muted-foreground" />
                            ) : (
                              <Zap className="w-6 h-6 text-primary" />
                            )}
                          </div>
                          <div className="flex-1">
                            <h4 className="font-bold">{skill.name}</h4>
                            <p className="text-sm text-muted-foreground">{skill.description}</p>
                            <div className="flex gap-2 mt-2">
                              <Badge 
                                variant="outline" 
                                className={`${!affordable && !owned ? 'text-[#ff3366]' : ''} ${isEon ? 'border-[#ff00ff]/50' : 'border-[#f0ff00]/50'}`}
                              >
                                {isEon ? <Gem className="w-3 h-3 mr-1" /> : <Award className="w-3 h-3 mr-1" />}
                                {skill.cost} {isEon ? 'Eon' : 'Merit'}
                              </Badge>
                              <Badge variant={locked ? 'destructive' : 'secondary'}>
                                Lv.{skill.requiredLevel}+
                              </Badge>
                            </div>
                          </div>
                        </div>

                        {!owned && (
                          <Button
                            onClick={() => handleBuy(skill)}
                            disabled={!canBuy(skill) || buying === skill.id}
                            className={canBuy(skill) ? 'bg-primary hover:bg-primary/80' : ''}
                          >
                            {buying === skill.id ? (
                              <span className="cyber-spinner w-4 h-4" />
                            ) : locked ? (
                              'LOCKED'
                            ) : !affordable ? (
                              `NEED ${isEon ? '◆' : '◈'}`
                            ) : (
                              'BUY'
                            )}
                          </Button>
                        )}
                      </div>
                    </Card>
                  );
                })
              )}
            </div>
          </ScrollArea>
        )}
      </DialogContent>
    </Dialog>
  );
}
