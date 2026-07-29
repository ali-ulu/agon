import type {
  Adr,
  AiTask,
  ApprovalQueueItem,
  AttackerActivity,
  PolicyConfig,
  SecurityEvent,
  SystemMetric,
  Threat,
} from './api';

const STORAGE_KEY = 'agon:mvp:security-events';
const APPROVAL_QUEUE_KEY = 'agon:mvp:approval-queue';

const threats: Threat[] = [
  { id: 1, code: 'APT-042', name: 'Black Kite Relay', severity: 'CRITICAL', status: 'ACTIVE', vector: 'credential replay + API abuse', mitre: 'T1110/T1190', target: 'identity edge', last_seen: '2026-06-30T08:12:00Z' },
  { id: 2, code: 'MAL-119', name: 'Cache Wiper Loader', severity: 'HIGH', status: 'CONTAINED', vector: 'malware signature', mitre: 'T1059/T1105', target: 'linux workload', last_seen: '2026-06-30T07:44:00Z' },
  { id: 3, code: 'BOT-301', name: 'Low Orbit Scanner', severity: 'MEDIUM', status: 'MONITORING', vector: 'port scan', mitre: 'T1046', target: 'public ingress', last_seen: '2026-06-30T06:21:00Z' },
  { id: 4, code: 'DLP-007', name: 'Outbound Drift', severity: 'CRITICAL', status: 'ACTIVE', vector: 'data exfiltration', mitre: 'T1041', target: 'object storage', last_seen: '2026-06-30T08:39:00Z' },
  { id: 5, code: 'GEO-204', name: 'Impossible Admin Travel', severity: 'MEDIUM', status: 'MONITORING', vector: 'geo anomaly', mitre: 'T1078', target: 'admin console', last_seen: '2026-06-30T08:01:00Z' },
  { id: 6, code: 'RL-501', name: 'Burst Client', severity: 'LOW', status: 'MITIGATED', vector: 'rate limit breach', mitre: 'T1499', target: 'api gateway', last_seen: '2026-06-30T05:18:00Z' },
];

const adrs: Adr[] = [
  { id: 1, number: 'ADR-001', title: 'Deterministic verdict layer before autonomous response', status: 'ACCEPTED', context: 'Automated mitigation cannot rely on opaque model output alone.', decision: 'Every event receives a policy verdict, risk score, controls list, and tamper-evident receipt before response.', consequences: 'The MVP can show why an action was allowed, reviewed, or blocked.' },
  { id: 2, number: 'ADR-002', title: 'Local fallback for investor demos', status: 'ACCEPTED', context: 'The app must not look broken before Supabase is configured.', decision: 'The browser can run a local deterministic fallback for demo review; Vercel API remains the production path.', consequences: 'The package works immediately and still has deployable API routes.' },
  { id: 3, number: 'ADR-003', title: 'Review before destructive response', status: 'PROPOSED', context: 'Ambiguous high-risk cases need a human checkpoint.', decision: 'BLOCK explicit critical/data exfil/malware policies; REVIEW ambiguous high-risk cases.', consequences: 'The product has a clean governance story.' },
];

const aiTasks: AiTask[] = [
  { id: 1, category: 'POLICY', title: 'Tune risk thresholds', description: 'Review score distribution for BLOCK/REVIEW/ALLOW verdicts after first pilot data.', assignee: 'security-owner', status: 'IN_PROGRESS', progress: 65 },
  { id: 2, category: 'INGEST', title: 'Wire customer webhook', description: 'Connect firewall/auth logs into /api/security-events with signed token.', assignee: 'platform', status: 'TODO', progress: 15 },
  { id: 3, category: 'AUDIT', title: 'Export trust receipts', description: 'Generate JSON/CSV evidence bundles for incidents and customer review.', assignee: 'product', status: 'REVIEW', progress: 80 },
  { id: 4, category: 'GOVERNANCE', title: 'Approval queue', description: 'Operator approve/reject flow for REVIEW verdicts.', assignee: 'frontend', status: 'DONE', progress: 100 },
];

