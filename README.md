# Valvet

Valvet is an 18+ web-app prototype for fictional AI companions. Every companion is an AI character; the current experience does not use live human performers or real-person profiles.

This repository contains a product prototype and front-end foundation. It is **not yet a finished commercial service**.

## Separate campaign page

The standalone promotional page is [promo/index.html](./promo/index.html). It is not the Valvet app. The main app starts at the repository root `index.html` and loads `app.js`.

The campaign page can be hosted separately with Netlify using `promo` as its publish directory. It does not authenticate app users, verify payments, issue membership codes, credit coins, or activate accounts.

## Current prototype

- Responsive desktop and mobile interface.
- Sign-up, sign-in, password-reset and sign-out screens connected to Firebase Authentication.
- Firestore profile and conversation-history integration.
- Fictional AI companion discovery and profile cards.
- Simulated chat with sample replies (no live AI model is connected).
- Adults-only, text-only, non-graphic roleplay previews.
- Preview coin wallet and illustrative one-time coin packs; there is no production coin ledger or enabled checkout.
- Sign-in-first navigation and account screen.

## Functional status

| Area | Current status |
|---|---|
| Front-end and navigation | Prototype implemented |
| Firebase sign-up/sign-in | Integrated in source; Firebase project configuration and deployed runtime still need verification |
| Firestore profile/history | Client integration and restrictive rules are in source; deployed rules and live behavior need verification |
| Chat | Sample replies only; no live AI model |
| Conversation history | User messages are stored in each user's Firestore conversation path; assistant replies are samples |
| Coin wallet | Preview display only; no real balance or production ledger |
| Payments | PayPal Sandbox work exists separately in Supabase and is under end-to-end testing; no successful customer payment/coin credit is verified and no live checkout is approved |
| Owner/admin controls | Secure server-verified owner role not implemented |
| Age assurance | Self-confirmation only; independent age assurance is still required for launch assessment |

Do not advertise the app as revenue-generating or production-ready. Keep all customer checkout disabled until the complete identity, payment, ledger, age-assurance, moderation and legal controls are tested.

## Firebase project

The repository is configured for Firebase project `valvet-706ea`.

- `src/firebase.js` initializes the public Firebase web SDK from build-time `VITE_FIREBASE_*` variables.
- `firestore.rules` restricts customers to their own profile and conversation history.
- `.firebaserc` selects `valvet-706ea`.
- `firebase.json` configures Firebase Hosting to publish Vite's `dist/` folder.

Email/Password is used by the current source. Verify the Firebase project's Authentication provider, web-app configuration, authorized domains and published Firestore rules before treating account flows as live.

## PayPal / Supabase integration boundary

The Supabase PayPal Sandbox functions and this Firebase-authenticated frontend are currently separate systems. A Firebase ID token is not a Supabase Auth access token. Do not send a Firebase token to a Supabase function that expects Supabase Auth, and do not credit coins from a browser redirect or client-supplied status.

See [PAYPAL-SUPABASE-INTEGRATION.md](./PAYPAL-SUPABASE-INTEGRATION.md) for the verified integration gap and safe completion sequence. The previous EFT requirements in [PAYMENT-REQUIREMENTS.md](./PAYMENT-REQUIREMENTS.md) must be reconciled with the intended production payment method before launch; Sandbox testing does not authorize live payment collection.

## Analytics

PostHog EU browser analytics is integrated. To activate it, add the public project token as the GitHub Actions repository variable `VITE_POSTHOG_KEY`. See [POSTHOG-EU.md](./POSTHOG-EU.md).

## Build and deployment

- The production app is built from the repository root with `npm run build`.
- The GitHub Actions workflow now runs the build on pull requests to `main` and on pushes to `main`.
- Firebase deployment is a separate gated step. It runs only on `main` and only when the Firebase service-account secret and all required `VITE_FIREBASE_*` repository variables exist.
- The workflow uses Node.js 24.12.0 to satisfy the current Firebase SDK dependency engine requirements.
- A successful build is not proof that Firebase is configured, the app is deployed, or payments/chat are production-ready.

See [FIREBASE-HOSTING.md](./FIREBASE-HOSTING.md) for the exact deployment setup.

## Required before a commercial launch

1. Complete and verify the app identity integration with the chosen backend; do not mix Firebase and Supabase tokens.
2. Connect a real AI provider through a protected server-side endpoint. Keep provider keys out of browser code.
3. Implement secure owner/admin roles using server-verified authorization.
4. Build a server-controlled coin ledger with immutable transaction history, idempotency and fraud controls.
5. Complete a real Sandbox payment-to-wallet test, webhook signature verification, duplicate/replay tests and ownership checks. Obtain explicit approval for the production payment route before enabling live checkout.
6. Add independent age assurance appropriate to target markets, consent/boundary controls, reporting, blocking, moderation, published privacy policy, terms, refunds and legal review.
7. Define retention, deletion, access controls and backup procedures for private customer data.
8. Run security and end-to-end tests before accepting customers or payments.

**Never commit Firebase service-account keys, Supabase service-role keys, PayPal secrets, AI-provider secrets or passwords to this repository or browser JavaScript.**
