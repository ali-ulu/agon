import { prepareApi, readJsonBody, requireIngestToken, sendApiError } from './_shared/http.js';
import { insertSecurityEvent } from './_shared/store.js';

export default async function handler(req, res) {
  if (!prepareApi(req, res, ['POST'])) return;
  if (!requireIngestToken(req, res)) return;

  try {
    const body = await readJsonBody(req);
    const inserted = await insertSecurityEvent(body);
    return res.status(200).json({
      processed: 1,
      result: {
        id: inserted.id,
        verdict: inserted.verdict,
        risk_score: inserted.risk_score,
        audit_hash: inserted.audit_hash,
      },
    });
  } catch (err) {
    return sendApiError(res, err);
  }
}
