import { PublicKey, type ParsedTransactionWithMeta } from '@solana/web3.js';

export function parsePayment(tx: ParsedTransactionWithMeta, seller: string) {
  if (!tx.meta) throw new Error('Transaction details are unavailable.');
  if (tx.meta.err) throw new Error('Payment transaction failed.');
  if (!tx.blockTime) throw new Error('Payment block time is unavailable.');
  const instructions = tx.transaction.message.instructions;
  // shortcut: only direct transfers and compute-budget instructions, expand after safely parsing more transaction types.
  if (tx.meta.innerInstructions?.some(group => group.instructions.length) || instructions.some(i =>
    !('parsed' in i && i.program === 'system' && i.programId.toBase58() === '11111111111111111111111111111111' && i.parsed.type === 'transfer') &&
    i.programId.toBase58() !== 'ComputeBudget111111111111111111111111111111'
  )) throw new Error('Unsupported transaction type. Only a single direct SOL payment is supported.');
  const transfers = instructions.filter(i => 'parsed' in i && i.program === 'system' && i.parsed.type === 'transfer');
  if (transfers.length !== 1 || !('parsed' in transfers[0])) throw new Error('Unsupported transaction type. Only a single direct SOL payment is supported.');
  const { source, destination, lamports } = transfers[0].parsed.info;
  if (destination !== seller) throw new Error('Payment was not received by this seller.');
  if (source === destination || !Number.isSafeInteger(lamports) || lamports <= 0) throw new Error('Invalid SOL payment amount or recipient.');
  let payer: PublicKey;
  try { payer = new PublicKey(source); } catch { throw new Error('Invalid payer address.'); }
  if (!PublicKey.isOnCurve(payer.toBytes()) || !tx.transaction.message.accountKeys.some(key => key.pubkey.equals(payer) && key.signer)) {
    throw new Error('The payer must be an on-curve signer.');
  }
  return { payer: payer.toBase58(), seller, lamports: BigInt(lamports).toString(), blockTime: tx.blockTime };
}
