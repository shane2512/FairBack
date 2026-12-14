const assert = require('node:assert/strict');

const seller = '2gDQynnKyaTnZM82ULe6GbJMgcA4JuDAMdpZ7cbqQp5z';
const payment = '2CA5qwvbJGyMrRHMyipApYnyraEbTyiqj18eBDsx8tuUbLAAmLHgUgbMCQ8yHpcxoz4vF6UPG6Roqb1ihJBN4PS6';
const multiple = '5tSYHLjFQNoXwHt7JePSvzqU7yEjkrP66yBHaU4NtcFy5eERT4N6FLZPgLDoSdJhd4syg42aw6kUajU6ZkHmqj5u';
const failed = '2dF4e46gRBRjcdtkvr8sXSEavc7UkY1cnQVdSw2N43k488Xjd1GTBnummrYjnL1WSgv8oQ8UzMuaVLpArxaswLDp';
const swap = 'ap8EHVzpLveUpcSEhhD5weCeECiQeyrw6wb3si4u68Zk87jnNJHx8L3Ehw822dg4F3PVy8kEXszCuRHgyhcASwr';
async function verify(signature, address = seller) {
  const response = await fetch('http://localhost:3000/api/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ signature, seller: address }) });
  return { status: response.status, body: await response.json() };
}
async function main() {
  const valid = await verify(payment);
  assert.equal(valid.status, 200);
  assert.equal(valid.body.lamports, '1000000');
  assert.equal(valid.body.payer, 'HW8oQaRYQdkaWUBSacsbXiKC6aE5HtRWbg6rsFiGoSzp');
  console.log('PASS: finalized SOL payment verified (1000000 lamports)');
  for (const [name, result, status, message] of [
    ['multiple transfers', await verify(multiple), 422, /Unsupported/],
    ['Orca swap', await verify(swap), 422, /Unsupported/],
    ['failed payment', await verify(failed), 422, /failed/],
    ['bad signature', await verify('bad'), 400, /valid payment signature/],
    ['wrong seller', await verify(payment, 'HW8oQaRYQdkaWUBSacsbXiKC6aE5HtRWbg6rsFiGoSzp'), 422, /not received/],
  ]) {
    assert.equal(result.status, status); assert.match(result.body.error, message);
    console.log(`PASS: ${name} rejected — ${result.body.error}`);
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
