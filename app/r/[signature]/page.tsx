import { readReceipt } from '../../../lib/receipt';
import { historicalPrices } from '../../../lib/prices';
import { priceUnits, quoteAmounts } from '../../../lib/money';
import CopyLink from './copy';

const units = (value: string, decimals: number) => { const n = BigInt(value), scale = 10n ** BigInt(decimals); return `${n / scale}.${(n % scale).toString().padStart(decimals, '0')}`; };
export default async function Receipt({ params }: { params: Promise<{ signature: string }> }) {
  let receipt;
  try { receipt = await readReceipt((await params).signature); } catch { return <main className="mx-auto max-w-xl p-8"><p>Devnet payment, priced at mainnet market rates. No real funds.</p><h1 className="mt-6 text-2xl font-semibold">This is not a finalized FairBack refund.</h1></main>; }
  let originalValue: string | undefined, refundValue: string | undefined;
  try {
    const [then, atRefund] = await Promise.all([historicalPrices(receipt.payment.blockTime), historicalPrices(receipt.refundTime)]);
    const values = quoteAmounts(receipt.payment.lamports, then.solUsd, then.usdcInr, atRefund.solUsd, atRefund.usdcInr);
    originalValue = values.thenInrPaise;
    refundValue = receipt.mode === 'token' ? values.nowInrPaise : ((BigInt(receipt.amount) * priceUnits(atRefund.usdcInr) * 100n + 500000000000000000n) / 1000000000000000000n).toString();
  } catch { /* Price data can be unavailable without invalidating the on-chain receipt. */ }
  return <main className="mx-auto max-w-xl space-y-4 p-8 text-slate-900">
    <p className="rounded bg-amber-50 p-4 text-sm">Devnet payment, priced at mainnet market rates. No real funds.</p>
    <h1 className="text-3xl font-semibold">Refunded</h1><p>{receipt.mode === 'usdc' ? 'Same money back' : 'Same tokens back'}</p>
    <p>Original payment: {units(receipt.payment.lamports, 9)} SOL {originalValue ? `· ₹${units(originalValue, 2)}` : '· value unavailable'}</p>
    <p>Paid: {new Date(receipt.payment.blockTime * 1000).toUTCString()}</p>
    <p>Refund: {units(receipt.amount, receipt.mode === 'usdc' ? 6 : 9)} {receipt.mode === 'usdc' ? 'USDC' : 'SOL'} {refundValue ? `· ₹${units(refundValue, 2)}` : '· value unavailable'}</p>
    <p>Refunded: {new Date(receipt.refundTime * 1000).toUTCString()}</p>
    <p className="break-all">From: {receipt.seller}<br />To: {receipt.payer}</p>
    <p><a className="text-teal-700 underline" href={`https://explorer.solana.com/tx/${receipt.original}?cluster=devnet`}>Original payment on Solana Explorer</a></p>
    <p><a className="text-teal-700 underline" href={`https://explorer.solana.com/tx/${receipt.signature}?cluster=devnet`}>Refund on Solana Explorer</a></p>
    <CopyLink />
    <p className="text-sm">Price data by CoinGecko. Historical USDC/INR approximates USD/INR.</p>
    <p className="text-sm">Shows what happened on-chain. It does not decide what is legally owed.</p>
  </main>;
}
