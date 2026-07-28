import { prepareApi, readJsonBody, requireApiTokenIfConfigured, sendApiError } from './_shared/http.js';
import { listApprovalQueue, resolveApprovalQueueItem } from './_shared/store.js';

export default async function handler(req, res) {
  if (!prepareApi(req, res, ['GET', 'POST'])) return;

  try {
    if (req.method === 'GET') {
      if (!requireApiTokenIfConfigured(req, res)) return;
      const status = typeof req.query?.status === 'string' ? req.query.status : undefined;
      return res.status(200).json(await listApprovalQueue(status));
    }

    if (!requireApiTokenIfConfigured(req, res)) return;

    const { id, action, operator_note } = await readJsonBody(req);
    if (!id || !['APPROVE', 'REJECT'].includes(action)) {
      return res.status(400).json({ error: 'id and action (APPROVE|REJECT) are required' });
    }

    const updated = await resolveApprovalQueueItem(id, action, operator_note);
    if (!updated) return res.status(404).json({ error: 'Approval queue item not found' });
    return res.status(200).json(updated);
  } catch (err) {
    return sendApiError(res, err);
  }
}
