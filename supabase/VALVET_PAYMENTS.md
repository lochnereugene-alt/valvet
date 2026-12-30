# VALVET 100-coin PayPal checkout

The mobile Wallet tab starts a server-created PayPal Orders v2 checkout. The user is authenticated before an order is created. The order UUID is sent to PayPal as `purchase_units[0].custom_id` and `invoice_id`, so the completed capture can be reconciled to exactly one VALVET account.

## Deployed Supabase functions

- `create-coin-checkout` — authenticated member creates a pending 100-coin order and receives a PayPal approval URL.
- `paypal-coin-return` — PayPal return endpoint captures the approved order, validates the capture amount/currency/reference and credits the ledger.
- `paypal-coin-webhook` — verifies PayPal's webhook signature and processes `PAYMENT.CAPTURE.COMPLETED`. Duplicate deliveries are idempotent.
- `capture-coin-order` — authenticated capture helper for a client that already has the PayPal order reference.

The SQL migration `20261230120000_valvet_paypal_100_coin_fulfilment.sql` adds capture/event references and a service-role-only, row-locked ledger-credit function. A separate migration adds the PayPal order ID.

## Required Supabase Edge Function secrets

Set these in Supabase Project Settings → Edge Functions → Secrets. Do not commit them or send them in chat.

- `PAYPAL_CLIENT_ID` — PayPal REST app client ID.
- `PAYPAL_CLIENT_SECRET` — PayPal REST app secret.
- `PAYPAL_WEBHOOK_ID` — webhook ID registered against the live or sandbox PayPal app.
- `PAYPAL_ENVIRONMENT` — `live` or `sandbox`.
- `VALVET_100_COIN_AMOUNT` — exact fixed PayPal amount for the 100-coin pack, as a decimal string (for example `4.99`; use the actual configured product price).
- `VALVET_100_COIN_CURRENCY` — exact ISO currency code configured for that pack (for example `USD` or `ZAR`).

Supabase provides `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions. Never expose the service-role key in the app.

## PayPal webhook registration

Register the deployed endpoint:

`https://rgstwxiivigedgbhhhed.supabase.co/functions/v1/paypal-coin-webhook`

Subscribe to `PAYMENT.CAPTURE.COMPLETED`. The webhook verifies every event with PayPal's verification API before it can credit coins. Configure the webhook ID from that exact PayPal app as `PAYPAL_WEBHOOK_ID`.

## Important

The supplied static PayPal payment link cannot safely bind a unique VALVET member/order reference. The app therefore uses PayPal Orders API checkout instead of the static URL. The price/currency secrets must match the exact pack price in PayPal. Until all secrets and the real price/currency are configured, checkout returns a configuration error and no coins are issued. Test in PayPal sandbox before switching to live.
