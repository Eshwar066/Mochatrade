import { View, TouchableOpacity, StyleSheet, SafeAreaView, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppStore } from '@mochatrade/core';
import { profiles } from '@mochatrade/core';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { useColorScheme } from 'react-native';
import { Colors } from '@/constants/Colors';

export default function LoginScreen() {
  const router = useRouter();
  const { setProfile, pendingDeepLink } = useAppStore();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const handleProfileSelect = async (profileId: string) => {
    const profile = profiles.find(p => p.id === profileId);
    if (profile) {
      await setProfile(profile);
      // Navigate to pending deep link if exists, otherwise go to app
      if (pendingDeepLink) {
        router.replace(pendingDeepLink);
      } else {
        router.replace('/(app)');
      }
    }
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardAvoiding}
          keyboardVerticalOffset={0}
        >
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Card style={styles.loginCard}>
            {/* Logo */}
            <View style={styles.logoContainer}>
              <View style={[styles.logo, { backgroundColor: colors.primary }]}>
                <ThemedText style={styles.logoText} variant="default">M</ThemedText>
              </View>
            </View>

            {/* Title */}
            <ThemedText style={styles.title} variant="default">Mochatrade Wallet Monitor</ThemedText>
            <ThemedText style={styles.subtitle} variant="secondary">
              Select a demo profile to continue
            </ThemedText>

            {/* Profile List */}
            <View style={styles.profileList}>
              {profiles.map((profile) => (
                <TouchableOpacity
                  key={profile.id}
                  style={styles.profileItem}
                  onPress={() => handleProfileSelect(profile.id)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                    <ThemedText style={styles.avatarText} variant="default">
                      {profile.name.split(' ')[1][0]}
                    </ThemedText>
                  </View>
                  <ThemedText style={styles.profileName} variant="default">{profile.name}</ThemedText>
                </TouchableOpacity>
              ))}
            </View>

            {/* Footer */}
            <ThemedText style={styles.footerText} variant="secondary">
              Demo profiles use the same wallet list. Alert settings and history are separate per profile.
            </ThemedText>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  scrollContent: { flex: 1, padding: 24, justifyContent: 'center' },

  loginCard: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
  },

  logoContainer: { alignItems: 'center', marginBottom: 20 },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { fontSize: 28, fontWeight: '600', color: '#fff' },

  title: { fontSize: 24, fontWeight: '600', textAlign: 'center', marginBottom: 8, marginTop: 8 },
  subtitle: { fontSize: 16, textAlign: 'center', marginBottom: 24 },

  profileList: { gap: 12 },
  profileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: '#e0e0e0',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  avatarText: { fontSize: 20, fontWeight: '600', color: '#ffffff' },
  profileName: { fontSize: 18, fontWeight: '500' },

  footerText: { textAlign: 'center', marginTop: 24, fontSize: 13, lineHeight: 20 },

  keyboardAvoiding: { flex: 1 },
});