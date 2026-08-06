/**
 * Cambrian Network API Integration — v2 (verified working format)
 * 
 * Base: https://api.cambrian.org  (auth: x-api-key)
 * Params: chain_id (8453=Base default) + token_address (0x...)
 * Response: ClickHouse-style {columns:[...], data:[[...]]}
 * 
 * 38 endpoints: DEX pools, lending, prices, TVL
 */

import axios from 'axios';

const BASE = process.env.CAMBRIAN_BASE_URL || 'https://api.cambrian.org';
const API_KEY = process.env.CAMBRIAN_API_KEY || '';
const DEFAULT_CHAIN = 8453; // Base

const api = axios.create({
  headers: API_KEY ? { 'x-api-key': API_KEY } : {},
  timeout: 15000,
});

// ── Known token addresses (Base chain) ──
const TOKEN_ADDRESSES = {
  BTC:  '0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf',  // cbBTC
  ETH:  '0x4200000000000000000000000000000000000006',  // WETH
  SOL:  '0xd1917629b3e6A72E6772Aab5dBe58Eb6FA6d642C',  // Wrapped SOL (Base)
  USDC: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
  AERO: '0x940181a94A35A4569E4529A3CDfB74e38FdF31a5',
  MORPHO: '0xbbBBBbbBBbBBBcCCcCCcCCcCCcCCcCCcCCcCCcC',
};

/**
 * Fetch current token price from Cambrian
 * GET /evm/price-current?chain_id=8453&token_address=0x...
 */
export async function fetchPriceCurrent(tokenKey) {
  const addr = TOKEN_ADDRESSES[tokenKey.toUpperCase()];
  if (!addr) return { symbol: tokenKey, price: 0, change24h: 0, source: 'no-address' };
  
  try {
    const { data } = await api.get(`${BASE}/evm/price-current`, {
      params: { chain_id: DEFAULT_CHAIN, token_address: addr }
    });
    return parseClickhouse(data, tokenKey);
  } catch (err) {
    return { symbol: tokenKey, price: 0, change24h: 0, source: 'error' };
  }
}

/**
 * Fetch hourly price history
 * GET /evm/price-hour?chain_id=8453&token_address=0x...&limit=24
 */
export async function fetchPriceHour(tokenKey, hours = 24) {
  const addr = TOKEN_ADDRESSES[tokenKey.toUpperCase()];
  if (!addr) return [];
  
  try {
    const { data } = await api.get(`${BASE}/evm/price-hour`, {
      params: { chain_id: DEFAULT_CHAIN, token_address: addr, limit: hours }
    });
    return parseClickhouse(data, tokenKey);
  } catch {
    return [];
  }
}

/**
 * Fetch Uniswap V3 pools for a token
 * GET /evm/uniswap/v3/pools?chain_id=8453&token_address=0x...
 */
export async function fetchPools(tokenKey, dex = 'uniswap') {
  const addr = TOKEN_ADDRESSES[tokenKey.toUpperCase()];
  if (!addr) return { pools: [], totalLiquidity: 0, totalVolume: 0, poolCount: 0 };
  
  const dexPaths = { uniswap: 'uniswap', pancake: 'pancake', sushi: 'sushi' };
  const path = dexPaths[dex] || 'uniswap';
  
  try {
    const { data } = await api.get(`${BASE}/evm/${path}/v3/pools`, {
      params: { chain_id: DEFAULT_CHAIN, token_address: addr, limit: 10 }
    });
    const pools = parseClickhouseRows(data);
    const totalLiquidity = pools.reduce((s, p) => s + (p.liquidity || p.tvlUsd || 0), 0);
    return { pools, totalLiquidity, poolCount: pools.length };
  } catch {
    return { pools: [], totalLiquidity: 0, totalVolume: 0, poolCount: 0 };
  }
}

/**
 * Fetch lending overview (yields across protocols)
 * GET /evm/lending/overview
 */
export async function fetchLendingOverview() {
  try {
    const { data } = await api.get(`${BASE}/evm/lending/overview`, {
      params: { chain_id: DEFAULT_CHAIN, limit: 20 }
    });
    return parseClickhouseRows(data);
  } catch {
    return [];
  }
}

/**
 * Fetch supported chains
 * GET /evm/chains
 */
export async function fetchChains() {
  try {
    const { data } = await api.get(`${BASE}/evm/chains`);
    return parseClickhouseRows(data);
  } catch {
    return [];
  }
}

/**
 * Full metrics bundle for the analyzer
 * Uses Cambrian when address known, CoinGecko fallback otherwise
 */
export async function fetchAssetMetrics(symbol) {
  const up = symbol.toUpperCase();
  
  // If we have a Cambrian address, use Cambrian data
  if (TOKEN_ADDRESSES[up]) {
    const [price, pools] = await Promise.all([
      fetchPriceCurrent(up),
      fetchPools(up),
    ]);
    
    // If Cambrian returned 0, fall back to CoinGecko for price
    if (price.price > 0) {
      return {
        symbol: up,
        price: price.price || 0,
        change24h: price.change24h || 0,
        volume24h: pools.totalVolume || 0,
        liquidity: pools.totalLiquidity || 0,
        poolCount: pools.poolCount || 0,
        marketCap: 0,
        ath: 0,
        athChange: 0,
        lastUpdated: new Date().toISOString(),
      };
    }
  }
  
  // CoinGecko fallback (covers SOL/BNB/AVAX/LINK etc.)
  return fetchFallbackMetrics(up);
}

