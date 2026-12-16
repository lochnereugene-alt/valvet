# Valvet

Valvet is an 18+ web-app prototype for fictional AI companions. Every companion is an AI character; the current experience does not use live human performers or real-person profiles.

This repository contains a product prototype and front-end foundation. It is **not yet a finished commercial service**.

## Standalone launch campaign page

The separate promotional page is at [promo/index.html](./promo/index.html). It is intentionally isolated from the main application so it can be deployed independently later.

To publish only this campaign page on a separate Netlify site, connect this repository and set the **Publish directory** to `promo`; no build command is required. Do not change the main app's root publish settings when deploying the campaign page. The page links to the approved PayPal checkout URL, but it does not verify payments, issue membership codes, credit coins, or activate accounts. Those actions require a tested server-side payment workflow.

## Current prototype

- Responsive interface for desktop and mobile.
- Sign-up, sign-in, password-reset and sign-out screens connected to Firebase Authentication.
- Firestore profile integration for each signed-in customer's own `users/{uid}` document.
- Fictional AI companion discovery and profile cards.
- Simulated chat with sample replies (no live AI model is connected).
- Adults-only, text-only, non-graphic roleplay previews.
- Tone and boundary selector for adult roleplay.
- Preview coin wallet and illustrative one-time coin packs. Temporary Standard Bank personal-account EFT-only route is documented, but checkout is not connected or enabled.
- Sign-in-first navigation and account screen.

## Functional status

| Area | Current status |
|---|---|
| Front-end and navigation | Prototype implemented |
| Firebase sign-up/sign-in | Integrated; Email/Password provider enabled; email verification required in current source |
| Firestore profile | Code writes `users/{uid}`; requires `firestore.rules` to be published |
| Chat | Sample replies only; no live AI model |
| Conversation history | Signed-in users' messages are stored in their own Firestore conversation documents; AI replies remain sample replies |
| Coin wallet | Preview display only; not real value |
| Payments | Temporary Capitec EFT-only route approved by owner; secure order flow and manual crediting are not implemented; do not take payments |
| Owner/admin controls | Secure server-verified owner role not implemented |
| Age assurance | Self-confirmation only; independent age assurance is still required for launch assessment |

Do not advertise the app as revenue-generating or production-ready.

## Firebase project

The repository is configured for Firebase project `valvet-706ea`.

- `src/firebase.js` contains the public web-app configuration; it is not a service-account key.
- `firestore.rules` restricts customers to their own basic profile and conversation history.
- `.firebaserc` selects the correct project.
- `firebase.json` configures Firebase Hosting to publish Vite's `dist/` folder.

Email/Password is enabled in Firebase Authentication. The current source sends a verification email at registration and blocks unverified accounts from entering the app. Test verification links from the deployed domain and confirm the verification email arrives (including spam/junk folders). The `firestore.rules` file is prepared in this repository; confirm the exact rules are published in Firebase Console before relying on profile and conversation writes.

## Analytics

PostHog EU browser analytics is integrated. To activate it, add the public project token as the GitHub Actions repository variable `VITE_POSTHOG_KEY`. See [POSTHOG-EU.md](./POSTHOG-EU.md) for setup and privacy details.

## Hosting

See [FIREBASE-HOSTING.md](./FIREBASE-HOSTING.md) for the Firebase Hosting setup.

The GitHub Actions workflow builds Valvet on pushes to `main`. It deploys only after the encrypted repository secret `FIREBASE_SERVICE_ACCOUNT_VALVET_706EA` is configured. The build-check can run before that secret is added. The current Netlify production deployment is marked Ready; that status confirms deployment, not payment or AI readiness.

## Required before a commercial launch

1. Connect a real AI provider through a protected server-side endpoint. Keep provider keys out of browser code.
2. Implement secure owner/admin roles using server-verified authorization.
3. Build a server-controlled coin ledger with transaction history and fraud controls.
4. Follow [PAYMENT-REQUIREMENTS.md](./PAYMENT-REQUIREMENTS.md): temporary Standard Bank EFT only, with protected server-side receiving details, unique order references, independent manual bank verification and idempotent server-side coin crediting. Standard Bank merchant acquiring is deferred. Keep checkout disabled until the complete flow is implemented and tested.
5. Add independent age assurance appropriate to target markets, consent/boundary controls, reporting, blocking, moderation, published privacy policy, terms, refunds and legal review.
6. Define retention, deletion, access controls and backup procedures for private customer data.
7. Test security and reliability before accepting customers or payments.

**Never commit Firebase service-account keys, AI-provider secrets, payment secrets or passwords to this repository or browser JavaScript.**
