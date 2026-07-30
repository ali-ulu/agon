import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, CheckCircle, FileEdit, XCircle, Archive, type LucideIcon } from 'lucide-react';
import { fetchJSON, toErrorMessage, type Adr } from '../lib/api';

const STATUS_META: Record<Adr['status'], { icon: LucideIcon; cls: string }> = {
  ACCEPTED: { icon: CheckCircle, cls: 'bg-black text-white' },
  PROPOSED: { icon: FileEdit, cls: 'bg-white border-2 border-black' },
  SUPERSEDED: { icon: Archive, cls: 'stripe-warning text-black' },
  DEPRECATED: { icon: XCircle, cls: 'bg-white text-black/40 border-2 border-black/20' },
};

const REQUIREMENTS = [
  { n: 'R-01', t: 'Deterministic verdict', d: 'Implemented — every event gets a reproducible score from the same rule set.' },
  { n: 'R-02', t: 'Explainable decisions', d: 'Implemented — each verdict returns reasons and recommended controls.' },
  { n: 'R-03', t: 'Tamper-evident audit', d: 'Implemented — append-only, hash-chained receipt per event.' },
  { n: 'R-04', t: 'Human review gate', d: 'Implemented — REVIEW verdicts require operator approve/reject before resolution.' },
  { n: 'R-05', t: 'Token-gated ingest', d: 'Implemented — write endpoints require a signed ingest/API token.' },
  { n: 'R-06', t: 'Dual persistence', d: 'Implemented — Supabase in production, deterministic local fallback for demos.' },
  { n: 'R-07', t: 'Threat intel enrichment', d: 'Implemented — ingested source IPs are cross-referenced against the abuse.ch Feodo Tracker feed, display-only.' },
  { n: 'R-08', t: 'Multi-tenant auth', d: 'Roadmap — not yet implemented; current auth is a single shared API token.' },
];

export default function AdrCards() {
  const [adrs, setAdrs] = useState<Adr[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);

  useEffect(() => {
    fetchJSON<Adr[]>('/adrs')
      .then((d) => { setAdrs(d); if (d.length) setOpenId(d[0].id); })
      .catch((error: unknown) => setError(toErrorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section id="adrs" className="border-b-4 border-black bg-grid">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-12 md:py-16">
        <div className="mb-8">
          <div className="font-mono text-xs font-bold mb-2 inline-block border-2 border-black px-2 py-0.5">§ 03 / ARCHITECTURE</div>
          <h2 className="font-grotesk font-bold text-4xl sm:text-5xl lg:text-6xl tracking-tighter leading-none">
            REQUIREMENTS &amp; DECISIONS
          </h2>
          <p className="mt-3 font-grotesk text-sm sm:text-base max-w-xl text-black/70">
            Non-functional requirements bound the system. Architecture Decision Records capture every consequential trade-off.
          </p>
        </div>

        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 lg:col-span-4">
            <div className="border-4 border-black bg-white shadow-brutal">
              <div className="border-b-4 border-black bg-black text-white px-3 py-2 flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold">REQUIREMENTS.spec</span>
                <span className="font-mono text-[10px] opacity-70">{REQUIREMENTS.length} ITEMS</span>
              </div>
              <ol>
                {REQUIREMENTS.map((r, i) => (
                  <li key={r.n} className={`flex gap-3 px-3 py-3 ${i !== REQUIREMENTS.length - 1 ? 'border-b border-black/10' : ''}`}>
                    <span className="font-mono text-[10px] font-bold border-2 border-black px-1.5 py-0.5 h-fit shrink-0">{r.n}</span>
                    <div>
                      <div className="font-grotesk font-semibold text-sm leading-tight">{r.t}</div>
                      <div className="font-mono text-[11px] text-black/60 mt-0.5 leading-snug">{r.d}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="col-span-12 lg:col-span-8">
            <div className="border-4 border-black bg-white shadow-brutal">
              <div className="border-b-4 border-black bg-black text-white px-3 py-2 flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold">DECISION_LOG.adr</span>
                <span className="font-mono text-[10px] opacity-70">{adrs.length} RECORDS</span>
              </div>
              {error && <div className="px-4 py-3 font-mono text-sm text-red-600">ERR: {error}</div>}
              <div className="divide-y-2 divide-black/10">
                {loading && Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="px-4 py-4"><div className="h-4 w-1/3 bg-black/10 animate-pulse mb-2" /><div className="h-3 w-2/3 bg-black/10 animate-pulse" /></div>
                ))}
                {adrs.map((a) => {
                  const meta = STATUS_META[a.status] || STATUS_META.PROPOSED;
                  const Icon = meta.icon;
                  const open = openId === a.id;
                  return (
                    <div key={a.id}>
                      <button
                        onClick={() => setOpenId(open ? null : a.id)}
                        className="w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-black hover:text-white transition-colors"
                      >
                        <span className="font-mono text-[10px] font-bold opacity-60 shrink-0">{a.number}</span>
                        <span className="font-grotesk font-semibold text-sm sm:text-base flex-1">{a.title}</span>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[9px] font-bold shrink-0 ${meta.cls}`}>
                          <Icon className="w-2.5 h-2.5" /> {a.status}
                        </span>
                        <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
                      </button>
                      <AnimatePresence initial={false}>
                        {open && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="px-4 pb-4 grid sm:grid-cols-3 gap-3 font-mono text-[11px] leading-relaxed">
                              <div>
                                <div className="font-bold border-b border-black/20 pb-1 mb-1">CONTEXT</div>
                                <p className="text-black/70">{a.context}</p>
                              </div>
                              <div>
                                <div className="font-bold border-b border-black/20 pb-1 mb-1">DECISION</div>
                                <p className="text-black/70">{a.decision}</p>
                              </div>
                              <div>
                                <div className="font-bold border-b border-black/20 pb-1 mb-1">CONSEQUENCES</div>
                                <p className="text-black/70">{a.consequences}</p>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
