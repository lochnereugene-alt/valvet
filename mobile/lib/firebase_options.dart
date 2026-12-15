import 'package:firebase_core/firebase_core.dart';

class ValvetFirebaseOptions {
  static const apiKey = String.fromEnvironment('FIREBASE_API_KEY');
  static const appId = String.fromEnvironment('FIREBASE_APP_ID');
  static const messagingSenderId = String.fromEnvironment('FIREBASE_SENDER_ID');
  static const projectId = 'valvet-706ea';
  static const authDomain = 'valvet-706ea.firebaseapp.com';
  static const storageBucket = 'valvet-706ea.firebasestorage.app';

  static const currentPlatform = FirebaseOptions(
    apiKey: apiKey,
    appId: appId,
    messagingSenderId: messagingSenderId,
    projectId: projectId,
    authDomain: authDomain,
    storageBucket: storageBucket,
  );

  static bool get isConfigured => apiKey.isNotEmpty && appId.isNotEmpty &&
      messagingSenderId.isNotEmpty;
}
