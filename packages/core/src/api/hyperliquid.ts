import type { Fill, NormalizedTrade } from '../types';

const HYPERLIQUID_API_URL = 'https://api.hyperliquid.xyz/info';

// Rate limiting: track last request time per wallet
const lastRequestTime = new Map<string, number>();
const MIN_REQUEST_INTERVAL = 100; // ms between requests to same wallet

async function rateLimitedFetch(address: string, body: Record<string, unknown>, maxRetries = 3): Promise<Response> {
  const key = `${address}:${JSON.stringify(body)}`;
  const now = Date.now();
  const lastTime = lastRequestTime.get(key) || 0;
  const waitTime = Math.max(0, MIN_REQUEST_INTERVAL - (now - lastTime));

  if (waitTime > 0) {
    await new Promise(resolve => setTimeout(resolve, waitTime));
  }
  lastRequestTime.set(key, Date.now());

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const response = await fetch(HYPERLIQUID_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (response.ok) {
      return response;
    }

    // Handle 429 with exponential backoff
    if (response.status === 429) {
      const retryAfter = response.headers.get('retry-after');
      const delay = retryAfter ? parseInt(retryAfter, 10) * 1000 : Math.pow(2, attempt) * 1000;
      console.warn(`[API] Rate limited (429), waiting ${delay}ms before retry ${attempt + 1}/${maxRetries}`);
      await new Promise(resolve => setTimeout(resolve, delay));
      continue;
    }

    lastError = new Error(`HTTP error! status: ${response.status}`);

    // Don't retry on client errors (4xx except 429)
    if (response.status >= 400 && response.status < 500 && response.status !== 429) {
      break;
    }

    // Wait before retry
    await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 500));
  }

  throw lastError || new Error('Max retries exceeded');
}

export async function fetchUserFills(
  address: string,
  startTime?: number,
  endTime?: number
): Promise<Fill[]> {
  const body: Record<string, unknown> = {
    type: 'userFillsByTime',
    user: address,
  };

  if (startTime !== undefined) {
    body.startTime = startTime;
  }
  if (endTime !== undefined) {
    body.endTime = endTime;
  }

  const response = await rateLimitedFetch(address, body);
  const data = await response.json();
  return data as Fill[];
}

export async function fetchRecentUserFills(address: string): Promise<Fill[]> {
  const body = {
    type: 'userFills',
    user: address,
  };

  const response = await rateLimitedFetch(address, body);
  const data = await response.json();
  return data as Fill[];
}

let wsFillCounter = 0;

export function normalizeFill(fill: Fill, index?: number): NormalizedTrade {
  const price = parseFloat(fill.px);
  const quantity = parseFloat(fill.sz);
  const fee = parseFloat(fill.fee);

  // Hyperliquid uses: B = Bid = Buy, A = Ask = Sell, S = Sell
  // WebSocket userFills uses A/B, REST userFills uses B/S
  const side = fill.side === 'B' ? 'buy' : 'sell';

  // Ensure unique ID: use hash + timestamp + index as fallback
  // Some fills may have empty or duplicate hashes
  // Use provided index, or increment counter for WebSocket fills
  const fallbackIndex = index ?? wsFillCounter++;
  const uniqueId = fill.hash && fill.hash !== '0x0000000000000000000000000000000000000000000000000000000000000000'
    ? fill.hash
    : `${fill.time}-${fill.coin}-${fill.side}-${fallbackIndex}`;

  return {
    id: uniqueId,
    symbol: fill.coin,
    side,
    price,
    quantity,
    notional: price * quantity,
    timestamp: fill.time,
    hash: fill.hash,
    fee,
  };
}

export function normalizeFills(fills: Fill[]): NormalizedTrade[] {
  return fills.map((fill, index) => normalizeFill(fill, index)).sort((a, b) => b.timestamp - a.timestamp);
}

export function deduplicateTrades(
  existing: NormalizedTrade[],
  incoming: NormalizedTrade[]
): NormalizedTrade[] {
  const existingIds = new Set(existing.map(t => t.id));
  const uniqueIncoming = incoming.filter(t => !existingIds.has(t.id));
  return [...uniqueIncoming, ...existing].sort((a, b) => b.timestamp - a.timestamp);
}