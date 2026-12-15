# FairBack

[![FairBack. Paid in crypto, returned fairly. If SOL falls 30% after a ₹1,000 sale, the original SOL is worth ₹700. The USDC option matches the original ₹1,000.](docs/images/poster.png)](https://fairback.shinc.tech/)

**[Try the app](https://fairback.shinc.tech/) · [Open a real receipt](https://fairback.shinc.tech/r/S1ijw4uHtqpnywVKhAL2UVDzQFZZX6kDXzUgsZmcK6Gv6fKbzPmg37Wr4wGLh834rWi99u2uNff3pn3V2cUTsEo) · [Run locally](#getting-started)**

FairBack helps sellers refund a Solana payment when the price of SOL has changed. It shows both refund amounts in rupees, sends the seller’s choice back to the original payer, and gives both parties a receipt they can verify.

Built for **Long Tail**, a Solana hackathon by CoinGecko API and Superteam, in the **Long Tail: Consumer Apps with CoinGecko Data** track on Superteam Earn. The track focuses on useful, approachable consumer apps that make meaningful use of CoinGecko data and Solana.

> **Devnet payment, priced at mainnet market rates. No real funds.**<br>
> Price data by [CoinGecko](https://www.coingecko.com/).

[The refund decision](#the-refund-decision) · [User flow](#user-flow) · [Architecture](#architecture) · [Tech stack](#tech-stack) · [Configuration](#configuration) · [API](#api) · [Testing](#testing) · [Limits](#security-privacy-and-limits)

## The refund decision

A customer pays ₹1,000 in SOL for headphones. Three days later, one side stops working. By then SOL has fallen 30%. The customer remembers the ₹1,000 price. The shop remembers how much SOL it received.

| Seller’s choice | What goes back | Value in this example |
| --- | --- | ---: |
| **Same tokens back** | The exact amount of SOL received | ₹700 |
| **Same money back** | Devnet USDC quoted against the original rupee value | ₹1,000 |

The ₹300 difference is the reason to discuss the refund policy **before signing**. FairBack calculates the options. The seller chooses which one to honor.

### Follow the recorded refund

In the demo, Codex acted as a test customer and sent **1 SOL**. The seller chose **Same tokens back**. You can inspect the entire exchange without connecting a wallet.

1. [Original payment on Solana Explorer](https://explorer.solana.com/tx/4fhLynaWwwNrrXUS6bSdLbYH1PMowDijgyeyqaUyTXd2e2BtkEpQgx2kHn65fBfUHrj6egwf49WmWpi8sgwqWVzn?cluster=devnet) shows the transfer to the shop.
2. [Refund on Solana Explorer](https://explorer.solana.com/tx/S1ijw4uHtqpnywVKhAL2UVDzQFZZX6kDXzUgsZmcK6Gv6fKbzPmg37Wr4wGLh834rWi99u2uNff3pn3V2cUTsEo?cluster=devnet) shows the return transfer and its memo.
3. [FairBack receipt](https://fairback.shinc.tech/r/S1ijw4uHtqpnywVKhAL2UVDzQFZZX6kDXzUgsZmcK6Gv6fKbzPmg37Wr4wGLh834rWi99u2uNff3pn3V2cUTsEo) links the two transactions. This payment has already been refunded. Use a fresh payment to try signing.

## User flow

![Connect the receiving wallet, verify the payment, choose USDC or SOL, sign, and share the receipt. Both refund paths lead to the original payer.](docs/images/user-flow.png)

1. **Connect** the wallet that received the SOL payment. Select Solana Devnet in the wallet.
2. **Verify** by pasting the original transaction signature and selecting **Check payment**. FairBack reads the payer, amount and block time from Solana.
3. **Compare** the INR value at payment time with the current quote. Choose the original SOL amount or its original value in USDC.
4. **Review and sign** in the seller wallet. Check the refreshed amount, destination, network fee and any token account rent.
5. **Share** the receipt after finalization. Anyone with the link can inspect both transactions without connecting a wallet.

## Architecture

```mermaid
flowchart LR
    W[Seller wallet] <-->|Review and sign| UI[Refund page]
    UI <-->|Payment signature and refund| API[Next.js routes]
    API <-->|Verify, submit and confirm| RPC[Solana Devnet RPC]
    API <-->|Historical and current prices| CG[CoinGecko Pro]
    R[Public receipt] -->|Read both transfers| RPC
    R -->|Price both timestamps| CG
```

### How Solana is used

[Payment verification](lib/verify.ts) accepts one successful, finalized native SOL transfer, optionally accompanied by compute-budget instructions. The receiver must match the seller, and the payer must be an on-curve signer. Swaps, inner instructions and multiple transfers are rejected.

The seller signs a new transfer. For USDC, FairBack derives the payer’s associated token account and creates it if needed, at the seller’s expense. The refund carries a memo of the form `fairback:v1:<payment-signature>:<token|usdc>`.

[Duplicate detection](lib/duplicates.ts) searches finalized seller history for a matching seller-signed memo. FairBack checks again before signing and submission. [The receipt reader](lib/receipt.ts) verifies the linked transfers from chain data, so there is no application database or custom Solana program.

### How CoinGecko API is used

[The pricing module](lib/prices.ts) calls CoinGecko Pro from the server. [The amount calculations](lib/money.ts) use integer arithmetic and round USDC to six decimal places.

| Input | Source and use |
| --- | --- |
| Historical SOL/USD | Find Solana pools that existed at payment time, try higher-reserve pools first, then use the nearest available one-minute candle close within 30 minutes. |
| Historical USDC/INR | Use the closest market chart sample within 30 minutes as a proxy for USD/INR. |
| Current prices | Read SOL/USD from the onchain token price endpoint and USDC/INR from Simple Price. |

**Original INR value** = SOL received × historical SOL/USD × historical USDC/INR<br>
**USDC refund** = original INR value ÷ current USDC/INR

Quotes expire after **60 seconds**. Preparation fetches a fresh quote. If market data is unavailable, the original SOL amount remains visible and the USDC option is disabled. Historical prices are cached in server memory. Receipts use historical prices at both block times, so their estimates can differ from the earlier live quote.

## Tech stack

![Solana, CoinGecko and USDC for transfers and prices. Next.js, React and Node.js for the application. TypeScript and Tailwind CSS for development.](docs/images/tech-stack.png)

The [Next.js 16 app](app/) uses React 19, TypeScript and Tailwind CSS 4. Solana Wallet Adapter connects the seller’s wallet. The server uses `@solana/web3.js` and `@solana/spl-token`. GSAP and Lenis drive the landing page.

## Getting started

Use Node.js **22.18 or newer**, npm and a CoinGecko Pro key with access to the endpoints above. For a read-only walkthrough, open the [sample receipt](https://fairback.shinc.tech/r/S1ijw4uHtqpnywVKhAL2UVDzQFZZX6kDXzUgsZmcK6Gv6fKbzPmg37Wr4wGLh834rWi99u2uNff3pn3V2cUTsEo).

```sh
git clone https://github.com/shane2512/FairBack.git
cd FairBack
npm ci
cp .env.example .env
```

In PowerShell, use `Copy-Item .env.example .env` for the last command. Set the key in `.env`, then run `npm run dev` and open [localhost:3000](http://localhost:3000).

### Configuration

| Variable | Purpose |
| --- | --- |
| `COINGECKO_API_KEY` | Server-only Pro key for prices and the integrity check on prepared refunds. Required to prepare either refund mode. |
| `SOLANA_RPC_URL` | Optional Devnet RPC endpoint. Defaults to `https://api.devnet.solana.com`. The verifier checks the network genesis hash. |

### Try a fresh refund

Use two separate personal Devnet wallets. Send one direct SOL transfer from the customer to the shop and copy its transaction signature. Leave the seller enough extra SOL for fees and rent. To test the USDC option, fund the seller’s associated token account for [the Devnet USDC mint](lib/refund.ts) first. FairBack does not swap SOL into USDC.

<details>
<summary>Optional local test-wallet scripts</summary>

If you already have funded Devnet test keypairs at `.wallets/payer.json` and `.wallets/seller.json`, the following script sends **0.001 Devnet SOL** once.

```sh
node --env-file=.env send-payment.cjs
```

Use the printed signature and seller address with the historical pricing experiment.

```sh
node --env-file=.env proof-data.cjs <payment-signature> <seller-wallet-address>
```

The experiment does not perform the full app verification. If a send times out, check the payer’s transaction history before trying again.

</details>

## API

The payment routes accept JSON with `signature` (the original payment signature) and `seller` (the receiving wallet’s public address). The status route takes the **refund** signature.

| Route | Purpose |
| --- | --- |
| [`POST /api/verify`](app/api/verify/route.ts) | Validate the payment and derive its details from the chain. |
| [`POST /api/quote`](app/api/quote/route.ts) | Check refund history and return prices, amounts and expiry, or the verified payment with `priceError`. |
| [`POST /api/refund/prepare`](app/api/refund/prepare/route.ts) | Add `mode` of `token` or `usdc`. Return an unsigned transaction, fee, rent, expiry and integrity token. |
| [`POST /api/refund/check`](app/api/refund/check/route.ts) | Recheck finalized history before opening the wallet. A duplicate or incomplete history returns HTTP 409. |
| [`POST /api/refund/submit`](app/api/refund/submit/route.ts) | Validate the signed transaction against the prepared message, recheck history and submit. |
| [`GET /api/refund/status?signature=…`](app/api/refund/status/route.ts) | Return confirmation status and any transaction error. |
| [`POST /api/rpc`](app/api/rpc/route.ts) | Forward selected JSON-RPC reads for the wallet connection. |

## Project structure

| Path | Responsibility |
| --- | --- |
| [app/](app/) | Landing page, wallet providers, refund UI and public receipts |
| [app/api/](app/api/) | Verification, pricing, transaction preparation and submission |
| [lib/](lib/) | Payment parsing, price calculations, refund checks and receipt validation |
| [tests/](tests/) | Offline checks and saved Devnet fixtures |
| [docs/](docs/) | Product brief, screen notes and README artwork |

## Testing

Run these offline checks from the repository root. They do not send transactions.

```sh
node tests/verify.mjs
node tests/money.mjs
node tests/duplicates.mjs
node tests/wallet-changes.mjs
```

With the app running, `node test-verify.cjs` exercises verification against Devnet and `node test-quote.cjs` checks pricing and expiry. Both depend on RPC history. The quote check also needs CoinGecko access.

**Do not rerun `test-refund.cjs` or `test-usdc-refund.cjs`.** These were one-time transaction scripts. Their payments have already been refunded.

## Security, privacy and limits

- **Keep secrets local.** Never commit `.env` or `.wallets/`. The web app asks the wallet to sign. It never needs the seller’s private key.
- **Receipts are public.** Wallet addresses, amounts, timestamps and transaction links are visible to anyone with the URL.
- **Check the original payer.** Exchange deposit addresses can lose returned funds. Use personal wallets only.
- **Duplicate checks have limits.** FairBack cannot identify refunds made outside the app. Concurrent submissions can both succeed before either finalizes. If a submission is delayed, inspect Explorer before retrying.
- **Scope is limited to full refunds on Devnet.** There are no partial refunds, swaps, escrow or mainnet transfers. INR values are estimates, and the seller decides which policy applies.

## Roadmap

The next priorities are stronger protection against simultaneous refunds, clearer recovery for delayed transactions and testing with sellers and freelancers before considering mainnet.

## Credits and artwork

Built for Long Tail: Consumer Apps with CoinGecko Data. [Price data by CoinGecko](https://www.coingecko.com/).

The [graphics renderer](docs/render.py) uses the project’s [shop illustration](public/shop.webp), FairBack mark and Inter Tight. After `npm ci`, run `uv run docs/render.py` to rebuild all three PNGs. The [logo assets](docs/logos/) come from [CoinGecko API](https://docs.coingecko.com/), [SVG Logos](https://icon-sets.iconify.design/logos/) and [Token Branded](https://icon-sets.iconify.design/token-branded/). Third-party marks belong to their respective owners.
