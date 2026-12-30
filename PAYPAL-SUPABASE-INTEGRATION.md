# VALVET PayPal Sandbox integration — implementation notes

Last reviewed: 2026-12-30

## Correct application branch

The active app direction is the Supabase migration branch `feature/build-valvet-s-first-supabase-only`, currently associated with draft PR #2. This is the correct source to continue from, not the older Firebase-only `main` snapshot.

The web client in this branch imports `@supabase/supabase-js` and uses Supabase Auth. The PayPal Edge Functions also validate the bearer token through Supabase Auth's `/auth/v1/user` endpoint, so the identity model is compatible in principle. The earlier Firebase-vs-Supabase mismatch applies to the old `main` branch, not this migration branch.

The web wallet is still a preview. The app UI does not yet call the checkout/capture functions or display a server-calculated wallet balance. A Sandbox payment cannot be tested end-to-end from the UI until that vertical slice is implemented.

## Deployed backend observed

Supabase project: `rgstwxiivigedgbhhhed` (`sa-east-1`).

These Edge Functions were observed as ACTIVE:

| Function | Observed deployed version | Purpose |
|---|---:|---|
| `create-coin-checkout` | 10 | Validates the Supabase user, creates a pending order and PayPal order, returns approval URL |
| `capture-coin-order` | 9 | Validates user/order ownership, captures PayPal order, checks amount/currency/reference and invokes the credit RPC |
| `paypal-coin-webhook` | 9 | Verifies PayPal signature and processes completed capture events |
| `paypal-coin-return` | 9 | Captures/validates the order after the PayPal redirect and invokes the credit RPC |

The corresponding function source files and `supabase/config.toml` have now been added to this GitHub branch so the deployed implementation is reviewable and version-controlled. **These GitHub changes have not been deployed to Supabase yet.**

The browser-callable checkout and capture functions now handle CORS preflight. All four tracked functions fail closed unless `PAYPAL_ENVIRONMENT=sandbox`; they do not silently fall back to the live PayPal API.

## Package and price

The currently confirmed test package is **100 coins for US$5.00 USD**.

Required protected Supabase secrets/configuration:

- `PAYPAL_CLIENT_ID` — Sandbox REST app client ID
- `PAYPAL_CLIENT_SECRET` — Sandbox REST app secret
- `PAYPAL_ENVIRONMENT` — exactly `sandbox`
- `PAYPAL_WEBHOOK_ID` — PayPal Sandbox webhook ID
- `VALVET_100_COIN_AMOUNT` — exactly `5.00`
- `VALVET_100_COIN_CURRENCY` — exactly `USD`
- Supabase-provided `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`

Never store any of these secret values in GitHub source, Vite variables, mobile build arguments, screenshots or chat. The Supabase service-role key must remain server-side.

## Webhook fallback defect fixed in tracked source

The deployed checkout function sets:
- PayPal purchase-unit `custom_id` = bare order UUID.
- PayPal `invoice_id` = `VL-<order UUID>`.

The previously deployed webhook selected `custom_id` or `invoice_id`, then validated the result as a bare UUID. If a capture event omitted `custom_id` and included only `invoice_id`, the `VL-` prefix caused a valid payment event to be rejected without crediting coins.

The tracked `paypal-coin-webhook` source now strips the known `VL-` prefix before UUID validation. This correction is in GitHub only; the active deployed webhook remains on its earlier version until the reviewed source is deployed and tested.

## Live database vs tracked migration drift

A read-only inspection of the connected database found additional payment columns not present in the initial tracked migration:

- `coin_orders.paypal_order_id`
- `coin_orders.paypal_capture_id`
- `coin_orders.credited_at`
- `wallet_transactions.provider_event_id`

The live database therefore contains later schema changes that are not yet represented by a committed migration file. Add a proper follow-up migration using the Supabase CLI before treating this repository as a reproducible source for a fresh environment. Do not edit an already-applied initial migration to hide the drift.

The live `credit_valvet_paypal_coin_order` RPC is SECURITY DEFINER and currently grants EXECUTE to `service_role` only; read-only privilege checks confirmed `anon` and `authenticated` cannot execute it. It locks the order, accepts only pending `coins_100` orders, marks the order paid, and inserts the 100-coin ledger transaction with a unique capture-based idempotency key. Its use of deprecated `auth.role()` should be reviewed in a later controlled migration; do not weaken the service-role-only execution boundary.

## Current payment evidence

A fresh read-only database count returned:

- `coin_orders`: 0 rows
- `wallet_transactions`: 0 rows

No successful payment or coin credit has been demonstrated yet. A GET request to the webhook returning 405 is expected because PayPal webhooks use POST; it is not evidence of a failed payment.

## Required end-to-end acceptance test

1. Configure the web app's public Supabase URL and publishable key in the hosting environment.
2. Sign in using a verified Supabase test account.
3. Connect the wallet UI to the authenticated checkout Edge Function; the browser must send the user's Supabase session token, never the service-role key.
4. Create a checkout for exactly 100 coins / US$5.00 USD.
5. Approve with a PayPal Sandbox buyer.
6. Verify the capture API and/or signed webhook credits exactly 100 coins once.
7. Refresh the wallet from the server-owned ledger and confirm the displayed balance.
8. Replay the same webhook and confirm there is no duplicate credit.
9. Test the invoice-only `VL-UUID` fallback, invalid signatures, wrong amount/currency, failed/cancelled capture, unknown order, and another user's order.
10. Confirm pending/failed orders never credit coins.

Keep checkout disabled and remain in Sandbox until all checks pass. Do not switch to live PayPal or accept customer money without explicit production approval and separate legal/provider readiness.
