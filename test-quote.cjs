const assert = require('node:assert/strict');

async function main() {
  const response = await fetch('http://localhost:3000/api/quote', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ signature: '3uQ5PVpvgn2MSmpfByEkXwQWTjkx5QGbvQni3od7foiZDrrhsvvSnbwZTbgAUrte6smynwry8LgV4RFxnUESt5ep', seller: '2gDQynnKyaTnZM82ULe6GbJMgcA4JuDAMdpZ7cbqQp5z', lamports: '999999999999' }),
  });
  const quote = await response.json();
  assert.equal(response.status, 200);
  assert.equal(quote.payment.lamports, '1000000');
  assert.ok(quote.amounts, quote.priceError);
  assert.ok(Math.abs(quote.then.solTime - quote.payment.blockTime) <= 1800);
  assert.equal(quote.expiresAt - quote.now.retrievedAt, 60);
  console.log(JSON.stringify(quote, null, 2));
  console.log('PASS: payment re-derived from chain, price timestamp within 30 minutes, quote expires after 60 seconds');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
