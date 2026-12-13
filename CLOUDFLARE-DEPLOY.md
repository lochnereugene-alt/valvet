# Deploy Valvet on Cloudflare Pages

This guide is for creating a free hosted **prototype/demo**. It does not turn the unfinished prototype into a production-ready service. Cloudflare account creation and GitHub authorization must be completed by the account owner.

## 1. Protect the source code first

The GitHub repository is currently public. Anyone can view and copy its source. Before offering an exclusive source-code sale, consider changing the repository visibility to **Private** in GitHub:

**Repository → Settings → General → Danger Zone → Change repository visibility → Private.**

Cloudflare Pages Git integration supports private as well as public repositories. Do not give prospective buyers your GitHub password or Firebase credentials.

## 2. Create the Pages project

1. Sign in to Cloudflare and open **Workers & Pages**.
2. Choose **Create application**, then **Pages** and **Import an existing Git repository**.
3. Connect your GitHub account and authorize Cloudflare to access the `lochnereugene-alt/valvet` repository.
4. Select the `main` branch.
5. Use these build settings:

   - Framework preset: **Vite**
   - Production branch: **main**
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Root directory: leave blank
   - Environment variable: `NODE_VERSION` = `22.12.0`

6. Select **Save and Deploy**.

Cloudflare should build the Vite app and provide a `.pages.dev` address. New commits to `main` can then trigger new builds automatically.

## 3. Allow the new domain in Firebase

After Cloudflare gives you the exact preview hostname:

1. Open Firebase Console for project **valvet-7efe4**.
2. Go to **Authentication → Settings → Authorized domains**.
3. Add the exact hostname shown by Cloudflare (without `https://` or a path).
4. Save.

Also confirm that Email/Password sign-in is enabled and that the current `firestore.rules` are published in Firestore.

## 4. Test the preview

- Open the Cloudflare URL in a private/incognito browser window.
- Create a test account using an email address you control.
- Confirm that sign-up creates the account and the app opens after sign-in.
- Sign out and sign back in.
- Confirm password-reset email delivery.
- Do not use a real payment method: checkout is not implemented.
- Treat every chat reply and coin balance as a demo.

## 5. What this hosting does not provide

Cloudflare Pages hosts the static front end. It does not provide Valvet's missing AI service, payment processor, secure wallet ledger, owner authorization, or independent age verification. Those remain development and compliance work. Review current Cloudflare plan limits and terms before commercial use.

## Official guides

- [Cloudflare Pages Git integration](https://developers.cloudflare.com/pages/configuration/git-integration/)
- [Cloudflare Pages build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/)
- [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/)
