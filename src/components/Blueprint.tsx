import { motion } from 'framer-motion';
import { Radar, Zap, Cpu, Database, Lock, GitBranch, Server, Cloud } from 'lucide-react';

const LAYERS = [
  {
    name: 'INGEST',
    icon: Radar,
    nodes: ['REST API', 'Webhook', 'Batch ingest'],
    note: 'POST /api/security-events, /api/ingest, /api/webhook',
  },
  {
    name: 'NORMALIZE',
    icon: Zap,
    nodes: ['Severity mapping', 'Event type parsing', 'Field validation'],
    note: 'deterministic input normalization',
  },
  {
    name: 'POLICY',
    icon: Cpu,
    nodes: ['Severity scoring', 'Event type scoring', 'Threshold rules'],
    note: 'rule-based scoring, no ML model in the loop',
  },
  {
    name: 'VERDICT',
    icon: Database,
    nodes: ['Risk score', 'BLOCK / REVIEW / ALLOW', 'Reasons + controls'],
    note: 'explainable, reproducible per policy version',
  },
  {
    name: 'AUDIT',
    icon: Lock,
    nodes: ['Hash-chained receipt', 'Approval queue', 'JSON/CSV export'],
    note: 'human approval required for REVIEW verdicts',
  },
];

const DATA_POINTS = [
  { icon: Server, label: 'BACKEND', value: 'VERCEL FN' },
  { icon: Cloud, label: 'STORAGE', value: 'SUPABASE' },
  { icon: GitBranch, label: 'STATUS', value: 'MVP' },
  { icon: Cpu, label: 'POLICY', value: 'v1 (rule-based)' },
];

export default function Blueprint() {
  return (
    <section id="blueprint" className="border-b-4 border-black">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-12 md:py-16">
        <div className="mb-8">
          <div className="font-mono text-xs font-bold mb-2 inline-block border-2 border-black px-2 py-0.5">§ 04 / BLUEPRINT</div>
          <h2 className="font-grotesk font-bold text-4xl sm:text-5xl lg:text-6xl tracking-tighter leading-none">
            DATA-FLOW ARCHITECTURE
          </h2>
          <p className="mt-3 font-grotesk text-sm sm:text-base max-w-xl text-black/70">
            Five-stage pipeline as implemented today: events flow left to right through ingest, normalization, deterministic policy, verdict generation, and audit — each stage maps to real code in this repository, not a target architecture.
          </p>
        </div>

        <div className="border-4 border-black bg-white shadow-brutal overflow-hidden">
          <div className="border-b-4 border-black bg-black text-white px-3 py-2 flex items-center justify-between">
            <span className="font-mono text-[11px] font-bold">pipeline.blueprint</span>
            <span className="font-mono text-[10px] opacity-70">5 STAGES · UNIDIRECTIONAL</span>
          </div>

          <div className="bg-grid-dense p-4 sm:p-6 overflow-x-auto">
            <div className="flex items-stretch gap-2 min-w-[900px]">
              {LAYERS.map((layer, i) => {
                const Icon = layer.icon;
                return (
                  <div key={layer.name} className="flex items-stretch gap-2 flex-1">
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.1 }}
                      className="flex-1 border-2 border-black bg-white"
                    >
                      <div className="border-b-2 border-black px-2 py-1.5 flex items-center gap-1.5">
                        <Icon className="w-3 h-3" strokeWidth={2.5} />
                        <span className="font-mono text-[10px] font-bold">{layer.name}</span>
                      </div>
                      <div className="p-2 space-y-1">
                        {layer.nodes.map((n) => (
                          <div key={n} className="font-mono text-[10px] border border-black/30 px-1.5 py-1 hover:bg-black hover:text-white transition-colors cursor-default">
                            {n}
                          </div>
                        ))}
                      </div>
                      <div className="border-t border-black/20 px-2 py-1.5">
                        <span className="font-mono text-[8px] text-black/50 leading-tight block">{layer.note}</span>
                      </div>
                    </motion.div>
                    {i < LAYERS.length - 1 && (
                      <div className="flex items-center">
                        <motion.div
                          initial={{ opacity: 0 }}
                          whileInView={{ opacity: 1 }}
                          viewport={{ once: true }}
                          transition={{ delay: i * 0.1 + 0.15 }}
                          className="font-mono text-xl font-bold"
                        >▶</motion.div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t-4 border-black grid grid-cols-2 sm:grid-cols-4">
            {DATA_POINTS.map((d, i) => {
              const Icon = d.icon;
              return (
                <div key={d.label} className={`px-4 py-3 flex items-center gap-2 ${i !== DATA_POINTS.length - 1 ? 'border-r-2 border-black/10' : ''} ${i < 2 ? 'border-b-2 sm:border-b-0 border-black/10' : ''}`}>
                  <Icon className="w-4 h-4 shrink-0" strokeWidth={2} />
                  <div>
                    <div className="font-mono text-[9px] text-black/50 leading-none">{d.label}</div>
                    <div className="font-mono text-xs font-bold leading-tight mt-0.5">{d.value}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
