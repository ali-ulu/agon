import { getSupabaseClientIfConfigured } from '../db-client.js';
import { adrs, ai_tasks, attacker_locations, security_events, system_metrics, threats } from './sample-data.js';
import { buildAuditHash, withPolicyReceipt } from './policy-engine.js';
import { lookupManyThreatIntel, getThreatIntelStatus } from './threat-intel.js';

const POLICY_VERSION = 'agon-mvp-policy-v1';

const seed = {
  adrs: [...adrs],
  ai_tasks: [...ai_tasks],
  attacker_locations: [...attacker_locations],
  security_events: [...security_events],
  system_metrics: [...system_metrics],
  threats: [...threats],
  approval_queue: security_events
    .filter((event) => event.verdict === 'REVIEW')
    .map((event, index) => ({
      id: index + 1,
      security_event_id: event.id,
      verdict: 'REVIEW',
      status: 'PENDING',
      operator_note: null,
      resolved_at: null,
      created_at: event.timestamp,
    })),
};

const orderBy = {
  adrs: { column: 'id', ascending: true },
  ai_tasks: { column: 'id', ascending: true },
  attacker_locations: { column: 'attacks', ascending: false },
  security_events: { column: 'id', ascending: false },
  system_metrics: { column: 'id', ascending: true },
  threats: { column: 'id', ascending: true },
  approval_queue: { column: 'created_at', ascending: false },
};

function shouldUseLocalData() {
  return process.env.AGON_USE_LOCAL_DATA === 'true' || !getSupabaseClientIfConfigured();
}

function sortRows(table, rows) {
  const config = orderBy[table] || { column: 'id', ascending: true };
  const sorted = [...rows].sort((a, b) => {
    const av = a[config.column];
    const bv = b[config.column];
    if (typeof av === 'number' && typeof bv === 'number') return av - bv;
    return String(av ?? '').localeCompare(String(bv ?? ''));
  });
  return config.ascending ? sorted : sorted.reverse();
}

function nextId(table) {
  return (seed[table] || []).reduce((max, row) => Math.max(max, Number(row.id) || 0), 0) + 1;
}

function normalizePolicyVersion(receipt, previousHash) {
  const event = {
    ...receipt,
    policy_version: POLICY_VERSION,
    previous_hash: previousHash || 'GENESIS',
  };
  return {
    ...event,
    audit_hash: buildAuditHash(event, previousHash || 'GENESIS'),
  };
}

function buildReceipt(input, previousHash) {
  return normalizePolicyVersion(withPolicyReceipt(input, previousHash), previousHash);
}

async function getLatestAuditHash(supabase) {
  if (!shouldUseLocalData() && supabase) {
    const { data, error } = await supabase
      .from('security_events')
      .select('audit_hash')
      .order('id', { ascending: false })
      .limit(1);
    if (error) throw error;
    return data?.[0]?.audit_hash || 'GENESIS';
  }

  const rows = sortRows('security_events', seed.security_events);
  return rows[0]?.audit_hash || 'GENESIS';
}

function formatApprovalQueueRows(rows) {
  return rows.map((row) => {
    const event = seed.security_events.find((item) => Number(item.id) === Number(row.security_event_id));
    return {
      id: row.id,
      security_event_id: row.security_event_id,
      verdict: row.verdict,
      status: row.status,
      operator_note: row.operator_note ?? undefined,
      resolved_at: row.resolved_at ?? undefined,
      created_at: row.created_at,
      event_type: event?.event_type,
      severity: event?.severity,
      risk_score: event?.risk_score,
      ip: event?.ip,
      message: event?.message,
      source: event?.source,
    };
  });
}

async function enqueueReviewIfNeeded(event, supabase) {
  if (event.verdict !== 'REVIEW') return;

  const queueRow = {
    security_event_id: event.id,
    verdict: 'REVIEW',
    status: 'PENDING',
  };

  if (!shouldUseLocalData() && supabase) {
    const { error } = await supabase.from('approval_queue').insert(queueRow);
    if (error) throw error;
    return;
  }

  seed.approval_queue.unshift({
    id: nextId('approval_queue'),
    ...queueRow,
    operator_note: null,
    resolved_at: null,
    created_at: event.timestamp || new Date().toISOString(),
  });
}

export async function listRows(table, limit) {
  const supabase = getSupabaseClientIfConfigured();

  if (!shouldUseLocalData() && supabase) {
    const config = orderBy[table] || { column: 'id', ascending: true };
    let query = supabase.from(table).select('*').order(config.column, { ascending: config.ascending });
    if (limit) query = query.limit(limit);
    const { data, error } = await query;
    if (error) throw error;
    return data;
  }

  const rows = sortRows(table, seed[table] || []);
  return typeof limit === 'number' ? rows.slice(0, limit) : rows;
}

const PRIVATE_IP_RE = /^(10\.|192\.168\.|127\.|172\.(1[6-9]|2\d|3[0-1])\.|0\.0\.0\.0$)/;

