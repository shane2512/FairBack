const fs = require('node:fs');
const { Connection, Keypair, SystemProgram, Transaction, sendAndConfirmTransaction } = require('@solana/web3.js');

async function main() {
  const connection = new Connection(process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com', 'finalized');
  if (await connection.getGenesisHash() !== 'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG') throw new Error('RPC must be Solana devnet');
  const readWallet = name => Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(`.wallets/${name}.json`))));
  const payer = readWallet('payer');
  const seller = readWallet('seller');
  const transaction = new Transaction().add(SystemProgram.transfer({ fromPubkey: payer.publicKey, toPubkey: seller.publicKey, lamports: 1000000 }));
  const signature = await sendAndConfirmTransaction(connection, transaction, [payer], { commitment: 'finalized' });
  console.log(`Payment signature: ${signature}\nSeller: ${seller.publicKey.toBase58()}`);
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
