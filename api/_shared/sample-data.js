export const threats = [
  { id: 1, code: 'APT-042', name: 'Black Kite Relay', severity: 'CRITICAL', status: 'ACTIVE', vector: 'credential replay + API abuse', mitre: 'T1110/T1190', target: 'identity edge', last_seen: '2026-06-30T08:12:00Z' },
  { id: 2, code: 'MAL-119', name: 'Cache Wiper Loader', severity: 'HIGH', status: 'CONTAINED', vector: 'malware signature', mitre: 'T1059/T1105', target: 'linux workload', last_seen: '2026-06-30T07:44:00Z' },
  { id: 3, code: 'BOT-301', name: 'Low Orbit Scanner', severity: 'MEDIUM', status: 'MONITORING', vector: 'port scan', mitre: 'T1046', target: 'public ingress', last_seen: '2026-06-30T06:21:00Z' },
  { id: 4, code: 'DLP-007', name: 'Outbound Drift', severity: 'CRITICAL', status: 'ACTIVE', vector: 'data exfiltration', mitre: 'T1041', target: 'object storage', last_seen: '2026-06-30T08:39:00Z' },
  { id: 5, code: 'GEO-204', name: 'Impossible Admin Travel', severity: 'MEDIUM', status: 'MONITORING', vector: 'geo anomaly', mitre: 'T1078', target: 'admin console', last_seen: '2026-06-30T08:01:00Z' },
  { id: 6, code: 'RL-501', name: 'Burst Client', severity: 'LOW', status: 'MITIGATED', vector: 'rate limit breach', mitre: 'T1499', target: 'api gateway', last_seen: '2026-06-30T05:18:00Z' },
];

export const adrs = [
  { id: 1, number: 'ADR-001', title: 'Deterministic verdict layer before autonomous response', status: 'ACCEPTED', context: 'Automated mitigation cannot rely on opaque model output alone.', decision: 'Every event receives a policy verdict, risk score, controls list, and tamper-evident receipt before response.', consequences: 'The MVP can show why an action was allowed, reviewed, or blocked.' },
  { id: 2, number: 'ADR-002', title: 'Supabase persistence with local fallback', status: 'ACCEPTED', context: 'Investor demos must run even before production infrastructure is configured.', decision: 'API routes use Supabase when env vars exist and deterministic in-memory seed data when they do not.', consequences: 'The package is immediately demonstrable while still deployable to Vercel/Supabase.' },
  { id: 3, number: 'ADR-003', title: 'Human review for high-risk ambiguous events', status: 'PROPOSED', context: 'Not every high-risk event should trigger destructive containment automatically.', decision: 'BLOCK only for explicit critical/data-exfil/malware policies; REVIEW for ambiguous high-risk cases.', consequences: 'Reduces false positive blast radius and creates a clear approval point.' },
];

export const ai_tasks = [
  { id: 1, category: 'POLICY', title: 'Tune risk thresholds', description: 'Review score distribution for BLOCK/REVIEW/ALLOW verdicts after first pilot data.', assignee: 'security-owner', status: 'IN_PROGRESS', progress: 65 },
  { id: 2, category: 'INGEST', title: 'Wire customer webhook', description: 'Connect firewall/auth logs into /api/security-events with signed token.', assignee: 'platform', status: 'TODO', progress: 15 },
  { id: 3, category: 'AUDIT', title: 'Export trust receipts', description: 'Generate PDF/JSON evidence bundles for incidents and customer review.', assignee: 'product', status: 'REVIEW', progress: 80 },
  { id: 4, category: 'GOVERNANCE', title: 'Approval queue', description: 'Add operator approve/reject flow for REVIEW verdicts.', assignee: 'frontend', status: 'TODO', progress: 10 },
];

export const attacker_locations = [
  { id: 1, country: 'Netherlands', city: 'Amsterdam', lat: 52.3676, lng: 4.9041, attacks: 1280, threat_actor: 'Black Kite Relay' },
  { id: 2, country: 'Germany', city: 'Frankfurt', lat: 50.1109, lng: 8.6821, attacks: 910, threat_actor: 'Low Orbit Scanner' },
  { id: 3, country: 'Singapore', city: 'Singapore', lat: 1.3521, lng: 103.8198, attacks: 720, threat_actor: 'Burst Client' },
  { id: 4, country: 'United States', city: 'Ashburn', lat: 39.0438, lng: -77.4874, attacks: 640, threat_actor: 'Credential Replay' },
  { id: 5, country: 'Türkiye', city: 'Istanbul', lat: 41.0082, lng: 28.9784, attacks: 310, threat_actor: 'Internal QA Sensor' },
];

export const system_metrics = [
  { id: 1, metric_name: 'events evaluated', value: 18420, unit: '24h', status: 'NOMINAL', trend: 'UP' },
  { id: 2, metric_name: 'block verdicts', value: 37, unit: '24h', status: 'WARNING', trend: 'UP' },
  { id: 3, metric_name: 'review queue', value: 12, unit: 'open', status: 'WARNING', trend: 'FLAT' },
  { id: 4, metric_name: 'policy latency', value: 42, unit: 'ms p95', status: 'NOMINAL', trend: 'DOWN' },
];

export const security_events = [
  { id: 1, timestamp: '2026-06-30T08:39:12.000Z', severity: 'CRITICAL', source: 'dlp-engine', event_type: 'DATA_EXFIL', message: 'Anomalous outbound transfer 2.4GB to unknown host', ip: '212.193.30.47', verdict: 'BLOCK', risk_score: 100, action: 'contain_and_escalate', controls: ['block_source_ip', 'open_incident', 'require_human_approval_for_release'], reasons: ['DATA_EXFIL is configured as a blocking event type.'], policy_version: 'agon-mvp-policy-v1', previous_hash: 'GENESIS', audit_hash: 'seed-audit-0001' },
  { id: 2, timestamp: '2026-06-30T08:12:51.000Z', severity: 'CRITICAL', source: 'edge-firewall-04', event_type: 'INTRUSION_ATTEMPT', message: 'SQL injection payload detected on /api/auth', ip: '185.220.101.22', verdict: 'BLOCK', risk_score: 100, action: 'contain_and_escalate', controls: ['block_source_ip', 'open_incident', 'require_human_approval_for_release'], reasons: ['Critical severity event requires deterministic enforcement.'], policy_version: 'agon-mvp-policy-v1', previous_hash: 'seed-audit-0001', audit_hash: 'seed-audit-0002' },
  { id: 3, timestamp: '2026-06-30T07:44:33.000Z', severity: 'HIGH', source: 'auth-gateway', event_type: 'BRUTE_FORCE', message: '12 authentication retries in 60s window', ip: '45.155.205.81', verdict: 'REVIEW', risk_score: 88, action: 'quarantine_pending_review', controls: ['rate_limit_source', 'create_review_task', 'increase_sensor_sampling'], reasons: ['High severity event requires human/security review unless contained.'], policy_version: 'agon-mvp-policy-v1', previous_hash: 'seed-audit-0002', audit_hash: 'seed-audit-0003' },
  { id: 4, timestamp: '2026-06-30T06:21:00.000Z', severity: 'MEDIUM', source: 'ids-sensor-02', event_type: 'PORT_SCAN', message: 'Sequential port sweep detected on TCP range 1-1024', ip: '194.165.16.14', verdict: 'ALLOW', risk_score: 51, action: 'observe', controls: ['append_audit_log', 'continue_monitoring'], reasons: ['Risk score is under review threshold.'], policy_version: 'agon-mvp-policy-v1', previous_hash: 'seed-audit-0003', audit_hash: 'seed-audit-0004' },
];
