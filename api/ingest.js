import { prepareApi, readJsonBody, requireIngestToken, sendApiError } from './_shared/http.js';
import { insertSecurityEvents } from './_shared/store.js';

export default async function handler(req, res) {
  if (!prepareApi(req, res, ['POST'])) return;
  if (!requireIngestToken(req, res)) return;

  try {
    const body = await readJsonBody(req);
    const items = Array.isArray(body) ? body : [body];

    if (items.length === 0 || items.length > 50) {
      return res.status(400).json({ error: 'Batch must contain 1–50 items' });
    }

    const inserted = await insertSecurityEvents(items);
    return res.status(200).json({
      processed: inserted.length,
      results: inserted.map((row) => ({
        id: row.id,
        verdict: row.verdict,
        risk_score: row.risk_score,
        audit_hash: row.audit_hash,
      })),
    });
  } catch (err) {
    return sendApiError(res, err);
  }
}