const PRIVATE_IP_RE = /^(10\.|192\.168\.|127\.|172\.(1[6-9]|2\d|3[0-1])\.|0\.0\.0\.0$)/;

// No external geo-IP lookup (no third-party API dependency). Aggregates
// real locally-stored events by source IP instead of a fake seed list.
function computeAttackerActivity(events: SecurityEvent[], limit = 20): AttackerActivity[] {
  const byIp = new Map<string, AttackerActivity>();

  for (const event of events) {
    const ip = event.ip || 'unknown';
    const entry = byIp.get(ip) || {
      ip,
      is_private: PRIVATE_IP_RE.test(ip),
      event_count: 0,
      block_count: 0,
      review_count: 0,
      event_types: [] as string[],
      last_seen: event.timestamp,
      worst_verdict: 'ALLOW' as AttackerActivity['worst_verdict'],
    };

    entry.event_count += 1;
    if (event.verdict === 'BLOCK') entry.block_count += 1;
    if (event.verdict === 'REVIEW') entry.review_count += 1;
    if (!entry.event_types.includes(event.event_type)) entry.event_types.push(event.event_type);
    if (new Date(event.timestamp) > new Date(entry.last_seen)) entry.last_seen = event.timestamp;
    if (event.verdict === 'BLOCK' || (event.verdict === 'REVIEW' && entry.worst_verdict === 'ALLOW')) {
      entry.worst_verdict = event.verdict;
    }

    byIp.set(ip, entry);
  }

  return [...byIp.values()].sort((a, b) => b.event_count - a.event_count).slice(0, limit);
}

// Rolling in-tab sample of real local policy-evaluation durations (ms).
// Resets on page reload, since there is nowhere to persist it client-side.
const MAX_LATENCY_SAMPLES = 200;
const latencySamples: number[] = [];
let previousLatencyP95: number | null = null;

function recordLocalLatency(ms: number) {
  latencySamples.push(ms);
  if (latencySamples.length > MAX_LATENCY_SAMPLES) latencySamples.shift();
}

function computeP95(samples: number[]): number | null {
  if (!samples.length) return null;
  const sorted = [...samples].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.ceil(0.95 * sorted.length) - 1);
  return sorted[idx];
}

function computeSystemMetrics(events: SecurityEvent[], approvalQueue: ApprovalQueueItem[]): SystemMetric[] {
  const totalEvents = events.length;
  const blockCount = events.filter((e) => e.verdict === 'BLOCK').length;
  const pendingReview = approvalQueue.filter((item) => item.status === 'PENDING').length;

  const p95 = computeP95(latencySamples);
  const trend = p95 == null || previousLatencyP95 == null
    ? undefined
    : p95 > previousLatencyP95 ? 'UP' : p95 < previousLatencyP95 ? 'DOWN' : 'FLAT';
  if (p95 != null) previousLatencyP95 = p95;

  return [
    { id: 1, metric_name: 'events evaluated', value: totalEvents, unit: 'total', status: 'NOMINAL' },
    { id: 2, metric_name: 'block verdicts', value: blockCount, unit: 'total', status: blockCount > 0 ? 'WARNING' : 'NOMINAL' },
    { id: 3, metric_name: 'review queue', value: pendingReview, unit: 'pending', status: pendingReview > 0 ? 'WARNING' : 'NOMINAL' },
    {
      id: 4,
      metric_name: 'policy latency',
      value: p95 ?? 0,
      unit: p95 == null ? 'no samples this tab' : 'ms p95 (this tab)',
      status: p95 != null && p95 > 5 ? 'WARNING' : 'NOMINAL',
      trend,
    },
  ];
}

