# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.

## UDYAMINI Supabase & Vercel Environment Setup

Copy `.env.example` to `.env.local` for local development (never commit `.env` or `.env.local` to Git):

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-or-publishable-key
```

`src/lib/supabase.js` reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (also accepting `VITE_SUPABASE_PUBLISHABLE_KEY` if set), fails closed without crashing when unconfigured, and rejects secret/service-role keys in browser code.

### Obtaining Values from Supabase Dashboard
1. Open your Supabase project (`udyamini1` -> Project Settings -> Data API / API Keys).
2. Copy the **Project URL** into `VITE_SUPABASE_URL`.
3. Copy the **Publishable key** (`sb_publishable_...`) or **anon public key** into `VITE_SUPABASE_ANON_KEY`.
4. **Never** add `service_role` or `sb_secret_...` keys to `.env.local`, client code, or any `VITE_*` variable.

### Vercel Production Environment Variables
1. Open your Vercel project -> **Settings** -> **Environment Variables**.
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for **Production**, **Preview**, and **Development**.
3. Keep `vercel.json` SPA rewrites intact so client routes (`/explore`, `/seller/*`, `/admin/*`) resolve to `/index.html`.
4. Redeploy after adding or updating environment variables so Vite bakes the updated `VITE_*` values into the build.
