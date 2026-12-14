'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useRouter } from 'next/navigation';

export const example =
  '/r/3bE4x6M1BHeN4f4awBEPp8BVL7AqrDvcAUZ4o7ptYmeGZXrKLpR8YUnjf9M2e3nnSv1Di2b12dXp4WVv2aUKgynX';
export function Brand() {
  return (
    <Link href="/" className="brand">
      <svg
        aria-hidden="true"
        viewBox="0 0 40 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
      >
        <circle cx="20" cy="20" r="18" />
        <path d="M12 17h11a6 6 0 0 1 0 12h-3M19 10l-7 7 7 7" />
      </svg>
      FairBack
    </Link>
  );
}
export function Notice() {
  return (
    <div className="notice">
      Devnet payment, priced at mainnet market rates. No real funds.{' '}
      <a href="https://www.coingecko.com/">Price data by CoinGecko</a>
    </div>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close?: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      data-lenis-prevent
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close?.();
      }}
    >
      {close && (
        <button className="close" aria-label="Close dialog" onClick={close}>
          ×
        </button>
      )}
      <h2>{title}</h2>
      {children}
      <Notice />
    </dialog>
  );
}
export function Connect() {
  const { wallets, wallet, select, connect, connected, connecting } =
    useWallet();
  const [open, setOpen] = useState(false),
    [error, setError] = useState(false);
  const [choice, choose] = useState<string>();
  const router = useRouter();
  useEffect(() => {
    if (!open) return;
    if (connected) {
      setOpen(false);
      router.push('/refund');
      return;
    }
    if (choice && wallet?.adapter.name === choice && !connecting) {
      // Let WalletProvider register its listeners before an already-authorized wallet connects.
      const timer = setTimeout(() => {
        choose(undefined);
        connect().catch(() => setError(true));
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [choice, wallet, connect, connected, connecting, open, router]);
  return (
    <>
      <button
        className="pill"
        onClick={() => {
          setError(false);
          setOpen(true);
        }}
      >
        {connected ? 'Find payment' : 'Connect shop wallet'}
      </button>
      {open && (
        <Modal
          title={connecting ? 'Connecting…' : 'Connect shop wallet'}
          close={() => {
            choose(undefined);
            setOpen(false);
          }}
        >
          <p>
            Choose the wallet that received the SOL payment. Use Solana devnet.
          </p>
          {wallets.map(({ adapter }) => (
            <button
              className="walletRow"
              key={adapter.name}
              disabled={connecting}
              onClick={() => {
                setError(false);
                select(adapter.name);
                choose(adapter.name);
              }}
            >
              <img width="30" height="30" alt="" src={adapter.icon} />
              {adapter.name}
            </button>
          ))}
          {!wallets.length && (
            <p role="status">
              No wallet detected. Open this page in your Solana wallet browser
              or enable a wallet extension.
            </p>
          )}
          {error && (
            <p role="alert">
              Connection declined or interrupted. Choose a wallet to retry.
            </p>
          )}
        </Modal>
      )}
    </>
  );
}
export function Address({ value }: { value: string }) {
  const [label, set] = useState('Copy');
  return (
    <button
      type="button"
      className="address"
      title={value}
      aria-label={'Copy address ' + value}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          set('Copied');
        } catch {
          set(value);
        }
      }}
    >
      {value.slice(0, 5)}…{value.slice(-5)} · {label}
    </button>
  );
}
