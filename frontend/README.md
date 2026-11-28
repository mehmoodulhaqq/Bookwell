# Bookwell frontend

## Supabase Auth setup

The frontend uses Supabase Auth when its Supabase URL and public key are set in the local frontend .env file and in the frontend Vercel project's environment variables:

- VITE_SUPABASE_URL
- VITE_SUPABASE_ANON_KEY or VITE_SUPABASE_PUBLISHABLE_KEY (use a public anon/publishable key only; never use a secret or service_role key in browser code)

Without both values, the legacy Express sign-in remains active. Once configured, the auth screens use Supabase for email/password registration and sign-in, Google OAuth, signup verification and resend, password reset, and persistent browser sessions. Sign-in successes and failures are shown in the app; Supabase sends signup verification and password-reset emails.

In Supabase Auth, add these application redirect URLs to the allowed redirect list:

- http://localhost:5173/auth/callback
- http://localhost:5173/auth/reset-password
- https://bookwell-haven.vercel.app/auth/callback
- https://bookwell-haven.vercel.app/auth/reset-password

Replace the production domain with Bookwell's custom domain when one is configured. Google OAuth credentials and email delivery settings are configured in Supabase; no Google or SMTP secret belongs in this frontend.

Authenticated requests to the Express API include the Supabase access token as a Bearer token. The backend verifies it with Supabase Auth and maps the Auth user to the existing Bookwell profile row. Migration backend/src/database/migrations/002_supabase_auth.sql has been applied to the connected Bookwell Supabase database; make sure the backend's DATABASE_URL points to that same database. Configure the backend with the same SUPABASE_URL and public key values.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
