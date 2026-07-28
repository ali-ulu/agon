import { motion } from 'framer-motion';
import { ArrowDown, Cpu, Radar, Database, Zap, Lock, Terminal } from 'lucide-react';

const ARCH_NODES = [
  { label: 'EVENT SOURCE', sub: 'API / webhook', icon: Radar, x: 10, y: 50 },
  { label: 'INGEST', sub: '/api/security-events', icon: Zap, x: 34, y: 22 },
  { label: 'POLICY ENGINE', sub: 'deterministic rules', icon: Cpu, x: 34, y: 78 },
  { label: 'AUDIT CHAIN', sub: 'hash-linked receipts', icon: Database, x: 60, y: 50 },
  { label: 'VERDICT', sub: 'block / review / allow', icon: Lock, x: 86, y: 50 },
];

const EDGES = [
  [0, 1], [0, 2], [1, 3], [2, 3], [3, 4],
];

const TICKER = [
  'MVP ONLINE', 'EVENT INGEST READY', 'POLICY v1 ACTIVE', 'BLOCK/REVIEW/ALLOW', 'AUDIT RECEIPTS ON', 'LOCAL FALLBACK ENABLED', 'SUPABASE OPTIONAL', 'VERCEL READY',
];

export default function Hero() {
  return (
    <section id="hero" className="relative border-b-4 border-black bg-grid overflow-hidden">
      <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-30">
        <div className="absolute inset-x-0 h-24 bg-gradient-to-b from-transparent via-black/10 to-transparent animate-scan" />
      </div>

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-12 md:py-20 relative">
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 lg:col-span-7">
            <div className="inline-flex items-center gap-2 border-2 border-black px-3 py-1 mb-6 bg-white shadow-brutal-sm">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full bg-black opacity-40 animate-pulse-dot" />
                <span className="relative inline-flex h-2 w-2 bg-black" />
              </span>
              <span className="font-mono text-[11px] font-bold tracking-wider">LIVE · COMMAND CENTER</span>
            </div>

            <h1 className="font-grotesk font-bold leading-[0.85] tracking-tighter text-[19vw] sm:text-[15vw] lg:text-[10rem] xl:text-[13rem]">
              AGON
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {['EVENT INGEST', 'POLICY ENGINE', 'RISK SCORE', 'VERDICT', 'AUDIT HASH', 'REVIEW QUEUE'].map((w) => (
                <span key={w} className="font-mono text-xs border-2 border-black px-2 py-1">{w}</span>
              ))}
            </div>

            <p className="mt-6 max-w-xl font-grotesk text-base sm:text-lg leading-snug">
              A working MVP for security-event governance. AGON ingests events, applies deterministic policy, produces BLOCK/REVIEW/ALLOW verdicts, and attaches an audit receipt that explains the decision.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#verdict" className="group inline-flex items-center gap-2 bg-black text-white font-mono text-sm font-bold px-5 py-3 border-2 border-black shadow-brutal hover:shadow-brutal-sm hover:translate-x-1 hover:translate-y-1 transition-all">
                <Terminal className="w-4 h-4" /> RUN MVP
              </a>
              <a href="#monitor" className="inline-flex items-center gap-2 bg-white text-black font-mono text-sm font-bold px-5 py-3 border-2 border-black shadow-brutal hover:shadow-brutal-sm hover:translate-x-1 hover:translate-y-1 transition-all">
                VIEW LIVE LOG <ArrowDown className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div className="col-span-12 lg:col-span-5">
            <div className="border-4 border-black bg-white shadow-brutal h-full min-h-[340px] relative overflow-hidden">
              <div className="flex items-center justify-between border-b-4 border-black px-3 py-2 bg-black text-white">
                <span className="font-mono text-[11px] font-bold">SYSTEM_TOPOLOGY.map</span>
                <span className="font-mono text-[10px] opacity-70">5 LAYERS</span>
              </div>
              <div className="relative bg-grid-dense" style={{ height: 320 }}>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                  {EDGES.map(([a, b], i) => (
                    <motion.line
                      key={i}
                      x1={ARCH_NODES[a].x} y1={ARCH_NODES[a].y}
                      x2={ARCH_NODES[b].x} y2={ARCH_NODES[b].y}
                      stroke="#000" strokeWidth="0.6" strokeDasharray="2 1.5"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 0.5 }}
                      transition={{ delay: 0.3 + i * 0.15, duration: 0.6 }}
                    />
                  ))}
                </svg>
                {ARCH_NODES.map((n, i) => {
                  const Icon = n.icon;
                  return (
                    <motion.div
                      key={n.label}
                      className="absolute -translate-x-1/2 -translate-y-1/2"
                      style={{ left: `${n.x}%`, top: `${n.y}%` }}
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: 0.2 + i * 0.12, type: 'spring', stiffness: 200 }}
                    >
                      <div className="bg-white border-2 border-black px-2 py-1.5 shadow-brutal-sm hover:bg-black hover:text-white transition-colors cursor-default min-w-[110px]">
                        <div className="flex items-center gap-1.5">
                          <Icon className="w-3 h-3 shrink-0" strokeWidth={2.5} />
                          <span className="font-mono text-[9px] font-bold leading-none">{n.label}</span>
                        </div>
                        <span className="font-mono text-[8px] opacity-60 block mt-0.5">{n.sub}</span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
              <div className="border-t-2 border-black px-3 py-2 flex items-center justify-between bg-white">
                <span className="font-mono text-[10px]">DATA_FLOW: left → right</span>
                <span className="font-mono text-[10px] font-bold">ACTUAL PIPELINE</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t-4 border-black bg-black text-white overflow-hidden">
        <div className="flex whitespace-nowrap animate-ticker py-2">
          {[...TICKER, ...TICKER].map((t, i) => (
            <span key={i} className="font-mono text-xs font-medium px-6 flex items-center gap-3">
              <span className="text-white/40">◆</span> {t}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
