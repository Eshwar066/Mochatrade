import { View, Text, StyleSheet, SafeAreaView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';

export default function DeepLinkErrorScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ error: string }>();
  const error = params.error ?? 'Unknown deep link error';

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <Card style={styles.card} padding={32}>
          <View style={styles.errorIcon}>⚠️</View>
          <ThemedText style={styles.title} variant="default" marginTop={16}>
            Invalid Link
          </ThemedText>
          <ThemedText style={styles.errorMessage} variant="secondary" marginTop={8}>
            {error}
          </ThemedText>
          <ThemedText style={styles.hint} variant="secondary" marginTop={16}>
            Please check the wallet address and try again.
          </ThemedText>
          <Button
            title="Go to Watchlist"
            variant="primary"
            onPress={() => router.replace('/(app)')}
            marginTop={24}
          />
          <Button
            title="Sign Out"
            variant="secondary"
            onPress={() => router.replace('/(auth)/login')}
            marginTop={12}
          />
        </Card>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, justifyContent: 'center', padding: 24 },
  card: { maxWidth: 400, alignSelf: 'center', width: '100%' },
  errorIcon: { fontSize: 48, textAlign: 'center' },
  title: { fontSize: 24, fontWeight: '600', textAlign: 'center' },
  errorMessage: { fontSize: 16, textAlign: 'center', lineHeight: 24 },
  hint: { fontSize: 14, textAlign: 'center' },
});