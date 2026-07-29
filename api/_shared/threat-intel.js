// Real threat-intel enrichment sourced from abuse.ch Feodo Tracker, a free,
// key-free public feed of known botnet C2 IPs:
// https://feodotracker.abuse.ch/downloads/ipblocklist.json
//
// This is deliberately kept OUT of the deterministic policy engine
// (policy-engine.js). BLOCK/REVIEW/ALLOW verdicts must stay reproducible and
// offline (ADR-001) — if this feed is slow or unavailable, ingestion and
// verdicts must not be affected. This module only annotates already-ingested
// events for display (ThreatMatrix), and fails open (returns no match)
// whenever the feed can't be fetched.

const FEODO_URL = 'https://feodotracker.abuse.ch/downloads/ipblocklist.json';
const CACHE_TTL_MS = Number(process.env.AGON_THREAT_INTEL_TTL_MS || 60 * 60 * 1000);
const FETCH_TIMEOUT_MS = 5000;

let cache = { fetchedAt: 0, byIp: new Map(), lastError: null };
let refreshInFlight = null;

async function fetchFeodoBlocklist() {
  const res = await fetch(FEODO_URL, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`Feodo Tracker responded with HTTP ${res.status}`);
  const rows = await res.json();
  if (!Array.isArray(rows)) throw new Error('Unexpected Feodo Tracker response shape');

  const byIp = new Map();
  for (const row of rows) {
    if (!row?.ip_address) continue;
    byIp.set(row.ip_address, {
      malware: row.malware || 'unknown',
      first_seen: row.first_seen_utc || null,
      last_online: row.last_online || null,
      c2_status: row.status || 'unknown',
    });
  }
  return byIp;
}

async function ensureFresh() {
  if (Date.now() - cache.fetchedAt <= CACHE_TTL_MS) return;
  if (!refreshInFlight) {
    refreshInFlight = fetchFeodoBlocklist()
      .then((byIp) => {
        cache = { fetchedAt: Date.now(), byIp, lastError: null };
      })
      .catch((err) => {
        // Fail open: keep serving the previous (possibly stale, possibly
        // empty) cache rather than throwing and breaking the caller.
        cache = { ...cache, lastError: err instanceof Error ? err.message : String(err) };
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }
  await refreshInFlight;
}

export async function lookupThreatIntel(ip) {
  if (!ip) return null;
  await ensureFresh();
  return cache.byIp.get(ip) || null;
}

export async function lookupManyThreatIntel(ips) {
  await ensureFresh();
  const result = new Map();
  for (const ip of ips) {
    if (cache.byIp.has(ip)) result.set(ip, cache.byIp.get(ip));
  }
  return result;
}

export function getThreatIntelStatus() {
  return {
    source: 'abuse.ch Feodo Tracker (ipblocklist.json)',
    entries: cache.byIp.size,
    fetched_at: cache.fetchedAt ? new Date(cache.fetchedAt).toISOString() : null,
    last_error: cache.lastError,
  };
}
