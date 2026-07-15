# AGON MVP Full Build Report

## Scope completed

- Renamed public product surface from MIRAGE to AGON.
- Added Supabase schema for `approval_queue` and `policy_config`.
- Added Approval Queue API and operator UI for `REVIEW` verdicts.
- Added webhook batch ingest endpoint `/api/ingest`.
- Added read-only policy configuration endpoint and UI.
- Added JSON/CSV audit export endpoint and Monitoring export buttons.
- Updated browser local fallback to stay in sync with new routes and data shapes.
- Updated `.env.example`, `vercel.json`, README, MVP report, and pitch brief.

## Key routes

| Route | Method | Purpose |
| --- | --- | --- |
| `/api/approval-queue` | GET/POST | List and resolve pending review items |
| `/api/ingest` | POST | Batch ingest external security events |
| `/api/policy-config` | GET | Read policy thresholds and score tables |
| `/api/audit-export` | GET | Download audit trail as JSON or CSV |

## Verification

```bash
npm run lint          # PASS
npm run build         # PASS
npm audit --omit=dev  # PASS — 0 vulnerabilities
node --check api/_shared/*.js  # PASS
node --check api/*.js          # PASS
```

## Note on frozen policy engine

`api/_shared/policy-engine.js` was not modified because the build constraint marked it as frozen. The surrounding store/ingest layer normalizes persisted/displayed receipts to `agon-mvp-policy-v1` without changing the frozen policy logic.
