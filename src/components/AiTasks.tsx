import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { fetchJSON, type AiTask } from '../lib/api';

const STATUS_CLS: Record<string, string> = {
  DONE: 'bg-black text-white',
  IN_PROGRESS: 'bg-white border-2 border-black',
  REVIEW: 'stripe-warning text-black',
  BLOCKED: 'bg-white text-black/40 border-2 border-black/20',
  TODO: 'bg-white text-black/60 border-2 border-black/30',
};

export default function AiTasks() {
  const [tasks, setTasks] = useState<AiTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCat, setActiveCat] = useState<string>('ALL');

  useEffect(() => {
    fetchJSON<AiTask[]>('/ai-tasks')
      .then(setTasks)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const cats = ['ALL', ...Array.from(new Set(tasks.map((t) => t.category)))];
  const filtered = activeCat === 'ALL' ? tasks : tasks.filter((t) => t.category === activeCat);

  return (
    <section id="tasks" className="border-b-4 border-black bg-grid">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-12 md:py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="font-mono text-xs font-bold mb-2 inline-block border-2 border-black px-2 py-0.5">§ 05 / AI TASKS</div>
            <h2 className="font-grotesk font-bold text-4xl sm:text-5xl lg:text-6xl tracking-tighter leading-none">
              AUTOMATION BACKLOG
            </h2>
            <p className="mt-3 font-grotesk text-sm sm:text-base max-w-xl text-black/70">
              Internal engineering backlog for the policy engine and governance loop. Tracked by category, owner, and completion.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {cats.map((c) => (
              <button
                key={c}
                onClick={() => setActiveCat(c)}
                className={`font-mono text-[10px] font-bold px-2.5 py-1.5 border-2 border-black transition-colors ${activeCat === c ? 'bg-black text-white' : 'bg-white hover:bg-black/5'}`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {error && <div className="border-2 border-black px-4 py-3 font-mono text-sm text-red-600 mb-4">ERR: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading && Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="border-2 border-black bg-white p-4 h-40">
              <div className="h-4 w-1/2 bg-black/10 animate-pulse mb-3" />
              <div className="h-3 w-full bg-black/10 animate-pulse mb-2" />
              <div className="h-3 w-2/3 bg-black/10 animate-pulse" />
            </div>
          ))}
          {!loading && filtered.map((t, i) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: (i % 3) * 0.05 }}
              className="border-2 border-black bg-white p-4 flex flex-col hover:shadow-brutal-sm hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all"
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className="font-mono text-[9px] font-bold border border-black px-1.5 py-0.5 shrink-0">{t.category}</span>
                <span className={`font-mono text-[9px] font-bold px-1.5 py-0.5 ${STATUS_CLS[t.status]}`}>{t.status.replace('_', ' ')}</span>
              </div>
              <h3 className="font-grotesk font-bold text-base leading-tight mb-1">{t.title}</h3>
              <p className="font-mono text-[11px] text-black/60 leading-snug flex-1">{t.description}</p>
              <div className="mt-3">
                <div className="flex items-center justify-between font-mono text-[9px] mb-1">
                  <span className="text-black/50">@{t.assignee}</span>
                  <span className="font-bold tabular-nums">{t.progress}%</span>
                </div>
                <div className="h-2 border border-black bg-white">
                  <div className="h-full bg-black" style={{ width: `${t.progress}%` }} />
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
