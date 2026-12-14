const SCALE = 1_000_000_000_000n;

export function priceUnits(value: string | number): bigint {
  const match = String(value).match(/^(\d+)(?:\.(\d*))?(?:e([+-]?\d+))?$/i);
  if (!match) throw new Error('Invalid price');
  const digits = BigInt(match[1] + (match[2] || ''));
  const shift = 12 + Number(match[3] || 0) - (match[2] || '').length;
  const result = shift >= 0 ? digits * 10n ** BigInt(shift) : divideRound(digits, 10n ** BigInt(-shift));
  if (result <= 0n) throw new Error('Invalid price');
  return result;
}

function divideRound(n: bigint, d: bigint) { return (n + d / 2n) / d; }

export function quoteAmounts(lamports: string, thenUsd: string | number, thenInr: string | number, nowUsd: string | number, nowInr: string | number) {
  const amount = BigInt(lamports);
  if (amount <= 0n) throw new Error('Invalid payment amount');
  const original = amount * priceUnits(thenUsd) * priceUnits(thenInr);
  const current = amount * priceUnits(nowUsd) * priceUnits(nowInr);
  return {
    thenInrPaise: divideRound(original * 100n, 1_000_000_000n * SCALE * SCALE).toString(),
    nowInrPaise: divideRound(current * 100n, 1_000_000_000n * SCALE * SCALE).toString(),
    usdcBaseUnits: divideRound(original * 1_000_000n, 1_000_000_000n * SCALE * priceUnits(nowInr)).toString(),
  };
}
