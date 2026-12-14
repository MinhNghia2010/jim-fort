# Password recovery

The **Forgot password?** link on `/login` requests a Supabase recovery email. Open the newest link in the same browser. The server checks the new password and confirmation before exchanging the single-use code, updates the password through the temporary Supabase session and ends that session. No service-role key is required.

## Before enabling hosted email

1. Set `GYMFORT_SITE_URL` to the exact HTTPS app origin (no path), e.g. `https://jim-fort-app.vercel.app`. If omitted, Vercel's `VERCEL_PROJECT_PRODUCTION_URL` is used. Serve the app on that origin.
2. In Supabase Auth → URL Configuration, allow the exact redirect `https://jim-fort-app.vercel.app/auth/reset-password` (adjust the origin if different). Set the Site URL to the app, not the marketing page.
3. Use the Supabase recovery template with `{{ .ConfirmationURL }}`, which performs email verification and returns a PKCE code. Configure email delivery for the intended recipients. No hosted changes are applied by the code.

## Verification

- `node --test tests/password-recovery.mjs` checks the actions and SDK using a fake transport. It sends no email.
- With a local Supabase CLI stack, run Next in development on port 3000 and open either `http://localhost:3000` or `http://127.0.0.1:3000`. Use a disposable local account and the local Mailpit inbox. Verify that the same browser can reset, the old link cannot be reused, and sign-in works with the new password.
- Hosted SMTP, the hosted allow-list and production login must be verified separately.
