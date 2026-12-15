# VALVET Android app

Flutter Android client, separate from the existing web application.

## Build

```bash
flutter create . --platforms=android --org=za.co --project-name=valvet
flutter pub get
flutter analyze
flutter build apk --release \
  --dart-define=FIREBASE_API_KEY=YOUR_FIREBASE_WEB_API_KEY \
  --dart-define=FIREBASE_APP_ID=YOUR_FIREBASE_APP_ID \
  --dart-define=FIREBASE_SENDER_ID=YOUR_FIREBASE_MESSAGING_SENDER_ID
```

Application ID: `za.co.valvet`. Register an Android app with this exact package ID in Firebase project `valvet-706ea`.

Add GitHub Actions secrets `VALVET_FIREBASE_API_KEY`, `VALVET_FIREBASE_APP_ID`, and `VALVET_FIREBASE_SENDER_ID` to enable Firebase sign-in in the release APK. These are public Firebase client configuration values, not service-account credentials. Never add Firebase Admin keys, bank details, or payment secrets to the app.

Current scope: Firebase email/password registration and login, 18+ self-attestation, discover screen and navigation shell. Messages are preview-only; wallet purchases are disabled until the server-side EFT order and independent payment-verification workflow is deployed and tested. No live AI chat or payments are enabled by this build.
