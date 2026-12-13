# Valvet — Firebase Hosting setup

Valvet is a Vite web app. Its current repository already contains the Firebase JavaScript SDK integration, Firebase project selection, Firestore rules, and Firebase Hosting configuration.

## Recommended first deployment: Firebase Cloud Shell

This avoids installing software on your Windows computer. Firebase Cloud Shell is browser-based, includes Node.js and the Firebase CLI, and is pre-authenticated when opened from the Firebase console.

1. Open [Valvet Firebase Hosting](https://console.firebase.google.com/project/valvet-7efe4/hosting).
2. Click the **Cloud Shell** terminal icon near the top-right of the Firebase console. Wait for the terminal panel to open.
3. Check the Node version:
   ```bash
   node --version
   ```
   This project specifies Node.js 22.12.0 or newer. If the version shown is below 22.12, run:
   ```bash
   nvm install 22
   nvm use 22
   ```
4. Confirm Firebase CLI is available and that Cloud Shell can see the correct project:
   ```bash
   firebase --version
   firebase projects:list
   ```
   Confirm that `valvet-7efe4` appears. Cloud Shell normally authenticates automatically from the Firebase console account.
5. Download the existing GitHub project into Cloud Shell:
   ```bash
   git clone https://github.com/lochnereugene-alt/valvet.git
   cd valvet
   ```
6. Install the project's dependencies and make the production build:
   ```bash
   npm install
   npm run build
   ```
7. Deploy only the website Hosting files:
   ```bash
   firebase deploy --only hosting,firestore:rules --project valvet-7efe4
   ```

The repository already has `firebase.json` configured with `dist` as the Hosting folder and `.firebaserc` configured for `valvet-7efe4`. The same deployment command also publishes the repository's restrictive Firestore security rules so signed-in users can create/read/update only their own basic profile. **Do not run `firebase init` for this existing repository**; it is not needed and can overwrite the Hosting settings already configured for the Vite build.

If Firebase asks you to create the default Hosting site during the first deployment, confirm the default site for project `valvet-7efe4`. When deployment succeeds, the CLI prints the live Hosting URL, normally `https://valvet-7efe4.web.app`.

## Alternative: GitHub Actions automatic deployment

The repository also contains `.github/workflows/firebase-hosting.yml`. It builds on pushes to `main`, then publishes Firestore rules and Hosting when the encrypted GitHub repository secret `FIREBASE_SERVICE_ACCOUNT_VALVET_7EFE4` exists.

To enable it:

1. In Google Cloud Console, select project `valvet-7efe4` and create a service account for GitHub Actions.
2. Grant the service account these project roles: **Firebase Hosting Admin** (`roles/firebasehosting.admin`), **Firebase Rules Admin** (`roles/firebaserules.admin`), and **Service Usage API Keys Viewer** (`roles/serviceusage.apiKeysViewer`). Add **Firebase Authentication Admin** (`roles/firebaseauth.admin`) if the Hosting action needs to manage authorized domains for preview channels.
3. Create and download a JSON key for that service account. Keep it private; never paste it into chat or commit it to the repository.
4. Open [Valvet GitHub Actions secrets](https://github.com/lochnereugene-alt/valvet/settings/secrets/actions/new). Set the secret name to exactly `FIREBASE_SERVICE_ACCOUNT_VALVET_7EFE4` and paste the complete JSON key as the secret value.
5. Save the secret. The next push to `main` will run the build and then deploy Firestore rules and Hosting.

The workflow intentionally does not contain credentials. Until this secret exists, the build can pass but deployment is skipped. The Cloud Shell method above is an alternative that does not need a GitHub secret.

## Firebase JavaScript SDK

The SDK is already in `package.json` as the `firebase` dependency. The app uses the modular SDK:

- `src/firebase.js` initializes the Firebase app, Authentication, and Firestore.
- `src/firebase-init.js` exposes the initialized Firebase services to the front-end.
- `src/auth-ui.js` implements email/password registration, sign-in, password reset, sign-out and a basic Firestore profile write.

There is no need to paste the older CDN script snippet from Firebase's setup wizard into `index.html`; this Vite project imports the SDK through npm instead.

In the Firebase console, make sure Email/Password is enabled under Authentication → Sign-in method, and that the rules in `firestore.rules` have been published in Firestore → Rules.

## After the first deployment

1. Open the Hosting URL printed by the CLI.
2. In Authentication → Settings → Authorized domains, make sure the exact hostname is present (the default `valvet-7efe4.web.app` and `valvet-7efe4.firebaseapp.com` domains were previously listed in the project setup).
3. Test account creation, sign-in, sign-out and password reset.

## Important current status

The GitHub Actions build has passed for the current source. Firebase Hosting is not yet confirmed deployed.

This project is still a prototype: chat replies are samples, the coin balance is a browser demo, payments are not connected, secure owner/admin permissions are not complete, and the 18+ self-confirmation screen is not independent age verification. Do not accept payments until the missing services, security, age assurance, and business/legal approvals are completed.

## Official documentation

- [Firebase Cloud Shell](https://firebase.google.com/docs/cloud-shell)
- [Firebase Hosting quickstart](https://firebase.google.com/docs/hosting/quickstart)
- [Firebase CLI reference](https://firebase.google.com/docs/cli/)
- [Firebase Hosting usage and quotas](https://firebase.google.com/docs/hosting/usage-quotas-pricing)
