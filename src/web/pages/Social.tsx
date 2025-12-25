import { useState, useEffect, useRef } from 'react';
import { useLocation, Link } from 'wouter';
import { useGame } from '../lib/store';
import { api, Message, Character, Friendship } from '../lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/components/ui/Toaster';
import Header from '../components/Header';
import CharacterSelection from '../components/CharacterSelection';
import CharacterCreation from '../components/CharacterCreation';
import AdminPanel from '../components/AdminPanel';
import AdminLogin from '../components/AdminLogin';
import { MessageCircle, Users, Send, ArrowLeft, UserPlus, Check, X, Mail } from 'lucide-react';

export default function Social() {
  const [, navigate] = useLocation();
  const { user, character } = useGame();
  const [globalMessages, setGlobalMessages] = useState<Message[]>([]);
  const [privateMessages, setPrivateMessages] = useState<Message[]>([]);
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [loading, setLoading] = useState(true);
  const [newMessage, setNewMessage] = useState('');
  const [selectedChat, setSelectedChat] = useState<Character | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const [showCharSelect, setShowCharSelect] = useState(false);
  const [showCharCreate, setShowCharCreate] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!character) {
      navigate('/');
      return;
    }
    loadData();

    // Polling
    const interval = setInterval(loadData, 3000);
    return () => clearInterval(interval);
  }, [user, character, navigate, selectedChat]);

  const loadData = async () => {
    if (!character) return;
    try {
      const [global, chars, friends, unread] = await Promise.all([
        api.messages.getGlobal(),
        api.characters.getAll(),
        api.friendships.getAll(character.id),
        api.messages.getUnreadCount(character.id),
      ]);
      setGlobalMessages(global);
      setCharacters(chars.filter(c => c.id !== character.id));
      setFriendships(friends);
      setUnreadCount(unread.count);

      if (selectedChat) {
        const priv = await api.messages.getPrivate(character.id, selectedChat.id);
        setPrivateMessages(priv);
      }
    } catch (e) {
      console.error('Failed to load social data:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSendGlobal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!character || !newMessage.trim()) return;
    try {
      await api.messages.send({
        senderId: character.id,
        content: newMessage.trim(),
      });
      setNewMessage('');
      await loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to send', 'error');
    }
  };

  const handleSendPrivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!character || !selectedChat || !newMessage.trim()) return;
    try {
      await api.messages.send({
        senderId: character.id,
        receiverId: selectedChat.id,
        content: newMessage.trim(),
      });
      setNewMessage('');
      await loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to send', 'error');
    }
  };

  const handleSendFriendRequest = async (charId: string) => {
    if (!character) return;
    try {
      await api.friendships.request(character.id, charId);
      toast('Friend request sent!', 'success');
      await loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to send request', 'error');
    }
  };

  const handleAcceptFriend = async (friendshipId: string) => {
    try {
      await api.friendships.accept(friendshipId);
      toast('Friend request accepted!', 'success');
      await loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to accept', 'error');
    }
  };

  const handleRejectFriend = async (friendshipId: string) => {
    try {
      await api.friendships.reject(friendshipId);
      toast('Friend request rejected', 'info');
      await loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to reject', 'error');
    }
  };

  const pendingRequests = friendships.filter(
    f => f.status === 'pending' && f.addresseeId === character?.id
  );
  const acceptedFriends = friendships.filter(f => f.status === 'accepted');

  const getFriendCharacter = (friendship: Friendship) => {
    const friendId = friendship.requesterId === character?.id
      ? friendship.addresseeId
      : friendship.requesterId;
    return characters.find(c => c.id === friendId);
  };

  if (!user || !character) return null;

  return (
    <div className="min-h-screen">
      <Header
        onCharacterSelect={() => setShowCharSelect(true)}
        onAdminClick={() => user.isAdmin ? setShowAdminPanel(true) : setShowAdminLogin(true)}
      />

      <main className="container mx-auto px-4 py-6 max-w-7xl">
        <div className="mb-6">
          <Link href="/">
            <Button variant="ghost" className="gap-2 mb-2">
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </Button>
          </Link>
          <h1 className="text-3xl font-bold text-primary flex items-center gap-3">
            <MessageCircle className="w-8 h-8" />
            SOCIAL HUB
            {unreadCount > 0 && (
              <Badge variant="destructive">{unreadCount} unread</Badge>
            )}
          </h1>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="cyber-spinner" />
          </div>
        ) : (
          <Tabs defaultValue="global" className="h-full">
            <TabsList className="w-full grid grid-cols-3 bg-secondary/30">
              <TabsTrigger value="global" className="data-[state=active]:bg-primary/20">
                <MessageCircle className="w-4 h-4 mr-2" />
                Global Chat
              </TabsTrigger>
              <TabsTrigger value="private" className="data-[state=active]:bg-[#ff00ff]/20">
                <Mail className="w-4 h-4 mr-2" />
                Private Messages
              </TabsTrigger>
              <TabsTrigger value="friends" className="data-[state=active]:bg-[#00ff88]/20">
                <Users className="w-4 h-4 mr-2" />
                Friends {pendingRequests.length > 0 && `(${pendingRequests.length})`}
              </TabsTrigger>
            </TabsList>

            {/* Global Chat */}
            <TabsContent value="global" className="mt-4">
              <Card className="bg-card/80">
                <CardContent className="p-4">
                  <ScrollArea className="h-[400px] pr-4" ref={scrollRef}>
                    <div className="space-y-3">
                      {globalMessages.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                          No messages yet. Start the conversation!
                        </div>
                      ) : (
                        globalMessages.map(msg => (
                          <div
                            key={msg.id}
                            className={`flex gap-3 fade-in ${msg.senderId === character.id ? 'flex-row-reverse' : ''}`}
                          >
                            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold flex-shrink-0">
                              {msg.senderName[0].toUpperCase()}
                            </div>
                            <div className={`max-w-[70%] ${msg.senderId === character.id ? 'text-right' : ''}`}>
                              <div className="text-xs text-muted-foreground mb-1">
                                {msg.senderName}
                              </div>
                              <div className={`p-3 rounded-lg ${
                                msg.senderId === character.id
                                  ? 'bg-primary/20 text-foreground'
                                  : 'bg-secondary'
                              }`}>
                                {msg.content}
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </ScrollArea>

                  <form onSubmit={handleSendGlobal} className="flex gap-2 mt-4">
                    <Input
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Type a message..."
                      className="flex-1"
                    />
                    <Button type="submit" disabled={!newMessage.trim()}>
                      <Send className="w-4 h-4" />
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Private Messages */}
            <TabsContent value="private" className="mt-4">
              <div className="grid md:grid-cols-3 gap-4">
                {/* Contact List */}
                <Card className="bg-card/80">
                  <CardContent className="p-4">
                    <h3 className="font-bold mb-3">Contacts</h3>
                    <ScrollArea className="h-[400px]">
                      <div className="space-y-2">
                        {characters.map(char => (
                          <button
                            key={char.id}
                            onClick={() => setSelectedChat(char)}
                            className={`w-full p-3 rounded-lg flex items-center gap-3 transition-colors ${
                              selectedChat?.id === char.id
                                ? 'bg-primary/20 border border-primary'
                                : 'bg-secondary hover:bg-secondary/80'
                            }`}
                          >
                            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold">
                              {char.name[0].toUpperCase()}
                            </div>
                            <span className="truncate">{char.name}</span>
                          </button>
                        ))}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>

                {/* Chat Area */}
                <Card className="md:col-span-2 bg-card/80">
                  <CardContent className="p-4">
                    {selectedChat ? (
                      <>
                        <div className="flex items-center gap-3 mb-4 pb-3 border-b border-border">
                          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center font-bold">
                            {selectedChat.name[0].toUpperCase()}
                          </div>
                          <h3 className="font-bold">{selectedChat.name}</h3>
                        </div>

                        <ScrollArea className="h-[300px] pr-4">
                          <div className="space-y-3">
                            {privateMessages.length === 0 ? (
                              <div className="text-center py-8 text-muted-foreground">
                                No messages with {selectedChat.name} yet
                              </div>
                            ) : (
                              privateMessages.map(msg => (
                                <div
                                  key={msg.id}
                                  className={`flex gap-3 ${msg.senderId === character.id ? 'flex-row-reverse' : ''}`}
                                >
                                  <div className={`max-w-[70%] p-3 rounded-lg ${
                                    msg.senderId === character.id
                                      ? 'bg-[#ff00ff]/20'
                                      : 'bg-secondary'
                                  }`}>
                                    {msg.content}
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </ScrollArea>

                        <form onSubmit={handleSendPrivate} className="flex gap-2 mt-4">
                          <Input
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            placeholder={`Message ${selectedChat.name}...`}
                            className="flex-1"
                          />
                          <Button type="submit" disabled={!newMessage.trim()} className="bg-[#ff00ff] hover:bg-[#ff00ff]/80">
                            <Send className="w-4 h-4" />
                          </Button>
                        </form>
                      </>
                    ) : (
                      <div className="h-[400px] flex items-center justify-center text-muted-foreground">
                        Select a contact to start chatting
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Friends */}
            <TabsContent value="friends" className="mt-4">
              <div className="grid md:grid-cols-2 gap-6">
                {/* Pending Requests */}
                {pendingRequests.length > 0 && (
                  <Card className="bg-card/80">
                    <CardContent className="p-4">
                      <h3 className="font-bold mb-3 text-[#f0ff00]">Pending Requests</h3>
                      <div className="space-y-2">
                        {pendingRequests.map(friendship => {
                          const requester = characters.find(c => c.id === friendship.requesterId);
                          return (
                            <div key={friendship.id} className="p-3 bg-[#f0ff00]/10 rounded-lg flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-[#f0ff00]/20 flex items-center justify-center font-bold">
                                  {requester?.name[0].toUpperCase()}
                                </div>
                                <span>{requester?.name}</span>
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  className="bg-[#00ff88] hover:bg-[#00ff88]/80 text-black"
                                  onClick={() => handleAcceptFriend(friendship.id)}
                                >
                                  <Check className="w-4 h-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => handleRejectFriend(friendship.id)}
                                >
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Friends List */}
                <Card className="bg-card/80">
                  <CardContent className="p-4">
                    <h3 className="font-bold mb-3 text-[#00ff88]">My Friends</h3>
                    {acceptedFriends.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        No friends yet
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {acceptedFriends.map(friendship => {
                          const friend = getFriendCharacter(friendship);
                          return (
                            <div key={friendship.id} className="p-3 bg-[#00ff88]/10 rounded-lg flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-[#00ff88]/20 flex items-center justify-center font-bold">
                                {friend?.name[0].toUpperCase()}
                              </div>
                              <span className="flex-1">{friend?.name}</span>
                              <Badge variant="outline" className="text-[#00ff88]">Lv.{friend?.level}</Badge>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Add Friends */}
                <Card className="bg-card/80">
                  <CardContent className="p-4">
                    <h3 className="font-bold mb-3">Add Friends</h3>
                    <ScrollArea className="h-[300px]">
                      <div className="space-y-2">
                        {characters
                          .filter(c => !friendships.some(f =>
                            (f.requesterId === c.id || f.addresseeId === c.id)
                          ))
                          .map(char => (
                            <div key={char.id} className="p-3 bg-secondary rounded-lg flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center font-bold">
                                  {char.name[0].toUpperCase()}
                                </div>
                                <div>
                                  <div className="font-medium">{char.name}</div>
                                  <div className="text-xs text-muted-foreground">Level {char.level}</div>
                                </div>
                              </div>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleSendFriendRequest(char.id)}
                              >
                                <UserPlus className="w-4 h-4" />
                              </Button>
                            </div>
                          ))}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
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
