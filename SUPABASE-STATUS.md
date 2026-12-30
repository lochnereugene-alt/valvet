# VALVET Supabase migration status

## Authority and project
- Supabase project: `velvet-companions`
- Project ref: `rgstwxiivigedgbhhhed`
- Region: `sa-east-1`
- Supabase is the intended authority for authentication, user data, authorization, AI server functions, wallet and payment records.

## Implemented in this branch
- Initial migration: `supabase/migrations/20261220170000_valvet_secure_core.sql`.
- Core tables: `profiles`, `conversations`, `messages`, `coin_orders`, `wallet_transactions`.
- Row Level Security enabled on all five tables.
- Ten ownership and role policies installed.
- Users can read their own data, update only their own basic profile, create their own conversations and user-authored messages, and create pending coin-order requests.
- Clients cannot create assistant messages, change payment status, set order prices/coin amounts, or write wallet ledger entries.
- Web sign-up/sign-in/password reset and chat-history persistence use Supabase Auth.
- Flutter Android sign-up/sign-in, password-reset email and session persistence use Supabase; Android conversation/message persistence remains incomplete.
- Browser and Android clients use only the project URL and public publishable key. No service-role key or provider secrets are used in client code.
- Four PayPal Edge Functions are deployed and active in the connected project; their source and JWT verification configuration are now tracked under `supabase/functions/` and `supabase/config.toml`.
- Tracked checkout/capture functions manually validate the caller's Supabase Auth bearer token and include browser CORS preflight handling.
- Web wallet UI now calls the checkout function for the 100-coin / US$5.00 Sandbox package and reads the signed-in user's balance from their RLS-protected wallet ledger.
- A wallet refresh control and recent transaction history are included; no successful Sandbox payment has been verified yet.
- Tracked PayPal functions fail closed unless `PAYPAL_ENVIRONMENT=sandbox`; no live API fallback is permitted in this branch.
- The tracked webhook source normalizes the `VL-<UUID>` invoice fallback before UUID validation. The deployed webhook still requires an update before this fix is active.

## Previously verified on the connected Supabase project
- Migration applied successfully.
- Five expected core tables found.
- Ten RLS policies found.
- RLS enabled on the core tables.
- Security issue check completed with no findings reported at the time of that check.
- The live payment-credit RPC grants EXECUTE to `service_role` only; read-only checks confirmed `anon` and `authenticated` cannot execute it.
- Live database counts currently show 0 `coin_orders` and 0 `wallet_transactions` rows. No successful payment/credit has been proven.

## Known schema drift
The live database has payment columns not present in the initial tracked migration: `coin_orders.paypal_order_id`, `coin_orders.paypal_capture_id`, `coin_orders.credited_at`, and `wallet_transactions.provider_event_id`. Add a new follow-up migration with the Supabase CLI before treating the repository as reproducible for a fresh project. Do not rewrite the already-applied initial migration.

## Remaining before a testable release
1. Configure the web app's `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the hosting environment.
2. Add GitHub Actions Android variables `VALVET_SUPABASE_URL` and `VALVET_SUPABASE_PUBLISHABLE_KEY`; run the Android analyze/build workflow and install the APK on a test device.
3. Complete a clean web build on this branch and verify the actual result in GitHub Actions.
4. Complete browser testing of the web wallet checkout, PayPal redirect/return, ledger refresh and error states; do not trust a browser-supplied balance or payment status.
5. Wire Android conversation/message screens to the existing Supabase tables and test RLS ownership boundaries.
6. Add a reproducible migration for the payment columns already present in the live database.
7. Run the tracked Edge Function type-check and PayPal webhook reference regression test in GitHub Actions. Deploy the tracked webhook fallback/CORS/Sandbox-only corrections only after reviewing the exact diff; then run the complete PayPal Sandbox acceptance tests in [PAYPAL-SUPABASE-INTEGRATION.md](./PAYPAL-SUPABASE-INTEGRATION.md).
8. Add protected Edge Functions for real AI conversations and moderation.
9. Implement independent age assurance, moderation/reporting, privacy controls and legal review before public launch.

This is still a staged migration, not a finished commercial service. Do not advertise live AI or working payments.
