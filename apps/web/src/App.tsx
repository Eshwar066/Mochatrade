import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAppStore } from '@mochatrade/core';
import { ProfileSelector } from './components/ProfileSelector';
import { Watchlist } from './components/Watchlist';
import { TradeFeed } from './components/TradeFeed';
import { AlertInbox } from './components/AlertInbox';
import { AlertSettings } from './components/AlertSettings';
import { formatAddress } from './utils/format';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { currentProfile } = useAppStore();
  const location = useLocation();

  if (!currentProfile) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { currentProfile } = useAppStore();
  const location = useLocation();
  const navigate = useNavigate();

  if (currentProfile) {
    // Check if there's a pending deep link from login
    const from = location.state?.from as { pathname?: string } | undefined;
    if (from?.pathname && from.pathname !== '/login') {
      navigate(from.pathname, { replace: true });
    } else {
      navigate('/', { replace: true });
    }
    return null;
  }

  return <>{children}</>;
}

function WalletRoute({ children }: { children: React.ReactNode }) {
  const { currentProfile, wallets } = useAppStore();
  const location = useLocation();
  const address = location.pathname.split('/wallets/')[1];

  if (!currentProfile) {
    return <Navigate to="/login" state={{ from: location, walletAddress: address }} replace />;
  }

  // Validate wallet address is in config
  if (address && !wallets.some(w => w.address.toLowerCase() === address.toLowerCase())) {
    return (
      <ProtectedRoute>
        <WalletNotFound address={address} />
      </ProtectedRoute>
    );
  }

  return <ProtectedRoute>{children}</ProtectedRoute>;
}

function WalletNotFound({ address }: { address: string }) {
  const navigate = useNavigate();

  return (
    <div className="container" style={{ paddingTop: 'var(--spacing-lg)', minHeight: '100vh' }}>
      <div className="card" style={{ padding: 'var(--spacing-xl)', textAlign: 'center', maxWidth: '500px', margin: '0 auto' }}>
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--color-error)" strokeWidth="1.5" style={{ marginBottom: 'var(--spacing-md)' }}>
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: 'var(--spacing-sm)' }}>
          Wallet Not Found
        </h2>
        <p style={{ color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-lg)' }}>
          The wallet <code style={{ fontFamily: 'var(--font-mono)' }}>{formatAddress(address)}</code> is not in the current configuration.
        </p>
        <button className="btn btn-primary" onClick={() => navigate(-1)}>
          Go Back
        </button>
        <button className="btn btn-secondary" style={{ marginLeft: 'var(--spacing-sm)' }} onClick={() => navigate('/')}>
          Watchlist
        </button>
      </div>
    </div>
  );
}

function App() {
  const { initializeStorage } = useAppStore();

  useEffect(() => {
    initializeStorage();
  }, [initializeStorage]);

  return (
    <Routes>
      <Route path="/login" element={<PublicRoute><ProfileSelector /></PublicRoute>} />
      <Route path="/" element={<ProtectedRoute><Watchlist /></ProtectedRoute>} />
      <Route path="/wallets/:address" element={<WalletRoute><TradeFeed /></WalletRoute>} />
      <Route path="/alerts" element={<ProtectedRoute><AlertInbox /></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute><AlertSettings /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;