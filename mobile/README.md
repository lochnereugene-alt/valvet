# VALVET Android and iOS app

Flutter mobile client using the same Supabase project as the web app.

## Android build

Install Flutter stable (Dart 3.9 or later), then run:

```bash
flutter create . --platforms=android --org=za.co --project-name=valvet
flutter pub get
flutter analyze
flutter build apk --release \
  --dart-define=SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co \
  --dart-define=SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLIC_PUBLISHABLE_KEY
```

Application ID: `za.co.valvet`.

## iOS build

On macOS with Xcode installed:

```bash
flutter create . --platforms=ios --org=za.co --project-name=valvet
flutter pub get
flutter analyze
flutter build ios --simulator --no-codesign \
  --dart-define=SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co \
  --dart-define=SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLIC_PUBLISHABLE_KEY
```

The GitHub Actions workflow `.github/workflows/valvet-ios-simulator.yml` builds and uploads a `valvet-ios-simulator` ZIP artifact. This is a simulator app for testing in the iOS Simulator on a Mac. It is **not** an installable iPhone IPA and cannot be installed on a physical iPhone.

A physical-device/TestFlight release requires an Apple Developer Program team, a registered bundle identifier, signing certificate and provisioning profile, and App Store Connect setup. Those signing assets must be added securely as GitHub Actions secrets; do not commit them to the repository or send them in chat. The workflow intentionally does not create an unsigned IPA or claim a TestFlight upload.

## GitHub Actions configuration

Add these **repository variables** (not secrets) under Settings → Secrets and variables → Actions → Variables:

- `VALVET_SUPABASE_URL`: `https://rgstwxiivigedgbhhhed.supabase.co`
- `VALVET_SUPABASE_PUBLISHABLE_KEY`: the project's public publishable key.

The publishable key is designed for client applications. Row Level Security is the security boundary. Never put a Supabase secret/service-role key, AI-provider key, or payment secret in the APK or GitHub variables.

Run the iOS workflow from the Actions tab using **Build VALVET iOS Simulator App → Run workflow**. Download the `valvet-ios-simulator` artifact from the completed run. The existing Android workflow separately uploads `valvet-android-release`.

## Current scope and release limitations

Supabase email/password sign-up, sign-in, password-reset email, session persistence, and an 18+ self-attestation screen are present. The discovery screen is a preview. Android conversations and user-authored messages are persisted in Supabase, and the wallet reads the server-owned transaction ledger. The Android chat screen calls the protected `companion-chat` Edge Function. The function uses the OpenAI Responses API and moderation, but it is not live until `OPENAI_API_KEY` is added as a Supabase Edge Function secret and the function is deployed. PayPal Sandbox functions and a follow-up database migration are tracked in GitHub but have not been deployed or verified end-to-end. Checkout is disabled by default in the app. Self-attestation is not independent age assurance and is not sufficient by itself for commercial launch. A successful CI build verifies compilation, not full device functionality or production readiness.
