import { prepareApi } from './_shared/http.js';

const DEFAULT_CONFIG = {
  version: 'agon-mvp-policy-v1',
  block_threshold: 85,
  review_threshold: 55,
  block_types: ['DATA_EXFIL', 'MALWARE_SIGNATURE'],
  review_types: ['INTRUSION_ATTEMPT', 'BRUTE_FORCE', 'GEO_ANOMALY'],
  severity_scores: { INFO: 5, LOW: 20, MEDIUM: 45, HIGH: 70, CRITICAL: 90 },
  type_scores: {
    DATA_EXFIL: 20,
    MALWARE_SIGNATURE: 18,
    INTRUSION_ATTEMPT: 14,
    BRUTE_FORCE: 10,
    GEO_ANOMALY: 8,
    PORT_SCAN: 6,
    RATE_LIMIT: 2,
    CERT_ROTATION: -10,
  },
};

export default async function handler(req, res) {
  if (!prepareApi(req, res, ['GET'])) return;
  return res.status(200).json(DEFAULT_CONFIG);
}
