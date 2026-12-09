import { z } from 'zod';

export const fillSchema = z.object({
  coin: z.string(),
  px: z.string(),
  sz: z.string(),
  side: z.enum(['B', 'S', 'A']),
  time: z.number(),
  hash: z.string(),
  tid: z.number(),
  oid: z.number(),
  crossed: z.boolean(),
  fee: z.string(),
  startPosition: z.string(),
  dir: z.enum(['Open Long', 'Open Short', 'Close Long', 'Close Short']),
  closedPnl: z.string(),
});

export type Fill = z.infer<typeof fillSchema>;

export const userFillsResponseSchema = z.array(fillSchema);

export type UserFillsResponse = z.infer<typeof userFillsResponseSchema>;

export interface NormalizedTrade {
  id: string;
  symbol: string;
  side: 'buy' | 'sell';
  price: number;
  quantity: number;
  notional: number;
  timestamp: number;
  hash: string;
  fee: number;
}

export interface WalletState {
  address: string;
  label: string;
  trades: NormalizedTrade[];
  latestTrade: NormalizedTrade | null;
  connectionStatus: 'connecting' | 'connected' | 'disconnected' | 'error';
  lastTradeTime: number | null;
  isLoading: boolean;
  error: string | null;
}

export interface AlertRule {
  id: string;
  walletAddress: string;
  threshold: number;
  enabled: boolean;
  createdAt: number;
}

export interface Alert {
  id: string;
  ruleId: string;
  walletAddress: string;
  walletLabel: string;
  trade: NormalizedTrade;
  threshold: number;
  timestamp: number;
  read: boolean;
}

export interface AlertState {
  rules: AlertRule[];
  alerts: Alert[];
  checkpoints: Record<string, number>; // walletAddress -> last processed trade timestamp
}

export interface Profile {
  id: string;
  name: string;
}

export const profiles: Profile[] = [
  { id: 'profile1', name: 'Demo User 1' },
  { id: 'profile2', name: 'Demo User 2' },
];

export type ConnectionStatus = WalletState['connectionStatus'];

export interface WebSocketMessage {
  channel: string;
  data: unknown;
}

export interface SubscriptionMessage {
  method: 'subscribe' | 'unsubscribe';
  subscription: {
    type: 'userFills';
    user: string;
  };
}