// ═══════════════════════════════════════════════════════════════
// CLICKHOUSE-STYLE RESPONSE PARSERS
// Response shape: { columns: [{name,type}], data: [[val,val]], rows: N }
// ═══════════════════════════════════════════════════════════════

function parseClickhouse(data, fallbackSymbol) {
  if (!data) return { symbol: fallbackSymbol, price: 0, change24h: 0, raw: data };
  
  // API wraps in array: [{columns:[{name}], data:[[vals]], rows:N}]
  if (Array.isArray(data) && data.length && data[0]?.columns) {
    return parseClickhouse(data[0], fallbackSymbol);
  }
  
  // Standard: {columns:[{name}], data:[[vals]], rows:N}
  if (data.columns && Array.isArray(data.data)) {
    const row = data.data[0] || [];
    const obj = {};
    data.columns.forEach((col, i) => { obj[col.name] = row[i]; });
    return {
      symbol: obj.symbol || fallbackSymbol,
      price: parseFloat(obj.priceUsd ?? obj.price ?? 0),
      change24h: parseFloat(obj.change_24h ?? obj.price_change_24h ?? 0),
      source: 'cambrian',
      raw: obj,
    };
  }
  
  // Nested wrapper: {data:[[{columns:...,data:...}]]}
  if (Array.isArray(data.data) && data.data[0] && Array.isArray(data.data[0])) {
    return parseClickhouse(data.data[0][0], fallbackSymbol);
  }
  
  // Plain object
  if (typeof data === 'object' && !Array.isArray(data)) {
    return { symbol: fallbackSymbol, price: parseFloat(data.priceUsd ?? 0), change24h: parseFloat(data.change_24h ?? 0), source: 'cambrian', raw: data };
  }
  
  return { symbol: fallbackSymbol, price: 0, change24h: 0, raw: data };
}

function parseClickhouseRows(data) {
  if (!data) return [];
  
  // API wraps in array: [{columns:[{name}], data:[[vals]], rows:N}]
  if (Array.isArray(data) && data.length && data[0]?.columns) {
    return parseClickhouseRows(data[0]);
  }
  
  // Standard: {columns:[{name}], data:[[vals]]}
  if (data.columns && Array.isArray(data.data)) {
    return data.data.map(row => {
      const obj = {};
      data.columns.forEach((col, i) => { obj[col.name] = row[i]; });
      return obj;
    });
  }
  
  // Nested: data:[[{columns,data}]] — unwrap one level
  if (Array.isArray(data.data) && data.data[0] && Array.isArray(data.data[0]) && data.data[0][0]?.columns) {
    return parseClickhouseRows(data.data[0][0]);
  }
  
  // Already array of objects
  if (Array.isArray(data)) return data;
  
  return [];
}

// ═══════════════════════════════════════════════════════════════
// STUBS — not in current API set, kept for analyzer compatibility
// ═══════════════════════════════════════════════════════════════

export async function fetchSentiment() {
  return { score: 50, tweets24h: 0, sentimentChange: 0, topTopics: [], newsCount: 0, bullishRatio: 0.5 };
}

export async function fetchRiskScore() {
  return { volatility30d: 0.05, var95: 0, liquidationRisk: 3, leverageRatio: 0, drawdown30d: 0, sharpeRatio: 0, riskLevel: 3 };
}

// CoinGecko fallback for assets without Cambrian address
const CG_IDS = {
  BTC: 'bitcoin', ETH: 'ethereum', SOL: 'solana', BNB: 'binancecoin',
  AVAX: 'avalanche-2', LINK: 'chainlink', ARB: 'arbitrum', OP: 'optimism',
};

export async function fetchFallbackMetrics(symbol) {
  try {
    const cgId = CG_IDS[symbol.toUpperCase()] || symbol.toLowerCase();
    const { data } = await axios.get(`https://api.coingecko.com/api/v3/coins/${cgId}`, {
      params: { localization: false, tickers: false, community_data: false, developer_data: false },
      timeout: 10000,
    });
    const m = data.market_data || {};
    return {
      symbol: symbol.toUpperCase(),
      price: m.current_price?.usd || 0,
      change24h: m.price_change_percentage_24h || 0,
      volume24h: m.total_volume?.usd || 0,
      marketCap: m.market_cap?.usd || 0,
      liquidity: 0,
      ath: m.ath?.usd || 0,
      athChange: m.ath_change_percentage?.usd || 0,
      lastUpdated: m.last_updated || new Date().toISOString(),
    };
  } catch {
    return { symbol: symbol.toUpperCase(), price: 0, change24h: 0, volume24h: 0, marketCap: 0, liquidity: 0, ath: 0, athChange: 0, lastUpdated: null };
  }
}
