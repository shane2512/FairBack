import { Transaction } from '@solana/web3.js';
import { POST as verify } from '../../verify/route';
import { ensureNotRefunded, rpc, validSeal } from '../../../../lib/refund';
import { safeWalletChanges } from '../../../../lib/wallet-changes';

export async function POST(request: Request) {
  let input;
  try { input = await request.json(); } catch { return Response.json({ error: 'Invalid request.' }, { status: 400 }); }
  if (typeof input.transaction !== 'string' || typeof input.token !== 'string' || typeof input.signature !== 'string' || typeof input.seller !== 'string' || !Number.isSafeInteger(input.expiresAt)) return Response.json({ error: 'Invalid request.' }, { status: 400 });
  let submissionAttempted = false;
  try {
    const tx = Transaction.from(Buffer.from(input.transaction, 'base64'));
    if (input.expiresAt <= Date.now() / 1000) throw new Error('The prepared refund expired before submission. Prepare it again.');
    let original: Transaction | undefined;
    if (!validSeal(tx, input.signature, input.seller, input.expiresAt, input.token)) {
      if (typeof input.originalTransaction !== 'string') throw new Error('Prepared transaction missing. Prepare the refund again.');
      original = Transaction.from(Buffer.from(input.originalTransaction, 'base64'));
      if (!validSeal(original, input.signature, input.seller, input.expiresAt, input.token) || !safeWalletChanges(original, tx)) throw new Error('The wallet changed the refund details. It was not submitted.');
    }
    if (!tx.verifySignatures()) throw new Error('The wallet signature could not be verified. The transaction was not submitted.');
    const check = await verify(new Request('http://localhost/api/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ signature: input.signature, seller: input.seller }) }));
    if (!check.ok) throw new Error('Could not reverify the original payment.');
    const payment = await check.json(), connection = rpc();
    await ensureNotRefunded(connection, payment.seller, payment.signature, payment.blockTime);
    if (original) {
      const [baseFee, signedFee] = await Promise.all([connection.getFeeForMessage(original.compileMessage(), 'finalized'), connection.getFeeForMessage(tx.compileMessage(), 'finalized')]);
      if (baseFee.value === null || signedFee.value === null) throw new Error('Could not verify the wallet transaction fee. The transaction was not submitted.');
      if (signedFee.value > baseFee.value + 100000) throw new Error(`The wallet added ${signedFee.value - baseFee.value} lamports in priority fees, above the 100000 lamport limit. The transaction was not submitted.`);
    }
    submissionAttempted = true;
    const signature = await connection.sendRawTransaction(tx.serialize());
    return Response.json({ signature });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'Could not submit refund.', submissionAttempted }, { status: 422 });
  }
}
