# AGON Deployment

Production environment variables:

- AGON_API_TOKEN
- AGON_EVENT_INGEST_TOKEN
- ALLOWED_ORIGINS
- VITE_ENABLE_LOCAL_FALLBACK=false
- Supabase URL/key variables if persistent storage is enabled

Production rules:

- Missing API/ingest tokens fail closed.
- Local fallback must be disabled for production.
- security_events must not grant anon read/insert access.
- `/api/webhook` is single normalized event intake.
- `/api/ingest` is batch event intake.
- Audit chain is SHA-256 tamper-evident, not HMAC-authenticated.
