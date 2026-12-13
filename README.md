# Valvet

Valvet is an 18+ web-app prototype for fictional AI companions. Every companion is an AI character; the current experience does not use live human performers or real-person profiles.

This repository contains a product prototype and front-end foundation. It is **not yet a finished commercial service**.

## Current prototype

- Responsive interface for desktop and mobile.
- Sign-up, sign-in, password-reset and sign-out screens connected to Firebase Authentication.
- Firestore profile integration for each signed-in customer's own `users/{uid}` document.
- Fictional AI companion discovery and profile cards.
- Simulated chat with sample replies (no live AI model is connected).
- Adults-only, text-only, non-graphic roleplay previews.
- Tone and boundary selector for adult roleplay.
- Preview coin wallet and illustrative one-time coin packs. No subscription or payment checkout is implemented.
- Sign-in-first navigation and account screen.

## Functional status

| Area | Current status |
|---|---|
| Front-end and navigation | Prototype implemented |
| Firebase sign-up/sign-in | Integrated; requires Email/Password provider enabled |
| Firestore profile | Code writes `users/{uid}`; requires `firestore.rules` to be published |
| Chat | Sample replies only; no live AI provider |
| Conversation history | Browser-local preview state; not secure cloud storage |
| Coin wallet | Browser demo balance only; not real value |
| Payments | Not connected; do not take payments |
| Owner/admin controls | Secure server-verified owner role not implemented |
| Age assurance | Self-confirmation only; not independent verification |

Do not advertise the app as revenue-generating or production-ready.

## Firebase project

The repository is configured for Firebase project `valvet-7efe4`.

- `src/firebase.js` contains the public web-app configuration; it is not a service-account key.
- `firestore.rules` restricts customers to their own basic profile.
- `.firebaserc` selects the correct project.
- `firebase.json` configures Firebase Hosting to publish Vite's `dist/` folder.

Enable **Authentication → Sign-in method → Email/Password** in Firebase Console and publish the contents of `firestore.rules` in Firestore Rules.

## Analytics

PostHog EU browser analytics is integrated. To activate it, add the public project token as the GitHub Actions repository variable `VITE_POSTHOG_KEY`. See [POSTHOG-EU.md](./POSTHOG-EU.md) for setup and privacy details.

## Hosting

See [FIREBASE-HOSTING.md](./FIREBASE-HOSTING.md) for the Firebase Hosting setup.

The GitHub Actions workflow builds Valvet on pushes to `main`. It deploys only after the encrypted repository secret `FIREBASE_SERVICE_ACCOUNT_VALVET_7EFE4` is configured. The build-check can run before that secret is added.

## Required before a commercial launch

1. Connect a real AI provider through a protected server-side endpoint. Keep provider keys out of browser code.
2. Implement secure owner/admin roles using server-verified authorization.
3. Build a server-controlled coin ledger with transaction history and fraud controls.
4. Follow [PAYMENT-REQUIREMENTS.md](./PAYMENT-REQUIREMENTS.md): all customer payments must use Standard Bank's approved corporate PayShap / PayShap Request arrangement and post directly into the nominated Standard Bank receiving account after bank-confirmed clearing. Obtain written approval for the exact 18+ AI-companion business model before enabling checkout; credit coins only after server-side bank-confirmed payment verification.
5. Implement age assurance appropriate to target markets, consent/boundary controls, reporting, blocking, moderation, privacy policy, terms and legal review.
6. Define retention, deletion, access controls and backup procedures for private customer data.
7. Test security and reliability before accepting customers or payments.

**Never commit Firebase service-account keys, AI-provider secrets, payment secrets or passwords to this repository or browser JavaScript.**
