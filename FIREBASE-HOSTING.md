# Valvet — Firebase Hosting setup

The main Valvet application is a Vite web app in the repository root. The promotional campaign page is separate at `promo/index.html`; it is not the app.

The repository's configured Firebase project is **`valvet-706ea`**. Do not use the old project ID `valvet-7efe4`.

## Firebase project

1. Open [Valvet Firebase Hosting](https://console.firebase.google.com/project/valvet-706ea/hosting).
2. Confirm the selected project is `valvet-706ea`.
3. In Project settings → General → Your apps, locate the registered Web app and its public Firebase web configuration.
4. Confirm Email/Password is enabled under Authentication → Sign-in method.
5. Confirm the deployed domain is listed under Authentication → Settings → Authorized domains.
6. Confirm the repository's `firestore.rules` have been reviewed and published in Firestore → Rules.

The frontend needs these GitHub Actions repository **variables** (not secrets) so Vite can configure the public Firebase browser SDK:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

The project ID is fixed to `valvet-706ea` in the workflow and source guard. Do not put a Firebase service-account JSON key in a `VITE_*` variable.

## GitHub Actions build and deployment

The workflow is `.github/workflows/firebase-hosting.yml`.

- Pull requests targeting `main` run dependency installation, `npm run build`, and upload the `dist/` build artifact. They do not deploy.
- Pushes to `main` run the same build.
- Firebase Hosting and Firestore deployment occur only when all Firebase web-app variables and the encrypted service-account secret are present.
- The required GitHub Actions secret is exactly `FIREBASE_SERVICE_ACCOUNT_VALVET_706EA`.
- The workflow uses Node.js 24.12.0 because the currently resolved Firebase SDK packages declare that minimum Node version.

To configure the variables and secret, open [VALVET GitHub Actions variables](https://github.com/lochnereugene-alt/valvet/settings/variables/actions) and [VALVET GitHub Actions secrets](https://github.com/lochnereugene-alt/valvet/settings/secrets/actions).

The service-account JSON is sensitive. Create it in the Google Cloud project `valvet-706ea`, grant only the Firebase deployment permissions needed by this workflow, and store the complete JSON only as the encrypted GitHub Actions secret above. Never paste it into chat or commit it to GitHub.

If configuration is incomplete, the workflow still builds the app and explains why deployment was skipped. A green build alone does not mean the site was deployed or that Firebase authentication and Firestore are configured correctly.

## Manual deployment from Firebase Cloud Shell

Cloud Shell is browser-based and includes the Firebase CLI. Use it only after confirming the Firebase project and the repository's environment configuration.

```bash
git clone https://github.com/lochnereugene-alt/valvet.git
cd valvet
node --version
npm install --no-audit --no-fund
npm run build
firebase deploy --only hosting,firestore:rules,firestore:indexes --project valvet-706ea
```

Do not run `firebase init` for this existing repository; it already contains `firebase.json` and `.firebaserc`.

When deployment succeeds, Firebase CLI prints the actual Hosting URL. The default Firebase Hosting domains use the project ID, for example `https://valvet-706ea.web.app`; use the URL printed by the CLI as the source of truth.

## Current deployment status

The latest recorded GitHub Actions run before the CI workflow correction failed during its configuration-validation step because `VITE_FIREBASE_API_KEY` was missing. It stopped before running `npm run build`; it did not establish whether the app build itself succeeds.

The workflow has been adjusted on a separate branch so builds run before optional deployment checks. The change must pass GitHub Actions and be merged before it affects `main`. Firebase Hosting deployment remains unverified until a successful deployment run provides its live URL.

## App readiness is separate from Hosting

Even when Hosting succeeds, the repository currently documents sample chat replies, a preview-only wallet, no live AI provider, no verified production payment flow, and only self-confirmed age gating. Do not accept customer payments or advertise production readiness until the corresponding backend and safety controls are implemented and tested.

## Official documentation

- [Firebase Cloud Shell](https://firebase.google.com/docs/cloud-shell)
- [Firebase Hosting quickstart](https://firebase.google.com/docs/hosting/quickstart)
- [Firebase CLI reference](https://firebase.google.com/docs/cli/)
- [Firebase Hosting test and preview workflow](https://firebase.google.com/docs/hosting/test-preview-deploy)
