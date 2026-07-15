import { prepareApi, readJsonBody, requireApiTokenIfConfigured, requireIngestToken, sendApiError } from './_shared/http.js';
import { listRows, insertSecurityEvent } from './_shared/store.js';

const EVENT_TEMPLATES = [
  { severity: 'CRITICAL', event_type: 'INTRUSION_ATTEMPT', source: 'edge-firewall-04', message: 'SQL injection payload detected on /api/auth', ipPrefix: '185.220.101.' },
  { severity: 'HIGH', event_type: 'BRUTE_FORCE', source: 'auth-gateway', message: '12 authentication retries in 60s window', ipPrefix: '45.155.205.' },
  { severity: 'MEDIUM', event_type: 'PORT_SCAN', source: 'ids-sensor-02', message: 'Sequential port sweep detected on TCP range 1-1024', ipPrefix: '194.165.16.' },
  { severity: 'LOW', event_type: 'RATE_LIMIT', source: 'api-gateway', message: 'Client exceeded 1000 req/min threshold', ipPrefix: '103.21.244.' },
  { severity: 'INFO', event_type: 'CERT_ROTATION', source: 'vault-01', message: 'TLS certificate auto-rotated for *.agon.sec', ipPrefix: '10.0.0.' },
  { severity: 'HIGH', event_type: 'MALWARE_SIGNATURE', source: 'edr-agent-77', message: 'Known trojan hash matched in /tmp/.cache', ipPrefix: '91.218.245.' },
  { severity: 'CRITICAL', event_type: 'DATA_EXFIL', source: 'dlp-engine', message: 'Anomalous outbound transfer 2.4GB to unknown host', ipPrefix: '212.193.30.' },
  { severity: 'MEDIUM', event_type: 'GEO_ANOMALY', source: 'geo-logic', message: 'Admin login from new jurisdiction: RUS', ipPrefix: '178.159.37.' },
];

function buildDemoEvent() {
  const template = EVENT_TEMPLATES[Math.floor(Math.random() * EVENT_TEMPLATES.length)];
  const { ipPrefix, ...event } = template;
  return {
    ...event,
    ip: `${ipPrefix}${Math.floor(Math.random() * 255)}`,
    timestamp: new Date().toISOString(),
  };
}

function hasExplicitEventPayload(payload) {
  return Boolean(payload && (payload.event_type || payload.type || payload.message || payload.severity || payload.ip));
}

export default async function handler(req, res) {
  if (!prepareApi(req, res, ['GET', 'POST'])) return;

  try {
    if (req.method === 'GET') {
      if (!requireApiTokenIfConfigured(req, res)) return;
      return res.status(200).json(await listRows('security_events', 40));
    }

    if (!requireIngestToken(req, res)) return;

    const payload = await readJsonBody(req);
    const eventInput = hasExplicitEventPayload(payload) ? payload : buildDemoEvent();
    const created = await insertSecurityEvent(eventInput);

    return res.status(201).json(created);
  } catch (err) {
    return sendApiError(res, err);
  }
}
