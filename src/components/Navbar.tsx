import { useState, useEffect } from 'react';
import { Shield, Menu, X } from 'lucide-react';

type NavbarProps = {
  pendingCount?: number;
};

const SECTIONS = [
  { id: 'hero', label: 'OVERVIEW' },
  { id: 'verdict', label: 'VERDICT' },
  { id: 'approval-queue', label: 'APPROVAL QUEUE', badge: true },
  { id: 'policy-config', label: 'POLICY CONFIG' },
  { id: 'threats', label: 'THREATS' },
  { id: 'adrs', label: 'ARCHITECTURE' },
  { id: 'blueprint', label: 'BLUEPRINT' },
  { id: 'tasks', label: 'AI TASKS' },
  { id: 'monitor', label: 'MONITOR' },
];

export default function Navbar({ pendingCount = 0 }: NavbarProps) {
  const [time, setTime] = useState(new Date());
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const t = window.setInterval(() => setTime(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const utc = `${time.toISOString().replace('T', ' ').slice(0, 19)} UTC`;

  return (
    <header className="sticky top-0 z-50 bg-white border-b-4 border-black">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 flex items-center h-14 gap-4">
        <a href="#hero" className="flex items-center gap-2 shrink-0 group">
          <div className="w-8 h-8 bg-black flex items-center justify-center border-2 border-black">
            <Shield className="w-4 h-4 text-white" strokeWidth={2.5} />
          </div>
          <span className="font-mono font-bold text-lg tracking-tighter">AGON</span>
          <span className="hidden sm:inline font-mono text-[10px] border border-black px-1.5 py-0.5 leading-none">MVP</span>
        </a>

        <nav className="hidden lg:flex items-center gap-1 ml-4">
          {SECTIONS.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="font-mono text-xs font-medium px-2.5 py-1.5 border-2 border-transparent hover:border-black hover:bg-black hover:text-white transition-colors flex items-center gap-1.5"
            >
              {section.label}
              {section.badge && pendingCount > 0 && (
                <span className="bg-black text-white text-[9px] leading-none px-1.5 py-0.5 rounded-full">{pendingCount}</span>
              )}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <div className="hidden md:flex items-center gap-2 font-mono text-[11px]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full bg-black opacity-40 animate-pulse-dot" />
              <span className="relative inline-flex h-2 w-2 bg-black" />
            </span>
            <span className="font-semibold">SYSTEM ONLINE</span>
          </div>
          <div className="hidden sm:block font-mono text-[11px] border-2 border-black px-2 py-1 tabular-nums">
            {utc}
          </div>
          <button
            className="lg:hidden w-9 h-9 border-2 border-black flex items-center justify-center"
            onClick={() => setOpen(!open)}
            aria-label="menu"
          >
            {open ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden border-t-2 border-black bg-white">
          {SECTIONS.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              onClick={() => setOpen(false)}
              className="flex items-center justify-between font-mono text-sm font-medium px-6 py-3 border-b-2 border-black/10 hover:bg-black hover:text-white"
            >
              <span>{section.label}</span>
              {section.badge && pendingCount > 0 && (
                <span className="bg-black text-white text-[10px] leading-none px-1.5 py-0.5 rounded-full">{pendingCount}</span>
              )}
            </a>
          ))}
        </div>
      )}
    </header>
  );
}
