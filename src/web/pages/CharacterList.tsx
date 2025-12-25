import { useState, useEffect } from 'react';
import { useLocation, Link } from 'wouter';
import { useGame } from '../lib/store';
import { api, Character } from '../lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Header from '../components/Header';
import CharacterSelection from '../components/CharacterSelection';
import CharacterCreation from '../components/CharacterCreation';
import AdminPanel from '../components/AdminPanel';
import AdminLogin from '../components/AdminLogin';
import { Skull, Users, ArrowLeft, Award, Gem } from 'lucide-react';

export default function CharacterList() {
  const [, navigate] = useLocation();
  const { user } = useGame();
  const [characters, setCharacters] = useState<Character[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCharSelect, setShowCharSelect] = useState(false);
  const [showCharCreate, setShowCharCreate] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    loadCharacters();
  }, [user, navigate]);

  const loadCharacters = async () => {
    setLoading(true);
    try {
      const chars = await api.characters.getAll();
      setCharacters(chars);
    } catch (e) {
      console.error('Failed to load characters:', e);
    } finally {
      setLoading(false);
    }
  };

  const aliveCharacters = characters.filter(c => c.isAlive);
  const deadCharacters = characters.filter(c => !c.isAlive);

  if (!user) return null;

  return (
    <div className="min-h-screen">
      <Header
        onCharacterSelect={() => setShowCharSelect(true)}
        onAdminClick={() => user.isAdmin ? setShowAdminPanel(true) : setShowAdminLogin(true)}
      />

      <main className="container mx-auto px-4 py-6 max-w-7xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <Link href="/">
              <Button variant="ghost" className="gap-2 mb-2">
                <ArrowLeft className="w-4 h-4" />
                Back to Dashboard
              </Button>
            </Link>
            <h1 className="text-3xl font-bold text-primary">ALL CHARACTERS</h1>
            <p className="text-muted-foreground">
              {aliveCharacters.length} active • {deadCharacters.length} fallen
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="cyber-spinner" />
          </div>
        ) : (
          <div className="space-y-8">
            {/* Alive Characters */}
            {aliveCharacters.length > 0 && (
              <section>
                <h2 className="text-lg text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary" />
                  Active Operatives ({aliveCharacters.length})
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {aliveCharacters.map((char, index) => (
                    <Card
                      key={char.id}
                      className="cyber-card bg-card/80 overflow-hidden fade-in"
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <div className="aspect-square relative">
                        {char.imageUrl ? (
                          <img
                            src={char.imageUrl}
                            alt={char.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-primary/20 to-[#ff00ff]/20 flex items-center justify-center">
                            <span className="text-6xl font-bold text-primary/50">
                              {char.name[0].toUpperCase()}
                            </span>
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                        <div className="absolute bottom-0 left-0 right-0 p-4">
                          <h3 className="text-xl font-bold">{char.name}</h3>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge>Level {char.level}</Badge>
                            {char.class && <Badge variant="outline">{char.class}</Badge>}
                          </div>
                        </div>
                      </div>
                      <CardContent className="p-4">
                        <div className="space-y-2">
                          <div>
                            <div className="flex justify-between text-xs text-muted-foreground mb-1">
                              <span>Experience</span>
                              <span>{char.experience % 1000}/1000</span>
                            </div>
                            <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-primary to-[#00ff88]"
                                style={{ width: `${(char.experience % 1000) / 10}%` }}
                              />
                            </div>
                          </div>
                          <div className="flex justify-between text-sm pt-1">
                            <span className="flex items-center gap-1 text-[#f0ff00]">
                              <Award className="w-3 h-3" /> {char.meritPoints}
                            </span>
                            <span className="flex items-center gap-1 text-[#ff00ff]">
                              <Gem className="w-3 h-3" /> {char.eonPoints}
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {/* Dead Characters */}
            {deadCharacters.length > 0 && (
              <section>
                <h2 className="text-lg text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Skull className="w-5 h-5 text-[#ff3366]" />
                  Fallen Operatives ({deadCharacters.length})
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {deadCharacters.map((char, index) => (
                    <Card
                      key={char.id}
                      className="bg-card/50 border-[#ff3366]/30 overflow-hidden fade-in"
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <div className="aspect-square relative dead-character">
                        {char.imageUrl ? (
                          <img
                            src={char.imageUrl}
                            alt={char.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-[#ff3366]/10 to-[#ff3366]/5 flex items-center justify-center">
                            <Skull className="w-16 h-16 text-[#ff3366]/50" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                        <div className="absolute top-4 right-4">
                          <Skull className="w-8 h-8 text-[#ff3366]" />
                        </div>
                        <div className="absolute bottom-0 left-0 right-0 p-4">
                          <h3 className="text-xl font-bold text-[#ff3366]">{char.name}</h3>
                          <Badge variant="destructive" className="mt-1">FALLEN</Badge>
                        </div>
                      </div>
                      <CardContent className="p-4">
                        <div className="text-sm text-muted-foreground">
                          Was Level {char.level} • {char.experience} XP earned
                        </div>
                        {char.deathCause && (
                          <p className="text-sm text-[#ff3366] mt-2 italic border-t border-[#ff3366]/20 pt-2">
                            † {char.deathCause}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {characters.length === 0 && (
              <div className="text-center py-12">
                <Users className="w-16 h-16 mx-auto text-muted-foreground mb-4 opacity-50" />
                <h2 className="text-xl font-bold mb-2">No Characters Yet</h2>
                <p className="text-muted-foreground">
                  Be the first to create a character in the Chrono Nexus!
                </p>
              </div>
            )}
          </div>
        )}
      </main>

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
        onSuccess={() => setShowCharCreate(false)}
      />
      <AdminPanel open={showAdminPanel} onClose={() => setShowAdminPanel(false)} />
      <AdminLogin
        open={showAdminLogin}
        onClose={() => setShowAdminLogin(false)}
        onSuccess={() => {
          setShowAdminLogin(false);
          setShowAdminPanel(true);
        }}
      />
    </div>
  );
}
