'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { Brand, Address, Connect, Modal, Notice } from '../shared';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { Transaction } from '@solana/web3.js';
import { Buffer } from 'buffer';
import bs58 from 'bs58';
import QRCode from 'qrcode';

type Quote = {
  payment: { lamports: string; payer: string; blockTime: number };
  priceError?: string;
  then?: {
    solUsd: number;
    solTime: number;
    usdcInr: number;
    inrTime: number;
    liquidityUsd: number;
  };
  now?: {
    solUsd: number;
    usdcInr: number;
    inrTime: number;
    retrievedAt: number;
  };
  amounts?: {
    thenInrPaise: string;
    nowInrPaise: string;
    usdcBaseUnits: string;
  };
  expiresAt?: number;
};
function units(value: string, decimals: number) {
  const n = BigInt(value),
    scale = 10n ** BigInt(decimals);
  return `${n / scale}.${(n % scale).toString().padStart(decimals, '0')}`;
}
const time = (seconds: number) => new Date(seconds * 1000).toUTCString();

export default function Refund() {
  const { publicKey } = useWallet();
  return <Flow key={publicKey?.toBase58()} />;
}
function Flow() {
  const { publicKey, signTransaction } = useWallet();
  const [choosing, showChoices] = useState(false);
  const [signature, setSignature] = useState('');
  const [seller, setSeller] = useState('');
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [qr, setQr] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [clock, setClock] = useState(() => Date.now());
  const [mode, setMode] = useState<'token' | 'usdc'>('token');
  const [prepared, setPrepared] = useState<{
    transaction: string;
    token: string;
    expiresAt: number;
    amount: string;
    mode: 'token' | 'usdc';
    fee: number;
    rent: number;
    payer: string;
  } | null>(null);
  const [personal, setPersonal] = useState(false);
  const [notRefunded, setNotRefunded] = useState(false);
  const [refundSignature, setRefundSignature] = useState('');
  const [finalized, setFinalized] = useState(false);
  useEffect(() => {
    setSeller(publicKey?.toBase58() || '');
    setQuote(null);
    setPrepared(null);
  }, [publicKey]);
  useEffect(() => {
    if (!seller || !receiveOpen) return;
    let active = true;
    QRCode.toDataURL(seller, { width: 240, margin: 4 }).then(
      (url) => { if (active) setQr(url); },
      () => { if (active) setQr(''); },
    );
    return () => { active = false; };
  }, [seller, receiveOpen]);
  useEffect(() => {
    const id = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  async function check(event: FormEvent) {
    event.preventDefault();
    setPrepared(null);
    setPersonal(false);
    setNotRefunded(false);
    if (!quote) setMode('token');
    setBusy(true);
    setQuote(null);
    setMessage('Reading the payment and prices…');
    try {
      const response = await fetch('/api/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ signature, seller }),
      });
      const data = await response.json();
      if (response.ok) {
        if (!data.amounts) setMode('token');
        setQuote(data);
        setClock(Date.now());
        setMessage('');
      } else {
        showChoices(false);
        setMessage(data.error);
      }
    } catch {
      showChoices(false);
      setMessage('Could not check the payment. Please retry.');
    } finally {
      setBusy(false);
    }
  }
  async function prepare() {
    setBusy(true);
    setPersonal(false);
    setNotRefunded(false);
    setPrepared(null);
    setMessage('Checking history, balances and a fresh price…');
    try {
      const response = await fetch('/api/refund/prepare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ signature, seller, mode }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setPrepared(data);
      setClock(Date.now());
      setMessage('Review the fresh refund amount before signing.');
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Could not prepare refund.',
      );
    } finally {
      setBusy(false);
    }
  }
  async function signRefund() {
    if (
      !prepared ||
      !signTransaction ||
      !publicKey ||
      publicKey.toBase58() !== seller ||
      !personal ||
      !notRefunded ||
      prepared.expiresAt * 1000 <= Date.now()
    )
      return;
    setBusy(true);
    setMessage('Checking refund history…');
    try {
      const check = await fetch('/api/refund/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ signature, seller }),
      });
      if (!check.ok) {
        const result = await check.json();
        setPrepared(null);
        throw new Error(result.error || 'Could not check refund history.');
      }
      if (prepared.expiresAt * 1000 <= Date.now())
        throw new Error('Prepared refund expired. Prepare again.');
      setMessage('Waiting for wallet signature…');
      const tx = await signTransaction(
        Transaction.from(Buffer.from(prepared.transaction, 'base64')),
      );
      if (!tx.signature)
        throw new Error('Wallet did not sign the transaction.');
      const candidate = bs58.encode(tx.signature);
      setRefundSignature(candidate);
      setMessage('Submitting signed refund…');
      const response = await fetch('/api/refund/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          signature,
          seller,
          transaction: Buffer.from(tx.serialize()).toString('base64'),
          originalTransaction: prepared.transaction,
          token: prepared.token,
          expiresAt: prepared.expiresAt,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (result.submissionAttempted === false) setRefundSignature('');
        throw new Error(result.error);
      }
      if (result.signature !== candidate)
        throw new Error(
          'Unexpected transaction signature. Check the transaction before retrying.',
        );
      setRefundSignature(result.signature);
      setMessage('Refund submitted. Waiting for finalization…');
      for (let i = 0; i < 30; i++) {
        const status = await (
          await fetch(
            `/api/refund/status?signature=${encodeURIComponent(result.signature)}`,
          )
        ).json();
        if (status.error)
          throw new Error(
            'Refund failed or status could not be checked. Check the transaction before retrying.',
          );
        if (status.status === 'finalized') {
          setFinalized(true);
          setMessage('Refund finalized.');
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
      setMessage(
        'Refund submitted; finalization is taking longer. Check the transaction before retrying.',
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Refund could not be sent. Check the transaction before retrying.',
      );
    } finally {
      setBusy(false);
    }
  }
  const expired = !!quote?.expiresAt && clock >= quote.expiresAt * 1000;
  const duplicate =
    message.startsWith('Already refunded: ') &&
    message.slice('Already refunded: '.length);
  const status = (
    <div role="status" className="status">
      {duplicate ? (
        <a className="link" href={'/r/' + encodeURIComponent(duplicate)}>
          Already refunded. View receipt
        </a>
      ) : (
        message
      )}
    </div>
  );
  return (
    <main className="flow">
      <header>
        <Brand />
        {seller ? <WalletMultiButton /> : <Connect />}
      </header>
      <form onSubmit={check}>
        {!quote ? (
          <div className="two">
            <div>
              <h1>Find the payment.</h1>
              <p>Paste the signature of the SOL payment your shop received.</p>
            </div>
            <div>
              <label>
                Payment signature
                <input
                  className="field"
                  required
                  disabled={busy}
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="Paste the transaction signature"
                  value={signature}
                  onChange={(e) => {
                    setSignature(e.target.value.trim());
                    setMessage('');
                  }}
                />
              </label>
              {seller && (
                <div className="receive">
                  <button type="button" className="link" aria-expanded={receiveOpen} onClick={() => setReceiveOpen(!receiveOpen)}>
                    Ask payer to pay
                  </button>
                  {receiveOpen && (
                    <div className="receiveDetails">
                      <p>Scan to pay this address with SOL on Solana Devnet.</p>
                      {qr && <img src={qr} width={240} height={240} alt="QR code for the receiving wallet address" />}
                      <p className="address">{seller}</p>
                      <button type="button" className="pill secondary" onClick={async () => {
                        try { await navigator.clipboard.writeText(seller); setCopyStatus('Address copied.'); }
                        catch { setCopyStatus('Could not copy. Select the address above to copy it.'); }
                      }}>Copy address</button>
                      <div role="status">{copyStatus}</div>
                    </div>
                  )}
                </div>
              )}
              <button className="pill" disabled={busy || !seller}>
                {busy ? 'Checking…' : 'Check payment'}
              </button>
              {!seller && <p>Connect the receiving wallet to continue.</p>}
            </div>
          </div>
        ) : (
          <>
            {!choosing ? (
              <div className="two">
                <div>
                  <h1>Payment found.</h1>
                  <p>Verified on Solana devnet</p>
                  <p>
                    From <Address value={quote.payment.payer} />
                    <br />
                    {time(quote.payment.blockTime)}
                  </p>
                  <div className="values">
                    {['Worth then', 'Worth now'].map((text, i) => (
                      <div key={text}>
                        {text}
                        <strong>
                          {quote.amounts
                            ? '₹' +
                              units(
                                i
                                  ? quote.amounts.nowInrPaise
                                  : quote.amounts.thenInrPaise,
                                2,
                              )
                            : 'Unavailable'}
                        </strong>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="pill"
                    onClick={() => {
                      showChoices(true);
                      window.scrollTo(0, 0);
                    }}
                  >
                    Choose refund
                  </button>
                </div>
                <div className="amount figure">
                  {units(quote.payment.lamports, 9).replace(/\.?0+$/, '')}
                  <small>SOL received</small>
                </div>
              </div>
            ) : (
              <>
                <h1>Choose a refund.</h1>
                <div className="choices">
                  {(['usdc', 'token'] as const).map((option) => (
                    <label key={option}>
                      <input
                        type="radio"
                        name="policy"
                        checked={mode === option}
                        disabled={busy || (option === 'usdc' && !quote.amounts)}
                        onChange={() => {
                          setMode(option);
                          if (!duplicate) setMessage('');
                        }}
                      />
                      <h3>
                        {option === 'usdc'
                          ? 'Same money back'
                          : 'Same tokens back'}
                      </h3>
                      {option === 'token' ? (
                        <p>
                          Return {units(quote.payment.lamports, 9)} SOL
                          {quote.amounts
                            ? ' worth ₹' +
                              units(quote.amounts.nowInrPaise, 2) +
                              ' today'
                            : ''}
                          .
                        </p>
                      ) : (
                        <p>
                          {quote.amounts
                            ? 'Return the original ₹' +
                              units(quote.amounts.thenInrPaise, 2) +
                              ' as ' +
                              units(quote.amounts.usdcBaseUnits, 6) +
                              ' USDC.'
                            : 'Unavailable without a price.'}
                        </p>
                      )}
                    </label>
                  ))}
                </div>
                <button
                  type="button"
                  className="pill"
                  disabled={
                    busy ||
                    expired ||
                    !publicKey ||
                    !signTransaction ||
                    !!refundSignature ||
                    !!duplicate
                  }
                  onClick={prepare}
                >
                  Review refund
                </button>
                <button
                  type="button"
                  className="link"
                  disabled={busy}
                  onClick={() => showChoices(false)}
                >
                  Payment details
                </button>
              </>
            )}
            {quote.then && quote.now && (
              <>
                <details className="text-sm my-5">
                  <summary className="cursor-pointer">Price details</summary>
                  <p>
                    SOL candle {time(quote.then.solTime)} · Historical USDC/INR{' '}
                    {time(quote.then.inrTime)} · Prices retrieved{' '}
                    {time(quote.now.retrievedAt)} · USDC updated{' '}
                    {time(quote.now.inrTime)} · Pool liquidity $
                    {quote.then.liquidityUsd.toLocaleString('en-US')}.
                    Historical USDC/INR approximates USD/INR.
                  </p>
                </details>
                {quote.then.liquidityUsd < 100000 && (
                  <p>Low liquidity. The price may be unreliable.</p>
                )}
              </>
            )}
            {quote.expiresAt && (
              <p>
                {expired
                  ? 'Quote expired. Refresh price.'
                  : 'Quote expires in ' +
                    Math.ceil((quote.expiresAt * 1000 - clock) / 1000) +
                    ' seconds.'}
              </p>
            )}
            {quote.priceError && (
              <p>
                Price unavailable. {quote.priceError} You can still return the
                original SOL.
              </p>
            )}
            {(expired || quote.priceError) && (
              <button className="pill secondary" disabled={busy}>
                Refresh price
              </button>
            )}
            <button
              type="button"
              className="link"
              disabled={busy}
              onClick={() => {
                setQuote(null);
                setMessage('');
                showChoices(false);
                setSignature('');
              }}
            >
              Find another payment
            </button>
          </>
        )}
        {!prepared && status}
      </form>
      <Notice />
      {prepared && (
        <Modal
          title={
            finalized
              ? 'Refund sent'
              : refundSignature
                ? 'Refund status'
                : busy
                  ? 'Signing refund'
                  : 'Confirm refund'
          }
          close={
            busy
              ? undefined
              : () => {
                  setPrepared(null);
                  setMessage('');
                  if (refundSignature) location.assign('/refund');
                }
          }
        >
          <p>
            Send{' '}
            <strong>
              {units(prepared.amount, prepared.mode === 'token' ? 9 : 6)}{' '}
              {prepared.mode === 'token' ? 'SOL' : 'USDC'}
            </strong>{' '}
            to <span className="break-all">{prepared.payer}</span>
          </p>
          {status}
          {refundSignature ? (
            <a
              className="pill"
              href={
                finalized
                  ? '/r/' + refundSignature
                  : 'https://explorer.solana.com/tx/' +
                    refundSignature +
                    '?cluster=devnet'
              }
            >
              {finalized ? 'View receipt' : 'Check status on Explorer'}
            </a>
          ) : (
            <>
              <p>
                Network fee: {units(String(prepared.fee), 9)} SOL. Account rent
                if needed: {units(String(prepared.rent), 9)} SOL.
              </p>
              <p className="text-sm">
                Your wallet may add up to 0.0001 SOL in priority fees. Check the
                fee shown in your wallet.
              </p>
              <p>
                {clock < prepared.expiresAt * 1000
                  ? `Prepared refund expires in ${Math.ceil((prepared.expiresAt * 1000 - clock) / 1000)} seconds.`
                  : 'Prepared refund expired. Prepare again.'}
              </p>
              <p>
                Refunds made outside FairBack cannot be detected. Funds sent to
                an exchange may be lost.
              </p>
              <label className="block">
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={personal}
                  onChange={(e) => setPersonal(e.target.checked)}
                />{' '}
                The customer paid from their own wallet, not an exchange.
              </label>
              <label className="block">
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={notRefunded}
                  onChange={(e) => setNotRefunded(e.target.checked)}
                />{' '}
                I have not already refunded this another way.
              </label>

              {clock >= prepared.expiresAt * 1000 ? (
                <button className="pill" disabled={busy} onClick={prepare}>
                  Refresh price
                </button>
              ) : (
                <button
                  className="pill"
                  disabled={busy || !personal || !notRefunded || !!duplicate}
                  onClick={signRefund}
                >
                  {busy
                    ? 'Please wait…'
                    : message.startsWith('Review')
                      ? 'Sign refund'
                      : 'Retry signing'}
                </button>
              )}
            </>
          )}
        </Modal>
      )}
    </main>
  );
}
