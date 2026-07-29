import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ShieldAlert, ArrowUpDown } from 'lucide-react';
import { fetchJSON, toErrorMessage, type ThreatMatch, type ThreatIntelStatus } from '../lib/api';

const VERDICT_STYLE: Record<string, string> = {
  BLOCK: 'bg-black text-white',
  REVIEW: 'stripe-warning text-black',
  ALLOW: 'bg-white text-black border-2 border-black/20',
};

type SortKey = 'malware' | 'event_count' | 'last_seen';

export default function ThreatMatrix() {
  const [matches, setMatches] = useState<ThreatMatch[]>([]);
  const [status, setStatus] = useState<ThreatIntelStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>('event_count');
  const [asc, setAsc] = useState(false);

  useEffect(() => {
    fetchJSON<{ matches: ThreatMatch[]; status: ThreatIntelStatus }>('/threats')
      .then((data) => {
        setMatches(data.matches);
        setStatus(data.status);
      })
      .catch((err: unknown) => setError(toErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const sorted = [...matches].sort((a, b) => {
    let cmp = 0;
    if (sortKey === 'malware') cmp = a.malware.localeCompare(b.malware);
    else if (sortKey === 'event_count') cmp = a.event_count - b.event_count;
    else cmp = new Date(a.last_seen).getTime() - new Date(b.last_seen).getTime();
    return asc ? cmp : -cmp;
  });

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
              KNOWN-BAD IP MATCHES
            </h2>
            <p className="mt-3 font-grotesk text-sm sm:text-base max-w-xl text-black/70">
              Source IPs from your ingested events cross-referenced in real time against {status?.source || 'a public threat-intel feed'}. Only real matches are shown — no invented threat actors.
            </p>
          </div>
          <div className="px-3 py-2 border-2 border-black bg-white min-w-[140px]">
            <div className="font-mono text-2xl font-bold leading-none tabular-nums">{matches.length}</div>
            <div className="font-mono text-[9px] mt-1 opacity-80">MATCHED IPs</div>
          </div>
        </div>

        {error && (
          <div className="border-2 border-black bg-white px-4 py-3 font-mono text-sm text-red-600 mb-4">
            ERR: {error}
          </div>
        )}

        {!error && status?.last_error && (
          <div className="border-2 border-black bg-white px-4 py-3 font-mono text-xs text-black/60 mb-4 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            Threat-intel feed unavailable right now ({status.last_error}). Showing {matches.length ? 'last known' : 'no'} matches — verdicts above are unaffected, this feed is display-only.
          </div>
        )}

        <div className="border-4 border-black bg-white shadow-brutal overflow-x-auto">
          <table className="w-full font-mono text-xs min-w-[760px]">
            <thead>
              <tr className="border-b-2 border-black bg-black text-white">
                <th className="text-left px-3 py-2.5 font-bold">SOURCE IP</th>
                <th className="text-left px-3 py-2.5 font-bold cursor-pointer select-none" onClick={() => toggleSort('malware')}>
                  <span className="inline-flex items-center gap-1">MALWARE FAMILY <ArrowUpDown className="w-3 h-3" /></span>
                </th>
                <th className="text-left px-3 py-2.5 font-bold">C2 STATUS</th>
                <th className="text-left px-3 py-2.5 font-bold">FIRST SEEN (abuse.ch)</th>
                <th className="text-left px-3 py-2.5 font-bold">OUR VERDICT</th>
                <th className="text-left px-3 py-2.5 font-bold cursor-pointer select-none" onClick={() => toggleSort('event_count')}>
                  <span className="inline-flex items-center gap-1">EVENTS <ArrowUpDown className="w-3 h-3" /></span>
                </th>
                <th className="text-left px-3 py-2.5 font-bold cursor-pointer select-none" onClick={() => toggleSort('last_seen')}>
                  <span className="inline-flex items-center gap-1">LAST SEEN <ArrowUpDown className="w-3 h-3" /></span>
                </th>
              </tr>
            </thead>
            <tbody>
              {loading && Array.from({ length: 4 }).map((_, i) => (
                <tr key={i} className="border-b border-black/10">
                  {Array.from({ length: 7 }).map((_, j) => (
                    <td key={j} className="px-3 py-3"><div className="h-3 bg-black/10 animate-pulse" /></td>
                  ))}
                </tr>
              ))}
              {!loading && sorted.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-3 py-8 text-center text-black/40">
                    No ingested source IPs currently match {status?.source || 'the threat-intel feed'}.
                  </td>
                </tr>
              )}
              {!loading && sorted.map((t, i) => (
                <motion.tr
                  key={t.ip}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.03 }}
                  className="border-b border-black/10 hover:bg-black hover:text-white transition-colors group"
                >
                  <td className="px-3 py-2.5 font-bold whitespace-nowrap">{t.ip}</td>
                  <td className="px-3 py-2.5 font-semibold">{t.malware}</td>
                  <td className="px-3 py-2.5 text-black/70 group-hover:text-white/70">{t.c2_status}</td>
                  <td className="px-3 py-2.5 text-black/50 group-hover:text-white/50 whitespace-nowrap">{t.first_seen ?? '—'}</td>
                  <td className="px-3 py-2.5">
                    <span className={`inline-block px-2 py-0.5 text-[10px] font-bold ${VERDICT_STYLE[t.worst_verdict]}`}>{t.worst_verdict}</span>
                  </td>
                  <td className="px-3 py-2.5 tabular-nums">{t.event_count}</td>
                  <td className="px-3 py-2.5 text-black/50 group-hover:text-white/50 whitespace-nowrap tabular-nums">{new Date(t.last_seen).toISOString().slice(0, 16).replace('T', ' ')}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 font-mono text-[10px] text-black/50 flex justify-between">
          <span>SHOWING {matches.length} MATCHED IP{matches.length === 1 ? '' : 's'}</span>
          <span>SOURCE: {status?.source || 'abuse.ch Feodo Tracker'}{status?.fetched_at ? ` · refreshed ${new Date(status.fetched_at).toISOString().slice(11, 19)}` : ''}</span>
        </div>
      </div>
    </section>
  );
}
