import { Brand, Notice } from '../../shared';
import { readReceipt } from '../../../lib/receipt';
import { historicalPrices } from '../../../lib/prices';
import { priceUnits, quoteAmounts } from '../../../lib/money';
import CopyLink from './copy';

const units = (value: string, decimals: number) => {
  const n = BigInt(value),
    scale = 10n ** BigInt(decimals);
  return `${n / scale}.${(n % scale).toString().padStart(decimals, '0')}`;
};
export default async function Receipt({
  params,
}: {
  params: Promise<{ signature: string }>;
}) {
  let receipt;
  try {
    receipt = await readReceipt((await params).signature);
  } catch {
    return (
      <main className="receipt">
        <header>
          <Brand />
        </header>
        <h1>This is not a finalized FairBack refund.</h1>
        <Notice />
      </main>
    );
  }
  let originalValue: string | undefined, refundValue: string | undefined;
  try {
    const [then, atRefund] = await Promise.all([
      historicalPrices(receipt.payment.blockTime),
      historicalPrices(receipt.refundTime),
    ]);
    const values = quoteAmounts(
      receipt.payment.lamports,
      then.solUsd,
      then.usdcInr,
      atRefund.solUsd,
      atRefund.usdcInr,
    );
    originalValue = values.thenInrPaise;
    refundValue =
      receipt.mode === 'token'
        ? values.nowInrPaise
        : (
            (BigInt(receipt.amount) * priceUnits(atRefund.usdcInr) * 100n +
              500000000000000000n) /
            1000000000000000000n
          ).toString();
  } catch {
    /* Price data can be unavailable without invalidating the on-chain receipt. */
  }
  return (
    <main className="receipt">
      <header>
        <Brand />
        <CopyLink />
      </header>
      <article>
        <h1>Refunded.</h1>
        <h2>
          {receipt.mode === 'usdc' ? 'Same money back' : 'Same tokens back'}
        </h2>
        <div className="two">
          <div>
            <a
              className="link"
              href={`https://explorer.solana.com/tx/${receipt.original}?cluster=devnet`}
            >
              Original payment ↗
            </a>
            <h3>{units(receipt.payment.lamports, 9)} SOL</h3>
            <p>
              {originalValue
                ? '₹' + units(originalValue, 2)
                : 'Value unavailable'}
            </p>
            <p>{new Date(receipt.payment.blockTime * 1000).toUTCString()}</p>
          </div>
          <div>
            <a
              className="link"
              href={`https://explorer.solana.com/tx/${receipt.signature}?cluster=devnet`}
            >
              Refund ↗
            </a>
            <h3>
              {units(receipt.amount, receipt.mode === 'usdc' ? 6 : 9)}{' '}
              {receipt.mode === 'usdc' ? 'USDC' : 'SOL'}
            </h3>
            <p>
              {refundValue ? '₹' + units(refundValue, 2) : 'Value unavailable'}
            </p>
            <p>{new Date(receipt.refundTime * 1000).toUTCString()}</p>
          </div>
        </div>
        <p>
          From {receipt.seller}
          <br />
          To {receipt.payer}
        </p>
      </article>
      <p className="text-sm">
        Historical USDC/INR approximates USD/INR.
        <br />
        Shows what happened on-chain. It does not decide what is legally owed.
      </p>
      <Notice />
    </main>
  );
}
