import { PublicKey } from '@solana/web3.js';
import bs58 from 'bs58';
import { getAssociatedTokenAddressSync } from '@solana/spl-token';
import { parsePayment } from './verify';
import { MEMO, rpc, USDC } from './refund';

export async function readReceipt(signature: string) {
  if (bs58.decode(signature).length !== 64) throw new Error('Invalid signature');
  const connection = rpc();
  if (await connection.getGenesisHash() !== 'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG') throw new Error('Wrong network');
  const tx = await connection.getParsedTransaction(signature, { commitment: 'finalized', maxSupportedTransactionVersion: 0 });
  if (!tx || !tx.meta || tx.meta.err || !tx.blockTime) throw new Error('Refund is not finalized');
  const instructions = tx.transaction.message.instructions;
  const memos = instructions.filter(i => 'parsed' in i && i.programId.equals(MEMO));
  if (memos.length !== 1 || !('parsed' in memos[0]) || typeof memos[0].parsed !== 'string') throw new Error('Invalid memo');
  const match = memos[0].parsed.match(/^fairback:v1:([1-9A-HJ-NP-Za-km-z]+):(usdc|token)$/);
  if (!match || bs58.decode(match[1]).length !== 64) throw new Error('Invalid original payment');
  const transfers = instructions.filter(i => 'parsed' in i && ((i.program === 'system' && i.parsed.type === 'transfer') || (i.program === 'spl-token' && i.parsed.type === 'transferChecked')));
  if (transfers.length !== 1 || !('parsed' in transfers[0])) throw new Error('Invalid refund transfer');
  const transfer = transfers[0], info = transfer.parsed.info;
  const seller = new PublicKey(match[2] === 'token' ? info.source : info.authority);
  if (!tx.transaction.message.accountKeys.some(k => k.signer && k.pubkey.equals(seller))) throw new Error('Seller did not sign');
  const original = await connection.getParsedTransaction(match[1], { commitment: 'finalized', maxSupportedTransactionVersion: 0 });
  if (!original) throw new Error('Original payment unavailable');
  const payment = parsePayment(original, seller.toBase58());
  if (tx.blockTime < payment.blockTime) throw new Error('Refund precedes payment');
  let amount: string;
  if (match[2] === 'token') {
    if (transfer.program !== 'system' || info.destination !== payment.payer || !Number.isSafeInteger(info.lamports) || BigInt(info.lamports) !== BigInt(payment.lamports)) throw new Error('Refund does not match payment');
    amount = String(info.lamports);
  } else {
    if (transfer.program !== 'spl-token' || info.mint !== USDC.toBase58() || info.destination !== getAssociatedTokenAddressSync(USDC, new PublicKey(payment.payer)).toBase58() || info.source !== getAssociatedTokenAddressSync(USDC, seller).toBase58() || info.tokenAmount?.decimals !== 6 || !/^\d+$/.test(info.tokenAmount.amount) || BigInt(info.tokenAmount.amount) <= 0n) throw new Error('Invalid USDC refund');
    amount = info.tokenAmount.amount;
  }
  return { signature, original: match[1], mode: match[2], amount, seller: payment.seller, payer: payment.payer, payment, refundTime: tx.blockTime };
}
