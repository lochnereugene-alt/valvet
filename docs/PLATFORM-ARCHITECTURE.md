# VALVET platform architecture

## Product direction

VALVET will have three customer clients sharing one identity, data model, and trusted backend:

- Existing Vite website (retain the current app; do not replace it).
- Flutter Android application.
- Flutter iOS application.

The companions are fictional AI characters. The service must accurately disclose its actual content and intended audience to payment providers and app stores. Store approval is not guaranteed, particularly for adult-oriented features.

## Existing project

- Firebase project: valvet-7efe4
- GitHub repository: lochnereugene-alt/valvet
- Website hosting: existing Netlify project; Firebase Hosting configuration is also present.
- Web SDK: Firebase Authentication and Cloud Firestore.
- Existing Firestore rules allow a signed-in customer to access their own profile and conversation history. Wallet, payment, and admin data are server-only by default.

Preserve the existing website and Firebase project. Do not run firebase init over the existing configuration.

## Target architecture

Clients:
- web/: current Vite website
- mobile/: Flutter application for Android and iOS

Trusted backend:
- Firebase Cloud Functions (Node.js 22)
- Firebase Admin SDK for privileged database operations
- Callable/HTTPS endpoints with Firebase Authentication verification and App Check where supported
- AI provider requests made only from the backend; provider secrets stored in Secret Manager/functions secrets

Firebase services:
- Authentication: shared customer identity
- Firestore: profiles, companion catalogue, conversations, wallet ledger, orders, entitlements, audit records
- Storage: approved user/companion assets with restrictive rules
- FCM: transactional/service notifications, with consent and platform permission handling
- App Check: reduce abuse of supported client endpoints

## Core security boundaries

1. Clients must never write wallet balances, payment status, entitlements, admin roles, or trusted AI usage totals.
2. Every privileged operation must verify the Firebase ID token and validate the requested resource belongs to that user.
3. Coin crediting must be idempotent and based on a verified provider notification or server-to-server status check, never a browser redirect.
4. Store billing receipts/purchase tokens must be verified server-side with the respective store APIs before coins are issued.
5. Admin access must use a server-managed role/custom claim and audit sensitive actions. A client-supplied role is never trusted.
6. Keep API keys, service-account credentials, webhook secrets, signing keys and payment credentials out of Git and all client builds.
7. Add rate limits, input validation, moderation/safety checks, abuse reporting, and operational logging without logging private chat content unnecessarily.

## Suggested Firestore collections

- users/{uid}: customer profile and account preferences
- companions/{companionId}: approved fictional companion metadata and availability
- users/{uid}/conversations/{conversationId}: owner-scoped conversation metadata
- users/{uid}/conversations/{conversationId}/messages/{messageId}: owner-scoped message history
- wallets/{uid}: server-maintained balance and version
- wallets/{uid}/transactions/{transactionId}: immutable ledger entries
- orders/{orderId}: server-created order and payment state
- entitlements/{uid}/items/{itemId}: server-maintained unlocks
- adminUsers/{uid}: server-controlled administrative metadata (or custom claims)
- auditLogs/{eventId}: security-sensitive administrative and financial events

Use integer coin units, immutable ledger entries, unique provider transaction IDs, and atomic Firestore transactions. Never use floating-point currency values for payment reconciliation.

## Payment model

The product direction is one-time coin purchases, not subscriptions.

- Web: an approved merchant gateway, only after written approval for the exact VALVET business model, content, target countries, and settlement terms.
- Google Play: integrate Play Billing for digital coins/features where Google policy requires it.
- Apple: integrate StoreKit / In-App Purchase for digital coins/features where Apple policy requires it.

Each payment channel has its own server verification adapter, but all successful verified purchases call the same idempotent wallet-credit service. Refunds, reversals, chargebacks, duplicate notifications, pending payments and reconciliation must be implemented before live checkout is enabled.

Do not enable customer payments while provider approval, production credentials, webhook verification, refunds and end-to-end testing are incomplete.

## Mobile build constraints

Flutter supports a shared Dart codebase. Android can be built in a Linux Codespace with the Android SDK and Java toolchain configured. iOS project files and shared Dart code can be developed in Codespaces, but a signed iOS archive and App Store submission require macOS with Xcode and appropriate Apple signing credentials. Arrange a trusted Mac or macOS CI/build service for that release stage; do not claim an iOS build is complete before it has been built and tested.

## Store and content review gate

VALVET includes adult-oriented companion/roleplay concepts. Review the actual product against current Google Play and Apple App Store policies before deciding which features can be distributed in store apps. Do not hide, mislabel, or route around restricted content. A self-declared 18+ checkbox is not independent age assurance. If a compliant store version cannot include certain features, those features must be genuinely excluded from that version and disclosed accurately during review.

## Delivery sequence

1. Repository and environment audit; protect main and work on feature/platform-foundation.
2. Security baseline: test Firestore rules, App Check plan, admin authorization model, secrets handling.
3. Backend foundation: Functions project, shared API contracts, health/status endpoint, authenticated profile endpoint.
4. AI service: provider abstraction, moderation/safety layer, quotas, usage accounting, secure secrets.
5. Wallet and entitlements: immutable ledger, order state machine, idempotency, refunds and reconciliation.
6. Web client integration and regression tests.
7. Flutter project and shared auth/profile/chat interfaces.
8. Store billing adapters and store-policy review.
9. Security, privacy, age assurance, accessibility and cross-platform test matrix.
10. Production deployment and staged store submissions.

## Definition of complete

- Existing web experience remains functional.
- Same verified account works on web, Android and iOS.
- Real AI requests are server-side and safety controlled.
- Conversation history synchronizes with ownership rules.
- Wallet balances and entitlements are server-only.
- Web and store purchases are verified server-side and reconciled.
- Refunds and duplicate events are safe.
- Admin access is independently authorized and audited.
- Privacy, age assurance, account deletion and support processes are implemented.
- Android and iOS have been built and tested on their required toolchains.
- Required payment-provider and app-store approvals have actually been granted.
