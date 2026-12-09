import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  WalletState,
  NormalizedTrade,
  AlertRule,
  Alert,
  Profile,
  ConnectionStatus,
} from '../types';
import { profiles as defaultProfiles } from '../types';
import { loadWalletsConfig, Wallet } from '@mochatrade/config';
import { WebSocketManager, createWebSocketManager } from '../websocket/manager';
import {
  StorageAdapter,
  createStorageAdapter,
  loadAlertRules,
  saveAlertRules,
  loadAlerts,
  saveAlerts,
  loadCheckpoints,
  saveCheckpoints,
  STORAGE_KEYS,
  getProfileStorageKey,
} from '../utils/storage';

function isBrowser(): boolean {
  return typeof globalThis !== 'undefined' && 'window' in globalThis && typeof localStorage !== 'undefined';
}

// Track initialization state to prevent duplicate API calls
let walletsInitialized = false;

interface AppState {
  // Profile management
  currentProfile: Profile | null;
  profiles: Profile[];
  setProfile: (profile: Profile) => Promise<void>;
  clearProfile: () => void;

  // Deep linking
  pendingDeepLink: string | null;
  setPendingDeepLink: (path: string | null) => void;

  // Wallets
  wallets: Wallet[];
  walletStates: Record<string, WalletState>;
  selectedWalletAddress: string | null;
  setSelectedWallet: (address: string | null) => void;
  initializeWallets: () => Promise<void>;
  updateWalletConnectionStatus: (address: string, status: ConnectionStatus) => void;
  updateWalletTrades: (address: string, trades: NormalizedTrade[]) => void;
  addWalletTrade: (address: string, trade: NormalizedTrade) => void;
  setWalletLoading: (address: string, loading: boolean) => void;
  setWalletError: (address: string, error: string | null) => void;

  // Alerts
  alertRules: AlertRule[];
  alerts: Alert[];
  checkpoints: Record<string, number>;
  addAlertRule: (rule: Omit<AlertRule, 'id' | 'createdAt'>) => Promise<void>;
  updateAlertRule: (id: string, updates: Partial<AlertRule>) => Promise<void>;
  deleteAlertRule: (id: string) => Promise<void>;
  markAlertRead: (id: string) => Promise<void>;
  markAllAlertsRead: () => Promise<void>;
  getUnreadAlertCount: () => number;
  processNewTrade: (walletAddress: string, walletLabel: string, trade: NormalizedTrade) => Promise<void>;

  // Filters
  filters: { symbol: string; side: 'all' | 'buy' | 'sell' };
  setFilters: (filters: { symbol?: string; side?: 'all' | 'buy' | 'sell' }) => void;
  clearFilters: () => void;

  // WebSocket
  wsManager: WebSocketManager | null;
  initializeWebSocket: () => void;
  subscribeToWallet: (address: string) => void;
  unsubscribeFromWallet: (address: string) => void;
  disconnectWebSocket: () => void;

  // Storage
  storage: StorageAdapter;
  initializeStorage: (adapter?: StorageAdapter) => Promise<void>;
}

