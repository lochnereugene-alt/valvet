# VALVET Flutter app

This separate Flutter application lives under `flutter_app/`; it does not replace the existing web prototype.

Install Flutter and the relevant platform toolchain, then run:

```sh
cd flutter_app
flutter pub get
flutter run
```

Build targets:
- Android: `flutter build apk --release`
- Windows: `flutter build windows --release` (requires Windows)
- macOS: `flutter build macos --release` (requires macOS and Xcode)
- iOS: `flutter build ios --release --no-codesign` (requires macOS and Xcode)

iOS App Store distribution requires Apple signing and an Apple Developer account. This is a UI preview: authentication, Firebase sync, live AI, payments, coin purchases and secure owner tools are not connected. Chat responses are simulated. The 18+ screen is self-confirmation only, not independent age verification. Do not collect payments or publish commercially until safeguards and backend systems are implemented and tested.
