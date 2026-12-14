# Valvet payment requirements (current direction — Standard Bank merchant route)

These requirements govern every customer payment, coin top-up, and paid feature in Valvet.

## Receiving account and merchant identity

- The proposed acquiring and settlement bank is Standard Bank. The merchant must apply for a Standard Bank business current account in the exact legal name of the CIPC-registered entity that owns and operates Valvet, then apply separately for Standard Bank eCommerce merchant acquiring/payment gateway facilities.
- The legal entity name, CIPC registration number, directors, beneficial owners, tax details, business address, website ownership and bank-account holder must be disclosed accurately and consistently during onboarding.
- Do not describe Bothas Payment Technologies as a registered company unless CIPC confirms that it is registered. If the application is made through an existing company, identify the exact registered company as the legal merchant and disclose any trading name accurately.
- A business bank account alone does not provide card acquiring, gateway/API access, or permission to process customer payments. Obtain written Standard Bank merchant approval for Valvet's exact business model and confirm settlement into the nominated business account.
- Do not put bank account numbers, online banking credentials, OTPs, API secrets, merchant passwords or private payment credentials in browser code, public repository files, chat messages or customer-facing pages.
- Add verified receiving-account details only through a protected server-side configuration process after the bank has approved the merchant.

## Required customer payment experience

- Offer only payment methods that Standard Bank has approved for this merchant and the customer's country/currency.
- International cards or other cross-border payment methods may be offered only if Standard Bank explicitly supports them, approves Valvet's exact business model and target markets, and states the authorisation and settlement timing.
- Do not label an ordinary EFT, SWIFT transfer, delayed bank transfer, payment screenshot, pending transaction or unverified redirect as an instant paid transaction.
- Clearly display which payment methods are available to each customer based on country, currency and eligibility.

## Authorisation is not settlement

- An immediate payment authorisation does not automatically mean proceeds are immediately available in the business bank account.
- Obtain written terms stating settlement schedule, cut-off times, weekends/public-holiday treatment, reserves/holds, refunds/chargebacks, fees, minimum payout thresholds and the settlement account.
- Do not guarantee same-minute or same-day availability unless Standard Bank confirms that exact arrangement in writing.

## Business-model approval

- Disclose Valvet accurately during merchant onboarding: an 18+ web app for fictional AI companions, with text-based roleplay and proposed one-time virtual coin purchases. Explain all actual features and content, including any adult-oriented material; do not disguise, misclassify or omit the nature of the service.
- Obtain written confirmation that Standard Bank permits this exact business category and content before taking live payments. Approval of card processing or a gateway does not itself approve Valvet's business category.
- Ask Standard Bank to confirm whether it supports the relevant digital-content category, virtual coin purchases, recurring or one-time billing (Valvet currently intends one-time purchases), refunds and cross-border customers.
- South African merchant approval does not automatically authorise acquiring or processing in every other country. Obtain country-by-country approval before international expansion.

## Secure payment fulfilment

- Do not credit coins, unlock features or fulfil an order from a front-end redirect, client-side success message, bank screenshot, email or customer claim.
- Verify final successful status server-side using Standard Bank's authenticated API and/or signed webhook. Verify webhook signatures, make fulfilment idempotent, and tie each payment to a unique order/reference.
- Maintain a durable payment ledger and reconciliation record. Keep merchant credentials server-side only.
- Implement refunds, duplicate notification handling, cancellations/expiry, fraud controls, customer support and reconciliation before enabling live payments.
- Keep checkout disabled until merchant approval, production credentials, receiving-account settlement, refund handling and end-to-end payment verification have been tested.

## Current known prototype status

- The current Valvet wallet is a browser-preview display, not a monetary wallet.
- The displayed R49, R199 and R449 coin packages are illustrative and require final approval.
- Checkout and live payment processing are not connected.
- No live AI model is connected; chat replies are samples.
- No server-side payment verification or coin-crediting service is implemented.
- Do not accept customer money or advertise the app as revenue-generating until these launch requirements are complete.

## Current payment route

1. Open/confirm a Standard Bank business account in the correct legal merchant name.
2. Apply separately for Standard Bank eCommerce merchant acquiring and gateway/API access.
3. Obtain written approval for Valvet's exact 18+ AI companion and virtual-coin business model.
4. Obtain technical documentation, test credentials, fee schedule, settlement terms and production approval.
5. Implement server-side checkout creation, signed webhook/API verification, an auditable coin ledger, refunds and reconciliation.
6. Complete end-to-end sandbox and low-value live tests before enabling customer checkout.
