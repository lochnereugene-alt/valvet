# VALVET Supabase migration status

## Authority and project
- Supabase project: `velvet-companions`
- Project ref: `rgstwxiivigedgbhhhed`
- Region: `sa-east-1`
- Supabase is the sole intended authority for authentication, user data, authorization, AI server functions, wallet and payment records.

## Implemented in this branch
- Initial migration: `supabase/migrations/20261220170000_valvet_secure_core.sql`
- Tables: `profiles`, `conversations`, `messages`, `coin_orders`, `wallet_transactions`.
- Row Level Security enabled on all five tables.
- Ten ownership/role policies installed.
- Users can read their own data, update only their own basic profile, create their own conversations and user-authored messages, and create pending coin-order requests.
- Clients cannot create assistant messages, change payment status, set order prices/coin amounts, or write wallet ledger entries.
- Wallet ledger is append-only from the client perspective; payment verification and ledger credits require a trusted server-side Edge Function.
- Web sign-up/sign-in/password reset and chat history code switched to Supabase Auth and Postgres.
- Browser client reads only the Supabase URL and publishable key. No service-role key or provider secrets are used in browser code.

## Verified on the connected Supabase project
- Migration applied successfully.
- Five expected core tables found.
- Ten RLS policies found.
- RLS enabled on the core tables.
- Security issue check completed with no findings reported at the time of this check.

## Still not production-ready
1. Add the Supabase publishable key to the hosting environment as `VITE_SUPABASE_PUBLISHABLE_KEY`; the URL is `https://rgstwxiivigedgbhhhed.supabase.co`.
2. Complete a clean install/build and browser sign-up, email confirmation, sign-in, profile, conversation and RLS negative tests.
3. Migrate the Flutter Android client from Firebase to Supabase before shipping a new Android build.
4. Remove obsolete Firebase source/configuration and Firebase deployment workflows after web and mobile cutover is verified.
5. Add protected Edge Functions for real AI conversations, moderation and server-controlled wallet/payment processing.
6. Keep coin checkout and all real-money payment flows disabled until payment verification, idempotency and ledger credit tests pass.
7. Implement independent age assurance, moderation/reporting, privacy controls and legal review before public launch.

This branch is a staged migration. It must be reviewed and tested before merging. Do not advertise the current app as having live AI or working payments.
