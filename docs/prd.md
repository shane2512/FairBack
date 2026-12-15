# FairBack PRD

**Paid in crypto, returned fairly.**
**Hackathon:** Long Tail, a Solana hackathon by CoinGecko API and Superteam on Superteam Earn.

**Track:** Long Tail: Consumer Apps with CoinGecko Data.

**Deadline:** 15 Dec 2026, 23:59 UTC (16 Dec, 5:29 am IST).

The track calls for a useful consumer app with clear UX, meaningful CoinGecko data and Solana integration. Judges consider usefulness, data use, end-to-end execution, Solana integration, design and demo, with particular attention to people new to crypto.

## 1. Problem
A customer pays in a volatile token and later returns the item. The token price has moved, so "refund" can mean the same tokens or the same money value.

## 2. Users
- **Primary:** a small seller, freelancer or event stall accepting Solana payments.
- **Secondary:** the customer, who only reads the receipt and needs no wallet connection.

## 3. Core flow
1. Seller connects the wallet that received the payment.
2. Seller pastes the payment signature.
3. App verifies it on Solana devnet.
4. App shows INR value then and now.
5. Seller picks **Same money back** (USDC) or **Same tokens back**.
6. Seller signs. The refund goes to the original payer.
7. App shows a shareable receipt.

## 4. Must have
- One payment per transaction: native SOL only
- Every screen, receipt and README says: "Devnet payment, priced at mainnet market rates. No real funds."
- Verification of status, receiver, payer, mint, amount and block time
- Historical and current price from CoinGecko, shown in INR
- Two refund modes
- Memo link to the original payment and a duplicate check
- Public receipt page
- CoinGecko attribution

## 5. Out of scope
Swaps, partial refunds, checkout, accounts, database, escrow, custom Solana program, AI, other chains, Token-2022.

## 6. Problems and how we handle them

| Problem | Handling |
|---|---|
| Fake payment screenshot | Read the transaction from the chain only |
| Wrong person issues a refund | Connected wallet must equal the original receiver |
| Refunding the same payment twice | Memo holds the original signature. Search the seller's history on load and again just before signing. Disable the button after sending |
| Someone sends a fake "refunded" memo | Count a memo only if the seller's wallet signed that transaction |
| Refund made outside FairBack | Cannot be detected reliably. Say so on the confirm screen |
| Customer paid from an exchange | Warn that funds may be lost. Require a checkbox. Personal wallets only |
| Payer is a program account | Block the refund |
| Swaps or multiple transfers in one transaction | Reject as unsupported |
| Failed or unconfirmed payment | Require a finalized, successful transaction |
| Not enough USDC, tokens or SOL for fees | Check balances first, disable the button and say what is missing |
| Customer has no token account | Create it in the same transaction (idempotent); seller pays rent |
| No exact price at that second | Use the closest candle and show its time |
| No price data at all | Block "Same money back". Never invent a number. "Same tokens back" stays available with value shown as unavailable |
| Thin or manipulated pool | Use the most liquid pool that existed then; warn if liquidity is low |
| Price goes stale before signing | Quote expires after 60 seconds |
| API or RPC failure | Show the error and a retry button |
| Leaked API key | Keys stay on the server; `.env.example` has blanks |

## 7. Price rules
- **Original value** = token amount x USD price at block time x USD/INR at that time.
- **Same money back** = original INR value / current INR price of USDC.
- **Same tokens back** = original token amount.
- Round USDC to 6 decimals.
- This is the seller's chosen policy, not a legal ruling on what is owed.

## 8. Success criteria
- A judge can run it from the README.
- One devnet SOL payment is refunded end to end using devnet USDC mint `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU` or SOL.
- A second attempt on the same payment is blocked.
- A newcomer understands the choice screen without help.

## 9. Honest limits
Few sellers accept volatile tokens today. Duplicate protection covers refunds made through FairBack. Two devices signing at the same moment could still both succeed.
