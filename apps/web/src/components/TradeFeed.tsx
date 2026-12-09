import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAppStore } from '@mochatrade/core';
import { fetchRecentUserFills, normalizeFills, fetchUserFills } from '@mochatrade/core';
import { formatAddress, formatCurrency, formatPrice, formatQuantity, formatTimestamp } from '../utils/format';

export function TradeFeed() {
  const { address } = useParams<{ address: string }>();
  const navigate = useNavigate();
  const {
    wallets,
    walletStates,
    filters,
    setFilters,
    clearFilters,
    setSelectedWallet,
    wsManager,
    currentProfile,
  } = useAppStore();

  const [showNewOrdersButton, setShowNewOrdersButton] = useState(false);
  const [newOrdersCount, setNewOrdersCount] = useState(0);
  const [scrollTop, setScrollTop] = useState(0);
  const scrollRef = useRef<HTMLTableSectionElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const prevTradesLengthRef = useRef(0);
  const hasSyncedMissedTradesRef = useRef(false);

  const wallet = useMemo(() => wallets.find(w => w.address === address), [wallets, address]);
  const state = address ? walletStates[address] : undefined;

  // Get query client for cache updates
  const queryClient = useQueryClient();

  // Fetch trades using TanStack Query - handles caching, deduplication, retries automatically
  const { data: trades = [], isLoading, refetch } = useQuery({
    queryKey: ['trades', address],
    queryFn: async () => {
      const recentFills = await fetchRecentUserFills(address!);
      return normalizeFills(recentFills);
    },
    enabled: !!address && !!currentProfile,
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });

  // Sync missed trades on mount - fetch any trades newer than the latest in cache
  useEffect(() => {
    if (!address || !currentProfile || hasSyncedMissedTradesRef.current) return;

    const syncMissedTrades = async () => {
      const cachedTrades = queryClient.getQueryData<import('@mochatrade/core').NormalizedTrade[]>(['trades', address]);
      if (!cachedTrades || cachedTrades.length === 0) return;

      // Find the latest trade timestamp in cache
      const latestTimestamp = cachedTrades[0]?.timestamp;
      if (!latestTimestamp) return;

      // Fetch trades newer than the latest cached trade (with 1 second buffer)
      const since = latestTimestamp + 1000;
      try {
        const newFills = await fetchUserFills(address, since);
        if (newFills.length > 0) {
          const normalized = normalizeFills(newFills);

          // Update query cache with new trades - ensure sorted by timestamp descending
          queryClient.setQueryData<import('@mochatrade/core').NormalizedTrade[]>(
            ['trades', address],
            (old) => {
              const oldTrades = old || [];
              const existingIds = new Set(oldTrades.map(t => t.id));
              const newTrades = normalized.filter(t => !existingIds.has(t.id));
              if (newTrades.length === 0) return oldTrades;
              // Merge and sort by timestamp descending (newest first)
              return [...newTrades, ...oldTrades]
                .sort((a, b) => b.timestamp - a.timestamp)
                .slice(0, 1000);
            }
          );
        }
      } catch (error) {
        console.error('[TradeFeed] Failed to sync missed trades:', error);
      }
    };

    // Only sync after initial data is loaded
    if (!isLoading) {
      hasSyncedMissedTradesRef.current = true;
      syncMissedTrades();
    }
  }, [address, currentProfile, isLoading]);

  // Set up WebSocket callback to update query cache when new trades arrive
  const handleNewTrade = useCallback((walletAddress: string, trade: import('@mochatrade/core').NormalizedTrade) => {
    if (walletAddress !== address) return;

    queryClient.setQueryData<import('@mochatrade/core').NormalizedTrade[]>(
      ['trades', address],
      (old) => {
        const oldTrades = old || [];
        // Check for duplicate
        if (oldTrades.some(t => t.id === trade.id)) return oldTrades;
        // Prepend new trade and sort by timestamp descending (newest first)
        return [trade, ...oldTrades]
          .sort((a, b) => b.timestamp - a.timestamp)
          .slice(0, 1000);
      }
    );
  }, [address]);

  const filteredTrades = useMemo(() => {
    return trades.filter((trade: typeof trades[0]) => {
      if (filters.symbol && !trade.symbol.toLowerCase().includes(filters.symbol.toLowerCase())) {
        return false;
      }
      if (filters.side !== 'all' && trade.side !== filters.side) {
        return false;
      }
      return true;
    });
  }, [trades, filters]);

  const isAtTop = scrollTop <= 10;

  // Handle new orders from WebSocket: show button if scrolled down, auto-stay at top if at top
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prevLength = prevTradesLengthRef.current;
    const currentLength = trades.length;

    if (currentLength > prevLength && prevLength > 0) {
      const newRows = currentLength - prevLength;

      if (isAtTop) {
        // User is at top - keep them at top (scrollTop = 0)
        container.scrollTop = 0;
        setScrollTop(0);
      } else {
        // User scrolled down - show new orders button
        setNewOrdersCount(prev => prev + newRows);
        setShowNewOrdersButton(true);
      }
    }

    prevTradesLengthRef.current = currentLength;
  }, [trades.length, isAtTop]);

  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollTop: top } = scrollRef.current;
    setScrollTop(top);

    // Hide button when user scrolls back to top
    if (top <= 10) {
      setShowNewOrdersButton(false);
      setNewOrdersCount(0);
    }
  };

  const scrollToTop = () => {
    const container = containerRef.current;
    if (container) {
      container.scrollTop = 0;
      setScrollTop(0);
    }
    setShowNewOrdersButton(false);
    setNewOrdersCount(0);
  };

  // Subscribe to WebSocket updates
  useEffect(() => {
    if (wsManager && address) {
      wsManager.addMessageHandler('tradefeed', handleNewTrade);
      wsManager.subscribe(address);
      // NOTE: Do NOT unsubscribe on unmount - keep WebSocket connected across navigation
      return () => {
        wsManager.removeMessageHandler('tradefeed');
      };
    }
  }, [wsManager, address, handleNewTrade]);

  // Handle back navigation
  const handleBack = () => {
    setSelectedWallet(null);
    navigate('/');
  };

  if (!wallet || !state) {
    return (
      <div className="container" style={{ paddingTop: 'var(--spacing-lg)', minHeight: '100vh' }}>
        <div className="empty-state" style={{ minHeight: '300px' }}>
          <p>Loading wallet...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: 'var(--spacing-md)', paddingBottom: 'var(--spacing-xl)', minHeight: '100vh' }}>
      <header style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 'var(--spacing-md)',
        flexWrap: 'wrap',
        gap: 'var(--spacing-sm)'
      }}>
        <div>
          <button
            className="btn btn-secondary btn-sm"
            onClick={handleBack}
            style={{ marginBottom: 'var(--spacing-xs)' }}
          >
            ← Back
          </button>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 600 }}>{wallet.label}</h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
            {formatAddress(wallet.address)}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)' }}>
          <span className={`status-indicator`}>
            <span className={`status-dot ${state.connectionStatus}`}></span>
            <span className={`badge badge-${state.connectionStatus}`}>
              {state.connectionStatus.charAt(0).toUpperCase() + state.connectionStatus.slice(1)}
            </span>
          </span>
        </div>
      </header>

      {state.error && (
        <div className="toast toast-error" style={{ position: 'relative', marginBottom: 'var(--spacing-md)' }}>
          Error: {state.error}
          <button className="btn btn-sm" onClick={() => refetch()} style={{ marginLeft: 'var(--spacing-md)' }}>
            Retry
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="card" style={{ padding: 'var(--spacing-md)', marginBottom: 'var(--spacing-md)', display: 'flex', gap: 'var(--spacing-md)', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: '200px' }}>
          <label htmlFor="symbol-filter" className="sr-only">Filter by symbol</label>
          <input
            id="symbol-filter"
            type="text"
            className="input"
            placeholder="Filter by symbol (e.g., BTC, ETH)"
            value={filters.symbol}
            onChange={(e) => setFilters({ symbol: e.target.value })}
            disabled={isLoading}
          />
        </div>
        <div style={{ minWidth: '150px' }}>
          <label htmlFor="side-filter" className="sr-only">Filter by side</label>
          <select
            id="side-filter"
            className="input select"
            value={filters.side}
            onChange={(e) => setFilters({ side: e.target.value as 'all' | 'buy' | 'sell' })}
            disabled={isLoading}
          >
            <option value="all">All Sides</option>
            <option value="buy">Buy Only</option>
            <option value="sell">Sell Only</option>
          </select>
        </div>
        {(filters.symbol || filters.side !== 'all') && (
          <button className="btn btn-secondary btn-sm" onClick={clearFilters} disabled={isLoading}>
            Clear Filters
          </button>
        )}
      </div>

      {/* New orders banner */}
      {showNewOrdersButton && (
        <div className="new-trades-banner" onClick={scrollToTop} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && scrollToTop()}>
          <span>{newOrdersCount} new order{newOrdersCount !== 1 ? 's' : ''}</span>
          <span style={{ fontSize: '0.75rem', opacity: 0.8, marginLeft: 'var(--spacing-md)' }}>Click to scroll to top</span>
        </div>
      )}

      {/* Trade table */}
      <div className="card table-container" style={{ maxHeight: '70vh' }}>
        {isLoading && filteredTrades.length === 0 ? (
          <div className="empty-state" style={{ minHeight: '200px' }}>
            <div style={{
              width: '32px',
              height: '32px',
              border: '3px solid var(--color-border)',
              borderTopColor: 'var(--color-primary)',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }}></div>
            <p>Loading trades...</p>
            <style>{`
              @keyframes spin {
                to { transform: rotate(360deg); }
              }
            `}</style>
          </div>
        ) : filteredTrades.length === 0 ? (
          <div className="empty-state" style={{ minHeight: '200px' }}>
            <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p>No trades found</p>
            {filters.symbol && <p style={{ fontSize: '0.875rem', marginTop: 'var(--spacing-xs)' }}>Try adjusting your filters</p>}
          </div>
        ) : (
          <div className="card table-container" style={{ maxHeight: '70vh', overflowY: 'auto', width: '100%' }} onScroll={handleScroll}>
            <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', minWidth: '100%' }}>
              <thead>
                <tr style={{ position: 'sticky', top: 0, zIndex: 1, height: '30px', maxHeight: '30px', minHeight: '30px' }}>
                  <th style={{ width: '15%', padding: 'var(--spacing-xs) var(--spacing-sm)', textAlign: 'left', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '0.7rem', fontWeight: 600, height: '30px', maxHeight: '30px', lineHeight: '30px' }}>Time</th>
                  <th style={{ width: '10%', padding: 'var(--spacing-xs) var(--spacing-sm)', textAlign: 'left', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '0.7rem', fontWeight: 600, height: '30px', maxHeight: '30px', lineHeight: '30px' }}>
                    <span className="badge badge-buy" style={{ fontSize: '0.65rem', padding: '2px 6px' }}>Buy</span>
                    <span className="badge badge-sell" style={{ fontSize: '0.65rem', padding: '2px 6px', marginLeft: '4px' }}>Sell</span>
                  </th>
                  <th style={{ width: '12%', padding: 'var(--spacing-xs) var(--spacing-sm)', textAlign: 'left', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '0.7rem', fontWeight: 600, height: '30px', maxHeight: '30px', lineHeight: '30px' }}>Symbol</th>
                  <th style={{ width: '18%', padding: 'var(--spacing-xs) var(--spacing-sm)', textAlign: 'right', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '0.7rem', fontWeight: 600, height: '30px', maxHeight: '30px', lineHeight: '30px' }}>Price</th>
                  <th style={{ width: '15%', padding: 'var(--spacing-xs) var(--spacing-sm)', textAlign: 'right', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '0.7rem', fontWeight: 600, height: '30px', maxHeight: '30px', lineHeight: '30px' }}>Quantity</th>
                  <th style={{ width: '18%', padding: 'var(--spacing-xs) var(--spacing-sm)', textAlign: 'right', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '0.7rem', fontWeight: 600, height: '30px', maxHeight: '30px', lineHeight: '30px' }}>Notional (USD)</th>
                  <th style={{ width: '12%', padding: 'var(--spacing-xs) var(--spacing-sm)', textAlign: 'right', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '0.7rem', fontWeight: 600, height: '30px', maxHeight: '30px', lineHeight: '30px' }}>Fee</th>
                </tr>
              </thead>
              <tbody ref={scrollRef} onScroll={handleScroll}>
                {filteredTrades.map((trade) => (
                  <tr key={trade.id} style={{ height: '30px', maxHeight: '30px', minHeight: '30px', verticalAlign: 'middle' }}>
                    <td style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: 'var(--color-text-secondary)', fontSize: '0.8rem', padding: 'var(--spacing-xs) var(--spacing-sm)', height: '30px', maxHeight: '30px', lineHeight: '30px' }}>
                      {formatTimestamp(trade.timestamp)}
                    </td>
                    <td style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', padding: 'var(--spacing-xs) var(--spacing-sm)', height: '30px', maxHeight: '30px', lineHeight: '30px' }}>
                      <span className={`badge ${trade.side === 'buy' ? 'badge-buy' : 'badge-sell'}`} style={{ fontSize: '0.65rem', padding: '2px 6px' }}>
                        {trade.side.toUpperCase()}
                      </span>
                    </td>
                    <td style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: 500, fontFamily: 'var(--font-mono)', fontSize: '0.8rem', padding: 'var(--spacing-xs) var(--spacing-sm)', height: '30px', maxHeight: '30px', lineHeight: '30px' }}>{trade.symbol}</td>
                    <td className="text-right text-mono" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '0.8rem', padding: 'var(--spacing-xs) var(--spacing-sm)', height: '30px', maxHeight: '30px', lineHeight: '30px' }}>{formatPrice(trade.price)}</td>
                    <td className="text-right text-mono" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '0.8rem', padding: 'var(--spacing-xs) var(--spacing-sm)', height: '30px', maxHeight: '30px', lineHeight: '30px' }}>{formatQuantity(trade.quantity)}</td>
                    <td className="text-right text-mono" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: 500, fontSize: '0.8rem', padding: 'var(--spacing-xs) var(--spacing-sm)', height: '30px', maxHeight: '30px', lineHeight: '30px' }}>{formatCurrency(trade.notional)}</td>
                    <td className="text-right text-mono" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: 'var(--color-text-secondary)', fontSize: '0.8rem', padding: 'var(--spacing-xs) var(--spacing-sm)', height: '30px', maxHeight: '30px', lineHeight: '30px' }}>{formatCurrency(trade.fee)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div style={{ marginTop: 'var(--spacing-md)', fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
        Showing {filteredTrades.length} of {trades.length} trades
        {filters.symbol && <span> • Filtered by: {filters.symbol}</span>}
        {filters.side !== 'all' && <span> • Side: {filters.side}</span>}
      </div>
    </div>
  );
}