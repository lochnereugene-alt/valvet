# VALVET mobile app

This directory is reserved for the shared Flutter application targeting Android and iOS.

## Development environment

The current development environment is GitHub Codespaces (Linux/cloud). Install Flutter and the Android SDK in the Codespace, then create the app in this directory:

```bash
flutter doctor -v
flutter create --org com.valvet --project-name valvet_app .
```

Before running `flutter create`, confirm this directory contains only this README. Do not overwrite an existing Flutter project.

Then add and configure the official FlutterFire packages for Firebase Core, Authentication, Cloud Firestore, App Check and Messaging as each feature is implemented. Use FlutterFire CLI to generate platform configuration; never commit service-account keys or private credentials.

## Initial app modules

- lib/core: app configuration, routing, theme and shared error handling
- lib/models: typed customer, companion, conversation, message and wallet models
- lib/services: authentication, API client, conversation and notification services
- lib/features/auth: registration, sign-in, verification and recovery
- lib/features/discover: companion catalogue and profiles
- lib/features/chat: live backend-powered chat and synchronized history
- lib/features/wallet: read-only wallet and purchase history
- lib/features/account: privacy, settings and account deletion

## Important

The mobile client must call trusted backend endpoints for AI generation, coin spending, purchases and unlocks. It must never write wallet balances, payment status, entitlements or admin roles directly to Firestore.

Android can be built in a configured Linux Codespace. iOS signing and App Store builds require macOS and Xcode; arrange a trusted Mac or macOS CI service before release.
