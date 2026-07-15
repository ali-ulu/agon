import { useState, useEffect } from 'react';
import { Shield, Info } from 'lucide-react';
import { fetchJSON, toErrorMessage } from '../lib/api';
import type { PolicyConfig } from '../lib/api';

export default function PolicyConfigView() {
  const [config, setConfig] = useState<PolicyConfig | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchJSON<PolicyConfig>('/policy-config')
      .then(setConfig)
      .catch((err: unknown) => setError(toErrorMessage(err)));
  }, []);

  if (error) return <div className="text-red-400 text-sm p-4">{error}</div>;
  if (!config) return <div className="text-gray-500 text-sm p-4">Loading…</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Shield size={18} className="text-blue-400" />
        <h2 className="text-lg font-semibold text-gray-100">POLICY CONFIG</h2>
        <span className="text-xs text-gray-500 ml-2 font-mono">{config.version}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Verdict Thresholds</h3>
          <div className="flex items-center justify-between text-sm">
            <span className="text-red-400 font-semibold">BLOCK</span>
            <span className="font-mono text-gray-200">score ≥ {config.block_threshold}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-yellow-400 font-semibold">REVIEW</span>
            <span className="font-mono text-gray-200">score ≥ {config.review_threshold}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-green-400 font-semibold">ALLOW</span>
            <span className="font-mono text-gray-200">score &lt; {config.review_threshold}</span>
          </div>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Forced Verdicts</h3>
          <div>
            <p className="text-xs text-gray-500 mb-1">Always BLOCK</p>
            <div className="flex flex-wrap gap-1">
              {config.block_types.map((eventType) => (
                <span key={eventType} className="px-2 py-0.5 bg-red-900/40 border border-red-800 text-red-300 text-xs rounded font-mono">{eventType}</span>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Always REVIEW</p>
            <div className="flex flex-wrap gap-1">
              {config.review_types.map((eventType) => (
                <span key={eventType} className="px-2 py-0.5 bg-yellow-900/40 border border-yellow-800 text-yellow-300 text-xs rounded font-mono">{eventType}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Severity Base Scores</h3>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-gray-800">
              {Object.entries(config.severity_scores).map(([key, value]) => (
                <tr key={key}>
                  <td className="py-1.5 text-gray-300 font-mono">{key}</td>
                  <td className="py-1.5 text-right text-blue-300 font-mono">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Event Type Score Modifiers</h3>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-gray-800">
              {Object.entries(config.type_scores).map(([key, value]) => (
                <tr key={key}>
                  <td className="py-1.5 text-gray-300 font-mono text-xs">{key}</td>
                  <td className={`py-1.5 text-right font-mono ${value >= 0 ? 'text-red-300' : 'text-green-300'}`}>
                    {value >= 0 ? `+${value}` : value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-start gap-2 text-xs text-gray-500 border border-gray-800 rounded-lg px-4 py-3 bg-gray-900/40">
        <Info size={12} className="mt-0.5 shrink-0" />
        v1 — config is read-only. Edit <code className="font-mono text-gray-400">api/_shared/policy-engine.js</code> to modify thresholds or event type mappings.
      </div>
    </div>
  );
}
