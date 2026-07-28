import { useCallback, useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Activity, TrendingUp, TrendingDown, Minus, Globe, Radio, Download, type LucideIcon } from 'lucide-react';
import { fetchJSON, isEventSimulationEnabled, toErrorMessage, type SecurityEvent, type AttackerLocation, type SystemMetric } from '../lib/api';

const SEV_CLS: Record<string, string> = {
  CRITICAL: 'bg-black text-white',
  HIGH: 'bg-white border border-black',
  MEDIUM: 'bg-white border border-black/40',
  LOW: 'bg-white border border-black/20',
  INFO: 'bg-white border border-black/10 text-black/50',
};

const TREND_ICON: Record<SystemMetric['trend'], LucideIcon> = { UP: TrendingUp, DOWN: TrendingDown, FLAT: Minus };
const STATUS_CLS: Record<string, string> = {
  NOMINAL: 'bg-black text-white',
  WARNING: 'stripe-warning text-black',
  CRITICAL: 'bg-white text-black border-2 border-black',
};

function project(lat: number, lng: number) {
  const x = ((lng + 180) / 360) * 100;
  const y = ((90 - lat) / 180) * 100;
  return { x, y };
}

export default function MonitoringDashboard() {
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [attackers, setAttackers] = useState<AttackerLocation[]>([]);
  const [metrics, setMetrics] = useState<SystemMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(true);
  const logRef = useRef<HTMLDivElement>(null);

  const fetchAll = useCallback(async () => {
    try {
      const [ev, at, mt] = await Promise.all([
        fetchJSON<SecurityEvent[]>('/security-events'),
        fetchJSON<AttackerLocation[]>('/attacker-locations'),
        fetchJSON<SystemMetric[]>('/system-metrics'),
      ]);
      setEvents(ev);
      setAttackers(at);
      setMetrics(mt);
      setError(null);
    } catch (error: unknown) {
      setError(toErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void fetchAll();
    });
  }, [fetchAll]);

  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => {
      void (async () => {
        try {
          if (isEventSimulationEnabled()) {
            await fetchJSON<SecurityEvent>('/security-events', {
              method: 'POST',
              body: JSON.stringify({ source: 'dashboard-simulation' }),
            });
          }

          const ev = await fetchJSON<SecurityEvent[]>('/security-events');
          setEvents(ev);
        } catch (error: unknown) {
          setError(toErrorMessage(error));
        }
      })();
    }, 4000);
    return () => clearInterval(id);
  }, [live]);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = 0;
  }, [events]);

  function exportAudit(format: 'json' | 'csv') {
    window.open(`/api/audit-export?format=${format}&limit=100`, '_blank');
  }

  const totalAttacks = attackers.reduce((s, a) => s + a.attacks, 0);
  const maxAttacks = Math.max(...attackers.map((a) => a.attacks), 1);

  return (
    <section id="monitor" className="border-b-4 border-black bg-black text-white">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-12 md:py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="font-mono text-xs font-bold mb-2 inline-block border-2 border-white px-2 py-0.5">§ 06 / MONITOR</div>
            <h2 className="font-grotesk font-bold text-4xl sm:text-5xl lg:text-6xl tracking-tighter leading-none">
              LIVE OPERATIONS
            </h2>
            <p className="mt-3 font-grotesk text-sm sm:text-base max-w-xl text-white/60">
              Recent security events and verdicts from the policy engine. Attacker geography and metrics below use seed data until real ingest sources are connected.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => exportAudit('json')}
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-gray-100 text-xs border border-gray-700 transition-colors"
            >
              <Download size={12} />
              Export JSON
            </button>
            <button
              onClick={() => exportAudit('csv')}
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-gray-100 text-xs border border-gray-700 transition-colors"
            >
              <Download size={12} />
              Export CSV
            </button>
            <button
              onClick={() => setLive(!live)}
              className={`font-mono text-xs font-bold px-4 py-2.5 border-2 transition-colors flex items-center gap-2 ${live ? 'bg-white text-black border-white' : 'bg-transparent text-white border-white/40'}`}
            >
              <Radio className={`w-4 h-4 ${live ? 'animate-pulse' : ''}`} />
              {live ? 'STREAMING' : 'PAUSED'}
            </button>
          </div>
        </div>

        {error && <div className="border-2 border-white px-4 py-3 font-mono text-sm text-red-400 mb-4">ERR: {error}</div>}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          {loading && Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="border-2 border-white/30 p-4 h-24"><div className="h-4 w-1/2 bg-white/10 animate-pulse mb-2" /><div className="h-6 w-2/3 bg-white/10 animate-pulse" /></div>
          ))}
          {!loading && metrics.map((m) => {
            const TIcon = TREND_ICON[m.trend] || Minus;
            return (
              <div key={m.id} className="border-2 border-white bg-white text-black p-4 relative overflow-hidden">
                <div className="flex items-start justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-black/60">{m.metric_name}</span>
                  <span className={`font-mono text-[8px] font-bold px-1.5 py-0.5 ${STATUS_CLS[m.status]}`}>{m.status}</span>
                </div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="font-grotesk font-bold text-3xl tabular-nums leading-none">{Number(m.value).toLocaleString()}</span>
                  <span className="font-mono text-xs text-black/50">{m.unit}</span>
                </div>
                <div className="mt-2 flex items-center gap-1 font-mono text-[10px] text-black/50">
                  <TIcon className="w-3 h-3" /> {m.trend}
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-12 lg:col-span-7 border-2 border-white bg-black">
            <div className="border-b-2 border-white px-3 py-2 flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold flex items-center gap-2"><Globe className="w-3.5 h-3.5" /> ATTACKER GEOGRAPHY <span className="text-white/40 font-normal">(seed data)</span></span>
              <span className="font-mono text-[10px] text-white/60 tabular-nums">{totalAttacks.toLocaleString()} sample events</span>
            </div>
            <div className="relative bg-grid-dark" style={{ aspectRatio: '2 / 1' }}>
              <svg viewBox="0 0 100 50" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                <path d="M10,15 Q18,10 26,15 T40,18 L38,30 Q30,34 22,30 T12,28 Z" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.12)" strokeWidth="0.2" />
                <path d="M45,12 Q55,8 65,12 T78,16 L75,28 Q68,32 58,30 T48,26 Z" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.12)" strokeWidth="0.2" />
                <path d="M80,18 Q88,14 94,20 T92,32 L84,30 Z" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.12)" strokeWidth="0.2" />
              </svg>
              {attackers.map((a, i) => {
                const { x, y } = project(a.lat, a.lng);
                const size = 4 + (a.attacks / maxAttacks) * 10;
                return (
                  <motion.div
                    key={a.id}
                    className="absolute -translate-x-1/2 -translate-y-1/2 group"
                    style={{ left: `${x}%`, top: `${y * 2}%` }}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: i * 0.08 }}
                  >
                    <div className="relative">
                      <span className="absolute inset-0 rounded-full bg-white/30 animate-ping" style={{ width: size, height: size }} />
                      <span className="block rounded-full bg-white" style={{ width: size, height: size }} />
                    </div>
                    <div className="absolute left-1/2 -translate-x-1/2 top-full mt-1 hidden group-hover:block z-10 whitespace-nowrap bg-white text-black border border-black px-1.5 py-0.5 font-mono text-[9px] font-bold">
                      {a.city}, {a.country} · {a.attacks}
                    </div>
                  </motion.div>
                );
              })}
            </div>
            <div className="border-t-2 border-white p-3 grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto">
              {attackers.map((a) => (
                <div key={a.id} className="border border-white/30 px-2 py-1.5">
                  <div className="font-mono text-[10px] font-bold leading-tight">{a.city}, {a.country}</div>
                  <div className="font-mono text-[9px] text-white/50 leading-tight">{a.threat_actor}</div>
                  <div className="font-mono text-[11px] font-bold mt-0.5 tabular-nums">{a.attacks.toLocaleString()} hits</div>
                </div>
              ))}
            </div>
          </div>

          <div className="col-span-12 lg:col-span-5 border-2 border-white bg-black flex flex-col">
            <div className="border-b-2 border-white px-3 py-2 flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold flex items-center gap-2"><Activity className="w-3.5 h-3.5" /> EVENT STREAM</span>
              <span className="font-mono text-[10px] text-white/60 flex items-center gap-1">
                <span className="relative flex h-1.5 w-1.5">
                  <span className={`absolute inline-flex h-full w-full bg-white ${live ? 'animate-ping' : ''}`} />
                  <span className="relative inline-flex h-1.5 w-1.5 bg-white" />
                </span>
                {live ? 'LIVE' : 'IDLE'}
              </span>
            </div>
            <div ref={logRef} className="flex-1 overflow-y-auto max-h-[420px] divide-y divide-white/10">
              {loading && Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="px-3 py-2"><div className="h-3 w-full bg-white/10 animate-pulse" /></div>
              ))}
              {!loading && events.map((e) => (
                <motion.div
                  key={e.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="px-3 py-2 hover:bg-white/5"
                >
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className={`font-mono text-[8px] font-bold px-1 py-0.5 ${SEV_CLS[e.severity]}`}>{e.severity}</span>
                    {e.verdict && <span className="font-mono text-[8px] font-bold px-1 py-0.5 bg-white text-black">{e.verdict}</span>}
                    <span className="font-mono text-[9px] text-white/40 tabular-nums">{new Date(e.timestamp).toISOString().slice(11, 19)}</span>
                    <span className="font-mono text-[9px] text-white/60 ml-auto truncate">{e.source}</span>
                  </div>
                  <div className="font-mono text-[11px] leading-snug">
                    <span className="font-bold">[{e.event_type}]</span> {e.message}
                  </div>
                  <div className="font-mono text-[9px] text-white/30 mt-0.5">src_ip={e.ip} · risk={e.risk_score ?? 'n/a'} · hash={(e.audit_hash || 'pending').slice(0, 14)}</div>
                </motion.div>
              ))}
            </div>
            <div className="border-t-2 border-white px-3 py-1.5 font-mono text-[9px] text-white/40 flex justify-between">
              <span>{events.length} EVENTS BUFFERED</span>
              <span className="animate-blink">_</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
