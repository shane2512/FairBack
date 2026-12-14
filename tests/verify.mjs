import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PublicKey } from '@solana/web3.js';
import { parsePayment } from '../lib/verify.ts';

const seller = '2gDQynnKyaTnZM82ULe6GbJMgcA4JuDAMdpZ7cbqQp5z';
function fixture(name) {
  const tx = JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url)));
  for (const account of tx.transaction.message.accountKeys) account.pubkey = new PublicKey(account.pubkey);
  for (const instruction of tx.transaction.message.instructions) instruction.programId = new PublicKey(instruction.programId);
  return tx;
}
const payment = fixture('payment');
assert.equal(parsePayment(payment, seller).lamports, '1000000');
assert.throws(() => parsePayment(fixture('failed'), seller), /failed/);
assert.throws(() => parsePayment(fixture('swap'), seller), /Unsupported/);
assert.throws(() => parsePayment(payment, payment.transaction.message.accountKeys[0].pubkey.toBase58()), /not received/);
payment.transaction.message.accountKeys[0].signer = false;
assert.throws(() => parsePayment(payment, seller), /on-curve signer/);
console.log('PASS: real devnet transaction fixtures and payer validation');
