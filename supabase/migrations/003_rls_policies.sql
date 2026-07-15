-- AGON v0.2.0 production RLS policies
-- security_events are server-side/service-role only by default.

alter table if exists security_events enable row level security;
alter table if exists approval_queue enable row level security;
alter table if exists policy_config enable row level security;

-- No anon read/insert policy is granted for security_events in production.
-- Access should occur through server-side API routes using service_role.

create policy if not exists "authenticated read security events"
  on security_events for select
  to authenticated
  using (true);

create policy if not exists "authenticated read approval queue"
  on approval_queue for select
  to authenticated
  using (true);

create policy if not exists "authenticated read policy config"
  on policy_config for select
  to authenticated
  using (true);
