import './polyfills';
import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { useColorScheme, Linking, AppState, Platform } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Colors } from '../constants/Colors';
import { useAppStore } from '@mochatrade/core';

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 10,
      retry: 3,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    },
  },
});

// Deep link handling
const DEEP_LINK_SCHEME = 'walletdemo';
const WALLET_PATH_PREFIX = '/wallets/';

function extractWalletAddress(url: string): string | null {
  try {
    const parsed = new URL(url);
    // Handle walletdemo://wallets/0x...
    if (parsed.protocol === `${DEEP_LINK_SCHEME}:`) {
      const path = parsed.pathname;
      if (path.startsWith(WALLET_PATH_PREFIX)) {
        return path.slice(WALLET_PATH_PREFIX.length);
      }
    }
    // Handle web URLs: https://domain/wallets/0x...
    if (parsed.pathname.startsWith(WALLET_PATH_PREFIX)) {
      return parsed.pathname.slice(WALLET_PATH_PREFIX.length);
    }
  } catch {
    // Ignore parsing errors
  }
  return null;
}

function isValidWalletAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const { currentProfile, initializeStorage, initializeWebSocket, clearProfile, wallets, setProfile } = useAppStore();

  const [pendingDeepLink, setPendingDeepLink] = useState<string | null>(null);
  const [appState, setAppState] = useState(AppState.currentState);
  const [deepLinkError, setDeepLinkError] = useState<string | null>(null);

  // Initialize storage and WebSocket
  useEffect(() => {
    initializeStorage();
    initializeWebSocket();
  }, [initializeStorage, initializeWebSocket]);

  // Handle deep links
  useEffect(() => {
    // Initial URL
    Linking.getInitialURL().then((url) => {
      if (url) handleDeepLink(url);
    });

    // Subsequent URLs
    const subscription = Linking.addEventListener('url', ({ url }) => {
      handleDeepLink(url);
    });

    return () => subscription.remove();
  }, []);

  const handleDeepLink = (url: string) => {
    const address = extractWalletAddress(url);
    if (!address) return;

    if (!isValidWalletAddress(address)) {
      setDeepLinkError(`Invalid wallet address: ${address}`);
      return;
    }

    // Check if wallet is in config
    const walletExists = wallets.some(w => w.address.toLowerCase() === address.toLowerCase());
    if (!walletExists) {
      setDeepLinkError(`Wallet ${address.slice(0, 6)}...${address.slice(-4)} is not in the current configuration.`);
      return;
    }

    if (!currentProfile) {
      // Store for after login
      setPendingDeepLink(`/wallets/${address}`);
    } else {
      // Navigate directly
      // The router will handle this via the Stack
    }
  };

  // App state handling for background/foreground
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      setAppState(nextState);

      if (appState === 'active' && nextState === 'background') {
        // App going to background - pause non-essential work
        console.log('[App] Backgrounded - pausing');
      } else if (appState === 'background' && nextState === 'active') {
        // App coming to foreground - refresh data
        console.log('[App] Foregrounded - refreshing');
        initializeWebSocket();
        // Re-initialize wallets to fetch recent trades
      }
    });

    return () => subscription.remove();
  }, [appState, initializeWebSocket]);

  // Redirect to login if no profile
  useEffect(() => {
    if (!currentProfile && !deepLinkError) {
      // Allow login screen to show
    }
  }, [currentProfile, deepLinkError]);

  // Handle pending deep link after profile is set
  useEffect(() => {
    if (currentProfile && pendingDeepLink) {
      // Navigation will be handled by the router
      // We just need to clear the pending link
      setPendingDeepLink(null);
    }
  }, [currentProfile, pendingDeepLink]);

  // Show deep link error if any
  if (deepLinkError) {
    return (
      <QueryClientProvider client={queryClient}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen
            name="deeplink-error"
            options={{ headerShown: false }}
            initialParams={{ error: deepLinkError }}
          />
        </Stack>
      </QueryClientProvider>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.bg,
          },
          headerTitleStyle: {
            color: colors.text,
            fontWeight: '600',
          },
          headerTintColor: colors.primary,
        }}
      >
        <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
        <Stack.Screen name="(app)" options={{ headerShown: false }} />
        <Stack.Screen name="wallets" options={{ headerShown: false }} />
        <Stack.Screen name="deeplink-error" options={{ headerShown: false }} />
      </Stack>
    </QueryClientProvider>
  );
}