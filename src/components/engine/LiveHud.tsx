// src/components/engine/LiveHud.tsx

'use client';

import React, { useEffect, useState } from 'react';
import { KeystrokeDataPoint } from '@/types';

interface LiveHudProps {
  telemetryStream: KeystrokeDataPoint[];
  cursorIndex: number;
}

export const LiveHud: React.FC<LiveHudProps> = ({ telemetryStream, cursorIndex }) => {
  const [wpm, setWpm] = useState<number>(0);
  const [accuracy, setAccuracy] = useState<number>(100);

  useEffect(() => {
    if (telemetryStream.length === 0) {
      setWpm(0);
      setAccuracy(100);
      return;
    }

    // 1. Calculate Accuracy
    const correctHits = telemetryStream.filter((t) => t.isCorrect).length;
    const acc = Math.round((correctHits / telemetryStream.length) * 100);
    setAccuracy(acc);

    // 2. Calculate Real-Time Net WPM
    // Standard WPM formula: (Correct Characters / 5) / Time in Minutes
    const startTime = telemetryStream[0].timestamp;
    const currentTime = telemetryStream[telemetryStream.length - 1].timestamp;
    const timeInMinutes = (currentTime - startTime) / 1000 / 60;

    if (timeInMinutes > 0) {
      const netWpm = Math.max(0, Math.round(correctHits / 5 / timeInMinutes));
      setWpm(netWpm);
    }
  }, [telemetryStream, cursorIndex]);

  return (
    <div className="flex items-center justify-between max-w-4xl mx-auto mb-4 px-6 py-3 bg-zinc-900/80 border border-zinc-800 rounded-lg text-zinc-300 font-mono">
      <div className="flex items-baseline space-x-2">
        <span className="text-3xl font-bold text-cyan-400">{wpm}</span>
        <span className="text-xs uppercase tracking-wider text-zinc-500">WPM</span>
      </div>

      <div className="flex items-baseline space-x-2">
        <span className={`text-3xl font-bold ${accuracy < 90 ? 'text-rose-400' : 'text-emerald-400'}`}>
          {accuracy}%
        </span>
        <span className="text-xs uppercase tracking-wider text-zinc-500">ACCURACY</span>
      </div>
    </div>
  );
};