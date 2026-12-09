import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '@mochatrade/core';
import { formatCurrency, formatAddress } from '../utils/format';

export function AlertSettings() {
  const {
    alertRules,
    wallets,
    currentProfile,
    addAlertRule,
    updateAlertRule,
    deleteAlertRule,
  } = useAppStore();
  const [newRule, setNewRule] = useState({ walletAddress: '', threshold: '', enabled: true });

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRule.walletAddress || !newRule.threshold) return;

    const threshold = parseFloat(newRule.threshold);
    if (isNaN(threshold) || threshold <= 0) {
      alert('Threshold must be a positive number');
      return;
    }

    await addAlertRule({
      walletAddress: newRule.walletAddress,
      threshold,
      enabled: newRule.enabled,
    });

    setNewRule({ walletAddress: '', threshold: '', enabled: true });
  };

  const handleUpdateRule = async (rule: typeof alertRules[0]) => {
    const threshold = parseFloat(prompt('Enter new threshold:', rule.threshold.toString()) || '');
    if (isNaN(threshold) || threshold <= 0) {
      alert('Threshold must be a positive number');
      return;
    }
    await updateAlertRule(rule.id, { threshold });
  };

  const handleToggleEnabled = async (rule: typeof alertRules[0]) => {
    await updateAlertRule(rule.id, { enabled: !rule.enabled });
  };

  const handleDeleteRule = async (id: string) => {
    if (confirm('Delete this alert rule?')) {
      await deleteAlertRule(id);
    }
  };

  const walletRules = (address: string) => alertRules.filter(r => r.walletAddress === address);

  if (!currentProfile) return null;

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
          <h1 style={{ fontSize: '1.5rem', fontWeight: 600 }}>Alert Settings</h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem', marginTop: 'var(--spacing-xs)' }}>
            Signed in as {currentProfile.name}
          </p>
        </div>
        <Link to="/" className="btn btn-secondary btn-sm">← Back</Link>
      </header>

      {/* Add new rule form */}
      <div className="card" style={{ padding: 'var(--spacing-lg)', marginBottom: 'var(--spacing-lg)' }}>
        <h2 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: 'var(--spacing-md)' }}>
          Create New Alert Rule
        </h2>
        <form onSubmit={handleAddRule} style={{ display: 'flex', gap: 'var(--spacing-md)', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ flex: 1, minWidth: '200px' }}>
            <label htmlFor="wallet-select" style={{ display: 'block', fontSize: '0.875rem', marginBottom: 'var(--spacing-xs)', fontWeight: 500 }}>
              Wallet
            </label>
            <select
              id="wallet-select"
              className="input select"
              value={newRule.walletAddress}
              onChange={(e) => setNewRule({ ...newRule, walletAddress: e.target.value })}
              required
            >
              <option value="">Select wallet</option>
              {wallets.map(w => (
                <option key={w.address} value={w.address}>
                  {w.label} ({formatAddress(w.address)})
                </option>
              ))}
            </select>
          </div>
          <div style={{ minWidth: '180px' }}>
            <label htmlFor="threshold-input" style={{ display: 'block', fontSize: '0.875rem', marginBottom: 'var(--spacing-xs)', fontWeight: 500 }}>
              Threshold (USD)
            </label>
            <input
              id="threshold-input"
              type="number"
              className="input"
              placeholder="e.g., 10000"
              value={newRule.threshold}
              onChange={(e) => setNewRule({ ...newRule, threshold: e.target.value })}
              min="0.01"
              step="0.01"
              required
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-xs)', fontSize: '0.875rem' }}>
              <input
                type="checkbox"
                checked={newRule.enabled}
                onChange={(e) => setNewRule({ ...newRule, enabled: e.target.checked })}
              />
              Enabled
            </label>
          </div>
          <button type="submit" className="btn btn-primary" disabled={!newRule.walletAddress || !newRule.threshold}>
            Add Rule
          </button>
        </form>
      </div>

      {/* Existing rules by wallet */}
      {wallets.length === 0 ? (
        <div className="card" style={{ padding: 'var(--spacing-lg)' }}>
          <div className="empty-state">
            <p>No wallets configured.</p>
          </div>
        </div>
      ) : (
        wallets.map((wallet) => {
          const rules = walletRules(wallet.address);
          return (
            <div key={wallet.address} className="card" style={{ marginBottom: 'var(--spacing-md)' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: 'var(--spacing-md)',
                borderBottom: '1px solid var(--color-border)'
              }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{wallet.label}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', fontFamily: 'var(--font-mono)' }}>
                    {formatAddress(wallet.address)}
                  </div>
                </div>
                <span className={`badge ${rules.some(r => r.enabled) ? 'badge-connected' : 'badge-disconnected'}`}>
                  {rules.some(r => r.enabled) ? 'Active' : 'Inactive'}
                </span>
              </div>

              {rules.length === 0 ? (
                <div style={{ padding: 'var(--spacing-lg)', textAlign: 'center', color: 'var(--color-text-secondary)' }}>
                  No alert rules for this wallet. Create one above.
                </div>
              ) : (
                <div style={{ padding: 'var(--spacing-md)' }}>
                  {rules.map((rule) => (
                    <div
                      key={rule.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: 'var(--spacing-sm) var(--spacing-md)',
                        backgroundColor: rule.enabled ? 'rgba(37, 99, 235, 0.03)' : 'transparent',
                        borderRadius: 'var(--radius-sm)',
                        marginBottom: 'var(--spacing-xs)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)', flex: 1 }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={rule.enabled}
                            onChange={() => handleToggleEnabled(rule)}
                          />
                          <span style={{ fontWeight: rule.enabled ? 500 : 400 }}>
                            Alert when trade ≥ {formatCurrency(rule.threshold)}
                          </span>
                        </label>
                        <span className={`badge ${rule.enabled ? 'badge-connected' : 'badge-disconnected'}`}>
                          {rule.enabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: 'var(--spacing-xs)' }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleUpdateRule(rule)}
                          disabled={!rule.enabled}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteRule(rule.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })
      )}

      <div style={{ marginTop: 'var(--spacing-lg)' }}>
        <Link to="/" className="btn btn-secondary">← Watchlist</Link>
        <Link to="/alerts" className="btn btn-primary" style={{ marginLeft: 'var(--spacing-sm)' }}>
          Alert Inbox
        </Link>
      </div>
    </div>
  );
}