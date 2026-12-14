const assert = require('node:assert/strict');
const fs = require('node:fs');
const { Keypair, Transaction, Connection } = require('@solana/web3.js');

const signature = '2CA5qwvbJGyMrRHMyipApYnyraEbTyiqj18eBDsx8tuUbLAAmLHgUgbMCQ8yHpcxoz4vF6UPG6Roqb1ihJBN4PS6';
const seller = '2gDQynnKyaTnZM82ULe6GbJMgcA4JuDAMdpZ7cbqQp5z';
async function post(path, data) {
  const response = await fetch(`http://localhost:3000${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
  return { status: response.status, body: await response.json() };
}
async function main() {
  const prepare = await post('/api/refund/prepare', { signature, seller, mode: 'token' });
  assert.equal(prepare.status, 200, JSON.stringify(prepare.body));
  assert.equal(prepare.body.amount, '1000000');
  const key = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync('.wallets/seller.json'))));
  assert.equal(key.publicKey.toBase58(), seller);
  const tx = Transaction.from(Buffer.from(prepare.body.transaction, 'base64'));
  tx.sign(key);
  const input = { signature, seller, transaction: tx.serialize().toString('base64'), token: prepare.body.token, expiresAt: prepare.body.expiresAt };
  const tampered = await post('/api/refund/submit', { ...input, token: '0'.repeat(64) });
  assert.equal(tampered.status, 422);
  console.log('PASS: tampered preparation rejected');
  const submitted = await post('/api/refund/submit', input);
  assert.equal(submitted.status, 200, JSON.stringify(submitted.body));
  console.log('Refund signature:', submitted.body.signature);
  const connection = new Connection(process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com', 'finalized');
  for (let i = 0; i < 40; i++) {
    const status = (await connection.getSignatureStatuses([submitted.body.signature], { searchTransactionHistory: true })).value[0];
    if (status?.err) throw new Error('Refund transaction failed');
    if (status?.confirmationStatus === 'finalized') break;
    if (i === 39) throw new Error('Refund finalization timed out; check the signature before retrying');
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  console.log('PASS: refund finalized');
  const duplicate = await post('/api/refund/prepare', { signature, seller, mode: 'token' });
  assert.equal(duplicate.status, 409);
  assert.match(duplicate.body.error, /Already refunded/);
  console.log('PASS: second refund blocked —', duplicate.body.error);
  const receipt = await fetch(`http://localhost:3000/r/${submitted.body.signature}`);
  const html = await receipt.text();
  assert.equal(receipt.status, 200);
  assert.match(html, /Refunded/);
  assert.match(html, /0\.001000000/);
  console.log('PASS: public receipt rebuilt from the finalized chain transaction');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
