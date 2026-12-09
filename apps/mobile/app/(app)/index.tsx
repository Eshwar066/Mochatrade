import { useEffect, useCallback, useState, useMemo } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, SafeAreaView, RefreshControl, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppStore } from '@mochatrade/core';
import { formatAddress, formatCurrency, formatPrice, formatTimestamp } from '@/utils/format';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';

export default function WatchlistScreen() {
  const router = useRouter();
  const {
    wallets,
    walletStates,
    currentProfile,
    initializeWallets,
    setSelectedWallet,
    wsManager,
  } = useAppStore();

  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await initializeWallets();
    setRefreshing(false);
  }, [initializeWallets]);

  useEffect(() => {
    if (currentProfile) {
      initializeWallets();
    }
  }, [currentProfile, initializeWallets]);

  useEffect(() => {
    if (wsManager && wallets.length > 0) {
      for (const wallet of wallets) {
        wsManager.subscribe(wallet.address);
      }
    }
  }, [wsManager, wallets]);

  const handleWalletPress = (address: string) => {
    setSelectedWallet(address);
    router.push(`/wallets/${address}`);
  };

  // Ensure unique wallets by address (guard against duplicates)
  const uniqueWallets = useMemo(() => {
    const seen = new Set<string>();
    return wallets.filter(w => {
      if (seen.has(w.address)) return false;
      seen.add(w.address);
      return true;
    });
  }, [wallets]);

  const renderWallet = ({ item }: { item: typeof wallets[0] }) => {
    const state = walletStates[item.address];
    const latestTrade = state?.latestTrade;

    return (
      <TouchableOpacity
        style={styles.walletCard}
        onPress={() => handleWalletPress(item.address)}
        activeOpacity={0.7}
      >
        {/* Header: Wallet label + status badge */}
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <ThemedText style={styles.walletLabel} variant="default" numberOfLines={1}>{item.label}</ThemedText>
            <ThemedText style={styles.walletAddress} variant="secondary">{formatAddress(item.address)}</ThemedText>
          </View>
          {state && (
            <Badge variant={state.connectionStatus} size="sm">
              {state.connectionStatus.charAt(0).toUpperCase() + state.connectionStatus.slice(1)}
            </Badge>
          )}
        </View>

        {/* Latest Trade Section */}
        <View style={styles.tradeSection}>
          {latestTrade ? (
            <View style={styles.latestTradeContainer}>
              <View style={styles.tradeRow}>
                <Badge variant={latestTrade.side === 'buy' ? 'buy' : 'sell'} size="sm">
                  {latestTrade.side.toUpperCase()}
                </Badge>
                <ThemedText style={styles.tradeSymbol} variant="default">{latestTrade.symbol}</ThemedText>
              </View>
              <View style={styles.tradeDetails}>
                <ThemedText style={styles.tradeNotional} variant="default">
                  {formatCurrency(latestTrade.notional)}
                </ThemedText>
                <ThemedText style={styles.tradePrice} variant="secondary">
                  @ {formatPrice(latestTrade.price)}
                </ThemedText>
              </View>
            </View>
          ) : (
            <ThemedText style={styles.noTrades} variant="secondary">No trades yet</ThemedText>
          )}
        </View>

        {/* Footer: Last trade time */}
        <View style={styles.cardFooter}>
          <ThemedText style={styles.lastTradeLabel} variant="secondary">Last Trade</ThemedText>
          {state?.lastTradeTime ? (
            <ThemedText style={styles.lastTradeTime} variant="secondary">
              {formatTimestamp(state.lastTradeTime)}
            </ThemedText>
          ) : (
            <ThemedText style={styles.noTrades} variant="secondary">Never</ThemedText>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  if (!currentProfile) {
    return null;
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <ThemedText style={styles.headerTitle} variant="default">Wallet Monitor</ThemedText>
          <ThemedText style={styles.headerSubtitle} variant="secondary">
            Signed in as {currentProfile.name}
          </ThemedText>
        </View>

        {/* Wallet List - Card View */}
        {uniqueWallets.length === 0 ? (
          <Card style={styles.emptyCard} padding={40}>
            <ThemedText variant="secondary" style={styles.emptyText}>No wallets configured</ThemedText>
          </Card>
        ) : (
          <FlatList
            data={uniqueWallets}
            renderItem={renderWallet}
            keyExtractor={(item, index) => `${item.address}-${index}`}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
            }
            contentContainerStyle={styles.listContent}
            ItemSeparatorComponent={() => <View style={styles.cardSeparator} />}
          />
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  header: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 12 },
  headerTitle: { fontSize: 24, fontWeight: '600', marginBottom: 4 },
  headerSubtitle: { fontSize: 14, color: '#666' },

  listContent: { paddingHorizontal: 16, paddingBottom: 16, gap: 12 },

  walletCard: {
    padding: 16,
    minHeight: 100,
  },
  cardSeparator: { height: 8 },

  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  cardHeaderLeft: { flex: 1, paddingRight: 12 },
  walletLabel: { fontSize: 16, fontWeight: '600', marginBottom: 2 },
  walletAddress: { fontSize: 12, fontFamily: 'monospace' },

  tradeSection: { marginBottom: 12 },
  latestTradeContainer: { gap: 4 },
  tradeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  tradeSymbol: { fontSize: 14, fontWeight: '500', fontFamily: 'monospace' },
  tradeDetails: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  tradeNotional: { fontSize: 15, fontWeight: '600', fontFamily: 'monospace' },
  tradePrice: { fontSize: 13, fontFamily: 'monospace' },

  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  lastTradeLabel: { fontSize: 12, color: '#999' },
  lastTradeTime: { fontSize: 12, fontFamily: 'monospace' },
  noTrades: { fontSize: 13, fontStyle: 'italic', color: '#999' },

  emptyCard: { marginHorizontal: 16, marginTop: 20 },
  emptyText: { textAlign: 'center', fontSize: 16 },
});