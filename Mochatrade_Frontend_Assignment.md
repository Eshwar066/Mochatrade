# Mochatrade Frontend Assignment

## Live Hyperliquid Wallet Monitor

Build an application on **web, iOS, and Android** that monitors the configured Hyperliquid wallets, displays their recent trades, updates as new trades execute, and shows configurable in-app alerts.

**Complete the assignment within three days of receiving it.**

Use Hyperliquid's public read APIs directly from the application. No custom backend, generated market data, wallet connection, API key, signed transaction, or trading functionality is required. You do not need to own or control the wallets being monitored.

## Wallets and API Documentation

Use these five Hyperliquid wallets for development and testing.

Keep the wallet list in one editable local configuration. During evaluation, we will replace some or all of the supplied addresses with other real Hyperliquid addresses. The same feed and alert behavior should work for the replacement wallets. Monitor at most five wallets at a time. An add/remove wallet interface is outside scope.

| Label | Wallet address |
| --- | --- |
| Trader 1 | `0xf5d81a135f756ca16544e53c20fc20643ec3ad53` |
| Trader 2 | `0xc926ddba8b7617dbc65712f20cf8e1b58b8598d3` |
| Trader 3 | `0xecb63caa47c7c4e77f60f1ce858cf28dc2b82b00` |
| Trader 4 | `0x7b7f72a28fe109fa703eeed7984f2a8a68fedee2` |
| Trader 5 | `0xfc667adba8d4837586078f4fdcdc29804337ca06` |

Resources:

- [Info API: trade history](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/info-endpoint): `userFills` and `userFillsByTime`.
- [WebSocket connection and reconnection](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/websocket).
- [WebSocket subscriptions and response schemas](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/websocket/subscriptions): `userFills`.
- [Rate limits](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/rate-limits-and-user-limits).

The HTTP endpoint is `https://api.hyperliquid.xyz/info`. The live endpoint is `wss://api.hyperliquid.xyz/ws`.

For scope, display USDC-quoted perpetual fills on Hyperliquid's original perpetual venue. Spot trades and other perpetual venues are outside the exercise. A fill is an executed trade, not an order being submitted. Use the API's real fields and identifiers; no invented sequence numbers or custom event generator are needed.

## Application Behavior

### Watchlist

Show each configured wallet's label, shortened address, most recent available trade, and connection status. Selecting a wallet opens its activity. Show an empty state when Hyperliquid returns no fills for a configured wallet.

### Trade Feed

Selecting one of the configured wallets shows its full address and its recent Hyperliquid fills, newest first. Each row shows symbol, buy/sell side, execution price, quantity, trade notional, and execution time. For the scoped USDC-quoted perpetuals, trade notional is price multiplied by quantity, displayed in USD. Buy/sell describes execution side; it does not by itself mean opening a long/short.

Allow filtering by symbol and buy/sell side. Load a recent history window, and make more of the available history accessible without rendering every row at once. Respect the API's history and pagination limits; a full lifetime trading archive is not expected.

New fills should appear automatically. Preserve filters and scroll position while the user reads older activity, and show a new-trades indicator that returns them to the latest entries.

A successful connection does not guarantee a new trade. Distinguish connection health from the timestamp of the last trade; quiet wallets should not be marked disconnected merely because no fills arrive.

### In-App Alerts and Persistence

Let users set a threshold for a configured wallet and enable or disable it. **Show an alert when a new fill for that wallet meets or exceeds the enabled threshold.** For example: “Alert when Trader 1 executes a trade worth at least $10,000.” Thresholds must be finite numbers greater than zero.

Show alerts in an in-app inbox with an unread count. Opening an alert navigates to the relevant wallet. Save alert settings, a bounded inbox, read status, and alert-processing checkpoints in frontend storage, scoped to the active profile and wallet.

Alert rules apply to new live fills while the app is in the foreground and the rule is enabled. Initial history, subscription snapshots, recovery backfills, and fills from before rule activation belong in activity history only. Use the saved checkpoints to avoid alerting again for a processed fill if the stream delivers it again after a reconnect or relaunch. Choose the checkpoint format and be prepared to explain what it tracks.

On resume or relaunch, refresh the trade history and resume live monitoring. Alerts for time spent closed or backgrounded, push notifications, cross-device synchronization, and crash-proof delivery guarantees are outside scope.

## Live Data, Recovery, and Performance

Handle initial loading and live subscription together without losing or duplicating fills at the boundary. Handle overlapping snapshots and history, disconnections, reconnects, and late responses from previously selected wallets.

Recover recent missed activity using the available API history. If a gap cannot be recovered because of API limits or an upstream failure, show that limitation rather than presenting incomplete data as fully synchronized. Respect rate limits and avoid rapid retry loops.

