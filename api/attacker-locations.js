import { prepareApi, requireApiTokenIfConfigured, sendApiError } from './_shared/http.js';
import { listAttackerActivity } from './_shared/store.js';

export default async function handler(req, res) {
  if (!prepareApi(req, res, ['GET'])) return;
  if (!requireApiTokenIfConfigured(req, res)) return;

  try {
    return res.status(200).json(await listAttackerActivity(20));
  } catch (err) {
    return sendApiError(res, err);
  }
}
