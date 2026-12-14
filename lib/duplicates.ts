import { Connection, PublicKey, type ParsedTransactionWithMeta } from '@solana/web3.js';

export function isRefundMemo(tx: ParsedTransactionWithMeta, seller: PublicKey, original: string) {
  if (!tx.meta || tx.meta.err || !tx.transaction.message.accountKeys.some(key => key.pubkey.equals(seller) && key.signer)) return false;
  return tx.transaction.message.instructions.some(instruction => 'parsed' in instruction &&
    instruction.programId.toBase58() === 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr' &&
    (instruction.parsed === `fairback:v1:${original}:usdc` || instruction.parsed === `fairback:v1:${original}:token`));
}

export async function findRefund(connection: Connection, seller: PublicKey, original: string, blockTime: number) {
  let before: string | undefined;
  let foundOriginal = false;
  for (;;) {
    const page = await connection.getSignaturesForAddress(seller, { limit: 1000, before }, 'finalized');
    if (!page.length) {
      if (!foundOriginal) throw new Error('Original payment is missing from seller history.');
      return null;
    }
    for (const entry of page) {
      if (entry.blockTime == null) throw new Error('Cannot determine transaction history time.');
      if (entry.blockTime < blockTime) {
        if (!foundOriginal) throw new Error('Original payment is missing from seller history.');
        return null;
      }
      if (entry.signature === original) { foundOriginal = true; continue; }
      if (entry.err || entry.memo === null) continue;
      const tx = await connection.getParsedTransaction(entry.signature, { commitment: 'finalized', maxSupportedTransactionVersion: 0 });
      if (!tx) throw new Error('Cannot read transaction history.');
      if (isRefundMemo(tx, seller, original)) return entry.signature;
    }
    before = page[page.length - 1].signature;
  }
}