Keep scrolling, filtering, typing, and navigation responsive as updates arrive. Use available real history to assess list performance. Control retained data and avoid unnecessary rerenders, subscriptions, timers, or network requests. Repeatedly opening and closing screens must not cause growing resource usage.

No simulator, artificial event-rate target, generated dataset, replay panel, or custom streaming service is required. API errors and periods without new trades are legitimate conditions to handle, not reasons to fabricate activity.

## Mobile Lifecycle and External Links

Web should run in a browser; iOS and Android should run as mobile applications. Handle safe areas, the on-screen keyboard, and platform-appropriate back navigation.

When the app is backgrounded, pause unnecessary work. On returning, preserve the current screen and filters, show connection/recovery status, refresh available history, and resume live updates. Do not depend on continuous background execution. Restore locally saved settings after termination and relaunch.

Support an external link that opens a specific wallet, such as:

`walletdemo://wallets/0xf5d81a135f756ca16544e53c20fc20643ec3ad53`

The mobile app should handle the link when closed, backgrounded, or already open on another screen. A custom URL scheme is sufficient; links can be tested through local emulator/simulator tools. A production domain and verified website-to-app association are not required. Web should support an equivalent path on its local origin, including direct loading and refresh.

A wallet link can open any address in the current configuration. For an unknown destination, show a clear error and a route back to the watchlist. Back should return to the previous app screen when one exists, or the watchlist otherwise. Preserve normal browser history behavior on web.

## Security and User State

Use two local demo-user profiles with a simple sign-in/profile-selection screen. No password system, identity provider, or backend authentication is required. Both profiles use the same configured wallet list. Keep their alert settings, checkpoints, and inboxes separate.

On sign-out or profile switching, clear the previous user's visible state and stop their subscriptions. Late responses must not restore that user's screen or trigger their alerts. A local session-reset action is sufficient to exercise session expiry.

All application screens except sign-in require a selected demo profile. If a wallet link is opened while signed out, retain the destination and continue after sign-in; canceling sign-in discards it. Links must not select a user, bypass this flow, or redirect to arbitrary external destinations.

Validate alert thresholds and link destinations, safely render API-sourced content, and handle malformed responses without crashing. No private keys or signing credentials should be collected or embedded. This assesses frontend state isolation and safe navigation; a client-only demo is not expected to provide production authentication or protect local data from the device owner. Public wallet trades themselves are not private.

## Local Review and Evaluation

No Google Play Console account, developer-verification registration, Apple Developer enrollment, TestFlight, store publishing, hosted domain, or paid service is required. Standard development tools and internet access to the public APIs are needed.

- **Web:** Review locally in a browser.
- **Android:** Review a local build in an emulator or connected test device. A debug-signed APK is sufficient for functional testing and can be installed through local development tools.
- **iOS:** Review in the iOS Simulator on a Mac. A shareable physical-iPhone build is not required. If the candidate has no Mac, the reviewer can run the iOS implementation; hardware ownership and account enrollment are not scored.

**We evaluate performance, security, correctness, and mobile engineering. Visual design is not scored.** A simple readable interface with standard controls is sufficient. Clear states, usable inputs, and understandable errors matter.

| Area | What we evaluate |
| --- | --- |
| Performance | Responsive lists and interaction, efficient updates and history loading, controlled memory, and subscription/resource cleanup. |
| Correctness | Accurate API-field interpretation, snapshot/history/live merging, deduplication, recovery, filtering, alert behavior, and persistence. |
| Mobile engineering | Background/resume, relaunch, connectivity changes, keyboard/back handling, and external links across app lifecycle states. |
| Security | Safe link handling and rendering, profile isolation, cleanup, and protection against stale asynchronous work. |

### Performance measurements

- **Web:** Measure First Contentful Paint (FCP) on a fresh page load and time from opening a wallet to seeing the first trade row for a wallet with history. FCP may capture the app shell or loading state. The second measurement captures when trade data becomes visible.
- **Mobile:** On one mobile platform, check frame times or slow frames while scrolling a populated trade list. Check that the list and filters stay responsive when updates arrive. We will review functional behavior on both mobile platforms.

Use local profiling tools and be ready to explain the build, device or simulator, and network conditions. For trade loading, distinguish API wait time from time spent rendering after the response. We evaluate the measurement and your explanation without fixed timing targets. Functional testing can use debug builds. Use an optimized or profiling build for timing where supported, and interpret simulator results in that environment.

In the follow-up discussion, we will ask you to trace the data flow, explain tradeoffs, investigate a failure or performance issue, and make a small change. AI assistance is allowed; understanding and being able to reason about your implementation are part of the evaluation.
