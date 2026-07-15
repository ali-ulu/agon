import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, CircleSlash, FileWarning, Fingerprint, Play, ShieldCheck } from 'lucide-react';
import { fetchJSON, toErrorMessage, type SecurityEvent } from '../lib/api';

type EventDraft = {
  severity: SecurityEvent['severity'];
  event_type: string;
  source: string;
  ip: string;
  message: string;
};

const PRESETS: Array<{ label: string; draft: EventDraft }> = [
  {
    label: 'DATA EXFIL · BLOCK',
    draft: {
      severity: 'CRITICAL',
      event_type: 'DATA_EXFIL',
      source: 'dlp-engine',
      ip: '212.193.30.47',
      message: 'Anomalous outbound transfer 2.4GB to unknown host',
    },
  },
  {
    label: 'BRUTE FORCE · REVIEW',
    draft: {
      severity: 'HIGH',
      event_type: 'BRUTE_FORCE',
      source: 'auth-gateway',
      ip: '45.155.205.81',
      message: '12 authentication retries in 60s window',
    },
  },
  {
    label: 'PORT SCAN · ALLOW',
    draft: {
      severity: 'MEDIUM',
      event_type: 'PORT_SCAN',
      source: 'ids-sensor-02',
      ip: '194.165.16.14',
      message: 'Sequential port sweep detected on TCP range 1-1024',
    },
  },
  {
    label: 'CERT ROTATION · ALLOW',
    draft: {
      severity: 'INFO',
      event_type: 'CERT_ROTATION',
      source: 'vault-01',
      ip: '10.0.0.12',
      message: 'TLS certificate auto-rotated for *.agon.sec',
    },
  },
];

const VERDICT_STYLE: Record<string, string> = {
  BLOCK: 'bg-black text-white border-black',
  REVIEW: 'stripe-warning text-black border-black',
  ALLOW: 'bg-white text-black border-black',
};

const VERDICT_ICON = {
  BLOCK: CircleSlash,
  REVIEW: FileWarning,
  ALLOW: CheckCircle2,
};

function shortHash(hash?: string) {
  if (!hash) return 'pending';
  return hash.length > 18 ? `${hash.slice(0, 10)}…${hash.slice(-6)}` : hash;
}

