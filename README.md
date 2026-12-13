# Valvet

Valvet is an 18+ web-app prototype for fictional AI companions. Every companion is an AI character; the current experience does not use live human performers or real-person profiles.

This repository contains a product prototype and front-end foundation. It is **not yet a finished commercial service**.

## What is in the prototype

- Responsive dark interface for desktop and mobile.
- Sign-up, sign-in, password-reset and sign-out screens wired to Firebase Authentication.
- Firebase Firestore profile-write integration for each signed-in customer's own `users/{uid}` document.
- Fictional AI companion discovery and character cards.
- Simulated chat interface with sample replies (no live AI model is connected).
- Adults-only, text-only, non-graphic roleplay previews: flirt and tease, a fictional strip-tease story, and romance/foreplay.
- Tone and boundary selector for the adult roleplay preview.
- Preview coin wallet and illustrative one-time coin packs. No subscription model is implemented.
- Account screen and sign-in-first navigation.

## Important functional status

| Area | Current status |
|---|---|
| Front-end and navigation | Implemented as a prototype |
| Firebase sign-up/sign-in UI | Integrated; requires Email/Password provider and authorized domain to be enabled in Firebase |
| Firestore customer profile | Code writes `users/{uid}`; requires the supplied rules to be published |
| Chat | Simulated sample replies only; not a live AI |
| Conversation history | Browser-local preview state; not a secure cloud chat database |
| Coin wallet | Demonstration balance stored in the browser; not real value |
| Payments | Not connected; no money can be accepted |
| Owner/admin console | Not implemented as a secure server-verified role |
| Age assurance | Self-confirmation only; not independent age verification |

Do not advertise the demo as revenue-generating, production-ready, or as having live AI or working payments.

## Firebase setup

The repository is configured for the Valvet Firebase project `valvet-7efe4`. The Firebase web-app configuration in `src/firebase.js` is public client configuration; it is not a service-account key.

For account creation and sign-in to work:

1. In Firebase Console, open **Authentication → Sign-in method** and enable **Email/Password**.
2. Confirm the project's Firestore database exists.
3. In Firestore **Rules**, publish the contents of `firestore.rules`.
4. Under **Authentication → Settings → Authorized domains**, add the exact hosting domain used for the preview (for example, the generated Cloudflare Pages `.pages.dev` hostname).

The current Firestore rules only permit a signed-in user to create/read/update their own basic profile. Other collections are denied. Wallet balances, payments, chat records and owner permissions must not be implemented with client-side trust.

## No-cost demo hosting: Cloudflare Pages

A deployment guide is in [CLOUDFLARE-DEPLOY.md](./CLOUDFLARE-DEPLOY.md).

Recommended Vite settings:

- Production branch: `main`
- Build command: `npm run build`
- Build output directory: `dist`
- Node.js version: `22.12.0`

The Cloudflare Pages Git integration supports both public and private GitHub repositories. The project owner must connect the GitHub repository in their own Cloudflare account and review the service terms and usage limits before deploying.

The previous Netlify project has hit its account usage restriction, so new commits may not appear on the existing Netlify URL until that account restriction is resolved.

## Commercial and production work still required

1. **Live AI:** connect an AI provider through a protected server-side endpoint. Keep provider secrets out of browser JavaScript.
2. **Secure owner access:** implement and test a server-verified owner role, such as Firebase custom claims and server-side authorization. A hidden page or client-side flag is not security.
3. **Real wallet:** build a server-controlled coin ledger with audit history and fraud-resistant transaction handling.
4. **Payments:** obtain written approval from a payment processor for the exact 18+ AI-companion business model. Implement one-time direct payments only if approved, and credit coins only after verified server-side webhooks. Add refunds and chargeback handling.
5. **Age and safety:** implement age assurance suitable for target markets, consent and boundary controls, reporting/blocking, moderation, privacy policy, terms, and legal review.
6. **Data protection:** define data retention, deletion, access controls, backups, and a privacy-compliant chat storage model.
7. **Testing and launch:** run a full build and security review, test account flows, and validate all hosting and Firebase settings.

**Never put Firebase service-account keys, AI-provider secrets, payment secrets, or passwords in this public repository or in browser JavaScript.**
