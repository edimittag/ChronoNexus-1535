import { useState, useEffect } from 'react';
import { useGame } from '../lib/store';
import { api, Character } from '../lib/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skull, Plus, User } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreateNew: () => void;
}

export default function CharacterSelection({ open, onClose, onCreateNew }: Props) {
  const { user, selectCharacter } = useGame();
  const [characters, setCharacters] = useState<Character[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (open && user) {
      loadCharacters();
    }
  }, [open, user]);

  const loadCharacters = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const chars = await api.characters.getAll(user.id);
      setCharacters(chars);
    } catch (e) {
      console.error('Failed to load characters:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (char: Character) => {
    // Non-admins can't select dead characters
    if (!char.isAlive && !user?.isAdmin) return;
    selectCharacter(char);
    onClose();
  };

  const aliveChars = characters.filter(c => c.isAlive);
  const deadChars = characters.filter(c => !c.isAlive);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-xl text-primary">SELECT CHARACTER</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="cyber-spinner" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Alive Characters */}
            {aliveChars.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm text-muted-foreground uppercase tracking-wider">Active Operatives</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {aliveChars.map(char => (
                    <Card
                      key={char.id}
                      className="p-4 cursor-pointer cyber-card hover:border-primary"
                      onClick={() => handleSelect(char)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-primary bg-primary/20 flex items-center justify-center">
                          {char.imageUrl ? (
                            <img src={char.imageUrl} alt={char.name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-lg font-bold">{char.name[0].toUpperCase()}</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold truncate">{char.name}</h4>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Badge variant="outline" className="text-xs">Lv.{char.level}</Badge>
                            <span>{char.gold} ◆</span>
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Dead Characters */}
            {deadChars.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                  <Skull className="w-4 h-4 text-[#ff3366]" />
                  Fallen Operatives
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {deadChars.map(char => (
                    <Card
                      key={char.id}
                      className={`p-4 ${user?.isAdmin ? 'cursor-pointer cyber-card hover:border-[#ff3366]' : 'opacity-60 cursor-not-allowed'}`}
                      onClick={() => handleSelect(char)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#ff3366] bg-[#ff3366]/20 flex items-center justify-center dead-character">
                          {char.imageUrl ? (
                            <img src={char.imageUrl} alt={char.name} className="w-full h-full object-cover" />
                          ) : (
                            <Skull className="w-6 h-6 text-[#ff3366]" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold truncate text-muted-foreground">{char.name}</h4>
                          <Badge variant="destructive" className="text-xs">FALLEN</Badge>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
                {!user?.isAdmin && (
                  <p className="text-xs text-muted-foreground">
                    * Fallen characters can only be selected by administrators
                  </p>
                )}
              </div>
            )}

            {/* Create New */}
            <div className="pt-4 border-t border-border">
              <Button
                onClick={onCreateNew}
                className="w-full bg-gradient-to-r from-primary/20 to-[#ff00ff]/20 border border-primary/50 hover:border-primary text-foreground"
              >
                <Plus className="w-5 h-5 mr-2" />
                CREATE NEW CHARACTER
              </Button>
            </div>

            {characters.length === 0 && (
              <div className="text-center py-8">
                <User className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No characters yet</p>
                <p className="text-sm text-muted-foreground">Create your first operative to begin</p>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
