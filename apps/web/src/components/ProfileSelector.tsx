import { useNavigate, useLocation } from 'react-router-dom';
import { useAppStore } from '@mochatrade/core';
import { profiles } from '@mochatrade/core';

export function ProfileSelector() {
  const { setProfile } = useAppStore();
  const navigate = useNavigate();
  const location = useLocation();

  // Check for pending wallet link
  const pendingWallet = location.state?.walletAddress as string | undefined;

  const handleProfileSelect = async (profileId: string) => {
    const profile = profiles.find(p => p.id === profileId);
    if (profile) {
      await setProfile(profile);
      if (pendingWallet) {
        navigate(`/wallets/${pendingWallet}`, { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    }
  };

  return (
    <div className="profile-selector">
      <div className="profile-card">
        <div className="profile-avatar">M</div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 600, textAlign: 'center' }}>
          Mochatrade Wallet Monitor
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', textAlign: 'center' }}>
          Select a demo profile to continue
        </p>

        <div className="profile-list">
          {profiles.map((profile) => (
            <button
              key={profile.id}
              className="profile-item"
              onClick={() => handleProfileSelect(profile.id)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--color-primary)',
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 600
                }}>
                  {profile.name.split(' ')[1][0]}
                </div>
                <span style={{ fontSize: '1rem', color: 'var(--color-text)' }}>{profile.name}</span>
              </div>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--color-text-secondary)' }}>
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          ))}
        </div>

        <p style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', textAlign: 'center', marginTop: 'var(--spacing-lg)' }}>
          Demo profiles use the same wallet list. Alert settings and history are separate per profile.
        </p>
      </div>
    </div>
  );
}