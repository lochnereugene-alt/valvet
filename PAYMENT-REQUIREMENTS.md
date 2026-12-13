# Valvet payment requirements (non-negotiable)

These requirements govern every customer payment, coin top-up, and paid feature in Valvet.

## Required payment method

- Use South African PayShap / PayShap Request as the payment method.
- The payer must approve the request in their own bank's secure app.
- A payment is considered paid only after the bank/provider returns a final, authenticated successful/cleared status. PayShap is designed to clear in real time after authorisation; do not describe a request as paid merely because it was created, displayed, redirected, or accompanied by a screenshot.
- PayShap is a domestic South African ZAR rail. Do not silently substitute cards, ordinary EFT, crypto, wallets, or another gateway method. Customers outside supported South African PayShap banks cannot use this required payment route.

## Where funds must land — Standard Bank is mandatory

- All customer payments must be processed through Standard Bank's approved corporate PayShap / PayShap Request arrangement.
- The final receiving account must be the nominated Standard Bank account controlled by the Valvet merchant/business (or its verified owner only where Standard Bank's written merchant agreement permits this).
- The expected flow is: customer approves a PayShap request in their own participating bank -> PayShap interbank clearing -> payment is credited and visible in the nominated Standard Bank account, with bank-confirmed status available to Valvet for reconciliation.
- The acceptance requirement is immediate posting/availability in the nominated Standard Bank account after successful authorisation and clearing, not merely a "successful" API response or a later payout from an intermediary wallet.
- Do not route proceeds into an unrelated third-party wallet or payment-provider balance and later pay them out on a routine delayed settlement cycle.
- Before production activation, obtain written confirmation from Standard Bank of the exact merchant product and fund flow, the receiving account that will be credited, what "immediate posting" means for that account, transaction and daily limits, fees, charges, any reserves/holds, and availability for Valvet's exact 18+ AI-companion model.
- Standard Bank's published Rapid Payments Platform / PayShap for Corporates information describes receiving instant payments with immediate posting and notification. This is the target product behaviour, but Valvet's own merchant access, nominated-account configuration and business-category approval still require direct bank confirmation.

## Secure fulfilment

- Do not credit coins, unlock features, or fulfil an order from a front-end redirect, client-side success message, bank screenshot, email, or customer claim.
- Verify the final status server-side using the bank/provider API, signed webhook, and/or status query. Make the fulfilment operation idempotent and tie it to a unique order/payment reference.
- Store a durable payment ledger and reconciliation record. Keep merchant API credentials server-side only. Implement refunds, duplicate notification handling, cancellation/expiry, fraud controls, and customer support before enabling live payments.
- Keep purchases disabled until production credentials, bank approval, refund handling, and webhook/status verification have been tested end-to-end.

## Business-model approval

- Disclose Valvet accurately during merchant onboarding: an 18+ web app for fictional AI companions, with text-based roleplay and proposed one-time coin purchases. Do not describe it as ordinary retail or omit its 18+ content.
- Obtain written confirmation that the bank/payment provider accepts the exact AI-companion and 18+ content model before processing live transactions. A provider's support for PayShap alone does not mean it approves Valvet's business category.
- Do not use a provider whose published rules prohibit the service Valvet actually sells.

## Candidate to investigate first

Standard Bank publishes a Merchant PayShap Request API and Merchant Proxy Management API. Its corporate PayShap Request description says authorised requests clear in real time. Eligibility, business-account requirements, settlement destination, commercial terms, limits, and written approval of Valvet's exact business model must still be confirmed directly with the bank before implementation.

Official references:
- https://developer.standardbank.co.za/product/14443
- https://developer.standardbank.co.za/
- https://corporateandinvestment.standardbank.com/cib/global/who-we-are/about-us/news/standard-bank-pioneers-realtime-payment-requests-for-businesses-with-launch-of-payshap-request-for-corporates
