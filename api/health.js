import { prepareApi } from './_shared/http.js';

export default async function handler(req, res) {
  if (!prepareApi(req, res, ['GET'])) return;
  return res.status(200).json({ status: 'ok', service: 'agon', version: '0.2.0' });
}
