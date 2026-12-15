# VALVET payment requirements — temporary Standard Bank EFT only

These requirements govern every customer payment, coin top-up, and paid feature in Valvet.

## Current approved temporary route

The owner has confirmed that Standard Bank has approved use of their personal Standard Bank account for VALVET payments, **EFT only**. This is a temporary manual-reconciliation arrangement, not a card gateway or instant payment integration.

- Receiving bank: Standard Bank.
- The account number and other banking details are intentionally not stored in this repository, browser code, build variables, logs, or public documentation. If required for the approved EFT flow, add them only to protected server-side Netlify environment configuration after verifying the account details.
- Do not offer card payments, Google Pay, Paystack, instant EFT, debit orders, subscriptions, or any other method under this temporary arrangement.
- Do not claim that Standard Bank eCommerce is connected. A future Standard Bank merchant gateway remains a separate option requiring its own written approval and implementation.

## Customer EFT flow

1. A signed-in customer selects a coin pack from the server-controlled catalogue.
2. A trusted server endpoint validates the Firebase ID token and creates a pending order with a unique, high-entropy VALVET payment reference, fixed amount, coin quantity, customer UID, creation time and expiry.
3. The server returns the EFT instructions over HTTPS only after the order is created. Receiving-account details must come from protected server-side environment variables, never from Vite/build-time variables or frontend source.
4. The customer makes an EFT using the exact unique reference. A customer clicking “I have paid”, uploading proof, or sending a screenshot changes the order to a customer-claimed/pending-review state only.
5. The owner independently checks the Standard Bank account transaction record and matches the exact amount and reference.
6. Only an authorized server-side/manual approval process may mark the order paid and credit coins. The credit must be atomic, idempotent and recorded in an immutable ledger. Duplicate approval must never credit twice.
7. Underpayments, overpayments, unmatched deposits, expired orders, reversals and refunds remain on hold for manual handling. Do not automatically grant coins for a partial or ambiguous payment.

## Non-negotiable security controls

- Never credit coins from a bank email, screenshot, customer claim, redirect, client-side status, or unverified webhook.
- The existing bank-email webhook is candidate-only: it may record a deposit candidate for investigation, but must never approve an order or alter a wallet.
- Firestore clients must not create or update EFT orders, ledger entries, wallet balances, bank-deposit candidates or webhook replay tokens.
- Never trust amount, coin quantity, UID, reference or payment status supplied by the browser. Derive them server-side.
- Use Firebase Admin on the server to validate ID tokens and perform order writes. Never expose Firebase service-account credentials.
- Keep account details and all secrets server-side. Do not commit them to GitHub, expose them in the browser bundle, or paste credentials into chat.
- If server configuration is missing, fail closed and keep checkout unavailable.
- Do not create a public admin approval endpoint. Manual approval requires a real server-verified administrator identity/authorization mechanism. Until one exists, review the bank statement and keep orders pending; do not expose a client-side shortcut to credit coins.

## Environment configuration required

Set these only in the Netlify site's protected environment settings, scoped to Functions:

- `VALVET_EFT_BANK` = `Standard Bank`
- `VALVET_EFT_ACCOUNT_HOLDER` = the verified account-holder name
- `VALVET_EFT_ACCOUNT_NUMBER` = the verified receiving account number
- `VALVET_EFT_ACCOUNT_TYPE` = the verified account type
- `VALVET_EFT_BRANCH_CODE` = the verified branch code

The environment update attempt through the connected Netlify account returned HTTP 403. Therefore these values have **not** been installed or verified in Netlify. Do not assume that setting exists.

## Future Standard Bank merchant gateway

The future card-payment gateway may be Standard Bank eCommerce only after the bank separately approves merchant acquiring/API access, confirms acceptance of VALVET's exact business model (including fictional AI companion services and virtual coins), issues production credentials, confirms settlement and refund/chargeback terms, and successful end-to-end tests are completed. The existing personal-account EFT approval does not itself authorize card processing. A bank account alone is not a payment gateway.

## Current prototype and launch status

- The wallet currently displays illustrative packs: 100 coins R49, 550 coins R199, and 1,500 coins R449.
- Checkout buttons remain disabled. No EFT order-creation or verified coin-crediting flow is currently connected in the deployed app.
- The existing bank-email webhook only creates candidate records; it does not credit wallets.
- No secure server-verified administrator approval workflow is confirmed.
- Chat replies are samples; no live AI model is connected.
- The current Firebase GitHub Actions run can report a successful build while skipping Firebase deployment if its service-account secret is missing.
- Recent Netlify production deploy attempts were skipped because account credit usage was exceeded. The current source changes are therefore not confirmed live.
- The temporary Standard Bank EFT receiving arrangement is confirmed by the owner, but checkout must remain disabled until the server endpoint, protected environment variables, manual approval/ledger process, deployment and end-to-end tests are complete.

**Do not advertise VALVET as a paid production service or accept customer money until all of those controls have passed.**