const seedEvents: SecurityEvent[] = [
  { id: 4, timestamp: '2026-06-30T08:39:12.000Z', severity: 'CRITICAL', source: 'dlp-engine', event_type: 'DATA_EXFIL', message: 'Anomalous outbound transfer 2.4GB to unknown host', ip: '212.193.30.47', verdict: 'BLOCK', risk_score: 100, action: 'contain_and_escalate', controls: ['block_source_ip', 'open_incident', 'require_human_approval_for_release'], reasons: ['DATA_EXFIL is configured as a blocking event type.'], policy_version: 'agon-mvp-policy-v1', previous_hash: 'GENESIS', audit_hash: 'local-seed-0004' },
  { id: 3, timestamp: '2026-06-30T08:12:51.000Z', severity: 'CRITICAL', source: 'edge-firewall-04', event_type: 'INTRUSION_ATTEMPT', message: 'SQL injection payload detected on /api/auth', ip: '185.220.101.22', verdict: 'BLOCK', risk_score: 100, action: 'contain_and_escalate', controls: ['block_source_ip', 'open_incident', 'require_human_approval_for_release'], reasons: ['Critical severity event requires deterministic enforcement.'], policy_version: 'agon-mvp-policy-v1', previous_hash: 'local-seed-0002', audit_hash: 'local-seed-0003' },
  { id: 2, timestamp: '2026-06-30T07:44:33.000Z', severity: 'HIGH', source: 'auth-gateway', event_type: 'BRUTE_FORCE', message: '12 authentication retries in 60s window', ip: '45.155.205.81', verdict: 'REVIEW', risk_score: 88, action: 'quarantine_pending_review', controls: ['rate_limit_source', 'create_review_task', 'increase_sensor_sampling'], reasons: ['High severity event requires human/security review unless contained.'], policy_version: 'agon-mvp-policy-v1', previous_hash: 'local-seed-0001', audit_hash: 'local-seed-0002' },
  { id: 1, timestamp: '2026-06-30T06:21:00.000Z', severity: 'MEDIUM', source: 'ids-sensor-02', event_type: 'PORT_SCAN', message: 'Sequential port sweep detected on TCP range 1-1024', ip: '194.165.16.14', verdict: 'ALLOW', risk_score: 51, action: 'observe', controls: ['append_audit_log', 'continue_monitoring'], reasons: ['Risk score is under review threshold.'], policy_version: 'agon-mvp-policy-v1', previous_hash: 'GENESIS', audit_hash: 'local-seed-0001' },
];

const LOCAL_POLICY_CONFIG: PolicyConfig = {
  version: 'agon-mvp-policy-v1',
  block_threshold: 85,
  review_threshold: 55,
  block_types: ['DATA_EXFIL', 'MALWARE_SIGNATURE'],
  review_types: ['INTRUSION_ATTEMPT', 'BRUTE_FORCE', 'GEO_ANOMALY'],
  severity_scores: { INFO: 5, LOW: 20, MEDIUM: 45, HIGH: 70, CRITICAL: 90 },
  type_scores: {
    DATA_EXFIL: 20,
    MALWARE_SIGNATURE: 18,
    INTRUSION_ATTEMPT: 14,
    BRUTE_FORCE: 10,
    GEO_ANOMALY: 8,
    PORT_SCAN: 6,
    RATE_LIMIT: 2,
    CERT_ROTATION: -10,
  },
};

const seedApprovalQueue: ApprovalQueueItem[] = seedEvents
  .filter((event) => event.verdict === 'REVIEW')
  .map((event, index) => ({
    id: index + 1,
    security_event_id: event.id,
    verdict: 'REVIEW',
    status: 'PENDING',
    created_at: event.timestamp,
    event_type: event.event_type,
    severity: event.severity,
    risk_score: event.risk_score,
    ip: event.ip,
    message: event.message,
    source: event.source,
  }));


type EventInput = Partial<SecurityEvent> & { type?: string; src_ip?: string };
type ResolveBody = { id?: number; action?: 'APPROVE' | 'REJECT'; operator_note?: string };

