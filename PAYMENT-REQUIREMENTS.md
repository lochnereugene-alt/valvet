# Valvet payment requirements (current direction — no PayShap)

These requirements govern every customer payment, coin top-up, and paid feature in Valvet.

## Receiving account

- Use the owner's active Capitec Entrepreneur Account as the proposed receiving account, subject to Capitec and the payment provider confirming in writing that this account is eligible for Valvet's exact merchant activity and settlement setup.
- The merchant/legal identity supplied during onboarding must accurately match the account holder and the business model permitted on the Entrepreneur Account. Do not use a sole-proprietor account to collect for a different company, another merchant, or third parties unless Capitec expressly approves that arrangement.
- Do not put bank account numbers, online banking credentials, OTPs, API secrets, or private payment credentials in browser code, public repository files, chat messages, or customer-facing pages.
- The owner must add verified receiving-account details only through a protected server-side configuration process after the provider and bank have approved the merchant.

## Required customer payment experience — instant methods only

- PayShap is explicitly not part of the Valvet payment requirement and must not be implemented as the selected payment rail.
- The checkout should offer only payment methods that give the customer an immediate bank/card authorisation or immediate bank-app payment flow, such as an approved Instant EFT / bank-direct method or Capitec Pay through an authorised payment provider.
- International cards or other cross-border payment methods may be offered only if the provider explicitly supports them, approves Valvet's exact business model and target markets, and states the relevant authorisation and settlement timing.
- Do not label an ordinary EFT, SWIFT transfer, delayed bank transfer, payment screenshot, pending transaction, or unverified redirect as an instant paid transaction.
- Clearly display which payment methods are available to each customer based on their country, bank, currency and eligibility. Do not promise that every overseas customer can use South African bank-app payment methods.

## Meaning of "instant" — authorisation is not settlement

- "Instant payment" means the payer receives an immediate payment/authorisation result through the approved method. It does not automatically mean the proceeds are immediately available in the Capitec Entrepreneur Account.
- Before enabling a provider, obtain written terms stating the settlement schedule, cut-off times, weekends/public-holiday treatment, reserves/holds, refunds/chargebacks, fees, minimum payout thresholds and whether funds settle directly to the nominated Capitec Entrepreneur Account.
- Prefer direct settlement to the Capitec Entrepreneur Account. If a provider first holds funds in a merchant balance and later pays them out, disclose that flow and schedule clearly; do not represent it as instant direct bank settlement.
- Do not guarantee same-minute or same-day availability in the bank account unless Capitec and the provider confirm that exact arrangement in writing.

## Business-model approval

- Disclose Valvet accurately during merchant onboarding: an 18+ web app for fictional AI companions, with text-based roleplay and proposed one-time coin purchases. Explain the actual features and content, including any adult-oriented material; do not disguise or misclassify the service.
- Obtain written confirmation that both the bank and provider permit this exact business category before taking live payments. Approval of an underlying payment rail (for example, Instant EFT or card processing) does not itself approve Valvet's business category.
- If a provider prohibits internet adult digital content, pornography, adult entertainment, or another category that covers Valvet's actual offering, do not use that provider unless it gives explicit written approval under a valid amended agreement.
- Confirm the Entrepreneur Account is acceptable for the merchant's actual legal form and business activity. Capitec describes the Entrepreneur Account as designed for sole proprietors and informal traders operating without formal CIPC registration; get Capitec's confirmation if Valvet is owned or operated through a registered entity.

## Secure payment fulfilment

- Do not credit coins, unlock features or fulfil an order from a front-end redirect, client-side success message, bank screenshot, email, or customer claim.
- Verify final successful status server-side using the provider's authenticated API and/or signed webhook. Verify webhook signatures, make fulfilment idempotent, and tie each payment to a unique order/reference.
- Maintain a durable payment ledger and reconciliation record. Keep provider credentials server-side only.
- Implement refunds, duplicate notification handling, cancellations/expiry, fraud controls, customer support, and a reconciliation process before enabling live payments.
- Keep checkout disabled until merchant approval, production credentials, receiving-account settlement, refund handling, and end-to-end payment verification have been tested.

## Current known prototype status

- The current Valvet wallet is a browser-stored preview balance, not a monetary wallet.
- The displayed R49, R199 and R449 coin packages are illustrative.
- Checkout and live payment processing are not connected.
- No live AI model is connected; chat replies are samples.
- Do not accept customer money or advertise the app as revenue-generating until these launch requirements are complete.

## Candidate payment methods to assess (not yet approved)

1. Instant EFT / bank-direct payment through an authorised South African payment provider.
2. Capitec Pay through a provider that meets Capitec's onboarding, TPPP/SO and PASA requirements.
3. International card acceptance through an acquirer that expressly approves Valvet's 18+ fictional AI-companion business model.

Do not assume any candidate is approved. Obtain written merchant-category acceptance and the exact settlement arrangement first.
