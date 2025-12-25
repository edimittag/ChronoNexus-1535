import { useState, useEffect } from 'react';
import { useGame } from '../lib/store';
import { api, MarketListing, InventoryItem } from '../lib/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/components/ui/Toaster';
import { Store, Search, ShoppingCart, Package, Award, Gem, X } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function Marketplace({ open, onClose }: Props) {
  const { character, refreshCharacter } = useGame();
  const [listings, setListings] = useState<MarketListing[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [showSellModal, setShowSellModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [sellPrice, setSellPrice] = useState('');
  const [sellCurrency, setSellCurrency] = useState<'merit' | 'eon'>('merit');

  useEffect(() => {
    if (open && character) {
      loadData();
    }
  }, [open, character]);

  const loadData = async () => {
    if (!character) return;
    setLoading(true);
    try {
      const [market, inv] = await Promise.all([
        api.market.getAll(),
        api.characters.getInventory(character.id),
      ]);
      setListings(market);
      setInventory(inv);
    } catch (e) {
      console.error('Failed to load marketplace:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleBuy = async (listing: MarketListing) => {
    if (!character) return;
    setBuying(listing.id);
    try {
      await api.market.buy(listing.id, character.id);
      await loadData();
      await refreshCharacter();
      toast(`Purchased ${listing.itemName}!`, 'success');
    } catch (err: any) {
      toast(err.message || 'Failed to buy', 'error');
    } finally {
      setBuying(null);
    }
  };

  const handleSell = async () => {
    if (!character || !selectedItem || !sellPrice) return;
    try {
      await api.market.create({
        sellerId: character.id,
        itemId: selectedItem.itemId,
        quantity: 1,
        price: parseInt(sellPrice),
        currencyType: sellCurrency,
      } as any);
      await loadData();
      setShowSellModal(false);
      setSelectedItem(null);
      setSellPrice('');
      toast('Item listed for sale!', 'success');
    } catch (err: any) {
      toast(err.message || 'Failed to list item', 'error');
    }
  };

  const handleCancel = async (listingId: string) => {
    try {
      await api.market.cancel(listingId);
      await loadData();
      toast('Listing cancelled', 'success');
    } catch (err: any) {
      toast(err.message || 'Failed to cancel', 'error');
    }
  };

  const filteredListings = listings.filter(l =>
    l.itemName.toLowerCase().includes(filter.toLowerCase()) &&
    l.sellerId !== character?.id
  );

  const myListings = listings.filter(l => l.sellerId === character?.id);

  const canAfford = (listing: MarketListing) => {
    if (!character) return false;
    const isEon = listing.currencyType === 'eon';
    const funds = isEon ? character.eonPoints : character.meritPoints;
    return funds >= listing.price;
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-xl text-[#00ff88] flex items-center gap-2">
            <Store className="w-5 h-5" />
            PLAYER MARKETPLACE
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

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="cyber-spinner" />
          </div>
        ) : (
          <Tabs defaultValue="browse" className="h-full">
            <TabsList className="w-full grid grid-cols-3 bg-secondary/30">
              <TabsTrigger value="browse" className="data-[state=active]:bg-[#00ff88]/20">
                Browse ({filteredListings.length})
              </TabsTrigger>
              <TabsTrigger value="my-listings" className="data-[state=active]:bg-[#ff00ff]/20">
                My Listings ({myListings.length})
              </TabsTrigger>
              <TabsTrigger value="sell" className="data-[state=active]:bg-primary/20">
                Sell Item
              </TabsTrigger>
            </TabsList>

            <ScrollArea className="h-[400px] mt-4 pr-4">
              <TabsContent value="browse" className="mt-0 space-y-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    placeholder="Search items..."
                    className="pl-10 bg-background/50"
                  />
                </div>

                {filteredListings.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Store className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    No items available
                  </div>
                ) : (
                  filteredListings.map(listing => {
                    const isEon = listing.currencyType === 'eon';
                    const affordable = canAfford(listing);
                    
                    return (
                      <Card key={listing.id} className="p-4 bg-secondary/30 cyber-card">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <div className="w-12 h-12 rounded-lg bg-[#00ff88]/20 flex items-center justify-center">
                              <Package className="w-6 h-6 text-[#00ff88]" />
                            </div>
                            <div>
                              <h4 className="font-bold">{listing.itemName}</h4>
                              <p className="text-sm text-muted-foreground">{listing.itemDescription}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant="outline">x{listing.quantity}</Badge>
                                <span className="text-xs text-muted-foreground">by {listing.sellerName}</span>
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className={`text-lg font-bold flex items-center gap-1 ${isEon ? 'text-[#ff00ff]' : 'text-[#f0ff00]'}`}>
                              {isEon ? <Gem className="w-4 h-4" /> : <Award className="w-4 h-4" />} {listing.price}
                            </div>
                            <Button
                              onClick={() => handleBuy(listing)}
                              disabled={buying === listing.id || !affordable}
                              className="mt-2 bg-[#00ff88] hover:bg-[#00ff88]/80 text-black"
                              size="sm"
                            >
                              {buying === listing.id ? (
                                <span className="cyber-spinner w-4 h-4" />
                              ) : !affordable ? (
                                `NEED ${isEon ? '◆' : '◈'}`
                              ) : (
                                <>
                                  <ShoppingCart className="w-4 h-4 mr-1" />
                                  BUY
                                </>
                              )}
                            </Button>
                          </div>
                        </div>
                      </Card>
                    );
                  })
                )}
              </TabsContent>

              <TabsContent value="my-listings" className="mt-0 space-y-3">
                {myListings.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Package className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    No active listings
                  </div>
                ) : (
                  myListings.map(listing => {
                    const isEon = listing.currencyType === 'eon';
                    return (
                      <Card key={listing.id} className="p-4 bg-[#ff00ff]/10 border-[#ff00ff]/30">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Package className="w-8 h-8 text-[#ff00ff]" />
                            <div>
                              <h4 className="font-bold">{listing.itemName}</h4>
                              <div className="flex items-center gap-2">
                                <Badge variant="outline">x{listing.quantity}</Badge>
                                <span className={`font-bold ${isEon ? 'text-[#ff00ff]' : 'text-[#f0ff00]'}`}>
                                  {listing.price} {isEon ? '◆' : '◈'}
                                </span>
                              </div>
                            </div>
                          </div>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleCancel(listing.id)}
                          >
                            <X className="w-4 h-4 mr-1" />
                            Cancel
                          </Button>
                        </div>
                      </Card>
                    );
                  })
                )}
              </TabsContent>

              <TabsContent value="sell" className="mt-0 space-y-3">
                {inventory.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Package className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    No items to sell
                  </div>
                ) : (
                  <>
                    <p className="text-sm text-muted-foreground">
                      Select an item from your inventory to list for sale
                    </p>
                    {inventory.map(item => (
                      <Card
                        key={item.id}
                        className={`p-4 cursor-pointer cyber-card ${selectedItem?.id === item.id ? 'border-primary' : ''}`}
                        onClick={() => setSelectedItem(item)}
                      >
                        <div className="flex items-center gap-3">
                          <Package className="w-8 h-8 text-[#00ff88]" />
                          <div className="flex-1">
                            <h4 className="font-bold">{item.name}</h4>
                            <p className="text-sm text-muted-foreground">{item.description}</p>
                          </div>
                          <Badge>x{item.quantity}</Badge>
                        </div>
                      </Card>
                    ))}

                    {selectedItem && (
                      <Card className="p-4 bg-primary/10 border-primary/30 mt-4">
                        <h4 className="font-bold mb-3">List {selectedItem.name} for sale</h4>
                        <div className="space-y-3">
                          <div className="flex gap-3">
                            <Input
                              type="number"
                              value={sellPrice}
                              onChange={(e) => setSellPrice(e.target.value)}
                              placeholder="Price"
                              className="flex-1"
                            />
                            <select
                              value={sellCurrency}
                              onChange={(e) => setSellCurrency(e.target.value as 'merit' | 'eon')}
                              className="bg-background border border-border rounded px-3 py-2"
                            >
                              <option value="merit">Merit ◈</option>
                              <option value="eon">Eon ◆</option>
                            </select>
                          </div>
                          <Button
                            onClick={handleSell}
                            disabled={!sellPrice || parseInt(sellPrice) <= 0}
                            className="w-full bg-primary"
                          >
                            LIST FOR SALE
                          </Button>
                        </div>
                      </Card>
                    )}
                  </>
                )}
              </TabsContent>
            </ScrollArea>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
