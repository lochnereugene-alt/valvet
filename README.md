# Valvet

Valvet is an 18+ web-app prototype for fictional AI companions. Every character is an AI; there are no human performers or real-person profiles.

## Current front-end preview

- Responsive dark interface for desktop and mobile.
- 18+ self-confirmation gate.
- Fictional AI companion discovery and chat preview.
- Adults-only text-roleplay choices: flirt and tease, strip-tease story, and romance/foreplay.
- Boundary/tone selector for adult roleplay.
- AI disclosure throughout the experience; adult roleplay preview is non-graphic and text-only.
- Preview coin wallet with illustrative one-time purchase packs. No subscriptions.
- Account and owner-console layout reserved for the owner's personal account.
- Browser-local preview state for age confirmation, demo coin balance, and conversation names.
- Static Netlify hosting configuration.

## Firebase setup

The repository includes the Firebase Web SDK, Firebase Authentication sign-up/sign-in/password-reset UI, and Firestore rules that allow each signed-in customer to read their own profile only. The public Firebase web-app configuration is in `src/firebase.js`; no service-account key is included.

Before account creation works:
1. In Firebase Console, open **Authentication → Sign-in method** and enable **Email/Password**.
2. Open **Firestore Database** and create the database in production mode.
3. In Firestore **Rules**, publish the contents of `firestore.rules`.
4. In **Authentication → Settings → Authorized domains**, ensure `valvetcom.netlify.app` is listed.

The app creates `users/{uid}` profile documents. All other Firestore documents are denied by default; wallets, payments and admin data must be handled through trusted server code. Signing in does not grant owner privileges.



No build tools or package installation are required. Open `index.html` in a browser or serve this directory with a static web server.

## Important: this is not production-ready

The chat replies and coin balance are demonstrations. No customer account is created, no live AI model is called, and no payment is processed. The age gate is a self-confirmation screen, not reliable age assurance. Browser-local storage is not an account database.

**Do not treat the current preview coin balance as money or enable checkout.** The pack prices are illustrative only. Valvet's intended billing model is direct, one-time purchases only; no recurring subscriptions. A payment provider must first approve the exact 18+ AI roleplay business model in writing. Payment creation and coin crediting must happen on a trusted server with verified webhooks, idempotency, refunds, and chargeback handling.

## Production work still required

1. **Customer accounts:** connect a dedicated Firebase project, enable Firebase Authentication, and store customer data in Firestore with restrictive security rules.
2. **Owner access:** create a server-verified owner role (for example, Firebase custom claims). Never rely on a client-side flag or a hidden admin page to protect the owner's account.
3. **Live AI:** connect an AI provider through a server-side endpoint; keep provider keys out of browser code, disclose AI clearly, and enforce age/content controls.
4. **Payments:** select a processor that has explicitly approved this business category. Implement only direct, one-time checkout and award coins only after server-side webhook verification.
5. **Age and safety:** implement age assurance appropriate to the markets served, consent/boundary controls, reporting, blocking, privacy policy, terms, and legal review.
6. **Deployment access:** the current Netlify project has team SSO access protection enabled. It must be reviewed before ordinary customers can access the production site.

Never put Firebase service-account keys, AI provider secrets, or payment secrets in this public repository or in browser JavaScript.

