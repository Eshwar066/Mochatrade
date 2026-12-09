import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppStore } from '@mochatrade/core';
import { formatCurrency, formatAddress } from '@/utils/format';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Select } from '@/components/Select';

export default function SettingsScreen() {
  const router = useRouter();
  const {
    alertRules,
    wallets,
    currentProfile,
    addAlertRule,
    updateAlertRule,
    deleteAlertRule,
  } = useAppStore();
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [newRule, setNewRule] = useState({ walletAddress: '', threshold: '', enabled: true });

  useEffect(() => {
    if (!currentProfile) {
      router.replace('/(auth)/login');
    }
  }, [currentProfile, router]);

  const handleAddRule = async () => {
    if (!newRule.walletAddress || !newRule.threshold) {
      Alert.alert('Error', 'Please select a wallet and enter a threshold');
      return;
    }

    const threshold = parseFloat(newRule.threshold);
    if (isNaN(threshold) || threshold <= 0) {
      Alert.alert('Error', 'Threshold must be a positive number');
      return;
    }

    await addAlertRule({
      walletAddress: newRule.walletAddress,
      threshold,
      enabled: newRule.enabled,
    });

    setNewRule({ walletAddress: '', threshold: '', enabled: true });
  };

  const handleUpdateRule = async (rule: typeof alertRules[0]) => {
    Alert.prompt(
      'Edit Threshold',
      'Enter new threshold in USD',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Save',
          onPress: async (value) => {
            const threshold = parseFloat(value || '');
            if (isNaN(threshold) || threshold <= 0) {
              Alert.alert('Error', 'Threshold must be a positive number');
              return;
            }
            await updateAlertRule(rule.id, { threshold });
            setEditingRuleId(null);
          }
        },
      ],
      'plain-text',
      rule.threshold.toString()
    );
  };

  const handleToggleEnabled = async (rule: typeof alertRules[0]) => {
    await updateAlertRule(rule.id, { enabled: !rule.enabled });
  };

  const handleDeleteRule = (id: string) => {
    Alert.alert('Delete Rule', 'Are you sure you want to delete this alert rule?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteAlertRule(id) },
    ]);
  };

  const walletRules = (address: string) => alertRules.filter(r => r.walletAddress === address);

  if (!currentProfile) return null;

  // Select options for wallet picker
  const walletOptions = wallets.map(w => ({ value: w.address, label: `${w.label} (${formatAddress(w.address)})` }));

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardAvoiding}
          keyboardVerticalOffset={0}
        >
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <ThemedText style={styles.headerTitle} variant="default">Alert Settings</ThemedText>
            <ThemedText style={styles.headerSubtitle} variant="secondary">
              Signed in as {currentProfile.name}
            </ThemedText>
          </View>

          {/* Add new rule form */}
          <Card style={styles.formCard}>
            <ThemedText style={styles.sectionTitle} variant="default">Create New Alert Rule</ThemedText>

            <View style={styles.formGroup}>
              <Select
                label="Wallet"
                placeholder="Select wallet"
                value={newRule.walletAddress}
                onChange={(value) => setNewRule({ ...newRule, walletAddress: value })}
                options={walletOptions}
                style={styles.selectInput}
              />
            </View>

            <View style={styles.formGroup}>
              <Input
                label="Threshold (USD)"
                placeholder="e.g., 10000"
                value={newRule.threshold}
                onChangeText={(text) => setNewRule({ ...newRule, threshold: text })}
                style={styles.selectInput}
              />
            </View>

            <View style={styles.formGroup}>
              <TouchableOpacity style={styles.checkboxWrapper} onPress={() => setNewRule({ ...newRule, enabled: !newRule.enabled })}>
                <View style={[
                  styles.checkbox,
                  newRule.enabled && styles.checkboxChecked
                ]}>
                  {newRule.enabled && <Text style={styles.checkmark}>✓</Text>}
                </View>
                <ThemedText style={styles.checkboxLabel} variant="default">Enabled</ThemedText>
              </TouchableOpacity>
            </View>

            <Button
              title="Add Rule"
              variant="primary"
              onPress={handleAddRule}
              disabled={!newRule.walletAddress || !newRule.threshold}
            />
          </Card>

          {/* Existing rules by wallet */}
          {wallets.map((wallet) => {
            const rules = walletRules(wallet.address);
            return (
              <Card key={wallet.address} style={styles.walletCard}>
                <View style={styles.walletCardHeader}>
                  <View>
                    <ThemedText style={styles.walletCardLabel} variant="default">{wallet.label}</ThemedText>
                    <ThemedText style={styles.walletCardAddress} variant="secondary">{formatAddress(wallet.address)}</ThemedText>
                  </View>
                  <Badge variant={rules.some(r => r.enabled) ? 'connected' : 'disconnected'}>
                    {rules.some(r => r.enabled) ? 'Active' : 'Inactive'}
                  </Badge>
                </View>

                {rules.length === 0 ? (
                  <ThemedText style={styles.noRules} variant="secondary">
                    No alert rules for this wallet. Create one above.
                  </ThemedText>
                ) : (
                  <View style={styles.rulesList}>
                    {rules.map((rule) => (
                      <View key={rule.id} style={styles.ruleItem}>
                        <TouchableOpacity
                          style={styles.ruleMain}
                          onPress={() => handleUpdateRule(rule)}
                          activeOpacity={0.7}
                        >
                          <TouchableOpacity
                            style={styles.checkboxWrapper}
                            onPress={() => handleToggleEnabled(rule)}
                            activeOpacity={0.7}
                          >
                            <View style={[
                              styles.checkbox,
                              rule.enabled && styles.checkboxChecked
                            ]}>
                              {rule.enabled && <Text style={styles.checkmark}>✓</Text>}
                            </View>
                            <ThemedText style={styles.ruleText} variant="default">
                              Alert when trade ≥ {formatCurrency(rule.threshold)}
                            </ThemedText>
                          </TouchableOpacity>
                          <Badge variant={rule.enabled ? 'connected' : 'disconnected'} size="sm">
                            {rule.enabled ? 'Enabled' : 'Disabled'}
                          </Badge>
                        </TouchableOpacity>
                        <View style={styles.ruleActions}>
                          <Button
                            title="Edit"
                            variant="secondary"
                            size="sm"
                            onPress={() => handleUpdateRule(rule)}
                            disabled={!rule.enabled}
                          />
                          <Button
                            title="Delete"
                            variant="danger"
                            size="sm"
                            onPress={() => handleDeleteRule(rule.id)}
                          />
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </Card>
            );
          })}
        </ScrollView>
      </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  scrollContent: { padding: 16, gap: 20 },

  header: { marginBottom: 8 },
  headerTitle: { fontSize: 24, fontWeight: '600', marginBottom: 4 },
  headerSubtitle: { fontSize: 14 },

  formCard: { padding: 20, marginHorizontal: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '600', marginBottom: 16 },

  formGroup: { marginBottom: 16 },
  selectInput: { width: '100%' },

  checkboxWrapper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkbox: {
    width: 22,
    height: 22,
    borderWidth: 2,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: '#2563eb',
  },
  checkboxChecked: { backgroundColor: '#2563eb' },
  checkmark: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
  checkboxLabel: { fontSize: 16 },

  walletCard: { padding: 16, marginHorizontal: 16 },
  walletCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  walletCardLabel: { fontSize: 16, fontWeight: '600' },
  walletCardAddress: { fontSize: 13, fontFamily: 'monospace', marginTop: 2 },

  noRules: { textAlign: 'center', padding: 16, fontSize: 14 },

  rulesList: { gap: 12 },

  ruleItem: { gap: 8 },
  ruleMain: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ruleText: { fontSize: 14, maxWidth: '70%' },

  ruleActions: { flexDirection: 'row', gap: 8, marginLeft: 32 },

  keyboardAvoiding: { flex: 1 },
});