import crypto from 'node:crypto';

const SEVERITY_SCORE = {
  INFO: 5,
  LOW: 20,
  MEDIUM: 45,
  HIGH: 70,
  CRITICAL: 90,
};

const TYPE_SCORE = {
  DATA_EXFIL: 20,
  MALWARE_SIGNATURE: 18,
  INTRUSION_ATTEMPT: 14,
  BRUTE_FORCE: 10,
  GEO_ANOMALY: 8,
  PORT_SCAN: 6,
  RATE_LIMIT: 2,
  CERT_ROTATION: -10,
};

const BLOCK_TYPES = new Set(['DATA_EXFIL', 'MALWARE_SIGNATURE']);
const REVIEW_TYPES = new Set(['INTRUSION_ATTEMPT', 'BRUTE_FORCE', 'GEO_ANOMALY']);

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function cleanString(value, fallback) {
  const str = String(value ?? '').trim();
  return str.length ? str.slice(0, 500) : fallback;
}

function normalizeSeverity(value) {
  const severity = String(value ?? '').trim().toUpperCase();
  return Object.hasOwn(SEVERITY_SCORE, severity) ? severity : 'MEDIUM';
}

function normalizeEventType(value) {
  const eventType = String(value ?? '').trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
  return eventType.length ? eventType.slice(0, 80) : 'UNKNOWN_EVENT';
}

export function normalizeSecurityEvent(input = {}) {
  const severity = normalizeSeverity(input.severity);
  const event_type = normalizeEventType(input.event_type || input.type);

  return {
    severity,
    event_type,
    source: cleanString(input.source, 'manual-console'),
    message: cleanString(input.message, 'Manual security event submitted for policy evaluation'),
    ip: cleanString(input.ip || input.src_ip, '0.0.0.0'),
    timestamp: input.timestamp ? new Date(input.timestamp).toISOString() : new Date().toISOString(),
  };
}

export function evaluateSecurityEvent(event) {
  const reasons = [];
  const controls = [];
  let score = SEVERITY_SCORE[event.severity] ?? 45;
  score += TYPE_SCORE[event.event_type] ?? 0;

  if (event.severity === 'CRITICAL') reasons.push('Critical severity event requires deterministic enforcement.');
  if (event.severity === 'HIGH') reasons.push('High severity event requires human/security review unless contained.');
  if (BLOCK_TYPES.has(event.event_type)) reasons.push(`${event.event_type} is configured as a blocking event type.`);
  if (REVIEW_TYPES.has(event.event_type)) reasons.push(`${event.event_type} is configured as a review-trigger event type.`);
  if (/unknown|external|tor|exfil|trojan|injection|failed login/i.test(event.message)) {
    score += 8;
    reasons.push('Message contains high-risk security indicators.');
  }
  if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(event.ip)) {
    score -= 8;
    reasons.push('Source IP is private/internal, reducing exposure score.');
  }

  score = clamp(score, 0, 100);

  let verdict = 'ALLOW';
  let action = 'observe';

  if (score >= 85 || BLOCK_TYPES.has(event.event_type)) {
    verdict = 'BLOCK';
    action = 'contain_and_escalate';
    controls.push('block_source_ip', 'open_incident', 'require_human_approval_for_release');
  } else if (score >= 55 || REVIEW_TYPES.has(event.event_type)) {
    verdict = 'REVIEW';
    action = 'quarantine_pending_review';
    controls.push('rate_limit_source', 'create_review_task', 'increase_sensor_sampling');
  } else {
    controls.push('append_audit_log', 'continue_monitoring');
    reasons.push('Risk score is under review threshold.');
  }

  return {
    verdict,
    risk_score: score,
    action,
    controls,
    reasons,
    policy_version: 'agon-mvp-policy-v1',
  };
}

export function buildAuditHash(event, previousHash = 'GENESIS') {
  const stable = JSON.stringify({
    previous_hash: previousHash,
    timestamp: event.timestamp,
    severity: event.severity,
    event_type: event.event_type,
    source: event.source,
    ip: event.ip,
    verdict: event.verdict,
    risk_score: event.risk_score,
    policy_version: event.policy_version,
  });
  return crypto.createHash('sha256').update(stable).digest('hex');
}


export function verifyAuditHash(event) {
  if (!event || !event.audit_hash) return false;
  return buildAuditHash(event, event.previous_hash || 'GENESIS') === event.audit_hash;
}

export function withPolicyReceipt(input, previousHash) {
  const normalized = normalizeSecurityEvent(input);
  const decision = evaluateSecurityEvent(normalized);
  const event = {
    ...normalized,
    ...decision,
    previous_hash: previousHash || 'GENESIS',
  };

  return {
    ...event,
    audit_hash: buildAuditHash(event, previousHash || 'GENESIS'),
  };
}
