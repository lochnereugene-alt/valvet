# VALVET Android app

Flutter Android client using the same Supabase project as the web app.

## Build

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

## GitHub Actions

Add these **repository variables** (not secrets) under Settings → Secrets and variables → Actions → Variables:

- `VALVET_SUPABASE_URL`: `https://rgstwxiivigedgbhhhed.supabase.co`
- `VALVET_SUPABASE_PUBLISHABLE_KEY`: the project's public publishable key.

The publishable key is designed for client applications. Row Level Security is the security boundary. Never put a Supabase secret/service-role key, AI-provider key, or payment secret in the APK or GitHub variables.

## Current scope

Supabase email/password sign-up, sign-in, password-reset email, session persistence, and an 18+ self-attestation screen. The discovery screen is a preview. Messages are not yet wired to the Supabase conversation tables; live AI and all payments remain disabled. Self-attestation is not independent age assurance and is not sufficient by itself for commercial launch.
