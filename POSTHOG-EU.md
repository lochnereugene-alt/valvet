# PostHog EU setup for Valvet

Valvet uses the PostHog JavaScript SDK with the EU ingestion host.

## What is already integrated

- `posthog-js` is installed as an application dependency.
- The browser SDK sends events to `https://eu.i.posthog.com`.
- The project token is read from `VITE_POSTHOG_KEY` at build time.
- The app tracks sign-up, sign-in, sign-out, password-reset requests, and views of the non-sensitive auth, discover, wallet, and account sections.
- Event properties deliberately exclude names, email addresses, Firebase user IDs, message text, and other personal content.
- Autocapture and session replay are disabled. Adults-only and private chat pages are excluded from section-view tracking.
- Unhandled browser errors and promise rejections are captured; console output is not.

Analytics stays inactive until `VITE_POSTHOG_KEY` is configured. The app continues to work without it.

## Enable analytics in the GitHub build

1. Sign in to [PostHog EU](https://eu.posthog.com).
2. Open the Valvet project (create a project if you have not done so yet).
3. Open the project's settings and copy its **Project API Key** / **Project token**. This is the public browser token, not a personal API key.
4. In GitHub, open the Valvet repository, then **Settings → Secrets and variables → Actions → Variables → New repository variable**.
5. Set the name to `VITE_POSTHOG_KEY` and the value to the PostHog project token.
6. The GitHub Actions build already reads this variable. Push a commit to `main` or rerun the build workflow.

Do not put a personal PostHog API key, password, or private credential in this variable or in browser code. Only use the project's public token.

## Optional PostHog CLI

The `https://posthog.com/install.sh` installer installs the `hog` developer CLI; it is separate from the browser SDK already added to Valvet.

On macOS, Linux, or WSL, install and authenticate the CLI in the Valvet project directory:

```bash
curl -fsSL https://posthog.com/install.sh | sh
export POSTHOG_CLI_HOST="https://eu.posthog.com"
hog auth login
hog setup
```

The CLI host is `https://eu.posthog.com` for EU account/API operations. The browser SDK host remains `https://eu.i.posthog.com`.

On Windows PowerShell, use the official Windows installer:

```powershell
irm https://posthog.com/install.ps1 | iex
$env:POSTHOG_CLI_HOST = "https://eu.posthog.com"
hog auth login
hog setup
```

The CLI login and setup require an interactive sign-in to the PostHog account. They cannot be completed merely by committing application code.