const initialFilters = { symbol: '', side: 'all' as const };

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Profile management
      currentProfile: null,
      profiles: defaultProfiles,
      pendingDeepLink: null,
      setProfile: async (profile: Profile) => {
        const { storage, initializeWebSocket } = get();

        // Clear previous profile's subscriptions and state
        const { wsManager, walletStates } = get();
        if (wsManager) {
          for (const address of Object.keys(walletStates)) {
            wsManager.unsubscribe(address);
          }
        }

        set({ currentProfile: profile });

        // Initialize storage for this profile
        await loadProfileData(storage, profile.id, set);

        // Initialize WebSocket
        initializeWebSocket();

        // Subscribe to all wallets
        const { wallets } = get();
        for (const wallet of wallets) {
          get().subscribeToWallet(wallet.address);
        }
      },
      clearProfile: () => {
        const { wsManager } = get();
        if (wsManager) {
          wsManager.disconnect();
        }
        // Reset initialization flag so wallets can be re-initialized for new profile
        walletsInitialized = false;
        set({
          currentProfile: null,
          selectedWalletAddress: null,
          walletStates: {},
          alertRules: [],
          alerts: [],
          checkpoints: {},
          pendingDeepLink: null,
        });
      },
      setPendingDeepLink: (path: string | null) => {
        set({ pendingDeepLink: path });
      },

      // Wallets
      wallets: [],
      walletStates: {},
      selectedWalletAddress: null,
      setSelectedWallet: (address: string | null) => {
        set({ selectedWalletAddress: address });
        if (address) {
          const { storage, currentProfile } = get();
          if (currentProfile && storage) {
            storage.setItem(
              getProfileStorageKey(currentProfile.id, STORAGE_KEYS.SELECTED_WALLET),
              address
            );
          }
        }
      },
      initializeWallets: async () => {
        // Prevent duplicate initialization
        if (walletsInitialized) {
          return;
        }
        walletsInitialized = true;

        const config = loadWalletsConfig();
        const walletStates: Record<string, WalletState> = {};

        for (const wallet of config) {
          walletStates[wallet.address] = {
            address: wallet.address,
            label: wallet.label,
            trades: [],
            latestTrade: null,
            connectionStatus: 'disconnected',
            lastTradeTime: null,
            isLoading: false,
            error: null,
          };
        }

        set({ wallets: config, walletStates });
      },
      updateWalletConnectionStatus: (address: string, status: ConnectionStatus) => {
        set((state) => ({
          walletStates: {
            ...state.walletStates,
            [address]: {
              ...state.walletStates[address],
              connectionStatus: status,
            },
          },
        }));
      },
      updateWalletTrades: (address: string, trades: NormalizedTrade[]) => {
        set((state) => {
          const walletState = state.walletStates[address];
          if (!walletState) return state;

          const latestTrade = trades.length > 0 ? trades[0] : null;
          return {
            walletStates: {
              ...state.walletStates,
              [address]: {
                ...walletState,
                trades,
                latestTrade,
                lastTradeTime: latestTrade?.timestamp || null,
                isLoading: false,
                error: null,
              },
            },
          };
        });
      },
      addWalletTrade: (address: string, trade: NormalizedTrade) => {
        set((state) => {
          const walletState = state.walletStates[address];
          if (!walletState) return state;

          // Check for duplicate by ID
          if (walletState.trades.some(t => t.id === trade.id)) {
            return state;
          }

          // Secondary check: hash + timestamp (for edge cases)
          if (walletState.trades.some(t => t.hash === trade.hash && t.timestamp === trade.timestamp)) {
            return state;
          }

          const newTrades = [trade, ...walletState.trades].slice(0, 1000); // Limit to 1000 trades
          return {
            walletStates: {
              ...state.walletStates,
              [address]: {
                ...walletState,
                trades: newTrades,
                latestTrade: trade,
                lastTradeTime: trade.timestamp,
              },
            },
            // Checkpoint updated in processNewTrade after alert check
          };
        });

        // Process alerts for this trade
        const { processNewTrade, wallets } = get();
        const wallet = wallets.find(w => w.address === address);
        if (wallet) {
          processNewTrade(address, wallet.label, trade);
        }
      },
      setWalletLoading: (address: string, loading: boolean) => {
        set((state) => ({
          walletStates: {
            ...state.walletStates,
            [address]: {
              ...state.walletStates[address],
              isLoading: loading,
            },
          },
        }));
      },
      setWalletError: (address: string, error: string | null) => {
        set((state) => ({
          walletStates: {
            ...state.walletStates,
            [address]: {
              ...state.walletStates[address],
              error,
              isLoading: false,
            },
          },
        }));
      },

      // Alerts
      alertRules: [],
      alerts: [],
      checkpoints: {},
      addAlertRule: async (rule: Omit<AlertRule, 'id' | 'createdAt'>) => {
        const { currentProfile, storage, alertRules } = get();
        if (!currentProfile || !storage) return;

        const newRule: AlertRule = {
          ...rule,
          id: crypto.randomUUID(),
          createdAt: Date.now(),
        };

        const updatedRules = [...alertRules, newRule];
        set({ alertRules: updatedRules });
        await saveAlertRules(storage, currentProfile.id, updatedRules);
      },
      updateAlertRule: async (id: string, updates: Partial<AlertRule>) => {
        const { currentProfile, storage, alertRules } = get();
        if (!currentProfile || !storage) return;

        const updatedRules = alertRules.map(r =>
          r.id === id ? { ...r, ...updates } : r
        );
        set({ alertRules: updatedRules });
        await saveAlertRules(storage, currentProfile.id, updatedRules);
      },
      deleteAlertRule: async (id: string) => {
        const { currentProfile, storage, alertRules } = get();
        if (!currentProfile || !storage) return;

        const updatedRules = alertRules.filter(r => r.id !== id);
        set({ alertRules: updatedRules });
        await saveAlertRules(storage, currentProfile.id, updatedRules);
      },
      markAlertRead: async (id: string) => {
        const { currentProfile, storage, alerts } = get();
        if (!currentProfile || !storage) return;

        const updatedAlerts = alerts.map(a =>
          a.id === id ? { ...a, read: true } : a
        );
        set({ alerts: updatedAlerts });
        await saveAlerts(storage, currentProfile.id, updatedAlerts);
      },
      markAllAlertsRead: async () => {
        const { currentProfile, storage, alerts } = get();
        if (!currentProfile || !storage) return;

        const updatedAlerts = alerts.map(a => ({ ...a, read: true }));
        set({ alerts: updatedAlerts });
        await saveAlerts(storage, currentProfile.id, updatedAlerts);
      },
      getUnreadAlertCount: () => {
        return get().alerts.filter(a => !a.read).length;
      },
      processNewTrade: async (walletAddress: string, walletLabel: string, trade: NormalizedTrade) => {
        const { alertRules, checkpoints, currentProfile, storage } = get();
        if (!currentProfile || !storage) return;

        const walletRules = alertRules.filter(r =>
          r.walletAddress === walletAddress && r.enabled
        );

        for (const rule of walletRules) {
          if (trade.notional >= rule.threshold) {
            // Check if already processed using checkpoint
            const lastCheckpoint = checkpoints[walletAddress] || 0;
            if (trade.timestamp > lastCheckpoint) {
              const alert: Alert = {
                id: crypto.randomUUID(),
                ruleId: rule.id,
                walletAddress,
                walletLabel,
                trade,
                threshold: rule.threshold,
                timestamp: Date.now(),
                read: false,
              };

              set((state) => ({
                alerts: [alert, ...state.alerts].slice(0, 100), // Limit to 100 alerts
              }));

              await saveAlerts(storage, currentProfile.id, get().alerts);
            }
          }
        }

        // Update checkpoint
        const newCheckpoints = {
          ...checkpoints,
          [walletAddress]: Math.max(checkpoints[walletAddress] || 0, trade.timestamp),
        };
        set({ checkpoints: newCheckpoints });
        await saveCheckpoints(storage, currentProfile.id, newCheckpoints);
      },

      // Filters
      filters: initialFilters,
      setFilters: (newFilters) => {
        set((state) => ({
          filters: { ...state.filters, ...newFilters },
        }));
      },
      clearFilters: () => {
        set({ filters: initialFilters });
      },

      // WebSocket
      wsManager: null,
      initializeWebSocket: () => {
        const { wsManager } = get();
        // Reuse existing manager if already connected or connecting
        if (wsManager && (wsManager.getGlobalStatus() === 'connected' || wsManager.getGlobalStatus() === 'connecting')) {
          // Ensure our message handler is registered
          wsManager.addMessageHandler('store', (walletAddress: string, trade: NormalizedTrade) => {
            get().addWalletTrade(walletAddress, trade);
          });
          return;
        }

        const manager = createWebSocketManager({
          onOpen: () => {
            console.log('WebSocket connected');
          },
          onClose: () => {
            console.log('WebSocket disconnected');
            // Wallet statuses are updated via onWalletStatusChange
          },
          onError: (error) => {
            console.error('WebSocket error:', error);
          },
          onWalletStatusChange: (walletAddress: string, status: ConnectionStatus) => {
            get().updateWalletConnectionStatus(walletAddress, status);
          },
        });

        // Register the store's message handler
        manager.addMessageHandler('store', (walletAddress: string, trade: NormalizedTrade) => {
          get().addWalletTrade(walletAddress, trade);
        });

        set({ wsManager: manager });
        manager.connect();
      },
      subscribeToWallet: (address: string) => {
        const { wsManager } = get();
        if (wsManager) {
          wsManager.subscribe(address);
          // Status will be updated via onWalletStatusChange callback
        }
      },
      unsubscribeFromWallet: (address: string) => {
        const { wsManager } = get();
        if (wsManager) {
          wsManager.unsubscribe(address);
          // Status will be updated via onWalletStatusChange callback
        }
      },
      disconnectWebSocket: () => {
        const { wsManager } = get();
        if (wsManager) {
          wsManager.disconnect();
          set({ wsManager: null });
        }
      },

      // Storage
      storage: createStorageAdapter(),
      initializeStorage: async (adapter?: StorageAdapter) => {
        const storage = adapter || createStorageAdapter();
        set({ storage });

        const { currentProfile } = get();
        if (currentProfile) {
          await loadProfileData(storage, currentProfile.id, set);
        }
      },
    }),
    {
      name: 'mochatrade-app-state',
      storage: createJSONStorage(() => ({
        getItem: (name) => {
          if (!isBrowser()) return null;
          return localStorage.getItem(name);
        },
        setItem: (name, value) => {
          if (isBrowser()) {
            localStorage.setItem(name, value);
          }
        },
        removeItem: (name) => {
          if (isBrowser()) {
            localStorage.removeItem(name);
          }
        },
      })),
      partialize: (state) => ({
        selectedWalletAddress: state.selectedWalletAddress,
        filters: state.filters,
      }),
    }
  )
);

async function loadProfileData(
  storage: StorageAdapter,
  profileId: string,
  set: (state: Partial<AppState>) => void
): Promise<void> {
  const [alertRules, alerts, checkpoints, selectedWallet] = await Promise.all([
    loadAlertRules(storage, profileId),
    loadAlerts(storage, profileId),
    loadCheckpoints(storage, profileId),
    storage.getItem(getProfileStorageKey(profileId, STORAGE_KEYS.SELECTED_WALLET)),
  ]);

  set({
    alertRules,
    alerts,
    checkpoints,
    selectedWalletAddress: selectedWallet,
  });
}
