# Mochatrade Wallet Monitor

A cross-platform application (Web, iOS, Android) that monitors Hyperliquid wallets, displays their recent trades in real-time, and provides configurable in-app alerts.

## Architecture

This is a monorepo using npm workspaces with the following structure:

```
mochatrade-wallet-monitor/
├── apps/
│   ├── web/                 # React + Vite + TypeScript
│   └── mobile/              # Expo + React Native + TypeScript
├── packages/
│   ├── core/                # Shared business logic
│   │   ├── api/             # Hyperliquid REST API
│   │   ├── websocket/       # WebSocket connection manager
│   │   ├── stores/          # Zustand state management
│   │   ├── utils/           # Storage adapters
│   │   └── types/           # TypeScript types
│   └── config/              # Wallet configuration
```

## Features

- **Watchlist**: View all configured wallets with their latest trade and connection status
- **Trade Feed**: Real-time trade history with filtering by symbol and side (buy/sell)
- **Alert Inbox**: In-app notifications when trades exceed configured thresholds
- **Alert Settings**: Configure per-wallet alert thresholds with enable/disable toggle
- **Multi-profile**: Two demo user profiles with isolated alert settings and history
- **Real-time Updates**: WebSocket connection with automatic reconnection
- **Persistence**: Local storage for alert rules, alerts, and checkpoints
- **Deep Linking**: Support for `walletdemo://wallets/{address}` URLs

## Technology Stack

| Layer | Technology |
|-------|------------|
| Web | React + Vite + TypeScript |
| Mobile | Expo + React Native + TypeScript |
| State | Zustand |
| Web Navigation | React Router |
| Mobile Navigation | Expo Router |
| API | Fetch + WebSocket |
| Validation | Zod |
| Web Persistence | localStorage |
| Mobile Persistence | AsyncStorage |
| Monorepo | npm workspaces |

## Getting Started

### Prerequisites

- Node.js 18+
- npm 9+
- For mobile: Expo CLI (`npm install -g expo-cli`)

### Installation

```bash
# Install all dependencies
npm install

# Install mobile dependencies (required for AsyncStorage)
cd apps/mobile && npm install && cd ../..
```

### Development

```bash
# Start web development server
npm run dev:web

# Start mobile development server
npm run dev:mobile
```

### Building

```bash
# Build web for production
npm run build:web

# Build mobile (requires EAS CLI for production builds)
cd apps/mobile && npx expo export && cd ../..
```