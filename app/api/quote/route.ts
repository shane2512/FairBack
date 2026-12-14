import { POST as verify } from '../verify/route';
import { currentPrices, historicalPrices } from '../../../lib/prices';
import { quoteAmounts } from '../../../lib/money';
import { ensureNotRefunded, rpc } from '../../../lib/refund';

export async function POST(request: Request) {
  const verified = await verify(request);
  if (!verified.ok) return verified;
  const payment = await verified.json();
  try { await ensureNotRefunded(rpc(), payment.seller, payment.signature, payment.blockTime); }
  catch (error) { return Response.json({ error: error instanceof Error ? error.message : 'Could not check refund history.' }, { status: 409 }); }
  try {
    const [then, now] = await Promise.all([historicalPrices(payment.blockTime), currentPrices()]);
    const amounts = quoteAmounts(payment.lamports, then.solUsd, then.usdcInr, now.solUsd, now.usdcInr);
    return Response.json({ payment, then, now, amounts, expiresAt: now.retrievedAt + 60 });
  } catch (error) {
    return Response.json({ payment, priceError: error instanceof Error ? error.message : 'Price data unavailable.' });
  }
}
