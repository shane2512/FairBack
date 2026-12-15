# FairBack Build Phases

Long Tail is a Solana hackathon by CoinGecko API and Superteam. FairBack entered the **Long Tail: Consumer Apps with CoinGecko Data** track on Superteam Earn.

Status update: the owner reports the remaining submission items are complete. Gitleaks scanned all 19 reachable commits and found no leaks; a working-directory scan flagged possible secrets in local environment and generated files. The production pricing key still needs a fresh Devnet payment to verify: the saved payment was no longer available or finalized when checked.

Finish a phase's check before starting the next. Aim to submit by **15 Dec, 6 pm UTC (11:30 pm IST)**, six hours early.

## Phase 0: Proof of data (2 h)
- Create two gitignored local test wallets and fund the payer with devnet SOL.
- Send a small native SOL payment to the seller on devnet.
- In a script, fetch the transaction and real CoinGecko SOL price at block time.

**Check:** signature, amount, sender, block time and historical price print correctly.

## Phase 1: Verify the payment (4 h)
- Next.js app, server route `/api/verify`.
- Parse native SOL transfers; apply every reject rule in the PRD.

**Check:** a valid signature passes; a swap, a failed transaction and a bad string are rejected clearly.

## Phase 2: Pricing (3 h)
- Server route `/api/quote`: then and now, in INR, with price timestamps.
- Calculate both refund amounts.

**Check:** one result matches a hand calculation.

## Phase 3: Refund transaction (5 h)
- Wallet connect, receiver-match check, balance checks.
- Build USDC or same-token transfer plus memo; sign and confirm.

**Check:** a small devnet refund arrives in wallet A.

## Phase 4: Safety and receipt (4 h)
- Duplicate check through seller history.
- Receipt page `/r/[signature]`, rebuilt from chain data.
- Exchange warning and error states.

**Check:** refunding the same payment again is blocked; the receipt opens in a private window.

## Phase 5: Polish and deploy (4 h)
- Mobile layout, plain wording, CoinGecko attribution.
- Deploy to Vercel; test with production keys.

**Check:** someone unfamiliar with crypto can explain the two choices.

## Phase 6: Submit (4 h)
- README: setup, `.env.example`, "How CoinGecko API is used", "How Solana is used", 2 to 4 screenshots.
- Video under 3 minutes: problem (20 s), live flow (2 min), duplicate block and limits (30 s).
- Scan the repo and its history for keys.
- Submit on Superteam Earn and open every link while logged out.

**Check:** submission confirmed.

## If you fall behind, cut in this order
1. Visual polish
2. Same tokens back mode

Never cut verification, the duplicate check, the README or the video.
