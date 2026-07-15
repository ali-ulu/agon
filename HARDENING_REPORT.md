# Hardening Report

## Scope

Input package: `agon-agent_2-86322b73.zip`

Goal: turn the generated cybersecurity dashboard into a cleaner, safer, handoff-ready source package without committed secrets or obvious dependency/lint/security failures.

## Changes made

1. Removed committed secrets from deployment config.
   - Replaced the unsafe `vercel.json` environment block with security headers only.
   - Added `.env.example` with placeholders.
   - Added `.env` and `.env.*` to `.gitignore`, while keeping `.env.example` trackable.

2. Removed third-party recording/tracking scripts.
   - Deleted DesignArena / rrweb scripts from `index.html`.
   - Removed `.vite-source-tags.js` and the dynamic source-tags plugin loader from `vite.config.ts`.

3. Fixed dependency audit.
   - Removed unused `react-router-dom`, which pulled vulnerable `react-router` versions.
   - `npm audit --omit=dev` now reports 0 vulnerabilities.

4. Fixed lint errors.
   - Replaced `any` types with `LucideIcon` and `unknown` error handling.
   - Reworked the monitoring effect to satisfy React hook lint rules.
   - Replaced empty catch blocks with explicit error handling.

5. Hardened serverless API routes.
   - Added `api/_shared/http.js` for CORS, security headers, method allowlists, optional API token checks, ingest token checks, and sanitized error responses.
   - API routes now allow only the methods they use.
   - `/api/security-events` POST now requires `AGON_EVENT_INGEST_TOKEN` or `AGON_API_TOKEN`.
   - Event simulation from the browser is off unless `VITE_ENABLE_EVENT_SIMULATION=true`.

6. Cleaned Supabase client setup.
   - Uses server-only `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
   - Validates required environment variables instead of silently creating a broken client.
   - Removed generated `db-wake` restore hook.

7. Improved project metadata and docs.
   - Renamed package from `placeholder-model-1` to `agon-threat-dashboard`.
   - Added deployment, API, verification, and security notes to `README.md`.

## Verification results

```txt
npm run lint          PASS
npm run build         PASS
npm audit --omit=dev  PASS: 0 vulnerabilities
node --check api/*.js PASS
```

## Remaining non-code action required

Rotate the leaked Supabase service role key in the Supabase dashboard. Repository cleanup cannot invalidate a key that has already been exposed.

## Product truth

This package has been hardened from a dashboard into a deployable MVP wedge: Supabase-backed API routes, deterministic verdict generation, token-gated event ingest, and audit receipts. Current scope is the governance/verdict layer; production customer deployment should add full identity/session auth, tenant isolation, and external security integrations.
