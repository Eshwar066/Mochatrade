import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppStore } from '@mochatrade/core';
import { formatCurrency, formatTimestamp } from '../utils/format';

export function AlertInbox() {
  const {
    alerts,
    currentProfile,
    markAlertRead,
    markAllAlertsRead,
    getUnreadAlertCount,
    setSelectedWallet,
  } = useAppStore();
  const navigate = useNavigate();

  const unreadCount = getUnreadAlertCount();

  useEffect(() => {
    if (!currentProfile) {
      navigate('/login');
    }
  }, [currentProfile, navigate]);

  if (!currentProfile) return null;

  const handleAlertClick = (alert: typeof alerts[0]) => {
    markAlertRead(alert.id);
    setSelectedWallet(alert.walletAddress);
    navigate(`/wallets/${alert.walletAddress}`);
  };

  const handleMarkAllRead = () => {
    markAllAlertsRead();
  };

  return (
    <div className="container" style={{ paddingTop: 'var(--spacing-lg)', paddingBottom: 'var(--spacing-xl)', minHeight: '100vh' }}>
      <header style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 'var(--spacing-lg)',
        flexWrap: 'wrap',
        gap: 'var(--spacing-sm)'
      }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 600 }}>
            Alert Inbox
            {unreadCount > 0 && (
              <span className="badge" style={{
                backgroundColor: 'var(--color-primary)',
                color: 'white',
                marginLeft: 'var(--spacing-sm)',
                fontSize: '0.75rem'
              }}>
                {unreadCount} unread
              </span>
            )}
          </h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem', marginTop: 'var(--spacing-xs)' }}>
            Signed in as {currentProfile.name}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
          {unreadCount > 0 && (
            <button className="btn btn-secondary btn-sm" onClick={handleMarkAllRead}>
              Mark All Read
            </button>
          )}
          <Link to="/" className="btn btn-secondary btn-sm">← Back</Link>
          <Link to="/settings" className="btn btn-primary btn-sm">Alert Settings</Link>
        </div>
      </header>

      {alerts.length === 0 ? (
        <div className="card" style={{ padding: 'var(--spacing-xl)' }}>
          <div className="empty-state">
            <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            <p>No alerts yet</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--spacing-xs)' }}>
              Set up alert rules in Settings to get notified about large trades
            </p>
          </div>
        </div>
      ) : (
        <div className="card" style={{ overflow: 'hidden' }}>
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className={`alert-item ${alert.read ? 'read' : 'unread'}`}
              onClick={() => handleAlertClick(alert)}
              style={{ cursor: 'pointer' }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleAlertClick(alert); }}
            >
              <div
                style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '50%',
                  backgroundColor: alert.read ? 'transparent' : 'var(--color-primary)',
                  border: alert.read ? 'none' : 'none',
                  marginTop: '4px',
                  flexShrink: 0
                }}
              />
              <div className="alert-content">
                <div className="alert-header">
                  <span className="alert-wallet">{alert.walletLabel}</span>
                  <span className="alert-time">{formatTimestamp(alert.timestamp)}</span>
                </div>
                <div className="alert-details">
                  <div className="alert-detail">
                    <span className={`badge ${alert.trade.side === 'buy' ? 'badge-buy' : 'badge-sell'}`}>
                      {alert.trade.side.toUpperCase()}
                    </span>
                    <span className="alert-trade-info">{alert.trade.symbol}</span>
                  </div>
                  <div className="alert-detail">
                    <span>Price:</span>
                    <span className="alert-trade-info">${alert.trade.price.toLocaleString()}</span>
                  </div>
                  <div className="alert-detail">
                    <span>Qty:</span>
                    <span className="alert-trade-info">{alert.trade.quantity.toLocaleString()}</span>
                  </div>
                  <div className="alert-detail" style={{ fontWeight: 600, color: 'var(--color-text)' }}>
                    <span>Notional:</span>
                    <span className="alert-trade-info">{formatCurrency(alert.trade.notional)}</span>
                  </div>
                  <div className="alert-detail" style={{ color: 'var(--color-primary)' }}>
                    <span>Threshold:</span>
                    <span>{formatCurrency(alert.threshold)}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={{ marginTop: 'var(--spacing-lg)', display: 'flex', gap: 'var(--spacing-md)' }}>
        <Link to="/" className="btn btn-secondary">← Watchlist</Link>
        <Link to="/settings" className="btn btn-primary">Alert Settings</Link>
      </div>
    </div>
  );
}