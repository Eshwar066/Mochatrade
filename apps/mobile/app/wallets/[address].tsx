import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, SafeAreaView, RefreshControl, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAppStore } from '@mochatrade/core';
import { formatAddress, formatCurrency, formatPrice, formatQuantity, formatTimestamp } from '@/utils/format';
import { fetchRecentUserFills, normalizeFills, fetchUserFills } from '@mochatrade/core';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { StatusIndicator } from '@/components/StatusIndicator';

export default function TradeFeedScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ address: string }>();
  const address = params.address;
  const {
    wallets,
    walletStates,
    selectedWalletAddress,
    filters,
    setFilters,
    clearFilters,
    setSelectedWallet,
    wsManager,
    currentProfile,
  } = useAppStore();

  const [showNewTradesBanner, setShowNewTradesBanner] = useState(false);
  const [newTradesCount, setNewTradesCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const scrollViewRef = useRef<FlatList>(null);
  const isScrolledDownRef = useRef(true);
  const lastTradeCountRef = useRef(0);

  const wallet = useMemo(() => wallets.find(w => w.address === address), [wallets, address]);
  const state = address ? walletStates[address] : undefined;

  // Get query client for cache updates
  const queryClient = useQueryClient();

  // Fetch trades using TanStack Query - handles caching, deduplication, retries automatically
  const tradesQuery = useQuery({
    queryKey: ['trades', address],
    queryFn: async () => {
      const recentFills = await fetchRecentUserFills(address!);
      return normalizeFills(recentFills);
    },
    enabled: !!address && !!currentProfile,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });
  const { data: trades = [], isLoading, refetch } = tradesQuery;

  // Sync missed trades on mount - fetch any trades newer than the latest in cache
  const hasSyncedMissedTradesRef = useRef(false);
  useEffect(() => {
    if (!address || !currentProfile || hasSyncedMissedTradesRef.current) return;

    const syncMissedTrades = async () => {
      const cachedTrades = queryClient.getQueryData<import('@mochatrade/core').NormalizedTrade[]>(['trades', address]);
      if (!cachedTrades || cachedTrades.length === 0) return;

      // Find the latest trade timestamp in cache
      const latestTimestamp = cachedTrades[0]?.timestamp;
      if (!latestTimestamp) return;

      // Fetch trades newer than the latest cached trade (with 1 second buffer)
      const since = latestTimestamp + 1000;
      try {
        const newFills = await fetchUserFills(address, since);
        if (newFills.length > 0) {
          const normalized = normalizeFills(newFills);

          // Update query cache with new trades - ensure sorted by timestamp descending
          queryClient.setQueryData<import('@mochatrade/core').NormalizedTrade[]>(
            ['trades', address],
            (old) => {
              const oldTrades = old || [];
              const existingIds = new Set(oldTrades.map(t => t.id));
              const newTrades = normalized.filter(t => !existingIds.has(t.id));
              if (newTrades.length === 0) return oldTrades;
              // Merge and sort by timestamp descending (newest first)
              return [...newTrades, ...oldTrades]
                .sort((a, b) => b.timestamp - a.timestamp)
                .slice(0, 1000);
            }
          );
        }
      } catch (error) {
        console.error('[TradeFeed] Failed to sync missed trades:', error);
      }
    };

    // Only sync after initial data is loaded
    if (!isLoading) {
      hasSyncedMissedTradesRef.current = true;
      syncMissedTrades();
    }
  }, [address, currentProfile, isLoading]);

  // Set up WebSocket callback to update query cache when new trades arrive
  const handleNewTrade = useCallback((walletAddress: string, trade: import('@mochatrade/core').NormalizedTrade) => {
    if (walletAddress !== address) return;

    queryClient.setQueryData<import('@mochatrade/core').NormalizedTrade[]>(
      ['trades', address],
      (old) => {
        const oldTrades = old || [];
        // Check for duplicate
        if (oldTrades.some(t => t.id === trade.id)) return oldTrades;
        // Prepend new trade and sort by timestamp descending (newest first)
        return [trade, ...oldTrades]
          .sort((a, b) => b.timestamp - a.timestamp)
          .slice(0, 1000);
      }
    );
  }, [address]);

  const filteredTrades = useMemo(() => {
    // Filter and deduplicate by trade ID
    const seen = new Set<string>();
    return trades
      .filter((trade: typeof trades[0]) => {
        if (filters.symbol && !trade.symbol.toLowerCase().includes(filters.symbol.toLowerCase())) {
          return false;
        }
        if (filters.side !== 'all' && trade.side !== filters.side) {
          return false;
        }
        // Deduplicate by ID
        if (seen.has(trade.id)) return false;
        seen.add(trade.id);
        return true;
      });
  }, [trades, filters]);

  // Handle new trades banner
  useEffect(() => {
    if (trades.length > lastTradeCountRef.current && lastTradeCountRef.current > 0) {
      const newCount = trades.length - lastTradeCountRef.current;
      setNewTradesCount(prev => prev + newCount);
      setShowNewTradesBanner(true);
    }
    lastTradeCountRef.current = trades.length;
  }, [trades.length]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    if (address) {
      await refetch();
    }
    setRefreshing(false);
  }, [address, refetch]);

  // Load trades on mount
  useEffect(() => {
    if (address && currentProfile) {
      setSelectedWallet(address);
      lastTradeCountRef.current = 0;
    }
    return () => {
      setSelectedWallet(null);
    };
  }, [address, currentProfile, setSelectedWallet]);

  // Subscribe to WebSocket updates
  useEffect(() => {
    if (wsManager && address) {
      wsManager.addMessageHandler('tradefeed', handleNewTrade);
      wsManager.subscribe(address);
      // NOTE: Do NOT unsubscribe on unmount - keep WebSocket connected across navigation
      return () => {
        wsManager.removeMessageHandler('tradefeed');
      };
    }
  }, [wsManager, address, handleNewTrade]);

  if (!wallet || !state) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2563eb" />
            <ThemedText style={styles.loadingText} variant="secondary" marginTop={12}>
              Loading wallet...
            </ThemedText>
          </View>
        </SafeAreaView>
      </ThemedView>
    );
  }

  const scrollToTop = () => {
    scrollViewRef.current?.scrollToOffset({ offset: 0, animated: true });
    isScrolledDownRef.current = true;
    setShowNewTradesBanner(false);
    setNewTradesCount(0);
  };

  const handleBack = () => {
    setSelectedWallet(null);
    router.back();
  };

  const renderTrade = ({ item }: { item: typeof trades[0] }) => {
    // Defensive: render placeholder if item is invalid instead of null
    if (!item || typeof item.timestamp !== 'number' || !item.symbol || !item.side) {
      return (
        <Card style={styles.tradeCard}>
          <ThemedText style={styles.invalidTrade} variant="secondary">Invalid trade data</ThemedText>
        </Card>
      );
    }

    const side = item.side === 'buy' ? 'buy' : 'sell';
    const price = typeof item.price === 'number' ? item.price : 0;
    const quantity = typeof item.quantity === 'number' ? item.quantity : 0;
    const notional = typeof item.notional === 'number' ? item.notional : 0;
    const fee = typeof item.fee === 'number' ? item.fee : 0;

    return (
      <Card style={styles.tradeCard}>
        {/* Header: Time + Side Badge */}
        <View style={styles.tradeHeader}>
          <ThemedText style={styles.tradeTime} variant="secondary">{formatTimestamp(item.timestamp)}</ThemedText>
          <Badge variant={side} size="sm">{side.toUpperCase()}</Badge>
        </View>

        {/* Symbol + Price */}
        <View style={styles.tradeMain}>
          <View style={styles.tradeSymbolSection}>
            <ThemedText style={styles.tradeSymbol} variant="default">{item.symbol}</ThemedText>
            <ThemedText style={styles.tradePrice} variant="default">{formatPrice(price)}</ThemedText>
          </View>

          <View style={styles.tradeQtySection}>
            <ThemedText style={styles.qtyLabel} variant="secondary">Qty</ThemedText>
            <ThemedText style={styles.tradeQty} variant="default">{formatQuantity(quantity)}</ThemedText>
          </View>
        </View>

        {/* Notional + Fee */}
        <View style={styles.tradeDetails}>
          <View style={styles.detailItem}>
            <ThemedText style={styles.detailLabel} variant="secondary">Notional</ThemedText>
            <ThemedText style={styles.tradeNotional} variant="default">{formatCurrency(notional)}</ThemedText>
          </View>
          <View style={styles.detailItem}>
            <ThemedText style={styles.detailLabel} variant="secondary">Fee</ThemedText>
            <ThemedText style={styles.tradeFee} variant="secondary">{formatCurrency(fee)}</ThemedText>
          </View>
        </View>
      </Card>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={handleBack} style={styles.backButton} activeOpacity={0.7}>
              <ThemedText style={styles.backButtonText} variant="default">← Back</ThemedText>
            </TouchableOpacity>
            <View style={styles.headerInfo}>
              <ThemedText style={styles.walletLabel} variant="default">{wallet.label}</ThemedText>
              <ThemedText style={styles.walletAddress} variant="secondary">{formatAddress(wallet.address)}</ThemedText>
            </View>
          </View>
          <View style={styles.headerRight}>
            <StatusIndicator status={state.connectionStatus} />
          </View>
        </View>

        {/* Error */}
        {state.error && (
          <View style={styles.errorContainer}>
            <ThemedText style={styles.errorText} variant="error">Error: {state.error}</ThemedText>
            <Button title="Retry" variant="secondary" size="sm" onPress={() => address && refetch()} />
          </View>
        )}

        {/* Filters */}
        <Card style={styles.filtersCard} padding={12}>
          <View style={styles.filtersRow}>
            <Input
              placeholder="Filter by symbol (e.g., BTC, ETH)"
              value={filters.symbol}
              onChangeText={(text) => setFilters({ symbol: text })}
              disabled={isLoading}
              style={styles.symbolFilter}
            />
            {filters.symbol && (
              <Button title="Clear Filters" variant="secondary" size="sm" onPress={clearFilters} disabled={isLoading} />
            )}
          </View>
        </Card>

        {/* New trades banner */}
        {showNewTradesBanner && (
          <TouchableOpacity style={styles.newTradesBanner} onPress={scrollToTop} activeOpacity={0.8}>
            <ThemedText style={styles.newTradesBannerText} variant="primary">
              {newTradesCount} new trade{newTradesCount !== 1 ? 's' : ''} — Tap to scroll
            </ThemedText>
          </TouchableOpacity>
        )}

        {/* Trade List - Card View */}
        {isLoading && filteredTrades.length === 0 ? (
          <Card style={styles.loadingCard} padding={40}>
            <ActivityIndicator size="large" color="#2563eb" />
            <ThemedText style={styles.loadingText} variant="secondary" marginTop={12}>
              Loading trades...
            </ThemedText>
          </Card>
        ) : filteredTrades.length === 0 ? (
          <Card style={styles.emptyCard} padding={40}>
            <ThemedText variant="secondary" style={styles.emptyTitle}>No trades found</ThemedText>
            {filters.symbol && (
              <ThemedText style={styles.emptySubtext} variant="secondary" marginTop={4}>
                Try adjusting your filters
              </ThemedText>
            )}
          </Card>
        ) : (
          <FlatList
            ref={scrollViewRef}
            data={filteredTrades}
            renderItem={renderTrade}
            keyExtractor={(item, index) => item.id ?? `${item.timestamp}-${item.symbol}-${item.side}-${index}`}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
            }
            contentContainerStyle={styles.listContent}
            ItemSeparatorComponent={() => <View style={styles.cardSeparator} />}
            onScroll={(e) => {
              const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
              isScrolledDownRef.current =
                contentOffset.y + layoutMeasurement.height >= contentSize.height - 50;
            }}
          />
        )}

        {/* Footer info */}
        <View style={styles.footerInfo}>
          <ThemedText variant="secondary">
            Showing {filteredTrades.length} of {trades.length} trades
            {filters.symbol && ` • Filtered by: ${filters.symbol}`}
            {filters.side !== 'all' && ` • Side: ${filters.side}`}
          </ThemedText>
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerRight: {
    paddingHorizontal: 16,
  },
  backButton: { paddingVertical: 4 },
  backButtonText: { fontSize: 16 },
  headerInfo: { gap: 2 },
  walletLabel: { fontSize: 18, fontWeight: '600' },
  walletAddress: { fontSize: 13, fontFamily: 'monospace' },

  // Error
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: '#fee2e2',
    borderBottomWidth: 1,
  },
  errorText: { fontSize: 14, flex: 1 },

  // Filters
  filtersCard: { marginHorizontal: 16, marginTop: 12, marginBottom: 8 },
  filtersRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' },
  symbolFilter: { flex: 1, minWidth: 200 },

  // New trades banner
  newTradesBanner: {
    backgroundColor: '#2563eb',
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  newTradesBannerText: { fontSize: 14, fontWeight: '500' },

  // Trade List
  listContent: { paddingHorizontal: 16, paddingBottom: 16, gap: 8 },
  cardSeparator: { height: 8 },

  tradeCard: { padding: 14 },
  invalidTrade: { textAlign: 'center', fontSize: 14 },

  tradeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  tradeTime: { fontSize: 12, fontFamily: 'monospace', color: '#666' },

  tradeMain: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  tradeSymbolSection: { flex: 1 },
  tradeSymbol: { fontSize: 16, fontWeight: '600', fontFamily: 'monospace', marginBottom: 4 },
  tradePrice: { fontSize: 15, fontWeight: '500', fontFamily: 'monospace' },

  tradeQtySection: { alignItems: 'flex-end', minWidth: 80 },
  qtyLabel: { fontSize: 11, color: '#999', textTransform: 'uppercase', marginBottom: 2 },
  tradeQty: { fontSize: 14, fontFamily: 'monospace' },

  tradeDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  detailItem: { flex: 1 },
  detailLabel: { fontSize: 11, color: '#999', textTransform: 'uppercase', marginBottom: 2 },
  tradeNotional: { fontSize: 15, fontWeight: '600', fontFamily: 'monospace' },
  tradeFee: { fontSize: 12, fontFamily: 'monospace', color: '#666' },

  // Loading/Empty
  loadingCard: { marginHorizontal: 16, marginTop: 16, alignItems: 'center' },
  loadingText: { fontSize: 16, textAlign: 'center' },

  emptyCard: { marginHorizontal: 16, marginTop: 16 },
  emptyTitle: { textAlign: 'center', fontSize: 16 },
  emptySubtext: { textAlign: 'center', fontSize: 14 },

  // Footer
  footerInfo: { paddingHorizontal: 16, paddingBottom: 16, paddingTop: 8 },
});