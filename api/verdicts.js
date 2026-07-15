import { prepareApi, requireApiTokenIfConfigured, sendApiError } from './_shared/http.js';
import { listRows } from './_shared/store.js';

export default async function handler(req, res) {
  if (!prepareApi(req, res, ['GET'])) return;
  if (!requireApiTokenIfConfigured(req, res)) return;

  try {
    const events = await listRows('security_events', 40);
    return res.status(200).json(events.map((event) => ({
      id: event.id,
      timestamp: event.timestamp,
      source: event.source,
      event_type: event.event_type,
      severity: event.severity,
      verdict: event.verdict,
      risk_score: event.risk_score,
      action: event.action,
      controls: event.controls,
      reasons: event.reasons,
      policy_version: event.policy_version,
      audit_hash: event.audit_hash,
      previous_hash: event.previous_hash,
    })));
  } catch (err) {
    return sendApiError(res, err);
  }
}
