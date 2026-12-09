import { z } from 'zod';

export const walletSchema = z.object({
  label: z.string().min(1),
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
});

export type Wallet = z.infer<typeof walletSchema>;

export const walletsConfigSchema = z.array(walletSchema).min(1).max(5);

export type WalletsConfig = z.infer<typeof walletsConfigSchema>;

export const defaultWallets: WalletsConfig = [
  { label: 'Trader 1', address: '0xf5d81a135f756ca16544e53c20fc20643ec3ad53' },
  { label: 'Trader 2', address: '0xc926ddba8b7617dbc65712f20cf8e1b58b8598d3' },
  { label: 'Trader 3', address: '0xecb63caa47c7c4e77f60f1ce858cf28dc2b82b00' },
  { label: 'Trader 4', address: '0x7b7f72a28fe109fa703eeed7984f2a8a68fedee2' },
  { label: 'Trader 5', address: '0xfc667adba8d4837586078f4fdcdc29804337ca06' },
];

export function validateWallets(config: unknown): WalletsConfig {
  return walletsConfigSchema.parse(config);
}

export function shortenAddress(address: string): string {
  if (!address.startsWith('0x')) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export const STORAGE_KEY = 'mochatrade-wallets-config';

function isBrowser(): boolean {
  return typeof globalThis !== 'undefined' && 'window' in globalThis && typeof localStorage !== 'undefined';
}

export function loadWalletsConfig(): WalletsConfig {
  if (!isBrowser()) return defaultWallets;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return validateWallets(JSON.parse(stored));
    }
  } catch {
    // Ignore parse errors, use defaults
  }
  return defaultWallets;
}

export function saveWalletsConfig(wallets: WalletsConfig): void {
  if (isBrowser()) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(wallets));
  }
}