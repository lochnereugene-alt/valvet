# VALVET

**Business owner:** Real Irrigation Technologies trading as VALVET (Velvet Companions). The owner is Eugene Botha.

**Planned pricing:** US$15 one-time sign-up fee plus a separate US$20 one-time purchase. Neither is recurring. These are proposed prices only; checkout remains disabled until legal, age-assurance, provider-approval and payment-security gates are completed.

VALVET is an 18+ prototype for fictional AI companions. Every companion is an AI character; the current experience does not use live human performers or real-person profiles.

This repository contains a product prototype and staged Supabase migration. It is **not yet a finished commercial service**.

## Applications

- Web client: responsive Vite application in the repository root.
- Android client: Flutter application in `mobile/`.
- Backend: Supabase project `rgstwxiivigedgbhhhed` in `sa-east-1`.

Both web and Android authentication are being moved to Supabase. Browser and mobile clients must use only the public publishable key; never put a Supabase secret/service-role key, AI key or payment secret in client code.

## Current prototype

- Sign-up, sign-in, password-reset and sign-out.
- Supabase Auth and Row Level Security for account data.
- Fictional AI companion discovery and profile cards.
- Android chat is wired to the protected, moderated OpenAI Responses API Edge Function; live replies remain unavailable until its secret is configured, the function is deployed, and end-to-end tests pass.
- Adults-only, text-only, non-graphic roleplay previews.
- Preview coin wallet and illustrative one-time coin packs; checkout is disabled.
- Sign-in-first navigation.
- Android sign-up now requires acceptance of the in-app legal draft and records the accepted document version in sign-up metadata.
- In-app legal screen includes ownership, Terms & Conditions, privacy/POPIA, subscription, cancellation, refunds, coins and acceptable-use disclosures.

## Functional status

| Area | Current status |
|---|---|
| Web front-end | Prototype implemented |
| Web authentication | Supabase Auth integration in the migration branch; hosting publishable key still required |
| Android authentication | Supabase Auth integration added in the migration branch; CI configuration and device testing remain |
| Profile and conversation schema | Supabase migration created; RLS policies protect user-owned records |
| Chat | Android uses a protected, moderated OpenAI Responses API Edge Function; activation requires the server secret and deployment; no live service has been verified |
| Conversation persistence | Web and Android clients store user-authored messages in Supabase; Android conversation list and message history are wired |
| Wallet | Android reads balance and transaction history from the RLS-protected server ledger; purchases remain disabled by default |
| Payments | PayPal Sandbox Edge Function source and a server-only idempotent 100-coin credit migration are tracked; deployment and end-to-end Sandbox verification remain outstanding; app checkout is disabled by default |
| Admin controls | Server-verified owner/admin roles not implemented |
| Age assurance | Self-attestation only; independent age assurance is still required before commercial launch |

Do not advertise VALVET as production-ready, revenue-generating, or as having live AI or working payments.

## Supabase setup

Project URL: `https://rgstwxiivigedgbhhhed.supabase.co`

### Web

Configure these Netlify environment variables:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

The same values can be used in local `.env` development. The publishable key is intended for client use; database security must come from the RLS policies.

### Android

Configure these GitHub Actions repository variables under Settings → Secrets and variables → Actions → Variables:

- `VALVET_SUPABASE_URL`
- `VALVET_SUPABASE_PUBLISHABLE_KEY`

The Android workflow validates these values, runs `flutter pub get`, analyzes the app, and builds a release APK. The resulting APK is uploaded as a GitHub Actions artifact. See [mobile/README.md](./mobile/README.md).

## Data security

The migration in `supabase/migrations/` creates:

- `profiles`
- `conversations`
- `messages`
- `coin_orders`
- `wallet_transactions`

RLS is enabled on all five tables. Clients can create user-authored messages and pending coin-order requests, but cannot create assistant messages, change order/payment state, set order amounts or coins, or write wallet ledger entries. Payment verification and ledger credits must be implemented in trusted server-side functions.

See [SUPABASE-STATUS.md](./SUPABASE-STATUS.md) for the migration status and remaining gates.

## Standalone campaign pages

- [promo/index.html](./promo/index.html) is the separate product campaign page.
- [fundraiser/index.html](./fundraiser/index.html) is a separate family fundraiser page.

Keep campaign and fundraiser content separate from the VALVET application. Do not change the main app's hosting publish directory when deploying either standalone page.

## Analytics

PostHog EU browser analytics is integrated. The public project token can be configured with the GitHub Actions variable `VITE_POSTHOG_KEY`. See [POSTHOG-EU.md](./POSTHOG-EU.md).

## Required before commercial launch

1. Complete web and Android Supabase configuration and test email confirmation, sign-in, password reset and sign-out.
2. Wire Android conversation and message screens to Supabase and test RLS ownership boundaries.
3. Deploy the protected `companion-chat` Edge Function after adding `OPENAI_API_KEY` as a Supabase Edge Function secret; keep provider keys off clients and complete live integration tests.
4. Implement a server-controlled coin ledger and verified PayPal payment workflow with signature verification, idempotency and tested crediting. Keep checkout disabled until then.
5. Implement independent age assurance, consent and boundary controls, reporting, blocking and moderation.
6. Complete privacy, retention, deletion, backup and access-control procedures and South African legal review. The Android legal text is a working draft; verify the CIPC legal name/address and replace the support-contact placeholders before launch.
7. Run security, accessibility, reliability and real-device tests before accepting customers.

**Never commit service-account keys, Supabase secret/service-role keys, AI-provider secrets, payment secrets or passwords to this repository or browser/mobile code.**
