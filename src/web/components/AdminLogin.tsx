import { useState } from 'react';
import { useGame } from '../lib/store';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/Toaster';
import { Shield, Lock, AlertTriangle } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function AdminLogin({ open, onClose, onSuccess }: Props) {
  const { promoteToAdmin } = useGame();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [locked, setLocked] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (locked) return;
    
    setError('');
    setLoading(true);
    
    try {
      await promoteToAdmin(password);
      toast('Admin access granted', 'success');
      setPassword('');
      setAttempts(0);
      onSuccess();
    } catch (err: any) {
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);
      
      if (newAttempts >= 3) {
        setLocked(true);
        setError('Too many failed attempts. Access locked for 30 seconds.');
        setTimeout(() => {
          setLocked(false);
          setAttempts(0);
        }, 30000);
      } else {
        setError(`Invalid password. ${3 - newAttempts} attempts remaining.`);
      }
      toast('Access denied', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md bg-card border-[#ff00ff]">
        <div className="absolute inset-0 bg-gradient-to-br from-[#ff00ff]/10 to-transparent rounded-lg pointer-events-none" />
        
        <DialogHeader className="relative">
          <DialogTitle className="text-xl text-[#ff00ff] flex items-center gap-2">
            <Shield className="w-5 h-5" />
            ADMIN AUTHENTICATION
          </DialogTitle>
        </DialogHeader>

        <div className="relative space-y-6 pt-4">
          {locked ? (
            <div className="text-center py-8">
              <AlertTriangle className="w-16 h-16 mx-auto text-[#ff3366] mb-4 glitch" />
              <h3 className="text-lg font-bold text-[#ff3366] mb-2">ACCESS LOCKED</h3>
              <p className="text-muted-foreground">
                Multiple failed attempts detected.<br />
                Please wait before trying again.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                  <Lock className="w-4 h-4" />
                  Admin Password
                </label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="bg-background/50 border-[#ff00ff]/30 focus:border-[#ff00ff]"
                  autoFocus
                />
              </div>

              {error && (
                <div className="text-[#ff3366] text-sm p-3 bg-[#ff3366]/10 rounded border border-[#ff3366]/30 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  {error}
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
                  disabled={!password || loading}
                  className="flex-1 bg-[#ff00ff] hover:bg-[#ff00ff]/80 text-white"
                >
                  {loading ? (
                    <span className="cyber-spinner w-5 h-5" />
                  ) : (
                    'AUTHENTICATE'
                  )}
                </Button>
              </div>
            </form>
          )}

          <p className="text-xs text-muted-foreground text-center">
            Admin access is required to manage characters, skills, quests, and items.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
