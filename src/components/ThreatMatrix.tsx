import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, ShieldAlert, Eye, ShieldCheck, ArrowUpDown, type LucideIcon } from 'lucide-react';
import { fetchJSON, toErrorMessage, type Threat } from '../lib/api';

const SEV_STYLE: Record<string, string> = {
  CRITICAL: 'bg-black text-white',
  HIGH: 'bg-white text-black border-2 border-black',
  MEDIUM: 'bg-white text-black border-2 border-black/40',
  LOW: 'bg-white text-black border-2 border-black/20',
};

const STATUS_STYLE: Record<string, string> = {
  ACTIVE: 'bg-black text-white',
  CONTAINED: 'stripe-warning text-black',
  MONITORING: 'bg-white border-2 border-black',
  MITIGATED: 'bg-white text-black/50 border-2 border-black/20',
};

const STATUS_ICON: Record<Threat['status'], LucideIcon> = {
  ACTIVE: ShieldAlert,
  CONTAINED: AlertTriangle,
  MONITORING: Eye,
  MITIGATED: ShieldCheck,
};

type SortKey = 'severity' | 'status' | 'code';
const SEV_RANK: Record<string, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

export default function ThreatMatrix() {
  const [threats, setThreats] = useState<Threat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>('severity');
  const [asc, setAsc] = useState(false);

  useEffect(() => {
    fetchJSON<Threat[]>('/threats')
      .then(setThreats)
      .catch((error: unknown) => setError(toErrorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  const sorted = [...threats].sort((a, b) => {
    let cmp = 0;
    if (sortKey === 'severity') cmp = SEV_RANK[a.severity] - SEV_RANK[b.severity];
    else cmp = String(a[sortKey]).localeCompare(String(b[sortKey]));
    return asc ? cmp : -cmp;
  });

  const counts = threats.reduce((acc, t) => {
    acc[t.severity] = (acc[t.severity] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const toggleSort = (k: SortKey) => {
    if (sortKey === k) setAsc(!asc);
    else { setSortKey(k); setAsc(false); }
  };

  return (
    <section id="threats" className="border-b-4 border-black">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-12 md:py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="font-mono text-xs font-bold mb-2 inline-block border-2 border-black px-2 py-0.5">§ 02 / THREAT MATRIX</div>
            <h2 className="font-grotesk font-bold text-4xl sm:text-5xl lg:text-6xl tracking-tighter leading-none">
              ACTIVE THREAT REGISTRY
            </h2>
            <p className="mt-3 font-grotesk text-sm sm:text-base max-w-xl text-black/70">
              Sample threat registry (seed data) illustrating the kind of entries a real threat-intel feed would populate. Sorted by severity by default.
            </p>
          </div>
          <div className="flex gap-2">
            {(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const).map((s) => (
              <div key={s} className={`px-3 py-2 border-2 border-black ${SEV_STYLE[s]} min-w-[80px]`}>
                <div className="font-mono text-2xl font-bold leading-none tabular-nums">{counts[s] ?? 0}</div>
                <div className="font-mono text-[9px] mt-1 opacity-80">{s}</div>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <div className="border-2 border-black bg-white px-4 py-3 font-mono text-sm text-red-600 mb-4">
            ERR: {error}
          </div>
        )}

        <div className="border-4 border-black bg-white shadow-brutal overflow-x-auto">
          <table className="w-full font-mono text-xs min-w-[860px]">
            <thead>
              <tr className="border-b-2 border-black bg-black text-white">
                <th className="text-left px-3 py-2.5 font-bold cursor-pointer select-none" onClick={() => toggleSort('code')}>
                  <span className="inline-flex items-center gap-1">ID <ArrowUpDown className="w-3 h-3" /></span>
                </th>
                <th className="text-left px-3 py-2.5 font-bold">THREAT ACTOR / NAME</th>
                <th className="text-left px-3 py-2.5 font-bold cursor-pointer select-none" onClick={() => toggleSort('severity')}>
                  <span className="inline-flex items-center gap-1">SEV <ArrowUpDown className="w-3 h-3" /></span>
                </th>
                <th className="text-left px-3 py-2.5 font-bold cursor-pointer select-none" onClick={() => toggleSort('status')}>
                  <span className="inline-flex items-center gap-1">STATUS <ArrowUpDown className="w-3 h-3" /></span>
                </th>
                <th className="text-left px-3 py-2.5 font-bold">VECTOR</th>
                <th className="text-left px-3 py-2.5 font-bold">MITRE TTP</th>
                <th className="text-left px-3 py-2.5 font-bold">TARGET</th>
                <th className="text-left px-3 py-2.5 font-bold">LAST SEEN</th>
              </tr>
            </thead>
            <tbody>
              {loading && Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="border-b border-black/10">
                  {Array.from({ length: 8 }).map((_, j) => (
                    <td key={j} className="px-3 py-3"><div className="h-3 bg-black/10 animate-pulse" /></td>
                  ))}
                </tr>
              ))}
              {!loading && sorted.map((t, i) => {
                const SIcon = STATUS_ICON[t.status] || Eye;
                return (
                  <motion.tr
                    key={t.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                    className="border-b border-black/10 hover:bg-black hover:text-white transition-colors group"
                  >
                    <td className="px-3 py-2.5 font-bold whitespace-nowrap">{t.code}</td>
                    <td className="px-3 py-2.5 font-semibold">{t.name}</td>
                    <td className="px-3 py-2.5">
                      <span className={`inline-block px-2 py-0.5 text-[10px] font-bold ${SEV_STYLE[t.severity]}`}>{t.severity}</span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold ${STATUS_STYLE[t.status]}`}>
                        <SIcon className="w-2.5 h-2.5" /> {t.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-black/70 group-hover:text-white/70">{t.vector}</td>
                    <td className="px-3 py-2.5 text-black/70 group-hover:text-white/70">{t.mitre}</td>
                    <td className="px-3 py-2.5 text-black/70 group-hover:text-white/70">{t.target}</td>
                    <td className="px-3 py-2.5 text-black/50 group-hover:text-white/50 whitespace-nowrap tabular-nums">{t.last_seen}</td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-3 font-mono text-[10px] text-black/50 flex justify-between">
          <span>SHOWING {threats.length} OF {threats.length} TRACKED ENTITIES</span>
          <span>SOURCE: /api/threats (seed data)</span>
        </div>
      </div>
    </section>
  );
}
