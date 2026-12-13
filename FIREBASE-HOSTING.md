# Valvet — Firebase Hosting setup

The repository is configured to build the Vite app into `dist/` and publish that folder to Firebase Hosting for project `valvet-7efe4`.

## What is already configured in GitHub

- `firebase.json` now defines the Hosting public folder as `dist`.
- `.firebaserc` selects `valvet-7efe4`.
- `.github/workflows/firebase-hosting.yml` installs the packages, runs the production build, and deploys to Firebase Hosting after the deploy credential is added as a GitHub Actions secret.
- The workflow will still build-check the project if the Firebase deploy secret has not yet been configured; it will not publish until the secret exists.

## One-time secure deployment connection

Firebase's official GitHub integration can create a deploy service account, store its key as a GitHub secret, and generate workflow files automatically. The repository already contains a workflow, so use the manual service-account method below or use the CLI wizard and keep only one production workflow.

### Create a deploy service account

1. Open [Google Cloud Service Accounts](https://console.cloud.google.com/iam-admin/serviceaccounts?project=valvet-7efe4) and confirm the selected project is **valvet-7efe4**.
2. Create a service account, for example `github-valvet-hosting`.
3. Grant it the **Firebase Hosting Admin** role. For CLI-based deployment setup, also grant **Service Usage API Keys Viewer** if the CLI reports that permission is needed.
4. Create a JSON key for that service account and download it. Keep the file private; do not commit it to GitHub and do not send it in chat.

### Add the key to GitHub as an encrypted Actions secret

1. Open [Valvet GitHub Actions secrets](https://github.com/lochnereugene-alt/valvet/settings/secrets/actions).
2. Choose **New repository secret**.
3. Enter this exact name: `FIREBASE_SERVICE_ACCOUNT_VALVET_7EFE4`.
4. Open the downloaded JSON key in a text editor, copy the entire JSON contents into the secret's **Secret** field, and save.
5. Delete the local downloaded key after confirming the secret has been saved securely. Never paste the JSON into a GitHub source file.

After the secret exists, open the repository's **Actions** tab and run **Valvet build and Firebase Hosting deploy** using **Run workflow**, or push a later commit to `main`. The workflow will build the Vite app and deploy the resulting `dist` folder to Firebase Hosting.

## Confirm the Hosting site and Auth domain

1. Open [Firebase Hosting for Valvet](https://console.firebase.google.com/project/valvet-7efe4/hosting). Complete **Get started** if Firebase asks you to initialize Hosting.
2. After the first successful deploy, Firebase will provide a `web.app` and `firebaseapp.com` address.
3. In Firebase Authentication → Settings → Authorized domains, make sure the exact Hosting hostname is authorized. The project's default `valvet-7efe4.web.app` and `valvet-7efe4.firebaseapp.com` domains were already listed in the setup information supplied by the owner.

## Current limits and important cautions

Firebase Hosting's no-cost allowance currently includes up to 10 GB of stored Hosting content and 10 GB/month of data transfer (shown in the Firebase pricing docs as 360 MB/day). Exceeding no-cost limits can disable Hosting on the no-cost plan or require a billing upgrade. Monitor usage in Firebase Console. The Hosting allowance does not make AI inference, adult age-verification services, or payment processing free.

This is still a prototype until live AI, real server-side wallet/payment handling, secure owner permissions, age assurance and legal/compliance checks are implemented. Do not enable checkout or take customer payments yet.

Official documentation:
- [Firebase Hosting GitHub integration](https://firebase.google.com/docs/hosting/github-integration)
- [Firebase Hosting usage and quotas](https://firebase.google.com/docs/hosting/usage-quotas-pricing)
- [Firebase Hosting GitHub Action](https://github.com/FirebaseExtended/action-hosting-deploy)