export default function VerdictWorkbench() {
  const [draft, setDraft] = useState<EventDraft>(PRESETS[0].draft);
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [latest, setLatest] = useState<SecurityEvent | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stats = useMemo(() => {
    return events.reduce(
      (acc, event) => {
        const verdict = event.verdict || 'ALLOW';
        acc[verdict] += 1;
        return acc;
      },
      { BLOCK: 0, REVIEW: 0, ALLOW: 0 } as Record<'BLOCK' | 'REVIEW' | 'ALLOW', number>,
    );
  }, [events]);

  async function refreshEvents() {
    const nextEvents = await fetchJSON<SecurityEvent[]>('/security-events');
    setEvents(nextEvents);
    setLatest(nextEvents[0] || null);
  }

  useEffect(() => {
    queueMicrotask(() => {
      void refreshEvents().catch((error: unknown) => setError(toErrorMessage(error)));
    });
  }, []);

  async function submitEvent() {
    setSubmitting(true);
    setError(null);
    try {
      const created = await fetchJSON<SecurityEvent>('/security-events', {
        method: 'POST',
        body: JSON.stringify(draft),
      });
      setLatest(created);
      await refreshEvents();
    } catch (error: unknown) {
      setError(toErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  const verdict = latest?.verdict || 'ALLOW';
  const VerdictIcon = VERDICT_ICON[verdict];

  return (
    <section id="verdict" className="border-b-4 border-black bg-white">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-12 md:py-16">
        <div className="mb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="font-mono text-xs font-bold mb-2 inline-block border-2 border-black px-2 py-0.5">§ 02 / MVP VERDICT ENGINE</div>
            <h2 className="font-grotesk font-bold text-4xl sm:text-5xl lg:text-6xl tracking-tighter leading-none">
              EVENT → POLICY → VERDICT
            </h2>
            <p className="mt-3 font-grotesk text-sm sm:text-base max-w-2xl text-black/70">
              This is the MVP loop: submit a security event, run deterministic policy, generate a risk score, choose BLOCK/REVIEW/ALLOW, and attach a tamper-evident audit receipt.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 min-w-[280px]">
            {(['BLOCK', 'REVIEW', 'ALLOW'] as const).map((key) => (
              <div key={key} className={`border-2 px-3 py-2 ${VERDICT_STYLE[key]}`}>
                <div className="font-mono text-2xl font-bold leading-none tabular-nums">{stats[key]}</div>
                <div className="font-mono text-[9px] mt-1">{key}</div>
              </div>
            ))}
          </div>
        </div>

        {error && <div className="border-2 border-black px-4 py-3 font-mono text-sm text-red-600 mb-4">ERR: {error}</div>}

        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 lg:col-span-5 border-4 border-black shadow-brutal bg-white">
            <div className="border-b-4 border-black bg-black text-white px-3 py-2 flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold">INGEST_EVENT.form</span>
              <span className="font-mono text-[10px] opacity-70">SIGNED POST /api/security-events</span>
            </div>

            <div className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setDraft(preset.draft)}
                    className="border-2 border-black px-3 py-2 text-left font-mono text-[10px] font-bold hover:bg-black hover:text-white transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="font-mono text-[10px] font-bold">
                  SEVERITY
                  <select
                    value={draft.severity}
                    onChange={(event) => setDraft({ ...draft, severity: event.target.value as SecurityEvent['severity'] })}
                    className="mt-1 w-full border-2 border-black px-2 py-2 bg-white font-mono text-xs"
                  >
                    {(['INFO', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const).map((severity) => <option key={severity}>{severity}</option>)}
                  </select>
                </label>
                <label className="font-mono text-[10px] font-bold">
                  EVENT TYPE
                  <input
                    value={draft.event_type}
                    onChange={(event) => setDraft({ ...draft, event_type: event.target.value })}
                    className="mt-1 w-full border-2 border-black px-2 py-2 bg-white font-mono text-xs"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="font-mono text-[10px] font-bold">
                  SOURCE
                  <input
                    value={draft.source}
                    onChange={(event) => setDraft({ ...draft, source: event.target.value })}
                    className="mt-1 w-full border-2 border-black px-2 py-2 bg-white font-mono text-xs"
                  />
                </label>
                <label className="font-mono text-[10px] font-bold">
                  IP
                  <input
                    value={draft.ip}
                    onChange={(event) => setDraft({ ...draft, ip: event.target.value })}
                    className="mt-1 w-full border-2 border-black px-2 py-2 bg-white font-mono text-xs"
                  />
                </label>
              </div>

              <label className="font-mono text-[10px] font-bold block">
                MESSAGE
                <textarea
                  value={draft.message}
                  onChange={(event) => setDraft({ ...draft, message: event.target.value })}
                  className="mt-1 w-full border-2 border-black px-2 py-2 bg-white font-mono text-xs min-h-24 resize-y"
                />
              </label>

              <button
                type="button"
                onClick={() => void submitEvent()}
                disabled={submitting}
                className="w-full bg-black text-white border-2 border-black px-4 py-3 font-mono text-sm font-bold shadow-brutal hover:shadow-brutal-sm hover:translate-x-1 hover:translate-y-1 transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4" /> {submitting ? 'EVALUATING…' : 'RUN POLICY VERDICT'}
              </button>
            </div>
          </div>

          <div className="col-span-12 lg:col-span-7 border-4 border-black bg-white shadow-brutal">
            <div className="border-b-4 border-black bg-black text-white px-3 py-2 flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold flex items-center gap-2"><ShieldCheck className="w-3.5 h-3.5" /> POLICY_RECEIPT.json</span>
              <span className="font-mono text-[10px] opacity-70">{latest ? latest.policy_version : 'NO EVENT'}</span>
            </div>

            <div className="p-4 grid grid-cols-12 gap-4">
              <div className="col-span-12 md:col-span-5 border-2 border-black p-4">
                <div className={`border-2 px-3 py-3 ${VERDICT_STYLE[verdict]}`}>
                  <div className="flex items-center gap-2">
                    <VerdictIcon className="w-5 h-5" />
                    <span className="font-mono text-[11px] font-bold">VERDICT</span>
                  </div>
                  <div className="font-grotesk text-6xl font-bold tracking-tighter leading-none mt-2">{verdict}</div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 font-mono text-xs">
                  <div className="border-2 border-black p-2">
                    <div className="text-[9px] text-black/50 font-bold">RISK SCORE</div>
                    <div className="text-3xl font-bold tabular-nums">{latest?.risk_score ?? 0}</div>
                  </div>
                  <div className="border-2 border-black p-2">
                    <div className="text-[9px] text-black/50 font-bold">ACTION</div>
                    <div className="text-sm font-bold leading-tight break-words">{latest?.action || 'observe'}</div>
                  </div>
                </div>
                <div className="mt-3 border-2 border-black p-2 font-mono text-[10px] break-all">
                  <div className="flex items-center gap-1 font-bold mb-1"><Fingerprint className="w-3 h-3" /> AUDIT HASH</div>
                  {shortHash(latest?.audit_hash)}
                </div>
              </div>

              <div className="col-span-12 md:col-span-7 space-y-3">
                <div className="border-2 border-black p-3">
                  <div className="font-mono text-[10px] font-bold mb-2">LATEST EVENT</div>
                  <div className="font-mono text-xs leading-relaxed">
                    <div><strong>type:</strong> {latest?.event_type || '—'}</div>
                    <div><strong>severity:</strong> {latest?.severity || '—'}</div>
                    <div><strong>source:</strong> {latest?.source || '—'} / {latest?.ip || '—'}</div>
                    <div><strong>message:</strong> {latest?.message || '—'}</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="border-2 border-black p-3">
                    <div className="font-mono text-[10px] font-bold mb-2">REASONS</div>
                    <ul className="space-y-1">
                      {(latest?.reasons || ['Submit an event to generate reasons.']).map((reason) => (
                        <li key={reason} className="font-mono text-[10px] leading-snug flex gap-1">
                          <span>›</span><span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="border-2 border-black p-3">
                    <div className="font-mono text-[10px] font-bold mb-2">CONTROLS</div>
                    <ul className="space-y-1">
                      {(latest?.controls || ['append_audit_log']).map((control) => (
                        <li key={control} className="font-mono text-[10px] leading-snug flex gap-1">
                          <span>›</span><span>{control}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="border-2 border-black overflow-hidden">
                  <div className="bg-black text-white px-2 py-1 font-mono text-[10px] font-bold">RECENT VERDICTS</div>
                  <div className="divide-y divide-black/10 max-h-44 overflow-y-auto">
                    {events.slice(0, 8).map((event) => (
                      <motion.div key={event.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="px-2 py-2 grid grid-cols-12 gap-2 items-center font-mono text-[10px]">
                        <span className={`col-span-2 border px-1 py-0.5 font-bold text-center ${VERDICT_STYLE[event.verdict || 'ALLOW']}`}>{event.verdict || 'ALLOW'}</span>
                        <span className="col-span-3 font-bold truncate">{event.event_type}</span>
                        <span className="col-span-2 tabular-nums">risk={event.risk_score ?? 0}</span>
                        <span className="col-span-5 text-black/50 truncate">{shortHash(event.audit_hash)}</span>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
