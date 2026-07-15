# AGON Security Event Governance MVP

AGON is a working Security Event Governance MVP: it ingests security events, runs deterministic policy, returns BLOCK/REVIEW/ALLOW verdicts, and stores audit receipts.

It provides a minimal end-to-end security governance loop:

1. Ingest a security event.
2. Normalize the event.
3. Run deterministic policy.
4. Generate a risk score.
5. Produce a `BLOCK`, `REVIEW`, or `ALLOW` verdict.
6. Return reasons, controls, and an audit receipt.
7. Show the result in the frontend workbench.

The app can run in two modes:

- **Local fallback mode**: works immediately in the browser for demos, using local seed data and localStorage.
- **Vercel/Supabase mode**: API routes persist rows to Supabase when server environment variables and `supabase/schema.sql` are configured.

---

## ⚠️ Security: Protect `.env` Secrets

**Important:** Do not commit `.env` files with real secrets. Never put these in:
- `.env` (use `.env.example` template only)
- `vercel.json`
- Source files, screenshots, tickets, or chat messages
- Release archives or generated outputs

**If secrets were accidentally shared, rotate them immediately:**
- Supabase Service Role Key (dashboard → Settings → API)
- Database password (dashboard → Settings → Database)
- All API tokens (regenerate and update Vercel env vars)

See similar incident response in MIRAGE project: `SECURITY_INCIDENT_RESPONSE_20260715.md`

---

## Local development

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Open the app and go to **MVP Verdict Engine**. Choose a preset such as `DATA EXFIL · BLOCK`, then click **RUN POLICY VERDICT**.

For pure Vite local development, browser fallback is enabled by default so the MVP does not look broken before Vercel/Supabase are configured.

## Production / Vercel setup

Set these in Vercel Project Settings → Environment Variables:

```bash
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=replace-with-rotated-service-role-key
ALLOWED_ORIGINS=https://your-domain.com
AGON_EVENT_INGEST_TOKEN=replace-with-random-token
VITE_ENABLE_LOCAL_FALLBACK=false
```

Then run `supabase/schema.sql` in Supabase SQL editor.

**Do not put real secrets in `vercel.json`, `.env.example`, source files, screenshots, tickets, or chat messages.**

## Optional hardening variables

```bash
AGON_API_TOKEN=replace-with-random-token
VITE_AGON_API_TOKEN=replace-with-same-token-only-for-private-demo
VITE_AGON_EVENT_INGEST_TOKEN=replace-with-same-token-only-for-private-demo
VITE_ENABLE_EVENT_SIMULATION=false
AGON_USE_LOCAL_DATA=false
```

`AGON_API_TOKEN` is useful for private demos, but a public static SPA cannot keep a `VITE_*` token secret. For real production auth, put the dashboard behind proper identity/session auth rather than embedding tokens in the frontend.

## API routes

| Route | Method | Purpose |
| --- | --- | --- |
| `/api/threats` | `GET` | Threat registry rows |
| `/api/adrs` | `GET` | Architecture decision records |
| `/api/ai-tasks` | `GET` | Task board rows |
| `/api/system-metrics` | `GET` | System KPI tiles |
| `/api/attacker-locations` | `GET` | Map/geography rows |
| `/api/security-events` | `GET` | Recent security events and policy receipts |
| `/api/security-events` | `POST` | Ingest event and return policy verdict; requires ingest token on server API path |
| `/api/verdicts` | `GET` | Verdict/audit receipt projection |
| `/api/approval-queue` | `GET` | List queue items; `?status=PENDING\|APPROVED\|REJECTED` |
| `/api/approval-queue` | `POST` | Resolve item; body: `{ id, action: APPROVE\|REJECT }`; requires `AGON_API_TOKEN` |
| `/api/ingest` | `POST` | Batch event ingest, 1–50 items; requires `AGON_EVENT_INGEST_TOKEN` |
| `/api/policy-config` | `GET` | Read current policy configuration |
| `/api/audit-export` | `GET` | Download audit trail; `?format=json\|csv&limit=N&verdict=BLOCK\|REVIEW\|ALLOW` |

## Demo script

1. Open the app.
2. Go to **MVP Verdict Engine**.
3. Click `DATA EXFIL · BLOCK`.
4. Click **RUN POLICY VERDICT**.
5. Show the risk score, verdict, reasons, controls, and audit hash.
6. Repeat with `BRUTE FORCE · REVIEW` and `CERT ROTATION · ALLOW`.
7. Go to **APPROVAL QUEUE** and approve/reject the pending REVIEW item.
8. Go to **MONITOR** and export JSON/CSV audit evidence.

## Verification

```bash
npm run lint
npm run build
npm audit --omit=dev
node --check api/_shared/*.js
node --check api/*.js
```

Expected result: lint passes, build passes, audit reports 0 vulnerabilities, and Node syntax checks pass.

## Security note

**Do not embed secrets in the frontend or version control.** Use Vercel environment variables for all sensitive configuration. If Supabase service role key, database password, or API tokens were exposed in any build artifact, release archive, or screenshot, rotate them immediately. Test that the old credentials no longer work before considering the rotation complete.

## Honest status

This package is positioned as an MVP: a narrow, testable governance loop that can be demonstrated, piloted, and extended. It is intentionally scoped around verdict generation and audit receipts rather than full agent control or multi-tenant enterprise platform features. See `MVP_REPORT.md` for limitations and next expansion items.
