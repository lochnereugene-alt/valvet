# VALVET — project handover for another development assistant

Prepared: 14 December 2026
Repository: https://github.com/lochnereugene-alt/valvet
Working branch: feature/platform-foundation
Default branch: main
Firebase project: valvet-7efe4
Netlify project: valvetcom

## Purpose

This document is a factual handover of the current VALVET repository and its status. Continue from the existing code. Do not discard or replace the current website without first reviewing it.

## Product

VALVET is a web and planned mobile platform for fictional AI companions. The user wants one connected product with:
- Existing responsive website
- Android app
- iOS app
- Shared accounts, profiles and conversation history
- Live AI companion responses
- One-time virtual coin purchases (not subscriptions)
- Coin wallet, transaction history and paid unlocks
- Secure owner/admin dashboard

The existing prototype includes adult-oriented/18+ roleplay concepts. This must be accurately disclosed to payment providers and app stores. Do not disguise the content or assume store approval. The store policies may prevent some features or the entire app from being accepted. A simple self-declared 18+ checkbox is not independent age assurance.

## Existing infrastructure

- GitHub repository: https://github.com/lochnereugene-alt/valvet
- Development branch: https://github.com/lochnereugene-alt/valvet/tree/feature/platform-foundation
- Netlify project: https://app.netlify.com/projects/valvetcom
- Firebase console: https://console.firebase.google.com/project/valvet-7efe4/overview
- Vite website, Firebase JavaScript SDK, Firebase Authentication and Firestore are present.
- Existing production Netlify deploy was reported Ready, but this does not mean new branch changes are deployed.
- Firebase Hosting workflow needs the GitHub Actions secret FIREBASE_SERVICE_ACCOUNT_VALVET_7EFE4 to deploy. Do not ask the user to paste service account JSON into chat.

## Current branch contents

The development branch includes the existing web app and the initial platform foundation:
- docs/PLATFORM-ARCHITECTURE.md
- mobile/README.md
- functions/README.md
- functions/package.json
- functions/tsconfig.json
- functions/src/index.ts
- updated firebase.json
- Existing web app, Firebase setup, docs and GitHub Actions workflow

The first backend callable function is only an authenticated profile-read scaffold. It is not a complete backend and has not been deployed.

## Existing prototype limitations

From repository inspection:
- Companion replies are canned sample text; no live AI provider is connected.
- Wallet and coin package display are a browser preview; no live payment checkout.
- There is no server-side payment verification or automatic coin crediting.
- There is no complete immutable wallet ledger or entitlement service.
- Owner/admin permissions are not fully implemented.
- The age confirmation currently uses local browser storage and is not independent age verification.
- Some assistant sample messages are written from the browser client; trusted assistant messages must instead be written by the backend.
- Firestore rules must be reviewed and tested before production use.

Do not claim that VALVET is production-ready or able to accept payments.

## Required architecture

Keep the existing Vite web client. Add Flutter for Android and iOS. All three clients use the same Firebase Authentication identity and trusted backend.

Use Firebase Cloud Functions (Node.js 22) and Firebase Admin SDK for privileged operations. AI provider calls and all secrets must stay server-side. Use Firestore for profiles, conversations, wallet ledger, orders and entitlements.

Security rules:
- Clients can access only their own customer data.
- Clients cannot set wallet balances, payment state, entitlements or admin roles.
- Clients cannot forge assistant responses.
- Admin authorization must be checked server-side.
- Payment fulfillment must be idempotent and based on verified provider/store transactions, never a browser redirect.

## Payments

User preference: one-time coin purchases, not subscriptions.

- Website: an approved merchant gateway only after written approval for VALVET's actual content/business model, target countries, fees and settlement terms.
- Android: Google Play Billing where Play policy requires it.
- iOS: Apple In-App Purchase where App Store policy requires it.
- Server verifies all transactions and credits the same wallet ledger once only.
- Implement refunds, chargebacks, reversals, reconciliation and duplicate-event handling.
- Do not accept customer money until provider approvals and production verification are complete.

The earlier PAYMENT-REQUIREMENTS.md documents the proposed Standard Bank merchant route. A Standard Bank account alone is not a payment gateway or acquiring approval.

## Mobile build environment

The user works in GitHub Codespaces/cloud and currently has no Mac.
- Android can be built in a Linux Codespace after installing Flutter, Android SDK and Java.
- Flutter/Dart source and iOS project files can be developed in Codespaces.
- Signed iOS builds and App Store submission require macOS/Xcode and Apple signing credentials. Arrange a trusted Mac or macOS CI service for release.

## Recommended next work

1. Open this development branch in Codespaces.
2. Inspect current repository files and run the website build: npm install; npm run build.
3. Install/check Flutter and Java; run flutter doctor -v.
4. Compile Functions workspace: cd functions; npm install; npm run build.
5. Test Firestore rules with Firebase Emulator Suite; do not deploy unreviewed rules to production.
6. Move AI generation to a secure callable/HTTPS backend endpoint; add safety checks, quotas and secrets.
7. Build a server-only wallet ledger with atomic transactions and idempotent payment/order processing.
8. Build Flutter app and connect Firebase Auth.
9. Integrate payment adapters and verify receipts server-side.
10. Complete age assurance, privacy, account deletion, content moderation and app-store review.
11. Run full test suite and only then deploy/release.

## Commands

At repository root:
```bash
npm install
npm run build
```

Functions:
```bash
cd functions
npm install
npm run build
```

Mobile environment:
```bash
flutter --version
flutter doctor -v
java -version
```

Do not run firebase init over the existing project configuration. Do not deploy Firestore rules until they have been reviewed and tested in an emulator.

## Instruction to the next assistant

Continue the existing project rather than starting from scratch. Inspect the actual branch and report build results honestly. Make changes in a feature branch or pull request. Do not expose credentials, do not invent payment approvals, do not promise income or immediate settlements, and do not describe unbuilt or untested functionality as complete.
