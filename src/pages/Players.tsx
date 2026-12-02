import { useState, useEffect, useMemo } from 'react';
import { Header } from '@/components/Header';
import { PlayerCard } from '@/components/PlayerCard';
import { CategoryBadge } from '@/components/CategoryBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { Player, PlayerCategory, PlayerRole, ROLE_LABELS, CATEGORY_LABELS } from '@/lib/types';
import { Search, X, User, Target, TrendingUp, Zap, Award, CircleDot } from 'lucide-react';
import { PlayerListExport } from '@/components/PlayerListExport';
import { PlayerTournamentHistory } from '@/components/PlayerTournamentHistory';

type PlayerWithBuyer = Player & {
  buyer_team?: string;
};

export default function Players() {
  const [players, setPlayers] = useState<PlayerWithBuyer[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerWithBuyer | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'sold' | 'unsold'>('all');
  const [categoryFilter, setCategoryFilter] = useState<PlayerCategory | 'all'>('all');
  const [roleFilter, setRoleFilter] = useState<PlayerRole | 'all'>('all');

  useEffect(() => {
    fetchPlayers();
  }, []);

  const fetchPlayers = async () => {
    const { data: playersData, error: playersError } = await supabase.from('players').select('*').order('name');
    if (playersError || !playersData) { setLoading(false); return; }

    const { data: teamPlayersData } = await supabase.from('team_players').select('player_id, owner:owners(team_name)');
    const buyerMap: Record<string, string> = {};
    if (teamPlayersData) {
      teamPlayersData.forEach((tp: any) => {
        if (tp.owner?.team_name) buyerMap[tp.player_id] = tp.owner.team_name;
      });
    }

    const playersWithBuyers: PlayerWithBuyer[] = playersData.map((player: Player) => ({
      ...player,
      buyer_team: buyerMap[player.id],
    }));
    setPlayers(playersWithBuyers);
    setLoading(false);
  };

  const filteredPlayers = useMemo(() => {
    return players.filter(player => {
      const matchesSearch = player.name.toLowerCase().includes(searchQuery.toLowerCase()) || player.nationality.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || player.auction_status === statusFilter;
      const matchesCategory = categoryFilter === 'all' || player.category === categoryFilter;
      const matchesRole = roleFilter === 'all' || player.player_role === roleFilter;
      return matchesSearch && matchesStatus && matchesCategory && matchesRole;
    });
  }, [players, searchQuery, statusFilter, categoryFilter, roleFilter]);

  const PAGE_SIZE = 10;
  const [page, setPage] = useState(1);
  useEffect(() => { setPage(1); }, [searchQuery, statusFilter, categoryFilter, roleFilter]);
  const totalPages = Math.max(1, Math.ceil(filteredPlayers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedPlayers = filteredPlayers.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const statusCounts = useMemo(() => ({
    all: players.length,
    pending: players.filter(p => p.auction_status === 'pending').length,
    sold: players.filter(p => p.auction_status === 'sold').length,
    unsold: players.filter(p => p.auction_status === 'unsold').length,
  }), [players]);

  const clearFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setRoleFilter('all');
  };

  const hasActiveFilters = searchQuery || categoryFilter !== 'all' || roleFilter !== 'all';

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container py-4 sm:py-8 px-4 sm:px-6">
        {/* Page Header */}
        <div className="mb-4 sm:mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-xl sm:text-2xl">Players List</h1>
            <p className="text-sm text-muted-foreground">Browse all players in the auction pool</p>
          </div>
          <PlayerListExport />
        </div>

        {/* Status Tabs */}
        <Tabs value={statusFilter} onValueChange={v => setStatusFilter(v as typeof statusFilter)} className="mb-4 sm:mb-6">
          <TabsList className="w-full grid grid-cols-2 sm:grid-cols-4 h-auto gap-2">
            {([
              ['all', 'All', statusCounts.all],
              ['pending', 'Pending', statusCounts.pending],
              ['sold', 'Sold', statusCounts.sold],
              ['unsold', 'Unsold', statusCounts.unsold],
            ] as const).map(([v, label, count]) => (
              <TabsTrigger key={v} value={v} className="text-xs sm:text-sm py-2 gap-1.5 justify-center">
                {label}
                <Badge variant="secondary" className="text-[10px] sm:text-xs px-1.5">{count}</Badge>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {/* Search and Filters */}
        <Card className="mb-4 sm:mb-6 neu-convex border-0">
          <CardContent className="pt-4 sm:pt-6 pb-4">
            <div className="flex flex-col gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Search by name or nationality..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-10" />
                {searchQuery && (
                  <Button variant="destructive" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7" onClick={() => setSearchQuery('')}>
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>
              
              <div className="flex flex-wrap gap-2">
                <Select value={categoryFilter} onValueChange={v => setCategoryFilter(v as PlayerCategory | 'all')}>
                  <SelectTrigger className="w-full sm:w-40">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="platinum">Platinum</SelectItem>
                    <SelectItem value="gold">Gold</SelectItem>
                    <SelectItem value="silver">Silver</SelectItem>
                    <SelectItem value="emerging">Emerging</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={roleFilter} onValueChange={v => setRoleFilter(v as PlayerRole | 'all')}>
                  <SelectTrigger className="w-full sm:w-40">
                    <SelectValue placeholder="Role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Roles</SelectItem>
                    <SelectItem value="batsman">Batsman</SelectItem>
                    <SelectItem value="bowler">Bowler</SelectItem>
                    <SelectItem value="all_rounder">All-Rounder</SelectItem>
                    <SelectItem value="wicket_keeper">Wicket Keeper</SelectItem>
                  </SelectContent>
                </Select>

                {hasActiveFilters && (
                  <Button variant="outline" size="sm" onClick={clearFilters}>
                    <X className="w-4 h-4 mr-1" />
                    Clear
                  </Button>
                )}
              </div>
            </div>

            <div className="mt-3 text-xs sm:text-sm text-muted-foreground">
              Showing {filteredPlayers.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filteredPlayers.length)} of {filteredPlayers.length} players
            </div>
          </CardContent>
        </Card>

        {/* Player Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {[...Array(8)].map((_, i) => <Card key={i} className="h-80 animate-pulse bg-muted" />)}
          </div>
        ) : filteredPlayers.length === 0 ? (
          <Card className="py-12 sm:py-16">
            <CardContent className="text-center">
              <User className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No players found</h3>
              <p className="text-muted-foreground mb-4">Try adjusting your search or filters</p>
              {hasActiveFilters && <Button variant="outline" onClick={clearFilters}>Clear all filters</Button>}
            </CardContent>
          </Card>
        ) : (
          <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {pagedPlayers.map(player => (
              <div key={player.id} className="relative">
                <PlayerCard player={player} onClick={() => setSelectedPlayer(player)} />
                {player.auction_status === 'sold' && (
                  <div className="absolute top-3 right-3 flex flex-col gap-1 items-end">
                    <Badge className="bg-green-500">Sold</Badge>
                    {player.buyer_team && <Badge variant="outline" className="bg-background/80 text-xs">{player.buyer_team}</Badge>}
                  </div>
                )}
                {player.auction_status === 'unsold' && <Badge className="absolute top-3 right-3 bg-destructive">Unsold</Badge>}
              </div>
            ))}
          </div>
          {totalPages > 1 && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              <Button variant="outline" size="sm" disabled={safePage === 1} onClick={() => { setPage(safePage - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
                Previous
              </Button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
                <Button key={n} size="sm" variant={n === safePage ? 'default' : 'outline'} className="w-9 px-0" onClick={() => { setPage(n); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
                  {n}
                </Button>
              ))}
              <Button variant="outline" size="sm" disabled={safePage === totalPages} onClick={() => { setPage(safePage + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
                Next
              </Button>
            </div>
          )}
          </>
        )}
      </main>

      {/* Player Detail Modal */}
      <Dialog open={!!selectedPlayer} onOpenChange={open => !open && setSelectedPlayer(null)}>
        <DialogContent className="max-w-2xl max-h-[calc(100dvh-2rem)] overflow-y-auto glass-strong border-0 mx-4">
          {selectedPlayer && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3 flex-wrap">
                  <span className="font-display text-xl sm:text-2xl">{selectedPlayer.name}</span>
                  <CategoryBadge category={selectedPlayer.category} />
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-4 sm:space-y-6">
                {/* Player Image & Basic Info */}
                <div className="flex flex-col sm:flex-row gap-4 sm:gap-6">
                  <div className="sm:w-48 shrink-0">
                    {selectedPlayer.profile_picture_url ? (
                      <img src={selectedPlayer.profile_picture_url} alt={selectedPlayer.name} className="w-full h-48 sm:h-56 object-cover rounded-lg" />
                    ) : (
                      <div className="w-full h-48 sm:h-56 bg-muted rounded-lg flex items-center justify-center">
                        <User className="w-16 h-16 text-muted-foreground" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-4">
                    <div className="grid grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <p className="text-xs sm:text-sm text-muted-foreground">Nationality</p>
                        <p className="font-medium text-sm sm:text-base">{selectedPlayer.nationality}</p>
                      </div>
                      <div>
                        <p className="text-xs sm:text-sm text-muted-foreground">Age</p>
                        <p className="font-medium text-sm sm:text-base">{selectedPlayer.age} years</p>
                      </div>
                      <div>
                        <p className="text-xs sm:text-sm text-muted-foreground">Role</p>
                        <p className="font-medium text-sm sm:text-base">{ROLE_LABELS[selectedPlayer.player_role]}</p>
                      </div>
                      <div>
                        <p className="text-xs sm:text-sm text-muted-foreground">Batting Hand</p>
                        <p className="font-medium text-sm sm:text-base capitalize">{selectedPlayer.batting_hand}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div>
                        <p className="text-xs sm:text-sm text-muted-foreground">Base Price</p>
                        <p className="font-display text-lg sm:text-xl font-bold text-primary">{selectedPlayer.base_price} pts</p>
                      </div>
                      <Badge variant={selectedPlayer.auction_status === 'sold' ? 'default' : selectedPlayer.auction_status === 'unsold' ? 'destructive' : 'secondary'} className={selectedPlayer.auction_status === 'sold' ? 'bg-green-500' : ''}>
                        {selectedPlayer.auction_status?.toUpperCase()}
                      </Badge>
                    </div>
                  </div>
                </div>

                {/* Batting Stats */}
                <Card>
                  <CardHeader className="pb-3 px-4 sm:px-6">
                    <CardTitle className="text-sm sm:text-base flex items-center gap-2">
                      <Target className="w-4 h-4" /> Batting Statistics
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 sm:px-6">
                    <div className="grid grid-cols-3 gap-2 sm:gap-4">
                      <div className="text-center p-2 sm:p-3 bg-muted rounded-lg">
                        <p className="text-lg sm:text-2xl font-bold">{selectedPlayer.total_matches}</p>
                        <p className="text-[10px] sm:text-xs text-muted-foreground">Matches</p>
                      </div>
                      <div className="text-center p-2 sm:p-3 bg-muted rounded-lg">
                        <p className="text-lg sm:text-2xl font-bold">{selectedPlayer.total_runs}</p>
                        <p className="text-[10px] sm:text-xs text-muted-foreground">Runs</p>
                      </div>
                      <div className="text-center p-2 sm:p-3 bg-muted rounded-lg">
                        <p className="text-lg sm:text-2xl font-bold">{selectedPlayer.highest_score}</p>
                        <p className="text-[10px] sm:text-xs text-muted-foreground">Highest</p>
                      </div>
                      <div className="text-center p-2 sm:p-3 bg-muted rounded-lg">
                        <p className="text-lg sm:text-2xl font-bold">{Number(selectedPlayer.strike_rate).toFixed(1)}</p>
                        <p className="text-[10px] sm:text-xs text-muted-foreground">Strike Rate</p>
                      </div>
                      <div className="text-center p-2 sm:p-3 bg-muted rounded-lg">
                        <p className="text-lg sm:text-2xl font-bold text-amber-500">{selectedPlayer.fifties || 0}</p>
                        <p className="text-[10px] sm:text-xs text-muted-foreground">Fifties</p>
                      </div>
                      <div className="text-center p-2 sm:p-3 bg-muted rounded-lg">
                        <p className="text-lg sm:text-2xl font-bold text-green-500">{selectedPlayer.centuries || 0}</p>
                        <p className="text-[10px] sm:text-xs text-muted-foreground">Centuries</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Bowling Stats */}
                <Card>
                  <CardHeader className="pb-3 px-4 sm:px-6">
                    <CardTitle className="text-sm sm:text-base flex items-center gap-2">
                      <CircleDot className="w-4 h-4" /> Bowling Statistics
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 sm:px-6">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
                      <div className="text-center p-2 sm:p-3 bg-muted rounded-lg">
                        <p className="text-lg sm:text-2xl font-bold">{selectedPlayer.wickets}</p>
                        <p className="text-[10px] sm:text-xs text-muted-foreground">Wickets</p>
                      </div>
                      <div className="text-center p-2 sm:p-3 bg-muted rounded-lg">
                        <p className="text-lg sm:text-2xl font-bold">{Number(selectedPlayer.bowling_average).toFixed(1)}</p>
                        <p className="text-[10px] sm:text-xs text-muted-foreground">Average</p>
                      </div>
                      <div className="text-center p-2 sm:p-3 bg-muted rounded-lg">
                        <p className="text-lg sm:text-2xl font-bold">{Number(selectedPlayer.economy_rate).toFixed(2)}</p>
                        <p className="text-[10px] sm:text-xs text-muted-foreground">Economy</p>
                      </div>
                      <div className="text-center p-2 sm:p-3 bg-muted rounded-lg">
                        <p className="text-lg sm:text-2xl font-bold">{selectedPlayer.best_bowling || '-'}</p>
                        <p className="text-[10px] sm:text-xs text-muted-foreground">Best Bowling</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <PlayerTournamentHistory playerId={selectedPlayer.id} />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
