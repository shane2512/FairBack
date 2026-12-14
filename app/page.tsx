'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { Transaction } from '@solana/web3.js';
import { Buffer } from 'buffer';
import bs58 from 'bs58';

type Quote = {
  payment: { lamports: string; payer: string; blockTime: number };
  priceError?: string;
  then?: { solUsd: number; solTime: number; usdcInr: number; inrTime: number; liquidityUsd: number };
  now?: { solUsd: number; usdcInr: number; inrTime: number; retrievedAt: number };
  amounts?: { thenInrPaise: string; nowInrPaise: string; usdcBaseUnits: string };
  expiresAt?: number;
};
function units(value: string, decimals: number) {
  const n = BigInt(value), scale = 10n ** BigInt(decimals);
  return `${n / scale}.${(n % scale).toString().padStart(decimals, '0')}`;
}
const time = (seconds: number) => new Date(seconds * 1000).toUTCString();

export default function Home() {
  const { publicKey, signTransaction } = useWallet();
  const [signature, setSignature] = useState('');
  const [seller, setSeller] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [clock, setClock] = useState(() => Date.now());
  const [mode, setMode] = useState<'token' | 'usdc'>('token');
  const [prepared, setPrepared] = useState<{ transaction: string; token: string; expiresAt: number; amount: string; mode: 'token' | 'usdc'; fee: number; rent: number; payer: string } | null>(null);
  const [personal, setPersonal] = useState(false);
  const [notRefunded, setNotRefunded] = useState(false);
  const [refundSignature, setRefundSignature] = useState('');
  const [finalized, setFinalized] = useState(false);
  useEffect(() => { setSeller(publicKey?.toBase58() || ''); setQuote(null); setPrepared(null); }, [publicKey]);
  useEffect(() => { const id = setInterval(() => setClock(Date.now()), 1000); return () => clearInterval(id); }, []);
  async function check(event: FormEvent) {
    event.preventDefault(); setBusy(true); setQuote(null); setMessage('Reading the payment and prices…');
    try {
      const response = await fetch('/api/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ signature, seller }) });
      const data = await response.json();
      if (response.ok) { setQuote(data); setClock(Date.now()); setMessage('Payment verified on Solana devnet.'); }
      else setMessage(data.error);
    } catch { setMessage('Could not check the payment. Please retry.'); }
    finally { setBusy(false); }
  }
  async function prepare() {
    setBusy(true); setPrepared(null); setMessage('Checking history, balances and a fresh price…');
    try {
      const response = await fetch('/api/refund/prepare', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ signature, seller, mode }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setPrepared(data); setClock(Date.now()); setMessage('Review the fresh refund amount before signing.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not prepare refund.'); }
    finally { setBusy(false); }
  }
  async function signRefund() {
    if (!prepared || !signTransaction || !publicKey || publicKey.toBase58() !== seller || !personal || !notRefunded || prepared.expiresAt * 1000 <= Date.now()) return;
    setBusy(true); setMessage('Checking refund history…');
    try {
      const check = await fetch('/api/refund/check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ signature, seller }) });
      if (!check.ok) { const result = await check.json(); throw new Error(result.error || 'Could not check refund history.'); }
      if (prepared.expiresAt * 1000 <= Date.now()) throw new Error('Prepared refund expired. Prepare again.');
      setMessage('Waiting for wallet signature…');
      const tx = await signTransaction(Transaction.from(Buffer.from(prepared.transaction, 'base64')));
      if (!tx.signature) throw new Error('Wallet did not sign the transaction.');
      const candidate = bs58.encode(tx.signature);
      setRefundSignature(candidate);
      setMessage('Submitting signed refund…');
      const response = await fetch('/api/refund/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ signature, seller, transaction: Buffer.from(tx.serialize()).toString('base64'), originalTransaction: prepared.transaction, token: prepared.token, expiresAt: prepared.expiresAt }) });
      const result = await response.json();
      if (!response.ok) {
        if (result.submissionAttempted === false) setRefundSignature('');
        throw new Error(result.error);
      }
      if (result.signature !== candidate) throw new Error('Unexpected transaction signature. Check the transaction before retrying.');
      setRefundSignature(result.signature); setPrepared(null); setMessage('Refund submitted. Waiting for finalization…');
      for (let i = 0; i < 30; i++) {
        const status = await (await fetch(`/api/refund/status?signature=${encodeURIComponent(result.signature)}`)).json();
        if (status.error) throw new Error('Refund failed or status could not be checked. Check the transaction before retrying.');
        if (status.status === 'finalized') { setFinalized(true); setMessage('Refund finalized.'); return; }
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
      setMessage('Refund submitted; finalization is taking longer. Check the transaction before retrying.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Refund could not be sent. Check the transaction before retrying.'); }
    finally { setBusy(false); }
  }
  return <main className="mx-auto max-w-xl px-5 py-10 text-slate-900 sm:px-8 sm:py-16">
    <div className="flex items-center justify-between border-b border-slate-200 pb-5"><span className="text-xl font-semibold tracking-tight text-teal-900">FairBack</span><span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">Solana devnet</span></div>
    <h1 className="mt-10 max-w-md text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">Paid in crypto, returned fairly.</h1>
    <p className="mt-4 max-w-md text-lg leading-relaxed text-slate-600">Price moved since the sale? See both refund options before you send.</p>
    <p className="mt-6 rounded-lg bg-amber-50 p-4 text-sm leading-relaxed text-amber-900">Devnet payment, priced at mainnet market rates. No real funds.</p>
    <div className="mt-6"><WalletMultiButton /></div>
    <a className="mt-3 inline-block text-sm font-medium text-teal-800 underline underline-offset-4" href="/r/3bE4x6M1BHeN4f4awBEPp8BVL7AqrDvcAUZ4o7ptYmeGZXrKLpR8YUnjf9M2e3nnSv1Di2b12dXp4WVv2aUKgynX">See an example receipt</a>
    <form onSubmit={check} className="mt-8 space-y-5">
      <label className="block font-medium">Connected seller wallet<input required readOnly value={seller} className="mt-2 block w-full rounded border border-slate-400 p-3 font-mono text-sm" /></label>
      <label className="block font-medium">Payment signature<input required value={signature} onChange={e => { setSignature(e.target.value); setQuote(null); }} className="mt-2 block w-full rounded border border-slate-400 p-3 font-mono text-sm" /></label>
      <button disabled={busy} className="rounded bg-teal-800 px-5 py-3 font-semibold text-white disabled:opacity-50">{busy ? 'Checking…' : quote ? 'Refresh price' : 'Check payment'}</button>
    </form>
    <p role="status" className="mt-6 break-words text-sm">{message}</p>
    {message.startsWith('Already refunded: ') && <a className="mt-2 inline-block text-sm font-medium text-teal-800 underline" href={`/r/${encodeURIComponent(message.slice('Already refunded: '.length))}`}>View existing receipt</a>}
    {quote && <section className="mt-6 space-y-3 rounded-lg border border-slate-200 p-5" aria-label="Payment and refund quote">
      <p className="text-sm font-medium text-teal-700">Verified on Solana</p><h2 className="text-xl font-semibold">Payment found</h2>
      <p>{units(quote.payment.lamports, 9)} SOL from <span className="break-all">{quote.payment.payer}</span></p>
      <p className="text-sm text-slate-600">Paid {time(quote.payment.blockTime)}</p>
      {quote.amounts && quote.then && quote.now ? <>
        <div className="grid grid-cols-2 gap-3 border-y border-slate-200 py-4"><div><p className="text-sm text-slate-600">Worth then</p><p className="text-2xl font-semibold">₹{units(quote.amounts.thenInrPaise, 2)}</p></div><div><p className="text-sm text-slate-600">Worth now</p><p className="text-2xl font-semibold">₹{units(quote.amounts.nowInrPaise, 2)}</p></div></div>
        <p className="text-sm text-slate-600">SOL candle: {time(quote.then.solTime)}. Historical USDC/INR: {time(quote.then.inrTime)}. Current prices retrieved: {time(quote.now.retrievedAt)}; USDC updated: {time(quote.now.inrTime)}.</p>
        <p className="text-sm text-slate-600">Pool liquidity: ${quote.then.liquidityUsd.toLocaleString('en-US')}. Historical USDC/INR approximates USD/INR.</p>
        {quote.then.liquidityUsd < 100000 && <p className="text-sm text-amber-800">Low liquidity warning: this pool holds less than $100,000. Its price may be unreliable.</p>}
        <p className="text-sm font-medium">{quote.expiresAt && clock < quote.expiresAt * 1000 ? `Quote expires in ${Math.ceil((quote.expiresAt * 1000 - clock) / 1000)} seconds.` : 'Quote expired. Refresh price.'}</p>
      </> : <><p>Price unavailable: {quote.priceError}</p><p>Same tokens back: {units(quote.payment.lamports, 9)} SOL. Same money back is unavailable.</p></>}
      <p className="text-sm text-slate-600">Price data by CoinGecko.</p>
      {!refundSignature && <div className="space-y-3 border-t border-slate-200 pt-4">
        <h3 className="font-semibold">Choose a refund</h3>
        <label className={`flex cursor-pointer gap-3 rounded-lg border p-4 ${mode === 'token' ? 'border-teal-700 bg-teal-50' : 'border-slate-300'}`}><input type="radio" name="mode" checked={mode === 'token'} onChange={() => { setMode('token'); setPrepared(null); }} /><span><strong className="block">Same tokens back</strong><span className="text-sm text-slate-600">Return the {units(quote.payment.lamports, 9)} SOL the customer paid{quote.amounts ? `, worth ₹${units(quote.amounts.nowInrPaise, 2)} today` : ''}.</span></span></label>
        <label className={`flex gap-3 rounded-lg border p-4 ${mode === 'usdc' ? 'border-teal-700 bg-teal-50' : 'border-slate-300'} ${!quote.amounts ? 'opacity-50' : 'cursor-pointer'}`}><input type="radio" name="mode" checked={mode === 'usdc'} disabled={!quote.amounts} onChange={() => { setMode('usdc'); setPrepared(null); }} /><span><strong className="block">Same money back</strong><span className="text-sm text-slate-600">{quote.amounts ? `Return the original ₹${units(quote.amounts.thenInrPaise, 2)} value as ${units(quote.amounts.usdcBaseUnits, 6)} USDC.` : 'Unavailable without price data.'}</span></span></label>
        <button type="button" disabled={busy || !publicKey || !signTransaction} onClick={prepare} className="rounded bg-teal-800 px-5 py-3 font-semibold text-white disabled:opacity-50">Check balances and prepare refund</button>
        {prepared && <div className="space-y-3 rounded bg-slate-50 p-4">
          <p>Send <strong>{units(prepared.amount, prepared.mode === 'token' ? 9 : 6)} {prepared.mode === 'token' ? 'SOL' : 'USDC'}</strong> to <span className="break-all">{prepared.payer}</span>.</p>
          <p>Network fee: {units(String(prepared.fee), 9)} SOL. Account rent if needed: {units(String(prepared.rent), 9)} SOL.</p>
          <p className="text-sm">Your wallet may add up to 0.0001 SOL in priority fees. Check the fee shown in your wallet.</p>
          <p>{clock < prepared.expiresAt * 1000 ? `Prepared refund expires in ${Math.ceil((prepared.expiresAt * 1000 - clock) / 1000)} seconds.` : 'Prepared refund expired. Prepare again.'}</p>
          <p>Refunds made outside FairBack cannot be detected. Funds sent to an exchange may be lost.</p>
          <label className="block"><input type="checkbox" checked={personal} onChange={e => setPersonal(e.target.checked)} /> The customer paid from their own wallet, not an exchange.</label>
          <label className="block"><input type="checkbox" checked={notRefunded} onChange={e => setNotRefunded(e.target.checked)} /> I have not already refunded this another way.</label>
          <button type="button" disabled={busy || !personal || !notRefunded || clock >= prepared.expiresAt * 1000} onClick={signRefund} className="rounded bg-teal-800 px-5 py-3 font-semibold text-white disabled:opacity-50">Sign refund</button>
        </div>}
      </div>}
      {refundSignature && <p><a className="text-teal-700 underline" href={finalized ? `/r/${refundSignature}` : `https://explorer.solana.com/tx/${refundSignature}?cluster=devnet`}>{finalized ? 'View receipt' : 'Check transaction on Solana Explorer (it may not have been submitted)'}</a></p>}
    </section>}
  </main>;
}
