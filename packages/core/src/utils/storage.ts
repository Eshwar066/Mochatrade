import type { AlertRule, Alert } from '../types';

function isBrowser(): boolean {
  return typeof globalThis !== 'undefined' && 'window' in globalThis && typeof localStorage !== 'undefined';
}

export interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  clear(): Promise<void>;
}

export class LocalStorageAdapter implements StorageAdapter {
  async getItem(key: string): Promise<string | null> {
    if (!isBrowser()) return null;
    return localStorage.getItem(key);
  }

  async setItem(key: string, value: string): Promise<void> {
    if (isBrowser()) {
      localStorage.setItem(key, value);
    }
  }

  async removeItem(key: string): Promise<void> {
    if (isBrowser()) {
      localStorage.removeItem(key);
    }
  }

  async clear(): Promise<void> {
    if (isBrowser()) {
      localStorage.clear();
    }
  }
}

export class AsyncStorageAdapter implements StorageAdapter {
  private storage: Map<string, string> = new Map();

  async getItem(key: string): Promise<string | null> {
    return this.storage.get(key) || null;
  }

  async setItem(key: string, value: string): Promise<void> {
    this.storage.set(key, value);
  }

  async removeItem(key: string): Promise<void> {
    this.storage.delete(key);
  }

  async clear(): Promise<void> {
    this.storage.clear();
  }
}

export function createStorageAdapter(): StorageAdapter {
  if (isBrowser()) {
    return new LocalStorageAdapter();
  }
  return new AsyncStorageAdapter();
}

const STORAGE_PREFIX = 'mochatrade';

export function getProfileStorageKey(profileId: string, key: string): string {
  return `${STORAGE_PREFIX}:${profileId}:${key}`;
}

export const STORAGE_KEYS = {
  ALERT_RULES: 'alert-rules',
  ALERTS: 'alerts',
  CHECKPOINTS: 'checkpoints',
  SELECTED_WALLET: 'selected-wallet',
  FILTERS: 'filters',
} as const;

export async function loadAlertRules(
  storage: StorageAdapter,
  profileId: string
): Promise<AlertRule[]> {
  const data = await storage.getItem(getProfileStorageKey(profileId, STORAGE_KEYS.ALERT_RULES));
  if (data) {
    try {
      return JSON.parse(data);
    } catch {
      return [];
    }
  }
  return [];
}

export async function saveAlertRules(
  storage: StorageAdapter,
  profileId: string,
  rules: AlertRule[]
): Promise<void> {
  await storage.setItem(
    getProfileStorageKey(profileId, STORAGE_KEYS.ALERT_RULES),
    JSON.stringify(rules)
  );
}

export async function loadAlerts(
  storage: StorageAdapter,
  profileId: string
): Promise<Alert[]> {
  const data = await storage.getItem(getProfileStorageKey(profileId, STORAGE_KEYS.ALERTS));
  if (data) {
    try {
      return JSON.parse(data);
    } catch {
      return [];
    }
  }
  return [];
}

export async function saveAlerts(
  storage: StorageAdapter,
  profileId: string,
  alerts: Alert[]
): Promise<void> {
  await storage.setItem(
    getProfileStorageKey(profileId, STORAGE_KEYS.ALERTS),
    JSON.stringify(alerts)
  );
}

export async function loadCheckpoints(
  storage: StorageAdapter,
  profileId: string
): Promise<Record<string, number>> {
  const data = await storage.getItem(getProfileStorageKey(profileId, STORAGE_KEYS.CHECKPOINTS));
  if (data) {
    try {
      return JSON.parse(data);
    } catch {
      return {};
    }
  }
  return {};
}

export async function saveCheckpoints(
  storage: StorageAdapter,
  profileId: string,
  checkpoints: Record<string, number>
): Promise<void> {
  await storage.setItem(
    getProfileStorageKey(profileId, STORAGE_KEYS.CHECKPOINTS),
    JSON.stringify(checkpoints)
  );
}