# VALVET trusted backend

This directory is reserved for Firebase Cloud Functions and server-only business logic.

## Planned modules

- auth: authenticated profile and account operations
- ai: provider abstraction, moderation, quotas and usage metering
- wallet: immutable coin ledger, spending and entitlement checks
- payments: web gateway, Google Play and Apple purchase verification adapters
- admin: server-verified roles and audited owner operations

## Security requirements

- Use Firebase Admin SDK only in trusted server runtime.
- Verify Firebase Authentication identity on every customer operation.
- Apply App Check where supported and appropriate.
- Store provider/payment secrets using Firebase Functions secrets or Google Secret Manager.
- Never trust client-supplied prices, balances, payment status, role or purchase success.
- Use idempotency keys and atomic transactions for all financial state changes.
- Do not enable live payment fulfilment until provider approval, verification, refund and reconciliation tests pass.

No production payment or AI secrets belong in this directory or Git history.
