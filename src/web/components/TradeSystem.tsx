import { useState, useEffect } from 'react';
import { useGame } from '../lib/store';
import { api, Trade, Character, InventoryItem } from '../lib/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/components/ui/Toaster';
import { ArrowLeftRight, Check, X, Package, Users, Send } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function TradeSystem({ open, onClose }: Props) {
  const { character } = useGame();
  const [trades, setTrades] = useState<Trade[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedChar, setSelectedChar] = useState<Character | null>(null);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);

  useEffect(() => {
    if (open && character) {
      loadData();
    }
  }, [open, character]);

  const loadData = async () => {
    if (!character) return;
    setLoading(true);
    try {
      const [t, c, inv] = await Promise.all([
        api.trades.getAll(character.id),
        api.characters.getAll(),
        api.characters.getInventory(character.id),
      ]);
      setTrades(t);
      setCharacters(c.filter(ch => ch.id !== character.id && ch.isAlive));
      setInventory(inv);
    } catch (e) {
      console.error('Failed to load trades:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTrade = async () => {
    if (!character || !selectedChar || selectedItems.length === 0) return;
    try {
      await api.trades.create({
        fromCharacterId: character.id,
        toCharacterId: selectedChar.id,
        items: selectedItems.map(id => ({ inventoryId: id, fromSender: true })),
      });
      await loadData();
      setSelectedChar(null);
      setSelectedItems([]);
      toast('Trade request sent!', 'success');
    } catch (err: any) {
      toast(err.message || 'Failed to create trade', 'error');
    }
  };

  const handleAccept = async (tradeId: string) => {
    try {
      await api.trades.accept(tradeId);
      await loadData();
      toast('Trade accepted!', 'success');
    } catch (err: any) {
      toast(err.message || 'Failed to accept', 'error');
    }
  };

  const handleReject = async (tradeId: string) => {
    try {
      await api.trades.reject(tradeId);
      await loadData();
      toast('Trade rejected', 'info');
    } catch (err: any) {
      toast(err.message || 'Failed to reject', 'error');
    }
  };

  const handleCancel = async (tradeId: string) => {
    try {
      await api.trades.cancel(tradeId);
      await loadData();
      toast('Trade cancelled', 'info');
    } catch (err: any) {
      toast(err.message || 'Failed to cancel', 'error');
    }
  };

  const toggleItem = (itemId: string) => {
    setSelectedItems(prev =>
      prev.includes(itemId)
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };

  const pendingReceived = trades.filter(t => t.status === 'pending' && t.toCharacterId === character?.id);
  const pendingSent = trades.filter(t => t.status === 'pending' && t.fromCharacterId === character?.id);
  const completedTrades = trades.filter(t => t.status !== 'pending');

  const getCharacterName = (charId: string) => {
    const char = characters.find(c => c.id === charId);
    return char?.name || 'Unknown';
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-xl text-[#f0ff00] flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5" />
            TRADE SYSTEM
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="cyber-spinner" />
          </div>
        ) : (
          <Tabs defaultValue="incoming" className="h-full">
            <TabsList className="w-full grid grid-cols-3 bg-secondary/30">
              <TabsTrigger value="incoming" className="data-[state=active]:bg-[#00ff88]/20">
                Incoming ({pendingReceived.length})
              </TabsTrigger>
              <TabsTrigger value="outgoing" className="data-[state=active]:bg-[#ff00ff]/20">
                Outgoing ({pendingSent.length})
              </TabsTrigger>
              <TabsTrigger value="new" className="data-[state=active]:bg-primary/20">
                New Trade
              </TabsTrigger>
            </TabsList>

            <ScrollArea className="h-[400px] mt-4 pr-4">
              <TabsContent value="incoming" className="mt-0 space-y-3">
                {pendingReceived.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <ArrowLeftRight className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    No incoming trade requests
                  </div>
                ) : (
                  pendingReceived.map(trade => (
                    <Card key={trade.id} className="p-4 bg-[#00ff88]/10 border-[#00ff88]/30">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-bold">Trade from {getCharacterName(trade.fromCharacterId)}</h4>
                          <p className="text-sm text-muted-foreground">
                            Awaiting your response
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            className="bg-[#00ff88] hover:bg-[#00ff88]/80 text-black"
                            onClick={() => handleAccept(trade.id)}
                          >
                            <Check className="w-4 h-4 mr-1" />
                            Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleReject(trade.id)}
                          >
                            <X className="w-4 h-4 mr-1" />
                            Reject
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))
                )}
              </TabsContent>

              <TabsContent value="outgoing" className="mt-0 space-y-3">
                {pendingSent.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Send className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    No outgoing trade requests
                  </div>
                ) : (
                  pendingSent.map(trade => (
                    <Card key={trade.id} className="p-4 bg-[#ff00ff]/10 border-[#ff00ff]/30">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-bold">Trade to {getCharacterName(trade.toCharacterId)}</h4>
                          <Badge variant="secondary">PENDING</Badge>
                        </div>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleCancel(trade.id)}
                        >
                          <X className="w-4 h-4 mr-1" />
                          Cancel
                        </Button>
                      </div>
                    </Card>
                  ))
                )}
              </TabsContent>

              <TabsContent value="new" className="mt-0 space-y-4">
                {/* Select Character */}
                <div>
                  <h4 className="text-sm text-muted-foreground uppercase tracking-wider mb-2">
                    Select Character
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {characters.map(char => (
                      <Card
                        key={char.id}
                        className={`p-3 cursor-pointer cyber-card ${selectedChar?.id === char.id ? 'border-primary' : ''}`}
                        onClick={() => setSelectedChar(char)}
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold">
                            {char.name[0].toUpperCase()}
                          </div>
                          <span className="font-medium truncate">{char.name}</span>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>

                {/* Select Items */}
                {selectedChar && (
                  <div>
                    <h4 className="text-sm text-muted-foreground uppercase tracking-wider mb-2">
                      Select Items to Trade
                    </h4>
                    {inventory.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No items to trade</p>
                    ) : (
                      <div className="space-y-2">
                        {inventory.map(item => (
                          <Card
                            key={item.id}
                            className={`p-3 cursor-pointer cyber-card ${selectedItems.includes(item.id) ? 'border-[#f0ff00] bg-[#f0ff00]/10' : ''}`}
                            onClick={() => toggleItem(item.id)}
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-6 h-6 rounded border-2 flex items-center justify-center ${
                                selectedItems.includes(item.id) ? 'border-[#f0ff00] bg-[#f0ff00]' : 'border-border'
                              }`}>
                                {selectedItems.includes(item.id) && <Check className="w-4 h-4 text-black" />}
                              </div>
                              <Package className="w-6 h-6 text-[#00ff88]" />
                              <div className="flex-1">
                                <h4 className="font-medium">{item.name}</h4>
                              </div>
                              <Badge variant="outline">x{item.quantity}</Badge>
                            </div>
                          </Card>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {selectedChar && selectedItems.length > 0 && (
                  <Button
                    onClick={handleCreateTrade}
                    className="w-full bg-[#f0ff00] hover:bg-[#f0ff00]/80 text-black"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Send Trade Request to {selectedChar.name}
                  </Button>
                )}
              </TabsContent>
            </ScrollArea>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
