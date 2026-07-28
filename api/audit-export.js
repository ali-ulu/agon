import { prepareApi, requireApiTokenIfConfigured, sendApiError } from './_shared/http.js';
import { exportSecurityEvents } from './_shared/store.js';

const CSV_HEADERS = [
  'id',
  'timestamp',
  'severity',
  'event_type',
  'source',
  'ip',
  'verdict',
  'risk_score',
  'action',
  'policy_version',
  'previous_hash',
  'audit_hash',
];

function csvEscape(value) {
  let raw = String(value ?? '');
  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR) by prefixing with a single quote.
  if (/^[=+\-@\t\r]/.test(raw)) raw = `'${raw}`;
  if (/[",\n\r]/.test(raw)) return `"${raw.replaceAll('"', '""')}"`;
  return raw;
}

function toCSV(rows) {
  const lines = [CSV_HEADERS.join(',')];
  for (const row of rows) {
    lines.push(CSV_HEADERS.map((key) => csvEscape(row[key])).join(','));
  }
  return lines.join('\n');
}

export default async function handler(req, res) {
  if (!prepareApi(req, res, ['GET'])) return;
  if (!requireApiTokenIfConfigured(req, res)) return;

  try {
    const format = req.query?.format === 'csv' ? 'csv' : 'json';
    const parsedLimit = Number.parseInt(String(req.query?.limit || '100'), 10);
    const limit = Math.min(Number.isFinite(parsedLimit) ? parsedLimit : 100, 500);
    const verdict = typeof req.query?.verdict === 'string' ? req.query.verdict : undefined;
    const since = typeof req.query?.since === 'string' ? req.query.since : undefined;
    const date = new Date().toISOString().slice(0, 10);

    const rows = await exportSecurityEvents({ format, limit, verdict, since });

    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="agon-audit-${date}.csv"`);
      return res.status(200).send(toCSV(rows));
    }

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="agon-audit-${date}.json"`);
    return res.status(200).json(rows);
  } catch (err) {
    return sendApiError(res, err);
  }
}
