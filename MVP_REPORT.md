# AGON MVP Conversion Report

## What changed

This package is no longer only a static dashboard demo. It now contains a minimal working MVP loop:

1. Security event ingestion via `/api/security-events`.
2. Deterministic policy evaluation.
3. Risk score calculation.
4. `BLOCK`, `REVIEW`, or `ALLOW` verdict generation.
5. Controls/reasons generation.
6. Tamper-evident audit receipt fields: `previous_hash` and `audit_hash`.
7. A frontend workbench where an operator can submit events and see the generated verdict.
8. Approval Queue persistence for `REVIEW` verdicts, with approve/reject operator UI.
9. Batch webhook ingest via `/api/ingest` for external security events.
10. Read-only policy configuration view via `/api/policy-config`.
11. JSON/CSV audit export via `/api/audit-export`.
12. Local browser fallback so the MVP does not look broken before Supabase/Vercel is configured.
13. Optional Supabase persistence using `supabase/schema.sql`.

## MVP user story

> As a security/operator user, I can submit a suspicious event and receive a deterministic verdict with a risk score, reasons, controls, and audit hash so that I can decide whether to block, review, or allow the action.

## New files

- `api/_shared/policy-engine.js`
- `api/_shared/sample-data.js`
- `api/_shared/store.js`
- `api/verdicts.js`
- `api/approval-queue.js`
- `api/ingest.js`
- `api/policy-config.js`
- `api/audit-export.js`
- `src/lib/localMvp.ts`
- `src/components/VerdictWorkbench.tsx`
- `src/components/ApprovalQueue.tsx`
- `src/components/PolicyConfig.tsx`
- `supabase/schema.sql`
- `MVP_REPORT.md`

## Important limitations

This is a real MVP loop with a deliberately narrow first wedge. Pilot expansion items:

- No user login/session system yet.
- No multi-tenant organization model yet.
- Approval queue exists for `REVIEW` verdicts; production user identity/role controls are still next scope.
- External SIEM/firewall connector SDKs are the next integration layer.
- Local fallback uses browser storage; production persistence requires Supabase schema setup.
- Production identity/session auth should be added before customer deployment; the current token setup is suitable for private demo and pilot hardening.

## Demo script

1. Open the app.
2. Go to `MVP VERDICT ENGINE`.
3. Click `DATA EXFIL · BLOCK`.
4. Click `RUN POLICY VERDICT`.
5. Show the generated risk score, verdict, reasons, controls, and audit hash.
6. Repeat with `BRUTE FORCE · REVIEW` and `CERT ROTATION · ALLOW` to prove the engine is not just a static block button.
7. Open `APPROVAL QUEUE`, resolve the pending review, and show operator control.
8. Open `POLICY CONFIG` to show the deterministic thresholds and rule classes.
9. Export audit evidence from `MONITOR` as JSON/CSV.

## Positioning

Safe investor/customer wording:

> AGON is an MVP of a security-event governance layer. It ingests events, runs deterministic policy, outputs BLOCK/REVIEW/ALLOW verdicts, and preserves an audit receipt for every decision.

Best market wording: call this a Security Event Governance MVP or Agent Action Governance wedge. It is the control/verdict layer that can sit before SOC/SIEM/agent automation, not a generic dashboard.
