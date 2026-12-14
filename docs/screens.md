# FairBack Screens

Mobile first, one column, one main button per screen. Plain words, large numbers. Addresses are shortened with a copy button. "Price data by CoinGecko" appears wherever prices are shown.

Every screen and receipt says: "Devnet payment, priced at mainnet market rates. No real funds."

## 1. Home (`/`)
- Headline: **Paid in crypto, returned fairly.**
- One line: "Price moved since the sale? See both refund options before you send."
- Button: **Connect shop wallet**
- Link: See an example receipt (a real past refund)

## 2. Find payment
- Input: "Paste the payment signature"
- Button: **Check payment**
- Loading: "Reading the payment from Solana"
- Errors: not found / failed / not finalized / not received by this wallet / unsupported transaction type / already refunded (links to receipt)

## 3. Payment found
- "Verified on Solana"
- SOL amount, sender, date and time
- **Worth then ₹___** and **Worth now ₹___**
- "Closest price used: [time]"
- Button: **Choose refund**

## 4. Choose refund
Two large cards:
- **Same money back:** "Customer gets ₹___ as ___ USDC"
- **Same tokens back:** "Customer gets ___ SOL, worth ₹___ today"

One sentence under them: "The token is down 30% since the sale." (use the real figure and direction)
A card with too little balance is disabled and says what is missing.

## 5. Confirm
- Amount, token, recipient, note that a network fee applies
- Checkbox: "The customer paid from their own wallet, not an exchange."
- Checkbox: "I have not already refunded this another way."
- Quote countdown (60 s), then **Refresh price**
- Button: **Sign refund** (disabled until both are ticked)
- States: waiting for wallet / confirming / rejected / failed, retry

## 6. Receipt (`/r/[refundSignature]`)
- **Refunded** badge and the policy used
- Original payment: tokens, INR value, time
- Refund: amount, INR value, time
- Both explorer links
- Button: **Copy receipt link**
- Small print: "Shows what happened on-chain. It does not decide what is legally owed."
- Invalid link: "This is not a FairBack refund."
