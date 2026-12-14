import { Connection, PublicKey } from '@solana/web3.js';
import bs58 from 'bs58';
import { parsePayment } from '../../../lib/verify';

export async function POST(request: Request) {
  let signature: string, seller: string;
  try {
    const input = await request.json();
    if (typeof input.signature !== 'string' || typeof input.seller !== 'string' || bs58.decode(input.signature).length !== 64) throw new Error();
    signature = input.signature;
    seller = new PublicKey(input.seller).toBase58();
  } catch {
    return Response.json({ error: 'Enter a valid payment signature and seller address.' }, { status: 400 });
  }
  try {
    const connection = new Connection(process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com', 'finalized');
    if (await connection.getGenesisHash() !== 'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG') throw new Error('RPC is not connected to Solana devnet.');
    const tx = await connection.getParsedTransaction(signature, { commitment: 'finalized', maxSupportedTransactionVersion: 0 });
    if (!tx) return Response.json({ error: 'Payment not found or not finalized.' }, { status: 404 });
    try { return Response.json({ signature, ...parsePayment(tx, seller) }); }
    catch (error) { return Response.json({ error: error instanceof Error ? error.message : 'Unsupported transaction.' }, { status: 422 }); }
  } catch {
    return Response.json({ error: 'Could not read Solana devnet. Please retry.' }, { status: 502 });
  }
}
