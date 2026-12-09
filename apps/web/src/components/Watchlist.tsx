import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppStore } from '@mochatrade/core';
import { formatAddress, formatCurrency, formatPrice, formatTimestamp } from '../utils/format';

export function Watchlist() {
  const {
    wallets,
    walletStates,
    currentProfile,
    initializeWallets,
    setSelectedWallet,
    wsManager,
    initializeWebSocket,
  } = useAppStore();

  useEffect(() => {
    if (currentProfile) {
      initializeWallets();
      // Initialize WebSocket after wallets are set up
      initializeWebSocket();
    }
  }, [currentProfile, initializeWallets, initializeWebSocket]);

  useEffect(() => {
    if (wsManager && wallets.length > 0) {
      for (const wallet of wallets) {
        wsManager.subscribe(wallet.address);
      }
      // NOTE: Do NOT unsubscribe on unmount - keep WebSocket connected across navigation
      // The WebSocket will be disconnected when the profile is cleared
    }
  }, [wsManager, wallets]);

  const handleWalletClick = (address: string) => {
    setSelectedWallet(address);
    navigate(`/wallets/${address}`);
  };

  const navigate = useNavigate();

  if (!currentProfile) {
    return null;
  }

  return (
    <div className="container" style={{ paddingTop: 'var(--spacing-lg)', paddingBottom: 'var(--spacing-xl)' }}>
      <header style={{ marginBottom: 'var(--spacing-lg)' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: 'var(--spacing-xs)' }}>
          Wallet Monitor
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
          Signed in as {currentProfile.name}
        </p>
      </header>

      {wallets.length === 0 && (
        <div className="card" style={{ padding: 'var(--spacing-lg)' }}>
          <div className="empty-state">
            <p>No wallets configured.</p>
          </div>
        </div>
      )}

      <div className="card" style={{ overflow: 'hidden' }}>
        <table>
          <thead>
            <tr>
              <th style={{ width: '40%' }}>Wallet</th>
              <th style={{ width: '30%' }}>Latest Trade</th>
              <th style={{ width: '15%' }}>Status</th>
              <th style={{ width: '15%' }}>Last Trade</th>
            </tr>
          </thead>
          <tbody>
            {wallets.map((wallet) => {
              const state = walletStates[wallet.address];
              const latestTrade = state?.latestTrade;

              return (
                <tr
                  key={wallet.address}
                  style={{ cursor: 'pointer' }}
                  onClick={() => handleWalletClick(wallet.address)}
                >
                  <td>
                    <div>
                      <div style={{ fontWeight: 500 }}>{wallet.label}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', fontFamily: 'var(--font-mono)' }}>
                        {formatAddress(wallet.address)}
                      </div>
                    </div>
                  </td>
                  <td>
                    {latestTrade ? (
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-xs)' }}>
                          <span className={`badge ${latestTrade.side === 'buy' ? 'badge-buy' : 'badge-sell'}`}>
                            {latestTrade.side.toUpperCase()}
                          </span>
                          <span className="text-mono">{latestTrade.symbol}</span>
                        </div>
                        <div style={{ fontSize: '0.875rem', marginTop: '2px' }}>
                          {formatCurrency(latestTrade.notional)} @ {formatPrice(latestTrade.price)}
                        </div>
                      </div>
                    ) : (
                      <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
                        No trades yet
                      </span>
                    )}
                  </td>
                  <td>
                    {state && (
                      <span className={`badge badge-${state.connectionStatus}`}>
                        {state.connectionStatus.charAt(0).toUpperCase() + state.connectionStatus.slice(1)}
                      </span>
                    )}
                  </td>
                  <td>
                    {state?.lastTradeTime ? (
                      <span style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
                        {formatTimestamp(state.lastTradeTime)}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
                        Never
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: 'var(--spacing-lg)', display: 'flex', gap: 'var(--spacing-md)' }}>
        <Link to="/alerts" className="btn btn-secondary">
          Alert Inbox
        </Link>
        <Link to="/settings" className="btn btn-secondary">
          Alert Settings
        </Link>
        <button
          className="btn btn-secondary"
          onClick={() => useAppStore.getState().clearProfile()}
          style={{ marginLeft: 'auto' }}
        >
          Sign Out
        </button>
      </div>
    </div>
  );
}