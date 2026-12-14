# FairBack Master Prompt

Paste this into your coding agent with `prd.md`, `phases.md` and `screens.md` in the repo root.

---

You are building FairBack, a Solana refund app for a hackathon due 15 Dec 2026, 23:59 UTC. Read `prd.md`, `phases.md` and `screens.md` first.

## Working rules
- Build one phase at a time, starting at Phase 0. After each, show how to run its check, then stop and wait for me.
- Keep scope to the PRD. Ask before adding a feature or a heavy dependency.
- Never invent prices, signatures or results. No mock data in the running app.
- If an API response differs from your expectation, check the current docs and tell me.

## Stack
Next.js (App Router), TypeScript, Tailwind, `@solana/web3.js` v1, `@solana/spl-token`, Solana wallet adapter, Vercel. No database.

## Environment (server only)
`COINGECKO_API_KEY`, `SOLANA_RPC_URL` (default `https://api.devnet.solana.com`). Never prefix with `NEXT_PUBLIC_`, never commit. The browser reaches RPC and CoinGecko only through our server routes.

Payment is native SOL on devnet only. Every screen, receipt and README says: "Devnet payment, priced at mainnet market rates. No real funds."

## CoinGecko
Demo key: base `https://api.coingecko.com/api/v3`, header `x-cg-demo-api-key`. A paid or Analyst key uses `https://pro-api.coingecko.com/api/v3` with `x-cg-pro-api-key`.

- Pools for a mint: `/onchain/networks/solana/tokens/{mint}/pools`
- Historical token USD price: `/onchain/networks/solana/pools/{pool}/ohlcv/minute` with `before_timestamp`, `currency=usd`, and `token={mint}`
- Current token price: `/onchain/simple/networks/solana/token_price/{mint}`
- USD to INR then: `/coins/usd-coin/market_chart/range?vs_currency=inr&from=&to=`
- USDC in INR now: `/simple/price?ids=usd-coin&vs_currencies=inr`

For native SOL, price with mint `So11111111111111111111111111111111111111112`. USD/INR then = the historical USDC INR price (a close approximation; say so in the README). Reject candles more than 30 minutes from block time. Cache historical responses in memory.

## Solana
- Devnet USDC mint: `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU`
- Require finalized and successful; parse with `getParsedTransaction` (`maxSupportedTransactionVersion: 0`)
- Exactly one incoming payment to the seller; otherwise reject
- Payer is the transfer authority, not simply the fee payer; reject off-curve owners
- Use integer base units (BigInt), never floating point, for token amounts
- Refund: idempotent recipient token account, transfer, memo `fairback:v1:{originalSig}:{usdc|token}`
- Duplicate check: page through `getSignaturesForAddress` for the seller back to the original block time; count a match only if the seller signed it. Run on load and just before signing. If the check fails, block signing

## Server trust
Server routes re-derive everything from the signature. Never accept amounts, recipient or price from the client without rechecking. The receipt page rebuilds from chain data and verifies signer, recipient and original payment.

## Testing
Unit tests for parsing, amount math, rounding and duplicate matching, using real devnet transaction fixtures.

## Definition of done
A devnet SOL payment is verified, priced using real mainnet market data, refunded, shown on a receipt, and blocked from a second refund. README has setup, "How CoinGecko API is used" and "How Solana is used".