// No external geo-IP lookup is performed (no third-party API dependency).
// This aggregates real ingested events by source IP instead of pretending to
// know a precise city/country, which we cannot know without a geo database.
function aggregateAttackerActivity(events, limit) {
  const byIp = new Map();

  for (const event of events) {
    const ip = event.ip || 'unknown';
    const entry = byIp.get(ip) || {
      ip,
      is_private: PRIVATE_IP_RE.test(ip),
      event_count: 0,
      block_count: 0,
      review_count: 0,
      event_types: new Set(),
      last_seen: event.timestamp,
      worst_verdict: 'ALLOW',
    };

    entry.event_count += 1;
    if (event.verdict === 'BLOCK') entry.block_count += 1;
    if (event.verdict === 'REVIEW') entry.review_count += 1;
    entry.event_types.add(event.event_type);
    if (new Date(event.timestamp) > new Date(entry.last_seen)) entry.last_seen = event.timestamp;
    if (event.verdict === 'BLOCK' || entry.worst_verdict !== 'BLOCK') {
      if (event.verdict === 'BLOCK' || (event.verdict === 'REVIEW' && entry.worst_verdict === 'ALLOW')) {
        entry.worst_verdict = event.verdict;
      }
    }

    byIp.set(ip, entry);
  }

  return [...byIp.values()]
    .map((entry) => ({ ...entry, event_types: [...entry.event_types] }))
    .sort((a, b) => b.event_count - a.event_count)
    .slice(0, limit);
}

export async function listAttackerActivity(limit = 20) {
  const supabase = getSupabaseClientIfConfigured();

  if (!shouldUseLocalData() && supabase) {
    const { data, error } = await supabase
      .from('security_events')
      .select('ip, verdict, event_type, timestamp')
      .order('timestamp', { ascending: false })
      .limit(500);
    if (error) throw error;
    return aggregateAttackerActivity(data || [], limit);
  }

  return aggregateAttackerActivity(seed.security_events, limit);
}

// Cross-references source IPs actually seen in ingested events against a
// real threat-intel feed (abuse.ch Feodo Tracker), rather than showing
// invented threat-actor names. If the feed is unavailable, this returns an
// empty match list (fail open) plus a status block explaining why — it never
// throws and never blocks the rest of the dashboard from loading.
export async function listThreatMatches(limit = 50) {
  const activity = await listAttackerActivity(200);
  const ips = activity.map((entry) => entry.ip);
  const matches = await lookupManyThreatIntel(ips);

  const results = activity
    .filter((entry) => matches.has(entry.ip))
    .map((entry) => ({
      ip: entry.ip,
      ...matches.get(entry.ip),
      event_count: entry.event_count,
      worst_verdict: entry.worst_verdict,
      last_seen: entry.last_seen,
    }))
    .slice(0, limit);

  return { matches: results, status: getThreatIntelStatus() };
}

// Rolling in-process sample of real policy-evaluation durations (ms), used to
// report an actual measured p95 latency instead of a fabricated number. This
// resets on every cold start / new serverless instance, so it reflects "this
// process since it started," not a durable historical metric.
const MAX_LATENCY_SAMPLES = 200;
const latencySamples = [];
let previousLatencyP95 = null;

function recordPolicyLatency(ms) {
  latencySamples.push(ms);
  if (latencySamples.length > MAX_LATENCY_SAMPLES) latencySamples.shift();
}

function computeP95(samples) {
  if (!samples.length) return null;
  const sorted = [...samples].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.ceil(0.95 * sorted.length) - 1);
  return sorted[idx];
}

// Serializes chain-head reads with inserts so concurrent requests within this
// process cannot read the same previous_hash and fork the audit chain. This
// does not protect against races across multiple concurrent serverless
// instances writing to Supabase; that would require a DB-side lock (e.g. an
// advisory lock or a serializing Postgres function) and is a known scaling
// limitation of the in-process approach used here.
let insertQueue = Promise.resolve();

async function insertSecurityEventLocked(input) {
  const supabase = getSupabaseClientIfConfigured();
  const previousHash = await getLatestAuditHash(supabase);
  const evalStart = Date.now();
  const receipt = buildReceipt(input, previousHash);
  recordPolicyLatency(Date.now() - evalStart);
  const next = {
    id: nextId('security_events'),
    ...receipt,
  };

  if (!shouldUseLocalData() && supabase) {
    const { data, error } = await supabase
      .from('security_events')
      .insert(receipt)
      .select()
      .single();
    if (error) throw error;
    await enqueueReviewIfNeeded(data, supabase);
    return data;
  }

  seed.security_events.unshift(next);
  await enqueueReviewIfNeeded(next, null);

  return next;
}

export function insertSecurityEvent(input) {
  const result = insertQueue.then(() => insertSecurityEventLocked(input));
  insertQueue = result.then(() => undefined, () => undefined);
  return result;
}

