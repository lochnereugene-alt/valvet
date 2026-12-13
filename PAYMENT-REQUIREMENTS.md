# Valvet payment requirements (non-negotiable)

These requirements govern every customer payment, coin top-up, and paid feature in Valvet.

## Required payment method

- Use South African PayShap / PayShap Request as the payment method.
- The payer must approve the request in their own bank's secure app.
- A payment is considered paid only after the bank/provider returns a final, authenticated successful/cleared status. PayShap is designed to clear in real time after authorisation; do not describe a request as paid merely because it was created, displayed, redirected, or accompanied by a screenshot.
- PayShap is a domestic South African ZAR rail. Do not silently substitute cards, ordinary EFT, crypto, wallets, or another gateway method. Customers outside supported South African PayShap banks cannot use this required payment route.

## Where funds must land

- Successful customer payments must credit the nominated bank account controlled by the Valvet merchant/business (or its verified owner where the bank contract expressly permits this).
- Do not route proceeds into an unrelated third-party wallet or payment-provider balance and later pay them out on a routine delayed settlement cycle.
- Before choosing any provider, obtain written confirmation of the exact fund flow: payer bank -> clearing/settlement destination -> Valvet's nominated bank account; whether the funds are immediately available there; transaction limits; fees; settlement timing; and reserve/hold rights.
- A real-time PayShap rail does not automatically mean an intermediary's merchant settlement to the nominated account is real-time. Verify both stages separately.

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
