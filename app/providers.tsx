'use client';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import '@solana/wallet-adapter-react-ui/styles.css';
import { type ReactNode } from 'react';

export default function Providers({ children }: { children: ReactNode }) {
  const endpoint = typeof window === 'undefined' ? 'http://localhost:3000/api/rpc?cluster=devnet' : `${window.location.origin}/api/rpc?cluster=devnet`;
  return <ConnectionProvider endpoint={endpoint}><WalletProvider wallets={[]}><WalletModalProvider>{children}</WalletModalProvider></WalletProvider></ConnectionProvider>;
}
