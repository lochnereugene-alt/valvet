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
- Web sign-up/sign-in/password reset and chat-history persistence use Supabase.
- Flutter Android sign-up/sign-in, password-reset email and session persistence now use Supabase; Firebase mobile dependencies are removed from the app source.
- Browser and Android clients use only the project URL and public publishable key. No service-role key or provider secrets are used in client code.

## Previously verified on the connected Supabase project
- Migration applied successfully.
- Five expected core tables found.
- Ten RLS policies found.
- RLS enabled on the core tables.
- Security issue check completed with no findings reported at the time of that check.

## Remaining before a testable release
1. Add `VITE_SUPABASE_PUBLISHABLE_KEY` to the Netlify environment for the web app.
2. Add GitHub Actions repository variables `VALVET_SUPABASE_URL` and `VALVET_SUPABASE_PUBLISHABLE_KEY` for Android CI.
3. Run clean web and Android builds, then test email sign-up, confirmation, sign-in, password reset and sign-out on real devices/browsers.
4. Android conversation list and user-message persistence are now wired to the existing Supabase tables; verify RLS ownership boundaries on a real device.
5. Remove obsolete Firebase source/configuration and legacy deployment docs only after the Supabase web and Android cutover is verified.
6. The protected `companion-chat` Edge Function now uses the OpenAI Responses API with input/output moderation and server-side persistence. Add `OPENAI_API_KEY` as a Supabase Edge Function secret (optional `VALVET_OPENAI_MODEL`, default `gpt-6.3-astra`), deploy the function, and complete live integration tests. PayPal Sandbox checkout/webhook source and a server-only 100-coin credit function are tracked but not deployed.
7. Keep coin checkout and all real-money payment flows disabled until payment verification, idempotency and ledger-credit tests pass.
8. Implement independent age assurance, moderation/reporting, privacy controls and legal review before public launch.

This is still a staged migration, not a finished commercial service. Do not advertise live AI or working payments.
