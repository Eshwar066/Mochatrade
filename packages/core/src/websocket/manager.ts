import type { SubscriptionMessage, NormalizedTrade } from '../types';
import { normalizeFill } from '../api/hyperliquid';

const WS_URL = 'wss://api.hyperliquid.xyz/ws';

export type WebSocketStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

export interface WebSocketManagerCallbacks {
  onOpen?: () => void;
  onClose?: () => void;
  onError?: (error: Event) => void;
  onWalletStatusChange?: (walletAddress: string, status: WebSocketStatus) => void;
}

export type MessageHandler = (walletAddress: string, trade: NormalizedTrade) => void;

interface SubscriptionInfo {
  address: string;
  status: WebSocketStatus;
}

export class WebSocketManager {
  private ws: WebSocket | null = null;
  private subscriptions: Map<string, SubscriptionInfo> = new Map();
  private messageHandlers: Map<string, MessageHandler> = new Map();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private reconnectDelay = 1000;
  private maxReconnectDelay = 30000;
  private isIntentionalClose = false;
  private globalStatus: WebSocketStatus = 'disconnected';
  private baseCallbacks: {
    onOpen?: () => void;
    onClose?: () => void;
    onError?: (error: Event) => void;
    onWalletStatusChange?: (walletAddress: string, status: WebSocketStatus) => void;
  } = {};

  constructor(callbacks: {
    onOpen?: () => void;
    onClose?: () => void;
    onError?: (error: Event) => void;
    onWalletStatusChange?: (walletAddress: string, status: WebSocketStatus) => void;
  } = {}) {
    this.baseCallbacks = callbacks;
  }

  setBaseCallbacks(callbacks: {
    onOpen?: () => void;
    onClose?: () => void;
    onError?: (error: Event) => void;
    onWalletStatusChange?: (walletAddress: string, status: WebSocketStatus) => void;
  }): void {
    this.baseCallbacks = callbacks;
  }

  addMessageHandler(id: string, handler: MessageHandler): void {
    this.messageHandlers.set(id, handler);
  }

  removeMessageHandler(id: string): void {
    this.messageHandlers.delete(id);
  }

  private notifyMessageHandlers(walletAddress: string, trade: NormalizedTrade): void {
    for (const handler of this.messageHandlers.values()) {
      try {
        handler(walletAddress, trade);
      } catch (error) {
        console.error('[WS] Error in message handler:', error);
      }
    }
  }

  private updateGlobalStatus(status: WebSocketStatus): void {
    this.globalStatus = status;
  }

  private updateWalletStatus(address: string, status: WebSocketStatus): void {
    const sub = this.subscriptions.get(address.toLowerCase());
    if (sub) {
      sub.status = status;
      this.baseCallbacks.onWalletStatusChange?.(address, status);
    }
  }

  connect(): void {
    if (this.ws?.readyState === WebSocket.OPEN) return;

    this.isIntentionalClose = false;
    this.updateGlobalStatus('connecting');

    // Update all subscribed wallets to connecting
    for (const address of this.subscriptions.keys()) {
      this.updateWalletStatus(address, 'connecting');
    }

    try {
      this.ws = new WebSocket(WS_URL);
      this.ws.onopen = this.handleOpen.bind(this);
      this.ws.onclose = this.handleClose.bind(this);
      this.ws.onerror = this.handleError.bind(this);
      this.ws.onmessage = (event) => this.handleMessage(event);
    } catch (error) {
      this.updateGlobalStatus('error');
      for (const address of this.subscriptions.keys()) {
        this.updateWalletStatus(address, 'error');
      }
      this.scheduleReconnect();
    }
  }

  private handleOpen(): void {
    this.reconnectAttempts = 0;
    this.reconnectDelay = 1000;
    this.updateGlobalStatus('connected');
    this.baseCallbacks.onOpen?.();

    // Update all subscribed wallets to connected
    for (const address of this.subscriptions.keys()) {
      this.updateWalletStatus(address, 'connected');
    }

    this.resubscribe();
  }

  private handleClose(): void {
    this.updateGlobalStatus('disconnected');
    this.baseCallbacks.onClose?.();

    // Update all subscribed wallets to disconnected
    for (const address of this.subscriptions.keys()) {
      this.updateWalletStatus(address, 'disconnected');
    }

    if (!this.isIntentionalClose) {
      this.scheduleReconnect();
    }
  }

  private handleError(error: Event): void {
    this.updateGlobalStatus('error');
    this.baseCallbacks.onError?.(error);

    // Update all subscribed wallets to error
    for (const address of this.subscriptions.keys()) {
      this.updateWalletStatus(address, 'error');
    }
  }

  private handleMessage(event: MessageEvent): void {
    try {
      const eventData = event.data;
      if (typeof eventData !== 'string') {
        console.warn('[WS] Received non-string WebSocket message, skipping');
        return;
      }
      const data = JSON.parse(eventData);

      if (data.channel === 'userFills' && data.data) {
        // Try different possible locations for user address and fills
        const userAddress = (data.user || data.data.user || data.data[0]?.user || '').toLowerCase();
        const fills = data.data.fills || data.data || [];

        if (!Array.isArray(fills) || fills.length === 0) {
          return;
        }

        for (const fill of fills) {
          const trade = normalizeFill(fill);
          // The message contains the user address - route to the correct wallet
          if (userAddress && this.subscriptions.has(userAddress)) {
            this.notifyMessageHandlers(userAddress, trade);
          }
        }
      }
    } catch (error) {
      console.error('[WS] Failed to parse WebSocket message:', error);
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnect attempts reached');
      return;
    }

    this.reconnectAttempts++;
    const delay = Math.min(this.reconnectDelay * Math.pow(1.5, this.reconnectAttempts - 1), this.maxReconnectDelay);

    setTimeout(() => {
      if (!this.isIntentionalClose) {
        this.connect();
      }
    }, delay);
  }

  private resubscribe(): void {
    for (const address of this.subscriptions.keys()) {
      this.sendSubscription(address, true);
    }
  }

  subscribe(address: string): void {
    const lowerAddress = address.toLowerCase();
    this.subscriptions.set(lowerAddress, { address: lowerAddress, status: 'connecting' });
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.sendSubscription(address, true);
      this.updateWalletStatus(address, 'connected');
    }
  }

  unsubscribe(address: string): void {
    const lowerAddress = address.toLowerCase();
    this.subscriptions.delete(lowerAddress);
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.sendSubscription(address, false);
    }
    this.baseCallbacks.onWalletStatusChange?.(address, 'disconnected');
  }

  private sendSubscription(address: string, subscribe: boolean): void {
    if (this.ws?.readyState !== WebSocket.OPEN) return;

    const message: SubscriptionMessage = {
      method: subscribe ? 'subscribe' : 'unsubscribe',
      subscription: {
        type: 'userFills',
        user: address,
      },
    };

    this.ws.send(JSON.stringify(message));
  }

  disconnect(): void {
    this.isIntentionalClose = true;
    // Notify all wallets of disconnection before clearing
    for (const address of this.subscriptions.keys()) {
      this.baseCallbacks.onWalletStatusChange?.(address, 'disconnected');
    }
    this.subscriptions.clear();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.updateGlobalStatus('disconnected');
  }

  getWalletStatus(address: string): WebSocketStatus {
    return this.subscriptions.get(address.toLowerCase())?.status || 'disconnected';
  }

  getGlobalStatus(): WebSocketStatus {
    return this.globalStatus;
  }

  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }
}

export function createWebSocketManager(callbacks: WebSocketManagerCallbacks): WebSocketManager {
  return new WebSocketManager(callbacks);
}