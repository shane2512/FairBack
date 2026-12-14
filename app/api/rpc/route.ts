export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!['getGenesisHash', 'getVersion', 'getLatestBlockhash', 'getBalance'].includes(body.method)) return Response.json({ error: 'RPC method unavailable.' }, { status: 403 });
    const response = await fetch(process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store' });
    return new Response(response.body, { status: response.status, headers: { 'content-type': 'application/json' } });
  } catch { return Response.json({ error: 'RPC unavailable.' }, { status: 502 }); }
}
