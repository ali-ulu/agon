import { prepareApi, requireApiTokenIfConfigured, sendApiError } from './_shared/http.js';
import { listRows } from './_shared/store.js';

export default async function handler(req, res) {
  if (!prepareApi(req, res, ['GET'])) return;
  if (!requireApiTokenIfConfigured(req, res)) return;

  try {
    return res.status(200).json(await listRows('attacker_locations'));
  } catch (err) {
    return sendApiError(res, err);
  }
}
