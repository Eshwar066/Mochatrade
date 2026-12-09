import { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, SafeAreaView, ScrollView, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppStore } from '@mochatrade/core';
import { formatAddress, formatCurrency, formatPrice, formatQuantity, formatTimestamp } from '@/utils/format';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';

export default function AlertsScreen() {
  const router = useRouter();
  const {
    alerts,
    currentProfile,
    markAlertRead,
    markAllAlertsRead,
    getUnreadAlertCount,
    setSelectedWallet,
  } = useAppStore();

  const unreadCount = getUnreadAlertCount();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!currentProfile) {
      router.replace('/(auth)/login');
    }
  }, [currentProfile, router]);

  if (!currentProfile) return null;

  const handleAlertPress = (alert: typeof alerts[0]) => {
    markAlertRead(alert.id);
    setSelectedWallet(alert.walletAddress);
    router.push(`/wallets/${alert.walletAddress}`);
  };

  const handleMarkAllRead = () => {
    markAllAlertsRead();
  };

  const renderAlert = ({ item }: { item: typeof alerts[0] }) => (
    <TouchableOpacity
      style={[styles.alertItem, !item.read && styles.alertItemUnread]}
      onPress={() => handleAlertPress(item)}
      activeOpacity={0.7}
    >
      <View style={styles.alertIndicator}>
        {!item.read && <View style={styles.unreadDot} />}
      </View>
      <View style={styles.alertContent}>
        <View style={styles.alertHeader}>
          <ThemedText style={styles.alertWallet} variant="default">{item.walletLabel}</ThemedText>
          <ThemedText style={styles.alertTime} variant="secondary">{formatTimestamp(item.timestamp)}</ThemedText>
        </View>
        <View style={styles.alertDetails}>
          <View style={styles.alertDetail}>
            <Badge variant={item.trade.side === 'buy' ? 'buy' : 'sell'} size="sm" style={styles.inlineBadge}>
              {item.trade.side.toUpperCase()}
            </Badge>
            <ThemedText style={styles.alertTradeInfo} variant="default">{item.trade.symbol}</ThemedText>
          </View>
          <View style={styles.alertDetail}>
            <ThemedText variant="secondary">Price:</ThemedText>
            <ThemedText style={styles.alertTradeInfo} variant="default">{formatPrice(item.trade.price)}</ThemedText>
          </View>
          <View style={styles.alertDetail}>
            <ThemedText variant="secondary">Qty:</ThemedText>
            <ThemedText style={styles.alertTradeInfo} variant="default">{formatQuantity(item.trade.quantity)}</ThemedText>
          </View>
          <View style={styles.alertDetail}>
            <ThemedText variant="secondary">Notional:</ThemedText>
            <ThemedText style={styles.alertTradeInfo} variant="default">{formatCurrency(item.trade.notional)}</ThemedText>
          </View>
          <View style={styles.alertDetail}>
            <ThemedText variant="secondary">Threshold:</ThemedText>
            <ThemedText style={styles.alertThreshold} variant="primary">{formatCurrency(item.threshold)}</ThemedText>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => setRefreshing(false)} />}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <ThemedText style={styles.headerTitle} variant="default">
                Alert Inbox
                {unreadCount > 0 && (
                  <Badge variant="primary" size="sm" style={styles.unreadBadge}>
                    {unreadCount} unread
                  </Badge>
                )}
              </ThemedText>
              <ThemedText style={styles.headerSubtitle} variant="secondary">
                Signed in as {currentProfile.name}
              </ThemedText>
            </View>
            <View style={styles.headerRight}>
              {unreadCount > 0 && (
                <Button title="Mark All Read" variant="secondary" size="sm" onPress={handleMarkAllRead} />
              )}
              <Button title="Settings" variant="primary" size="sm" onPress={() => router.push('/(app)/settings')} />
            </View>
          </View>

          {/* Alerts List */}
          {alerts.length === 0 ? (
            <Card style={styles.emptyCard}>
              <View style={styles.emptyContainer}>
                <ThemedText style={styles.emptyIcon} variant="secondary">🔔</ThemedText>
                <ThemedText style={styles.emptyTitle} variant="default" marginTop={16}>No alerts yet</ThemedText>
                <ThemedText style={styles.emptySubtitle} variant="secondary" marginTop={8}>
                  Set up alert rules in Settings to get notified about large trades
                </ThemedText>
              </View>
            </Card>
          ) : (
            <Card style={styles.listCard} padding={0}>
              <FlatList
                data={alerts}
                renderItem={renderAlert}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContent}
                ItemSeparatorComponent={() => <View style={styles.rowSeparator} />}
              />
            </Card>
          )}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  scrollContent: { padding: 16, gap: 16 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 8,
  },
  headerLeft: { flex: 1, minWidth: 200 },
  headerTitle: { fontSize: 24, fontWeight: '600', marginBottom: 4 },
  headerSubtitle: { fontSize: 14 },
  headerRight: { flexDirection: 'row', gap: 8 },
  unreadBadge: { marginLeft: 8 },

  listCard: { marginHorizontal: 16 },
  listContent: { paddingVertical: 8 },

  alertItem: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 72,
  },
  alertItemUnread: {
    backgroundColor: '#eff6ff',
  },
  rowSeparator: {
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    marginHorizontal: 16,
  },
  alertIndicator: { marginRight: 12, justifyContent: 'center' },
  unreadDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#2563eb' },
  alertContent: { flex: 1, justifyContent: 'center' },
  alertHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  alertWallet: { fontSize: 16, fontWeight: '600' },
  alertTime: { fontSize: 12 },
  alertDetails: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  alertDetail: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  inlineBadge: { marginRight: 4 },
  alertTradeInfo: { fontSize: 13, fontFamily: 'monospace', fontWeight: '500' },
  alertThreshold: { fontSize: 13, fontWeight: '600' },

  emptyCard: { marginHorizontal: 16 },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '600', textAlign: 'center' },
  emptySubtitle: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
});