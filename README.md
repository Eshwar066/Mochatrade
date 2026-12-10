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
- **Mobile Lifecycle**: Background/foreground handling with auto-refresh
- **Keyboard Handling**: Platform-appropriate keyboard avoidance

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
- For iOS: Xcode (macOS only)
- For Android: Android Studio

### Installation

```bash
# Install all dependencies
npm install

# Install mobile dependencies (required for AsyncStorage)
cd apps/mobile && npm install && cd ../..
```

### Development

```bash
# Start web development server (from root)
npm run dev:web
# OR from apps/web
cd apps/web && npm run dev
# Access at: http://localhost:5173

# Start mobile development server (from root)
npm run dev:mobile
# OR from apps/mobile
cd apps/mobile && npx expo start
```

#### Accessing the Apps

**Web Application**
- Local: `http://localhost:5173`
- Network: `http://<your-ip>:5173` (accessible from mobile on same network)

**Mobile Application**
1. Run `npx expo start` in `apps/mobile`
2. Scan QR code with:
   - **iOS**: Camera app → opens in Expo Go
   - **Android**: Expo Go app → scan QR code
3. Or press `i` for iOS Simulator (macOS only)
4. Or press `a` for Android Emulator

**Direct URLs (Web)**
- Watchlist: `http://localhost:5173/`
- Trade Feed: `http://localhost:5173/wallets/0xf5d81a135f756ca16544e53c20fc20643ec3ad53`
- Alert Inbox: `http://localhost:5173/alerts`
- Alert Settings: `http://localhost:5173/settings`

**Deep Linking (Mobile)**
- Custom scheme: `walletdemo://wallets/0xf5d81a135f756ca16544e53c20fc20643ec3ad53`
- Test with: `npx expo start --scheme walletdemo`
- Opens app directly to specific wallet's trade feed

### Building

```bash
# Build web for production
npm run build:web
# Output in apps/web/dist

# Build mobile (requires EAS CLI for production builds)
cd apps/mobile && npx expo export && cd ../..
# For iOS: eas build --platform ios
# For Android: eas build --platform android
```

## Wallet Configuration

The 5 monitored Hyperliquid wallets are configured in `packages/config/src/index.ts`:

| Label | Address |
|-------|---------|
| Trader 1 | `0xf5d81a135f756ca16544e53c20fc20643ec3ad53` |
| Trader 2 | `0xc926ddba8b7617dbc65712f20cf8e1b58b8598d3` |
| Trader 3 | `0xecb63caa47c7c4e77f60f1ce858cf28dc2b82b00` |
| Trader 4 | `0x7b7f72a28fe109fa703eeed7984f2a8a68fedee2` |
| Trader 5 | `0xfc667adba8d4837586078f4fdcdc29804337ca06` |

To modify wallets, edit `packages/config/src/index.ts` and rebuild.

## Demo Profiles

Two demo profiles are available on the login screen:
- **Demo User 1**
- **Demo User 2**

Both share the same wallet list but have isolated:
- Alert rules and thresholds
- Alert inbox and read status
- Checkpoints for alert processing

## Project Scripts

### Root (package.json)
```json
{
  "dev:web": "cd apps/web && npm run dev",
  "dev:mobile": "cd apps/mobile && npx expo start",
  "build:web": "cd apps/web && npm run build",
  "lint": "cd apps/web && npm run lint && cd ../mobile && npm run lint"
}
```

### Web (apps/web/package.json)
```json
{
  "dev": "vite",
  "build": "tsc && vite build",
  "preview": "vite preview",
  "lint": "eslint src --ext ts,tsx"
}
```

### Mobile (apps/mobile/package.json)
```json
{
  "start": "expo start",
  "android": "expo run:android",
  "ios": "expo run:ios",
  "web": "expo start --web",
  "lint": "expo lint",
  "type-check": "tsc --noEmit"
}
```

## API Reference

### Hyperliquid Endpoints
- REST: `https://api.hyperliquid.xyz/info`
- WebSocket: `wss://api.hyperliquid.xyz/ws`

### Subscriptions
- `userFills` - Real-time trade execution feed

### Rate Limits
- 100ms minimum between requests per wallet
- Exponential backoff on 429 responses

## Testing Deep Links

**Mobile:**
```bash
# Test deep link on simulator/device
npx uri-scheme open "walletdemo://wallets/0xf5d81a135f756ca16544e53c20fc20643ec3ad53" --ios
npx uri-scheme open "walletdemo://wallets/0xf5d81a135f756ca16544e53c20fc20643ec3ad53" --android
```

**Web:**
Direct navigation to `/wallets/{address}` works on refresh/bookmark.

## License

MIT