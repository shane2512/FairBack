const { Connection } = require('@solana/web3.js');

async function main() {
  const [signature, seller] = process.argv.slice(2);
  const { COINGECKO_API_KEY } = process.env;
  if (!signature || !seller || !COINGECKO_API_KEY) {
    throw new Error('Provide a payment signature, seller address, and COINGECKO_API_KEY in .env');
  }
  const connection = new Connection(process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com', 'finalized');
  if (await connection.getGenesisHash() !== 'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG') throw new Error('RPC must be Solana devnet');
  const tx = await connection.getParsedTransaction(signature, { commitment: 'finalized', maxSupportedTransactionVersion: 0 });
  if (!tx || !tx.meta || tx.meta.err || !tx.blockTime) throw new Error('Transaction not found, failed, or missing block time');
  const instructions = [...tx.transaction.message.instructions, ...(tx.meta.innerInstructions ?? []).flatMap(x => x.instructions)];
  const transfers = instructions.filter(i => i.program === 'system' && i.parsed?.type === 'transfer');
  if (transfers.length !== 1) throw new Error('Proof requires exactly one SOL transfer');
  const info = transfers[0].parsed.info;
  if (info.destination !== seller || !info.source || !Number.isSafeInteger(info.lamports) || info.lamports <= 0) throw new Error('Could not verify SOL transfer');
  const amount = BigInt(info.lamports);
  const mint = 'So11111111111111111111111111111111111111112';
  const cg = async path => {
    const response = await fetch(`https://pro-api.coingecko.com/api/v3${path}`, { headers: { 'x-cg-pro-api-key': COINGECKO_API_KEY } });
    if (!response.ok) throw new Error(`CoinGecko request failed: ${response.status} ${response.statusText}`);
    return response.json();
  };
  const pools = (await cg(`/onchain/networks/solana/tokens/${mint}/pools`)).data;
  if (!Array.isArray(pools)) throw new Error('Unexpected pools response');
  const eligible = pools.filter(p => p.attributes?.pool_created_at && Date.parse(p.attributes.pool_created_at) <= tx.blockTime * 1000)
    .sort((a, b) => Number(b.attributes.reserve_in_usd || 0) - Number(a.attributes.reserve_in_usd || 0));
  let candle;
  for (const pool of eligible) {
    const params = new URLSearchParams({ before_timestamp: String(tx.blockTime + 1801), currency: 'usd', token: mint, limit: '100' });
    const rows = (await cg(`/onchain/networks/solana/pools/${pool.attributes.address}/ohlcv/minute?${params}`)).data?.attributes?.ohlcv_list;
    if (!Array.isArray(rows)) throw new Error('Unexpected OHLCV response');
    candle = rows.filter(row => Math.abs(row[0] - tx.blockTime) <= 1800 && Number.isFinite(row[4]) && row[4] > 0)
      .sort((a, b) => Math.abs(a[0] - tx.blockTime) - Math.abs(b[0] - tx.blockTime))[0];
    if (candle) break;
  }
  if (!candle) throw new Error('No historical price within 30 minutes in the returned eligible pools');
  console.log(`Devnet payment, priced at mainnet market rates. No real funds.\nSignature: ${signature}\nAmount: ${amount} lamports\nSender: ${info.source}\nSeller: ${seller}\nBlock time: ${new Date(tx.blockTime * 1000).toISOString()}\nHistorical SOL USD price: ${candle[4]}\nCandle time: ${new Date(candle[0] * 1000).toISOString()}`);
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
