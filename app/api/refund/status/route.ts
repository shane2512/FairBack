import bs58 from 'bs58';
import { rpc } from '../../../../lib/refund';

export async function GET(request: Request) {
  const signature = new URL(request.url).searchParams.get('signature') || '';
  try {
    if (bs58.decode(signature).length !== 64) throw new Error('Invalid signature');
    const status = (await rpc().getSignatureStatuses([signature], { searchTransactionHistory: true })).value[0];
    return Response.json({ status: status?.confirmationStatus || 'pending', error: status?.err || null });
  } catch { return Response.json({ error: 'Could not check refund status.' }, { status: 502 }); }
}
