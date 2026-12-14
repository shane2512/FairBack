import assert from 'node:assert/strict';
import { priceUnits, quoteAmounts } from '../lib/money.ts';

assert.equal(priceUnits('1.2345678901234'), 1234567890123n);
assert.equal(priceUnits('1e-6'), 1000000n);
assert.throws(() => priceUnits(0), /Invalid price/);
assert.deepEqual(quoteAmounts('1000000000', '100', '80', '90', '100'), {
  thenInrPaise: '800000', nowInrPaise: '900000', usdcBaseUnits: '80000000',
});
assert.equal(quoteAmounts('500000000', '1', '1', '1', '1').usdcBaseUnits, '500000');
assert.equal(quoteAmounts('500', '1', '1', '1', '1').usdcBaseUnits, '1');
assert.equal(quoteAmounts('499', '1', '1', '1', '1').usdcBaseUnits, '0');
console.log('PASS: price scaling, INR math, USDC rounding and half-unit boundaries');