function readStorage<TValue>(key: string, fallback: TValue): TValue {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) as TValue : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<TValue>(key: string, value: TValue) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getEvents(): SecurityEvent[] {
  return readStorage(STORAGE_KEY, seedEvents);
}

function setEvents(events: SecurityEvent[]) {
  writeStorage(STORAGE_KEY, events.slice(0, 60));
}

function getApprovalQueue(status?: string): ApprovalQueueItem[] {
  const queue = readStorage(APPROVAL_QUEUE_KEY, seedApprovalQueue);
  if (!status) return queue;
  return queue.filter((item) => item.status === status);
}

function setApprovalQueue(queue: ApprovalQueueItem[]) {
  writeStorage(APPROVAL_QUEUE_KEY, queue.slice(0, 100));
}

function resolveApprovalItem(
  id: number,
  action: 'APPROVE' | 'REJECT',
  operatorNote?: string,
): ApprovalQueueItem | null {
  const queue = getApprovalQueue();
  const idx = queue.findIndex((item) => item.id === id);
  if (idx === -1) return null;
  queue[idx] = {
    ...queue[idx],
    status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED',
    resolved_at: new Date().toISOString(),
    ...(operatorNote ? { operator_note: operatorNote } : {}),
  };
  setApprovalQueue(queue);
  return queue[idx];
}

function riskFor(input: EventInput): number {
  const severity = String(input.severity || 'MEDIUM').toUpperCase() as SecurityEvent['severity'];
  const eventType = String(input.event_type || input.type || 'UNKNOWN_EVENT').toUpperCase();
  let score = LOCAL_POLICY_CONFIG.severity_scores[severity] ?? 45;
  score += LOCAL_POLICY_CONFIG.type_scores[eventType] ?? 0;
  if (/unknown|external|tor|exfil|trojan|injection|failed login/i.test(String(input.message || ''))) score += 8;
  if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(String(input.ip || input.src_ip || ''))) score -= 8;
  return Math.max(0, Math.min(100, score));
}

function makeHash(value: string): string {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = Math.imul(31, hash) + value.charCodeAt(i) | 0;
  return `local-${Math.abs(hash).toString(16).padStart(8, '0')}`;
}

function enqueueReview(newEvent: SecurityEvent) {
  if (newEvent.verdict !== 'REVIEW') return;
  const queue = getApprovalQueue();
  queue.unshift({
    id: Math.max(...queue.map((item) => item.id), 0) + 1,
    security_event_id: newEvent.id,
    verdict: 'REVIEW',
    status: 'PENDING',
    created_at: new Date().toISOString(),
    event_type: newEvent.event_type,
    severity: newEvent.severity,
    risk_score: newEvent.risk_score,
    ip: newEvent.ip,
    message: newEvent.message,
    source: newEvent.source,
  });
  setApprovalQueue(queue);
}

