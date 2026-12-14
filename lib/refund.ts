import { createHmac, timingSafeEqual } from 'node:crypto';
import { Connection, PublicKey, Transaction } from '@solana/web3.js';
import { findRefund } from './duplicates';

export const USDC = new PublicKey('4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU');
export const MEMO = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr');
export function rpc() { return new Connection(process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com', 'finalized'); }

export async function ensureNotRefunded(connection: Connection, seller: string, signature: string, blockTime: number) {
  const duplicate = await findRefund(connection, new PublicKey(seller), signature, blockTime);
  if (duplicate) throw new Error(`Already refunded: ${duplicate}`);
}

export function seal(transaction: Transaction, signature: string, seller: string, expiresAt: number) {
  if (!process.env.COINGECKO_API_KEY) throw new Error('Server configuration unavailable.');
  return createHmac('sha256', process.env.COINGECKO_API_KEY).update(transaction.serializeMessage()).update(`:${signature}:${seller}:${expiresAt}`).digest('hex');
}

export function validSeal(transaction: Transaction, signature: string, seller: string, expiresAt: number, token: string) {
  if (!/^[0-9a-f]{64}$/.test(token)) return false;
  const expected = Buffer.from(seal(transaction, signature, seller, expiresAt), 'hex');
  return timingSafeEqual(expected, Buffer.from(token, 'hex'));
}
