# Enable online sign-in and account creation

The sign-in and sign-up forms are already part of `index.html`. They use Supabase Auth, so they become live once you connect a Supabase project. This static site cannot create accounts by itself; account credentials are handled by Supabase, not stored in the browser or repository.

## 1. Create a Supabase project

1. Create a project at [supabase.com](https://supabase.com/) and wait for it to finish provisioning.
2. In the project dashboard, open **Project Settings → API** (or **Data API** in the current dashboard) and copy the **Project URL** and the **publishable/anon key**.
3. In **Authentication → Providers**, enable **Email**. For a public site, keep email confirmation enabled so users verify ownership of their address.
4. In **Authentication → URL Configuration**, set the site URL to your deployed site URL and add the exact deployed URL to the redirect allow list. For local testing, add the local URL you use, such as `http://localhost:8000`.

## 2. Connect this page

In `index.html`, find `SUPABASE_CONFIG` near the bottom of the file and replace the two example values with your project URL and publishable/anon key:

```js
const SUPABASE_CONFIG = {
  url: 'https://YOUR_PROJECT_ID.supabase.co',
  anonKey: 'YOUR_SUPABASE_ANON_KEY'
};
```

The URL and publishable/anon key are intended for browser clients. **Never put a Supabase `service_role` or secret key in this file, in Git, or in a public deployment.** Those keys bypass normal access controls.

## 3. Deploy and test

Serve the project locally (or deploy it to a static host):

```bash
python -m http.server 8000
```

Open `http://localhost:8000`, use **Sign Up** to create an account, and follow the confirmation email if email confirmation is enabled. Then sign in with the confirmed email and password. Supabase persists the auth session in the browser; the page checks it again when reloaded. Use **Sign out** to end the session.

Use a real hosted deployment URL for production and add it to Supabase's URL allow list. Keep the Supabase project URL and public client key together as deployment configuration, and review Supabase's authentication, email, and rate-limit settings before opening registration to the public.

## Troubleshooting

- **“Add your Supabase URL and anon key…”**: the placeholder values in `SUPABASE_CONFIG` have not been replaced.
- **SDK did not load**: check the browser's internet connection and whether the Supabase CDN script is blocked.
- **Invalid login credentials**: verify the email/password and, if enabled, confirm the account through its email link first.
- **Redirect or confirmation link errors**: add the exact local/deployed site URL to Supabase Authentication URL Configuration.
- **Email is not arriving**: check spam and the Supabase project's email delivery configuration.

This setup enables authentication only. It does not configure or secure the separate AI API integration; do not expose private AI provider keys in frontend code.
