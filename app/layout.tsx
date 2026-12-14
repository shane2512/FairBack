import './globals.css';
import type { ReactNode } from 'react';
import Providers from './providers';

export const metadata = { title: 'FairBack', description: 'Devnet payment verification' };
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body><Providers>{children}</Providers></body></html>;
}
