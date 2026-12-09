import AsyncStorage from '@react-native-async-storage/async-storage';
import { StorageAdapter, getProfileStorageKey, STORAGE_KEYS } from '@mochatrade/core';
import type { AlertRule, Alert } from '@mochatrade/core';

export class ReactNativeStorageAdapter implements StorageAdapter {
  async getItem(key: string): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(key);
    } catch {
      return null;
    }
  }

  async setItem(key: string, value: string): Promise<void> {
    try {
      await AsyncStorage.setItem(key, value);
    } catch (error) {
      console.error('Failed to set item:', error);
    }
  }

  async removeItem(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error('Failed to remove item:', error);
    }
  }

  async clear(): Promise<void> {
    try {
      await AsyncStorage.clear();
    } catch (error) {
      console.error('Failed to clear storage:', error);
    }
  }
}

export async function loadAlertRules(profileId: string): Promise<AlertRule[]> {
  const adapter = new ReactNativeStorageAdapter();
  const data = await adapter.getItem(getProfileStorageKey(profileId, STORAGE_KEYS.ALERT_RULES));
  if (data) {
    try {
      return JSON.parse(data);
    } catch {
      return [];
    }
  }
  return [];
}

export async function saveAlertRules(profileId: string, rules: AlertRule[]): Promise<void> {
  const adapter = new ReactNativeStorageAdapter();
  await adapter.setItem(
    getProfileStorageKey(profileId, STORAGE_KEYS.ALERT_RULES),
    JSON.stringify(rules)
  );
}

export async function loadAlerts(profileId: string): Promise<Alert[]> {
  const adapter = new ReactNativeStorageAdapter();
  const data = await adapter.getItem(getProfileStorageKey(profileId, STORAGE_KEYS.ALERTS));
  if (data) {
    try {
      return JSON.parse(data);
    } catch {
      return [];
    }
  }
  return [];
}

export async function saveAlerts(profileId: string, alerts: Alert[]): Promise<void> {
  const adapter = new ReactNativeStorageAdapter();
  await adapter.setItem(
    getProfileStorageKey(profileId, STORAGE_KEYS.ALERTS),
    JSON.stringify(alerts)
  );
}

export async function loadCheckpoints(profileId: string): Promise<Record<string, number>> {
  const adapter = new ReactNativeStorageAdapter();
  const data = await adapter.getItem(getProfileStorageKey(profileId, STORAGE_KEYS.CHECKPOINTS));
  if (data) {
    try {
      return JSON.parse(data);
    } catch {
      return {};
    }
  }
  return {};
}

export async function saveCheckpoints(profileId: string, checkpoints: Record<string, number>): Promise<void> {
  const adapter = new ReactNativeStorageAdapter();
  await adapter.setItem(
    getProfileStorageKey(profileId, STORAGE_KEYS.CHECKPOINTS),
    JSON.stringify(checkpoints)
  );
}