import { useState } from 'react';
import { useGame } from '../lib/store';
import { api } from '../lib/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/Toaster';
import { Sparkles, User } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CharacterCreation({ open, onClose, onSuccess }: Props) {
  const { user, selectCharacter } = useGame();
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !name.trim()) return;
    
    setError('');
    setLoading(true);
    
    try {
      const character = await api.characters.create({
        userId: user.id,
        name: name.trim(),
      });
      
      selectCharacter(character);
      toast(`${character.name} has joined the Nexus!`, 'success');
      setName('');
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Failed to create character');
      toast(err.message || 'Failed to create character', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-xl text-primary flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            CREATE NEW OPERATIVE
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Preview */}
          <div className="flex flex-col items-center py-6">
            <div className="w-24 h-24 rounded-full border-2 border-primary bg-primary/10 flex items-center justify-center mb-4 glow-cyan">
              {name ? (
                <span className="text-4xl font-bold text-primary">{name[0].toUpperCase()}</span>
              ) : (
                <User className="w-10 h-10 text-muted-foreground" />
              )}
            </div>
            <div className="h-8 text-center">
              {name && (
                <h3 className="text-xl font-bold text-glow-cyan fade-in">{name}</h3>
              )}
            </div>
          </div>

          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm text-muted-foreground uppercase tracking-wider">
                Operative Name
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter a unique name..."
                className="bg-background/50 border-border focus:border-primary"
                maxLength={24}
                autoFocus
              />
              <p className="text-xs text-muted-foreground">
                {24 - name.length} characters remaining
              </p>
            </div>

            {error && (
              <div className="text-[#ff3366] text-sm p-2 bg-[#ff3366]/10 rounded border border-[#ff3366]/30">
                ⚠ {error}
              </div>
            )}

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!name.trim() || loading}
                className="flex-1 bg-primary text-primary-foreground hover:bg-primary/80"
              >
                {loading ? (
                  <span className="cyber-spinner w-5 h-5" />
                ) : (
                  'CREATE'
                )}
              </Button>
            </div>
          </form>

          {/* Stats Preview */}
          <div className="p-4 bg-secondary/50 rounded border border-border">
            <h4 className="text-sm text-muted-foreground mb-2">STARTING STATS</h4>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Level:</span>
                <span>1</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Health:</span>
                <span>100</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Gold:</span>
                <span>100 ◆</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">XP:</span>
                <span>0</span>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