function createEvent(input: EventInput): SecurityEvent {
  const evalStart = performance.now();
  const events = getEvents();
  const severity = String(input.severity || 'MEDIUM').toUpperCase() as SecurityEvent['severity'];
  const eventType = String(input.event_type || input.type || 'UNKNOWN_EVENT').toUpperCase().replace(/[^A-Z0-9_]/g, '_');
  const risk = riskFor({ ...input, severity, event_type: eventType });
  const blockType = LOCAL_POLICY_CONFIG.block_types.includes(eventType);
  const reviewType = LOCAL_POLICY_CONFIG.review_types.includes(eventType);
  const verdict: SecurityEvent['verdict'] = risk >= LOCAL_POLICY_CONFIG.block_threshold || blockType ? 'BLOCK' : risk >= LOCAL_POLICY_CONFIG.review_threshold || reviewType ? 'REVIEW' : 'ALLOW';
  const previousHash = events[0]?.audit_hash || 'GENESIS';
  recordLocalLatency(performance.now() - evalStart);
  const next: SecurityEvent = {
    id: Math.max(...events.map((event) => event.id), 0) + 1,
    timestamp: new Date().toISOString(),
    severity,
    source: String(input.source || 'manual-console'),
    event_type: eventType,
    message: String(input.message || 'Manual security event submitted for policy evaluation'),
    ip: String(input.ip || input.src_ip || '0.0.0.0'),
    verdict,
    risk_score: risk,
    action: verdict === 'BLOCK' ? 'contain_and_escalate' : verdict === 'REVIEW' ? 'quarantine_pending_review' : 'observe',
    controls: verdict === 'BLOCK' ? ['block_source_ip', 'open_incident', 'require_human_approval_for_release'] : verdict === 'REVIEW' ? ['rate_limit_source', 'create_review_task', 'increase_sensor_sampling'] : ['append_audit_log', 'continue_monitoring'],
    reasons: [
      verdict === 'BLOCK' ? `${eventType} crossed deterministic block policy.` : verdict === 'REVIEW' ? `${eventType} requires operator review.` : 'Risk score is under review threshold.',
    ],
    policy_version: LOCAL_POLICY_CONFIG.version,
    previous_hash: previousHash,
    audit_hash: makeHash(`${previousHash}:${Date.now()}:${eventType}:${risk}:${verdict}`),
  };
  setEvents([next, ...events]);
  enqueueReview(next);
  return next;
}

function parseJsonBody<TBody>(opts: RequestInit | undefined, fallback: TBody): TBody {
  if (typeof opts?.body === 'string' && opts.body.trim()) return JSON.parse(opts.body) as TBody;
  return fallback;
}

export async function handleLocalApi<T>(path: string, opts?: RequestInit): Promise<T> {
  await new Promise((resolve) => window.setTimeout(resolve, 120));

  const url = new URL(path, 'http://localhost');
  const route = url.pathname;
  const method = String(opts?.method || 'GET').toUpperCase();

  if (route === '/threats') return threats as T;
  if (route === '/adrs') return adrs as T;
  if (route === '/ai-tasks') return aiTasks as T;
  if (route === '/attacker-locations') return computeAttackerActivity(getEvents()) as T;
  if (route === '/system-metrics') return computeSystemMetrics(getEvents(), getApprovalQueue()) as T;
  if (route === '/verdicts') return getEvents() as T;

  if (route === '/approval-queue') {
    if (method === 'GET') {
      const status = url.searchParams.get('status') ?? undefined;
      return getApprovalQueue(status) as T;
    }
    if (method === 'POST') {
      const body = parseJsonBody<ResolveBody>(opts, {});
      if (!body.id || !body.action) throw new Error('id and action are required');
      const resolved = resolveApprovalItem(body.id, body.action, body.operator_note);
      if (!resolved) throw new Error('Item not found');
      return resolved as T;
    }
  }

  if (route === '/policy-config' && method === 'GET') {
    return LOCAL_POLICY_CONFIG as T;
  }

  if (route === '/audit-export' && method === 'GET') {
    let events = getEvents();
    const verdict = url.searchParams.get('verdict');
    const since = url.searchParams.get('since');
    const limit = Number.parseInt(url.searchParams.get('limit') || '100', 10);
    if (verdict) events = events.filter((event) => event.verdict === verdict);
    if (since) events = events.filter((event) => new Date(event.timestamp).getTime() >= new Date(since).getTime());
    return events.slice(0, Number.isFinite(limit) ? limit : 100) as T;
  }

  if (route === '/ingest') {
    if (method !== 'POST') throw new Error('Method Not Allowed');
    const body = parseJsonBody<EventInput | EventInput[]>(opts, []);
    const items = Array.isArray(body) ? body : [body];
    const created = items.slice(0, 50).map((item) => createEvent(item));
    return { processed: created.length, results: created } as T;
  }

  if (route === '/security-events' && method === 'POST') {
    const body = parseJsonBody<EventInput>(opts, {});
    return createEvent(body) as T;
  }
  if (route === '/security-events') return getEvents() as T;

  throw new Error(`Local MVP route not found: ${path}`);
}
