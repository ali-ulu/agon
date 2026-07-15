import { prepareApi, isProductionRuntime } from './_shared/http.js';

export default async function handler(req, res) {
  if (!prepareApi(req, res, ['GET'])) return;
  const required = ['AGON_API_TOKEN', 'AGON_EVENT_INGEST_TOKEN'];
  const missing = required.filter((key) => !process.env[key]);
  if (isProductionRuntime() && missing.length) return res.status(503).json({ status: 'not_ready', missing });
  return res.status(200).json({ status: 'ready', missing });
}