export async function insertSecurityEvents(inputs) {
  const created = [];
  for (const input of inputs) {
    created.push(await insertSecurityEvent(input));
  }
  return created;
}

export async function listApprovalQueue(status) {
  const supabase = getSupabaseClientIfConfigured();

  if (!shouldUseLocalData() && supabase) {
    let query = supabase
      .from('approval_queue')
      .select(`
        id, security_event_id, verdict, status, operator_note, resolved_at, created_at,
        security_events (event_type, severity, risk_score, ip, message, source)
      `)
      .order('created_at', { ascending: false })
      .limit(50);

    if (status) query = query.eq('status', status);

    const { data, error } = await query;
    if (error) throw error;

    return (data || []).map((row) => ({
      id: row.id,
      security_event_id: row.security_event_id,
      verdict: row.verdict,
      status: row.status,
      operator_note: row.operator_note ?? undefined,
      resolved_at: row.resolved_at ?? undefined,
      created_at: row.created_at,
      event_type: row.security_events?.event_type,
      severity: row.security_events?.severity,
      risk_score: row.security_events?.risk_score,
      ip: row.security_events?.ip,
      message: row.security_events?.message,
      source: row.security_events?.source,
    }));
  }

  const rows = status ? seed.approval_queue.filter((item) => item.status === status) : seed.approval_queue;
  return formatApprovalQueueRows(sortRows('approval_queue', rows).slice(0, 50));
}

export async function resolveApprovalQueueItem(id, action, operatorNote) {
  const status = action === 'APPROVE' ? 'APPROVED' : 'REJECTED';
  const resolved_at = new Date().toISOString();
  const supabase = getSupabaseClientIfConfigured();

  if (!shouldUseLocalData() && supabase) {
    const { data, error } = await supabase
      .from('approval_queue')
      .update({
        status,
        resolved_at,
        ...(operatorNote ? { operator_note: operatorNote } : {}),
      })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  const index = seed.approval_queue.findIndex((item) => Number(item.id) === Number(id));
  if (index < 0) return null;
  seed.approval_queue[index] = {
    ...seed.approval_queue[index],
    status,
    resolved_at,
    ...(operatorNote ? { operator_note: operatorNote } : {}),
  };
  return formatApprovalQueueRows([seed.approval_queue[index]])[0];
}

export async function exportSecurityEvents({ format, limit, verdict, since }) {
  const supabase = getSupabaseClientIfConfigured();
  const columns = 'id,timestamp,severity,event_type,source,ip,verdict,risk_score,action,policy_version,previous_hash,audit_hash';

  if (!shouldUseLocalData() && supabase) {
    let query = supabase
      .from('security_events')
      .select(columns)
      .order('timestamp', { ascending: false })
      .limit(limit);

    if (verdict) query = query.eq('verdict', verdict);
    if (since) query = query.gte('timestamp', since);

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  let rows = [...seed.security_events];
  if (verdict) rows = rows.filter((row) => row.verdict === verdict);
  if (since) rows = rows.filter((row) => new Date(row.timestamp).getTime() >= new Date(since).getTime());
  return sortRows('security_events', rows).slice(0, limit).map((row) => ({
    id: row.id,
    timestamp: row.timestamp,
    severity: row.severity,
    event_type: row.event_type,
    source: row.source,
    ip: row.ip,
    verdict: row.verdict,
    risk_score: row.risk_score,
    action: row.action,
    policy_version: row.policy_version,
    previous_hash: row.previous_hash,
    audit_hash: row.audit_hash,
  }));
}

export async function getSystemMetrics() {
  const supabase = getSupabaseClientIfConfigured();
  let totalEvents;
  let blockCount;
  let pendingReview;

  if (!shouldUseLocalData() && supabase) {
    const [totalRes, blockRes, pendingRes] = await Promise.all([
      supabase.from('security_events').select('*', { count: 'exact', head: true }),
      supabase.from('security_events').select('*', { count: 'exact', head: true }).eq('verdict', 'BLOCK'),
      supabase.from('approval_queue').select('*', { count: 'exact', head: true }).eq('status', 'PENDING'),
    ]);
    if (totalRes.error) throw totalRes.error;
    if (blockRes.error) throw blockRes.error;
    if (pendingRes.error) throw pendingRes.error;
    totalEvents = totalRes.count ?? 0;
    blockCount = blockRes.count ?? 0;
    pendingReview = pendingRes.count ?? 0;
  } else {
    totalEvents = seed.security_events.length;
    blockCount = seed.security_events.filter((event) => event.verdict === 'BLOCK').length;
    pendingReview = seed.approval_queue.filter((item) => item.status === 'PENDING').length;
  }

  const p95 = computeP95(latencySamples);
  const latencyTrend = p95 == null || previousLatencyP95 == null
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
      unit: p95 == null ? 'no samples this process' : 'ms p95 (this process)',
      status: p95 != null && p95 > 50 ? 'WARNING' : 'NOMINAL',
      trend: latencyTrend,
    },
  ];
}
