# VALVET PayPal Sandbox and Supabase integration status

Last reviewed: 2026-12-30

## Current application architecture in GitHub

The app in this repository currently uses:

- Vite browser application at the repository root.
- Firebase Authentication for sign-up, sign-in and user sessions.
- Cloud Firestore for user profiles and conversation history.
- No Supabase JavaScript client dependency or Supabase Auth integration is present in the current app source.
- No live AI provider is connected; chat responses are sample strings generated in `app.js`.

The separate campaign page in `promo/index.html` is not the app and does not implement user authentication or coin crediting.

## Current Supabase Sandbox backend evidence

The Supabase project `rgstwxiivigedgbhhhed` currently has these Edge Functions marked ACTIVE:

| Function | Current role |
|---|---|
| `create-coin-checkout` | Authenticates a Supabase user, creates a pending `coin_orders` row and a PayPal Sandbox order, then returns the approval URL |
| `capture-coin-order` | Authenticates the same Supabase user, checks order ownership, captures the PayPal order, validates amount/currency/reference and calls the coin-credit RPC |
| `paypal-coin-webhook` | Verifies PayPal webhook signatures and processes completed captures |
| `paypal-coin-return` | Handles the PayPal return URL |

The intended package is **100 coins for US$5.00 (USD)**. The PayPal integration is Sandbox-only while testing. Active functions do not prove that a customer has successfully paid or received coins.

## Blocking integration mismatch

The current GitHub app signs customers in with Firebase Authentication. The Supabase checkout and capture functions manually validate the incoming bearer token by calling the Supabase Auth `/auth/v1/user` endpoint. A Firebase ID token is not a Supabase Auth access token.

Therefore the existing Firebase session cannot be passed directly to these functions. The app currently has no Supabase Auth client or configured Supabase public URL/key. A checkout call from the current app would fail authentication even if the PayPal secrets are configured correctly.

Before connecting the UI to checkout, choose and implement one secure identity path:

1. **Supabase Auth becomes the app identity provider.** Migrate sign-up, sign-in, verification, password reset and session handling deliberately, then map the Supabase user ID to wallet/orders. Preserve any existing Firebase users/data with an explicit migration plan; do not silently create duplicate identities.
2. **A trusted server-side identity bridge is built.** It must verify Firebase ID tokens with Firebase Admin, map the verified Firebase UID to a stable Supabase user, and authorize each order operation server-side. Do not simply disable authentication or trust a UID supplied by the browser.

Do not expose the Supabase service-role key in the browser. Only a publishable/anon key may be used client-side, with correct RLS and user-scoped access.

## PayPal webhook issue found during source inspection

The current `create-coin-checkout` function sets the PayPal purchase-unit `custom_id` to the bare order UUID and sets `invoice_id` to `VL-<order UUID>`.

The current webhook handler chooses `custom_id` or, if absent, `invoice_id`, then validates the chosen value as a bare UUID. If PayPal's capture event omits `custom_id` and supplies only the configured `invoice_id`, the `VL-` prefix fails the UUID check and the webhook returns an uncredited response. This fallback needs a regression-tested correction in the Supabase Edge Function before relying on webhook-only crediting.

The capture API path separately validates the PayPal capture and order's `custom_id`; that does not eliminate the webhook fallback issue.

## Secret and transaction status

- The secret names for PayPal/Supabase have been configured in the Supabase dashboard according to the setup work, but the dashboard exposes only digests. Their values and correctness cannot be verified from the repository.
- Never copy secret values into GitHub files, GitHub Actions variables, frontend `VITE_*` values, screenshots or chat.
- Previous database inspection showed no `coin_orders` and no `wallet_transactions` rows. No successful payment/credit has been demonstrated yet.
- A GET request to the webhook returning HTTP 405 is expected because the webhook accepts POST; it is not evidence of a failed PayPal payment.
- Only a PayPal-verified completed capture, matched to the correct pending order and amount/currency, may credit coins. The credit operation must remain atomic and idempotent.

## Required end-to-end tests before launch

1. Sign up and verify a test user using the selected identity architecture.
2. Create a 100-coin Sandbox checkout for exactly US$5.00 USD.
3. Approve the payment with a PayPal Sandbox buyer account.
4. Capture the order and confirm the wallet increases by exactly 100 coins once.
5. Confirm the `coin_orders` and `wallet_transactions` rows agree and belong to the signed-in user.
6. Deliver the same webhook more than once and confirm no duplicate credit.
7. Test missing/invalid webhook signatures, mismatched amount, mismatched currency, failed/cancelled capture, unknown order ID, and a different user's order.
8. Test the webhook's `invoice_id` fallback when `custom_id` is absent.
9. Confirm failed or pending orders never credit coins.
10. Only after all Sandbox tests pass, obtain explicit production-payment approval and install production credentials through protected server-side secrets.

## Payment-method decision still required

The older `PAYMENT-REQUIREMENTS.md` describes a temporary Standard Bank EFT-only route. The newer technical work uses PayPal Sandbox. These are different payment plans. Keep both clearly labelled as non-production until the owner confirms which payment method is approved for launch and the corresponding business, refund, chargeback and legal requirements are satisfied.

**Current status: app prototype + separate PayPal Sandbox backend; identity integration incomplete; webhook fallback defect identified; no verified payment; not production-ready.**
