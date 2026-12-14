# FairBack: Devnet refund prototype

Devnet payment, priced at mainnet market rates. No real funds.

Copy `.env.example` to `.env` and set `COINGECKO_API_KEY` to a Pro API key. `SOLANA_RPC_URL` is optional and defaults to `https://api.devnet.solana.com`. Keep `.env` and `.wallets/` private. Install dependencies with `npm install`.

With funded local test wallets in `.wallets/`, send a 0.001 SOL devnet payment once:

```powershell
node --env-file=.env send-payment.cjs
```

Then use the printed signature and seller address to check the payment and its historical SOL price:

```powershell
node --env-file=.env proof-data.cjs <payment-signature> <seller-wallet-address>
```

The proof is an experiment, not the full payment verification needed for refunds. A failed send may still have landed on-chain; check the payer's devnet transaction history before retrying.

## Payment verification

Use Node.js 22.18 or newer. Start the app with `npm run dev` and open `http://localhost:3000`. Connect a wallet configured for Solana devnet, then enter the payment signature. The connected wallet must be the original payment recipient.

Run `node tests/verify.mjs` to check the parser against saved devnet fixtures. With the app running, run `node test-verify.cjs` to check the route against live devnet transactions. Historical transactions depend on the RPC retaining them.

The verifier accepts a single direct SOL transfer and optional compute-budget instructions; other transactions are rejected. The seller can prepare a refund in SOL or devnet USDC, review its amount and fees, and sign it in their wallet. The app checks balances and seller-signed refund memos before signing and submission. It blocks signing if the history check fails.

Refunds made outside FairBack cannot be detected. Two devices signing at nearly the same time can both succeed. Funds sent to an exchange deposit address may be lost. A submitted transaction can be delayed; inspect its explorer link before retrying.

## Pricing

The app prices devnet SOL using CoinGecko mainnet SOL prices and devnet USDC using CoinGecko mainnet USDC prices. Historical USDC/INR is used as a close approximation of historical USD/INR. A SOL candle more than 30 minutes from the payment is rejected. Historical prices are cached in server memory; quotes expire after 60 seconds.

Run `node tests/money.mjs` to check the amount arithmetic and rounding. With the app running, run `node test-quote.cjs` for a live quote, or enter the Phase 1 payment on the home page. Values may change as current prices update. If price data is unavailable, the original SOL amount remains visible and the money-value quote is unavailable.

Run `node tests/duplicates.mjs` to check duplicate matching against the saved finalized devnet refund fixture. The original Phase 0 payment and the USDC test payment have already been refunded and will be rejected as duplicates. `test-refund.cjs` and `test-usdc-refund.cjs` were one-time live tests and must not be rerun against those payments.
