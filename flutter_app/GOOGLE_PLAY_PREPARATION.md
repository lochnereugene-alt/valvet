# VALVET — Google Play preparation (NOT A LAUNCH)

Status: preparation only. Do not publish, roll out, or enable public availability without explicit owner approval.

## App summary

- Proposed store name: VALVET
- Proposed Android application ID: `za.co.valvet` (generated from the current Flutter build configuration; verify availability and freeze it in the Android Gradle configuration before creating the Play Console app).
- Current source branch: `flutter-multiplatform`
- Product stage: UI prototype / preview.
- Audience positioning: fictional AI characters; text-only, non-graphic preview.
- Monetisation: none enabled. No checkout, coin purchases, subscriptions, or payment collection.
- Functional limitations: chat responses are simulated; Firebase sign-in/account sync and live AI are not connected.
- Age screen: self-confirmation only; it is not independent age verification.

## Draft Google Play short description

Explore conversations with fictional AI characters in the VALVET preview app.

## Draft Google Play full description

VALVET is a preview experience featuring fictional AI characters and sample text conversations.

Discover four fictional characters, explore the app interface, and try a simulated conversation experience. VALVET clearly identifies its characters as fictional AI—not real people.

This preview does not currently provide live AI responses, account registration, cloud conversation sync, coin purchases, subscriptions, or payment processing. Wallet and coin information is illustrative only. No payments are accepted.

The app includes an 18+ self-confirmation screen. This is a self-declaration and does not independently verify a person's age.

VALVET is under development. Features may change as the product is completed.

## Store assets still required

- Final 512 × 512 Play Store icon.
- Phone screenshots captured from the release build; no mockups that imply unavailable functionality.
- Feature graphic (1024 × 500).
- Public privacy policy URL with contact details and an accurate description of data handling.
- Support email and public support/contact URL.
- Final application ID confirmation and Play Console registration.

## Play Console declarations — do not guess

Complete the Data safety form only after auditing the final app and every SDK/library. Current Flutter source shows no Firebase dependency, sign-in, analytics, advertising SDK, live AI service, or payment SDK. Re-check the actual release build and manifest before declaring data practices.

Complete the content rating questionnaire truthfully. The app currently describes fictional AI characters and text-only, non-graphic sample interactions. The age self-confirmation screen is not age verification and must not be described as such.

Declare target audience and age controls accurately. Do not claim that the app is independently age-verified or that it offers live AI functionality.

## Signing and release gate

The current CI AAB is a **preflight build artifact only**. It is not yet a Play-upload-ready signed release. Before any Play Console upload:
1. Confirm the final unique application ID.
2. Create and securely back up an Android upload keystore outside the repository.
3. Configure Play App Signing and store signing values only as protected GitHub Actions secrets.
4. Add a signed release build workflow and verify the resulting AAB signature.
5. Test the signed build on real Android devices.
6. Complete privacy, content rating, data safety, store listing and policy reviews.
7. Obtain explicit approval before submitting or rolling out any release.

Never commit keystore files, passwords, service-account JSON, API keys, or other secrets to GitHub.

## Current launch decision

**NOT FOR PUBLIC RELEASE.** This document and the CI AAB preflight are preparation work only. Payments remain disabled. Do not submit, publish, or roll out the app until the release gates above are completed and the owner explicitly authorises launch.
