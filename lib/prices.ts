const MINT = 'So11111111111111111111111111111111111111112';
const cache = new Map<number, { solUsd: number; solTime: number; usdcInr: number; inrTime: number; liquidityUsd: number }>();

async function coinGecko(path: string) {
  if (!process.env.COINGECKO_API_KEY) throw new Error('CoinGecko API key is missing.');
  const response = await fetch(`https://pro-api.coingecko.com/api/v3${path}`, { headers: { 'x-cg-pro-api-key': process.env.COINGECKO_API_KEY }, cache: 'no-store' });
  if (!response.ok) throw new Error(`CoinGecko request failed (${response.status}).`);
  return response.json();
}

function positive(value: unknown): number {
  const n = typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN;
  if (!Number.isFinite(n) || n <= 0) throw new Error('CoinGecko price is unavailable.');
  return n;
}

export async function historicalPrices(time: number) {
  const cached = cache.get(time);
  if (cached) return cached;
  const pools = (await coinGecko(`/onchain/networks/solana/tokens/${MINT}/pools`)).data;
  if (!Array.isArray(pools)) throw new Error('Unexpected CoinGecko pools response.');
  const eligible = pools.filter(p => p.attributes?.pool_created_at && Date.parse(p.attributes.pool_created_at) <= time * 1000)
    .sort((a, b) => Number(b.attributes.reserve_in_usd || 0) - Number(a.attributes.reserve_in_usd || 0));
  let candle: number[] | undefined;
  let liquidityUsd = 0;
  for (const pool of eligible) {
    const params = new URLSearchParams({ before_timestamp: String(time + 1801), currency: 'usd', token: MINT, limit: '100' });
    const rows = (await coinGecko(`/onchain/networks/solana/pools/${pool.attributes.address}/ohlcv/minute?${params}`)).data?.attributes?.ohlcv_list;
    if (!Array.isArray(rows)) throw new Error('Unexpected CoinGecko candle response.');
    candle = rows.filter((row: number[]) => Array.isArray(row) && Number.isFinite(row[0]) && Math.abs(row[0] - time) <= 1800 && Number.isFinite(row[4]) && row[4] > 0)
      .sort((a: number[], b: number[]) => Math.abs(a[0] - time) - Math.abs(b[0] - time))[0];
    if (candle) { liquidityUsd = Number(pool.attributes.reserve_in_usd || 0); break; }
  }
  if (!candle) throw new Error('No SOL candle within 30 minutes of the payment.');
  const params = new URLSearchParams({ vs_currency: 'inr', from: String(time - 1800), to: String(Math.min(time + 1800, Math.floor(Date.now() / 1000))) });
  const rates = (await coinGecko(`/coins/usd-coin/market_chart/range?${params}`)).prices;
  if (!Array.isArray(rates)) throw new Error('Unexpected CoinGecko historical USDC response.');
  const rate = rates.filter((row: number[]) => Array.isArray(row) && Number.isFinite(row[0]) && Math.abs(row[0] / 1000 - time) <= 1800 && Number.isFinite(row[1]) && row[1] > 0)
    .sort((a: number[], b: number[]) => Math.abs(a[0] / 1000 - time) - Math.abs(b[0] / 1000 - time))[0];
  if (!rate) throw new Error('No historical USDC INR price near the payment.');
  const result = { solUsd: positive(candle[4]), solTime: candle[0], usdcInr: positive(rate[1]), inrTime: rate[0] / 1000, liquidityUsd };
  cache.set(time, result);
  return result;
}

export async function currentPrices() {
  const [sol, usdc] = await Promise.all([
    coinGecko(`/onchain/simple/networks/solana/token_price/${MINT}`),
    coinGecko('/simple/price?ids=usd-coin&vs_currencies=inr&include_last_updated_at=true'),
  ]);
  const solUsd = positive(sol.data?.attributes?.token_prices?.[MINT]);
  const usdcInr = positive(usdc['usd-coin']?.inr);
  const inrTime = positive(usdc['usd-coin']?.last_updated_at);
  return { solUsd, usdcInr, inrTime, retrievedAt: Math.floor(Date.now() / 1000) };
}
