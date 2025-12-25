import { useState } from 'react';
import { useLocation } from 'wouter';
import { useGame } from '../lib/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from '@/components/ui/Toaster';

export default function Login() {
  const [, navigate] = useLocation();
  const { login, register, isLoading } = useGame();
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!username || !password) {
      setError('Username and password are required');
      return;
    }

    try {
      if (isRegister) {
        await register(username, password);
        toast('Account created successfully!', 'success');
      } else {
        await login(username, password);
        toast('Welcome back, operative!', 'success');
      }
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
      toast(err.message || 'Authentication failed', 'error');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#00f0ff]/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#ff00ff]/5 rounded-full blur-3xl" />
      </div>
      
      <Card className="w-full max-w-md bg-card/80 backdrop-blur border-border relative">
        <div className="absolute inset-0 bg-gradient-to-br from-[#00f0ff]/5 to-[#ff00ff]/5 rounded-lg pointer-events-none" />
        
        <CardHeader className="text-center relative">
          <div className="mx-auto mb-4">
            <h1 className="text-4xl font-bold text-glow-cyan tracking-wider">
              CHRONO
            </h1>
            <h2 className="text-2xl font-bold text-[#ff00ff] tracking-widest">
              NEXUS
            </h2>
          </div>
          <CardTitle className="text-xl text-muted-foreground font-body">
            {isRegister ? 'Create New Identity' : 'Access Terminal'}
          </CardTitle>
        </CardHeader>
        
        <CardContent className="relative">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm text-muted-foreground uppercase tracking-wider">
                Operative ID
              </label>
              <Input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                className="bg-background/50 border-border focus:border-primary"
                autoComplete="username"
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm text-muted-foreground uppercase tracking-wider">
                Access Code
              </label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="bg-background/50 border-border focus:border-primary"
                autoComplete={isRegister ? 'new-password' : 'current-password'}
              />
            </div>
            
            {error && (
              <div className="text-[#ff3366] text-sm p-2 bg-[#ff3366]/10 rounded border border-[#ff3366]/30">
                ⚠ {error}
              </div>
            )}
            
            <Button
              type="submit"
              className="w-full bg-primary text-primary-foreground hover:bg-primary/80 glow-cyan"
              disabled={isLoading}
            >
              {isLoading ? (
                <span className="cyber-spinner w-5 h-5" />
              ) : (
                isRegister ? 'INITIALIZE' : 'CONNECT'
              )}
            </Button>
          </form>
          
          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => setIsRegister(!isRegister)}
              className="text-muted-foreground hover:text-primary transition-colors text-sm"
            >
              {isRegister
                ? 'Already have an identity? Connect here'
                : 'New operative? Create identity'}
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
