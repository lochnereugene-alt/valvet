# Valvet email verification

## Current implementation

- Firebase Email/Password Authentication is used for account registration and sign-in.
- Registration creates the Firebase Authentication user and the user's basic Firestore profile.
- Valvet sends a Firebase verification email to the registered address.
- The newly registered user is signed out and asked to verify the email before signing in.
- Sign-in checks the latest Firebase user record. If the address is still unverified, Valvet requests another verification email where Firebase allows it and signs the user out.
- Unverified accounts cannot enter the product UI.

## Firebase Console checks

1. Open Authentication → Sign-in method and confirm Email/Password is enabled.
2. Open Authentication → Templates and check that the email address verification template is enabled and has clear Valvet wording.
3. Open Authentication → Settings → Authorized domains. Keep the Firebase Hosting domains that Valvet uses, and add any custom Valvet domain before testing email-action links from it.
4. Test registration with an email address you control. Open the verification link from the message, then return to Valvet and sign in.
5. Check the inbox's spam/junk folder if the message does not appear.

## Limitations

- Email verification is not independent age verification. Valvet currently has only an age self-confirmation gate; a separate age-assurance solution is still required before a commercial 18+ launch.
- Verification emails depend on Firebase's email delivery and project settings. Do not promise delivery until it has been tested from the live domain.
- Do not put user passwords, verification links, OTPs, private keys or service-account credentials in source code or support messages.
