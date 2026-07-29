import { handleLocalApi } from './localMvp';
const BASE = '/api';
const ENABLE_EVENT_SIMULATION = import.meta.env.VITE_ENABLE_EVENT_SIMULATION === 'true';
const ENABLE_LOCAL_FALLBACK = import.meta.env.VITE_ENABLE_LOCAL_FALLBACK !== 'false';
const API_TOKEN = import.meta.env.VITE_AGON_API_TOKEN as string | undefined;
const INGEST_TOKEN = import.meta.env.VITE_AGON_EVENT_INGEST_TOKEN as string | undefined;

type JsonHeaders = Record<string, string>;

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unknown error';
}

export async function fetchJSON<T = unknown>(path: string, opts?: RequestInit): Promise<T> {
  const headers: JsonHeaders = {
    'Content-Type': 'application/json',
    ...Object.fromEntries(new Headers(opts?.headers).entries()),
  };

  if (API_TOKEN) headers['X-API-Key'] = API_TOKEN;
  if (INGEST_TOKEN) headers['X-Ingest-Token'] = INGEST_TOKEN;

  try {
    const res = await fetch(`${BASE}${path}`, {
      ...opts,
      headers,
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(body || `HTTP ${res.status}`);
    }

    return res.json() as Promise<T>;
  } catch (error) {
    if (ENABLE_LOCAL_FALLBACK) return handleLocalApi<T>(path, opts);
    throw error;
  }
}

export function isEventSimulationEnabled(): boolean {
  return ENABLE_EVENT_SIMULATION;
}

export function toErrorMessage(error: unknown): string {
  return getErrorMessage(error);
}

export type ThreatMatch = {
  ip: string;
  malware: string;
  first_seen: string | null;
  last_online: string | null;
  c2_status: string;
  event_count: number;
  worst_verdict: 'ALLOW' | 'REVIEW' | 'BLOCK';
  last_seen: string;
};

export type ThreatIntelStatus = {
  source: string;
  entries: number;
  fetched_at: string | null;
  last_error: string | null;
};

export type ThreatMatchesResponse = {
  matches: ThreatMatch[];
  status: ThreatIntelStatus;
};

export type Adr = {
  id: number;
  number: string;
  title: string;
  status: 'ACCEPTED' | 'PROPOSED' | 'SUPERSEDED' | 'DEPRECATED';
  context: string;
  decision: string;
  consequences: string;
};

export type AiTask = {
  id: number;
  category: string;
  title: string;
  description: string;
  assignee: string;
  status: 'IN_PROGRESS' | 'BLOCKED' | 'DONE' | 'REVIEW' | 'TODO';
  progress: number;
};

export type SecurityEvent = {
  id: number;
  timestamp: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
  source: string;
  event_type: string;
  message: string;
  ip: string;
  verdict?: 'ALLOW' | 'REVIEW' | 'BLOCK';
  risk_score?: number;
  action?: string;
  controls?: string[];
  reasons?: string[];
  policy_version?: string;
  previous_hash?: string;
  audit_hash?: string;
};

export type AttackerActivity = {
  ip: string;
  is_private: boolean;
  event_count: number;
  block_count: number;
  review_count: number;
  event_types: string[];
  last_seen: string;
  worst_verdict: 'ALLOW' | 'REVIEW' | 'BLOCK';
};

export type SystemMetric = {
  id: number;
  metric_name: string;
  value: number;
  unit: string;
  status: 'NOMINAL' | 'WARNING' | 'CRITICAL';
  trend?: 'UP' | 'DOWN' | 'FLAT';
};

export type ApprovalQueueItem = {
  id: number;
  security_event_id: number;
  verdict: 'REVIEW';
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  operator_note?: string;
  resolved_at?: string;
  created_at: string;
  event_type?: string;
  severity?: string;
  risk_score?: number;
  ip?: string;
  message?: string;
  source?: string;
};

export type PolicyConfig = {
  version: string;
  block_threshold: number;
  review_threshold: number;
  block_types: string[];
  review_types: string[];
  severity_scores: Record<string, number>;
  type_scores: Record<string, number>;
};

export type AuditExportRow = {
  id: number;
  timestamp: string;
  severity: string;
  event_type: string;
  source: string;
  ip: string;
  verdict: string;
  risk_score: number;
  action: string;
  policy_version: string;
  previous_hash: string;
  audit_hash: string;
};
