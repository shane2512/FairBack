import { POST as verify } from '../../verify/route';
import { ensureNotRefunded, rpc } from '../../../../lib/refund';

export async function POST(request: Request) {
  const response = await verify(request);
  if (!response.ok) return response;
  const payment = await response.json();
  try { await ensureNotRefunded(rpc(), payment.seller, payment.signature, payment.blockTime); return Response.json({ ok: true }); }
  catch (error) { return Response.json({ error: error instanceof Error ? error.message : 'Could not check refund history.' }, { status: 409 }); }
}
