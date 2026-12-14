import { PublicKey, SystemProgram, Transaction, TransactionInstruction } from '@solana/web3.js';
import { createAssociatedTokenAccountIdempotentInstruction, createTransferCheckedInstruction, getAssociatedTokenAddressSync } from '@solana/spl-token';
import { POST as quotePayment } from '../../quote/route';
import { ensureNotRefunded, MEMO, rpc, seal, USDC } from '../../../../lib/refund';

export async function POST(request: Request) {
  let input;
  try { input = await request.clone().json(); } catch { return Response.json({ error: 'Invalid request.' }, { status: 400 }); }
  if (input.mode !== 'token' && input.mode !== 'usdc') return Response.json({ error: 'Choose a refund mode.' }, { status: 400 });
  const response = await quotePayment(request);
  if (!response.ok) return response;
  const quote = await response.json(), payment = quote.payment;
  try {
    const connection = rpc(), seller = new PublicKey(payment.seller), payer = new PublicKey(payment.payer);
    await ensureNotRefunded(connection, payment.seller, payment.signature, payment.blockTime);
    const transaction = new Transaction(), mode = input.mode;
    let amount: bigint, rent = 0;
    if (mode === 'token') {
      amount = BigInt(payment.lamports);
      transaction.add(SystemProgram.transfer({ fromPubkey: seller, toPubkey: payer, lamports: amount }));
    } else {
      if (!quote.amounts || !quote.expiresAt || quote.expiresAt <= Date.now() / 1000) throw new Error('Price unavailable or expired. Refresh and retry.');
      amount = BigInt(quote.amounts.usdcBaseUnits);
      if (amount <= 0n) throw new Error('USDC refund rounds to zero.');
      const source = getAssociatedTokenAddressSync(USDC, seller), destination = getAssociatedTokenAddressSync(USDC, payer);
      if (!(await connection.getAccountInfo(source, 'finalized'))) throw new Error('Not enough USDC in the seller token account.');
      const balance = await connection.getTokenAccountBalance(source, 'finalized');
      if (BigInt(balance.value.amount) < amount) throw new Error('Not enough USDC in the seller token account.');
      if (!(await connection.getAccountInfo(destination, 'finalized'))) rent = await connection.getMinimumBalanceForRentExemption(165, 'finalized');
      transaction.add(createAssociatedTokenAccountIdempotentInstruction(seller, destination, payer, USDC));
      transaction.add(createTransferCheckedInstruction(source, USDC, destination, seller, amount, 6));
    }
    transaction.add(new TransactionInstruction({ programId: MEMO, keys: [], data: Buffer.from(`fairback:v1:${payment.signature}:${mode}`, 'utf8') }));
    const blockhash = await connection.getLatestBlockhash('finalized');
    transaction.recentBlockhash = blockhash.blockhash; transaction.feePayer = seller;
    const fee = (await connection.getFeeForMessage(transaction.compileMessage(), 'finalized')).value;
    if (fee === null) throw new Error('Could not determine network fee.');
    const solBalance = BigInt(await connection.getBalance(seller, 'finalized'));
    const needed = BigInt(fee + rent + 100000) + (mode === 'token' ? amount : 0n);
    if (solBalance < needed) throw new Error('Not enough SOL for the refund, rent and network fee.');
    const remaining = solBalance - needed;
    if (remaining > 0n && remaining < BigInt(await connection.getMinimumBalanceForRentExemption(0, 'finalized'))) throw new Error('Not enough SOL left for the seller account rent exemption.');
    const expiresAt = Math.min(Math.floor(Date.now() / 1000) + 60, quote.expiresAt || Infinity);
    return Response.json({ transaction: transaction.serialize({ requireAllSignatures: false, verifySignatures: false }).toString('base64'), token: seal(transaction, payment.signature, payment.seller, expiresAt), expiresAt, amount: amount.toString(), mode, fee, rent, payer: payment.payer });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'Could not prepare refund.' }, { status: 422 });
  }
}
