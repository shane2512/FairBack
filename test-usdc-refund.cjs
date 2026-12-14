const assert = require('node:assert/strict');
const fs = require('node:fs');
const { Keypair, Transaction, Connection, PublicKey } = require('@solana/web3.js');
const { getAssociatedTokenAddressSync } = require('@solana/spl-token');

const signature = '38u94jHZuc1hvQ1g6zq5ddCgvj8xQf5iMqHTP2aqUF955CPSpJPBnbEniJvBZizV1UjbXCtnsDidn1687eiMLpQY';
const seller = '2gDQynnKyaTnZM82ULe6GbJMgcA4JuDAMdpZ7cbqQp5z';
const payer = new PublicKey('HW8oQaRYQdkaWUBSacsbXiKC6aE5HtRWbg6rsFiGoSzp');
const mint = new PublicKey('4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU');
async function post(path, data) {
  const response = await fetch(`http://localhost:3000${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
  return { status: response.status, body: await response.json() };
}
async function main() {
  const connection = new Connection(process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com', 'finalized');
  const destination = getAssociatedTokenAddressSync(mint, payer);
  const existing = await connection.getAccountInfo(destination);
  const before = existing ? BigInt((await connection.getTokenAccountBalance(destination)).value.amount) : 0n;
  const prepare = await post('/api/refund/prepare', { signature, seller, mode: 'usdc' });
  assert.equal(prepare.status, 200, JSON.stringify(prepare.body));
  const amount = BigInt(prepare.body.amount);
  assert.ok(amount > 0n && amount < 100000n, 'Test refund must be under 0.1 USDC');
  console.log('Refund USDC base units:', amount.toString());
  console.log('Recipient token account rent lamports:', prepare.body.rent);
  const key = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync('.wallets/seller.json'))));
  const tx = Transaction.from(Buffer.from(prepare.body.transaction, 'base64')); tx.sign(key);
  const submitted = await post('/api/refund/submit', { signature, seller, transaction: tx.serialize().toString('base64'), token: prepare.body.token, expiresAt: prepare.body.expiresAt });
  assert.equal(submitted.status, 200, JSON.stringify(submitted.body));
  console.log('Refund signature:', submitted.body.signature);
  for (let i = 0; i < 40; i++) {
    const status = (await connection.getSignatureStatuses([submitted.body.signature], { searchTransactionHistory: true })).value[0];
    if (status?.err) throw new Error('Refund transaction failed');
    if (status?.confirmationStatus === 'finalized') break;
    if (i === 39) throw new Error('Finalization timed out; check signature before retrying');
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  const after = BigInt((await connection.getTokenAccountBalance(destination, 'finalized')).value.amount);
  assert.equal(after - before, amount);
  console.log('PASS: exact devnet USDC refund reached payer');
  const duplicate = await post('/api/refund/prepare', { signature, seller, mode: 'usdc' });
  assert.equal(duplicate.status, 409); assert.match(duplicate.body.error, /Already refunded/);
  console.log('PASS: duplicate USDC refund blocked');
  const receipt = await fetch(`http://localhost:3000/r/${submitted.body.signature}`);
  const html = await receipt.text();
  assert.equal(receipt.status, 200); assert.match(html, /Same money back/); assert.match(html, /USDC/);
  console.log('PASS: USDC receipt rebuilt from chain');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
