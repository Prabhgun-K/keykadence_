// src/components/reports/SummaryCard.tsx

'use client';

import React from 'react';
import { TypingSessionReport } from '@/types';

interface SummaryCardProps {
  report: TypingSessionReport;
  onRestart: () => void;
}

export const SummaryCard: React.FC<SummaryCardProps> = ({ report, onRestart }) => {
  return (
    <div className="w-full max-w-4xl mx-auto my-8 p-8 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl font-mono">
      <div className="flex justify-between items-center mb-6 pb-4 border-b border-zinc-800">
        <div>
          <h2 className="text-2xl font-bold text-zinc-100">Session Diagnostic Report</h2>
          <p className="text-xs text-zinc-400 mt-1">
            Telemetry ID: <span className="text-cyan-400">{report.sessionId.slice(0, 8)}</span>
          </p>
        </div>
        <button
          onClick={onRestart}
          className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold rounded-lg text-sm transition-colors"
        >
          Start New Test
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800/80">
          <div className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Net WPM</div>
          <div className="text-3xl font-extrabold text-cyan-400">{report.wpm}</div>
        </div>
        <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800/80">
          <div className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Raw WPM</div>
          <div className="text-3xl font-extrabold text-zinc-300">{report.rawWpm}</div>
        </div>
        <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800/80">
          <div className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Accuracy</div>
          <div className={`text-3xl font-extrabold ${report.accuracy < 90 ? 'text-rose-400' : 'text-emerald-400'}`}>
            {report.accuracy}%
          </div>
        </div>
        <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800/80">
          <div className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Time</div>
          <div className="text-3xl font-extrabold text-amber-400">{report.totalTimeSeconds}s</div>
        </div>
      </div>

      {/* Weak Keys & Recommendation Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Weak Key Combinations */}
        <div className="bg-zinc-950 p-5 rounded-xl border border-zinc-800/80">
          <h3 className="text-sm font-bold text-zinc-300 mb-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-rose-500"></span>
            Weakest Transitions
          </h3>
          {report.weakKeyTriples.length > 0 ? (
            <div className="space-y-2">
              {report.weakKeyTriples.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center text-xs bg-zinc-900 p-2 rounded border border-zinc-800">
                  <span className="font-bold text-rose-400 bg-rose-950/40 px-2 py-0.5 rounded">
                    "{item.sequence}"
                  </span>
                  <span className="text-zinc-400">Latency: {item.avgLatency}ms</span>
                  <span className="text-zinc-400">Error: {Math.round(item.errorRate * 100)}%</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-zinc-500">No weak key combinations detected in this session!</p>
          )}
        </div>

        {/* Content Recommender */}
        <div className="bg-zinc-950 p-5 rounded-xl border border-zinc-800/80 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-zinc-300 mb-2 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
              Automated Recommendation
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Based on your inter-key latency and modifier patterns, practicing{' '}
              <strong className="text-cyan-400 uppercase">{report.recommendedContent}</strong> will help clean up your input bottlenecks.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-zinc-900 text-[11px] text-zinc-500">
            System Recommendation Pipeline v1.0
          </div>
        </div>
      </div>
    </div>
  );
};