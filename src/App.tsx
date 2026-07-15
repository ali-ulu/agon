import { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import ThreatMatrix from './components/ThreatMatrix';
import VerdictWorkbench from './components/VerdictWorkbench';
import ApprovalQueue from './components/ApprovalQueue';
import PolicyConfigView from './components/PolicyConfig';
import AdrCards from './components/AdrCards';
import Blueprint from './components/Blueprint';
import AiTasks from './components/AiTasks';
import MonitoringDashboard from './components/MonitoringDashboard';
import Footer from './components/Footer';
import { fetchJSON } from './lib/api';
import type { ApprovalQueueItem } from './lib/api';

export default function App() {
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    function loadPending() {
      fetchJSON<ApprovalQueueItem[]>('/approval-queue?status=PENDING')
        .then((data) => setPendingCount(data.length))
        .catch(() => setPendingCount(0));
    }

    loadPending();
    const interval = window.setInterval(loadPending, 30_000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-white text-black font-grotesk">
      <Navbar pendingCount={pendingCount} />
      <main>
        <Hero />
        <VerdictWorkbench />
        <section id="approval-queue" className="border-b-4 border-black bg-black text-white">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-12 md:py-16">
            <div className="font-mono text-xs font-bold mb-6 inline-block border-2 border-white px-2 py-0.5">§ 02B / APPROVAL</div>
            <ApprovalQueue />
          </div>
        </section>
        <section id="policy-config" className="border-b-4 border-black bg-black text-white">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-12 md:py-16">
            <div className="font-mono text-xs font-bold mb-6 inline-block border-2 border-white px-2 py-0.5">§ 02C / POLICY</div>
            <PolicyConfigView />
          </div>
        </section>
        <ThreatMatrix />
        <AdrCards />
        <Blueprint />
        <AiTasks />
        <MonitoringDashboard />
      </main>
      <Footer />
    </div>
  );
}
