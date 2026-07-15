import { Shield } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-white border-t-4 border-black">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 md:col-span-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 bg-black flex items-center justify-center border-2 border-black">
                <Shield className="w-4 h-4 text-white" strokeWidth={2.5} />
              </div>
              <span className="font-mono font-bold text-lg tracking-tighter">AGON</span>
            </div>
            <p className="font-grotesk text-sm text-black/60 max-w-sm leading-snug">
              Modular Intelligent Responsive Adaptive Guardian Environment. Autonomous threat detection and response at planetary scale.
            </p>
          </div>
          <div className="col-span-6 md:col-span-3">
            <div className="font-mono text-[10px] font-bold mb-3 border-b-2 border-black pb-1">SYSTEM</div>
            <ul className="space-y-1.5 font-mono text-xs text-black/70">
              <li><a href="#threats" className="hover:underline">Threat Matrix</a></li>
              <li><a href="#adrs" className="hover:underline">Architecture</a></li>
              <li><a href="#blueprint" className="hover:underline">Blueprint</a></li>
              <li><a href="#monitor" className="hover:underline">Live Monitor</a></li>
            </ul>
          </div>
          <div className="col-span-6 md:col-span-4">
            <div className="font-mono text-[10px] font-bold mb-3 border-b-2 border-black pb-1">STATUS</div>
            <div className="font-mono text-xs space-y-1.5 text-black/70">
              <div className="flex justify-between"><span>API</span><span className="font-bold text-black">● OPERATIONAL</span></div>
              <div className="flex justify-between"><span>INGEST</span><span className="font-bold text-black">● STREAMING</span></div>
              <div className="flex justify-between"><span>DETECTION</span><span className="font-bold text-black">● ARMED</span></div>
              <div className="flex justify-between"><span>BUILD</span><span className="tabular-nums">v4.2.0 · {new Date().getFullYear()}</span></div>
            </div>
          </div>
        </div>
        <div className="mt-8 pt-4 border-t-2 border-black/10 flex flex-col sm:flex-row items-center justify-between gap-3 font-mono text-[10px] text-black/40">
          <span>AGON © {new Date().getFullYear()} · CLASSIFICATION: INTERNAL</span>
          <span>NO THREAT ACTORS WERE HARMED IN THE MAKING OF THIS DASHBOARD</span>
        </div>
      </div>
    </footer>
  );
}
