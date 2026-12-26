// src/lib/telemetry.ts

import { KeystrokeDataPoint, TypingSessionReport } from '@/types';

export interface KeyCombinationMetric {
  sequence: string;
  avgLatency: number;
  errorRate: number;
  totalAttempts: number;
}

/**
 * Analyzes raw keystroke streams to extract flight times and identifies weak key pairs.
 */
export const calculateWeakKeyTriples = (
  telemetryStream: KeystrokeDataPoint[]
): KeyCombinationMetric[] => {
  if (telemetryStream.length < 2) return [];

  const sequenceStats: Record<string, { totalLatency: number; errors: number; count: number }> = {};

  // Analyze bigrams (pairs of consecutive keys, e.g. "th", "=>", "()")
  for (let i = 1; i < telemetryStream.length; i++) {
    const prevKey = telemetryStream[i - 1].expectedKey;
    const currentKey = telemetryStream[i].expectedKey;

    // Skip newlines or tabs in string key representations
    const cleanPrev = prevKey === '\n' ? '↵' : prevKey === '\t' ? '⇥' : prevKey;
    const cleanCurrent = currentKey === '\n' ? '↵' : currentKey === '\t' ? '⇥' : currentKey;

    const pair = `${cleanPrev}${cleanCurrent}`;
    const latency = telemetryStream[i].latencyFromPrevious;
    const hasError = !telemetryStream[i].isCorrect;

    if (!sequenceStats[pair]) {
      sequenceStats[pair] = { totalLatency: 0, errors: 0, count: 0 };
    }

    sequenceStats[pair].totalLatency += latency;
    sequenceStats[pair].count += 1;
    if (hasError) sequenceStats[pair].errors += 1;
  }

  // Transform raw stats into formatted metrics sorted by performance weakness
  const metrics: KeyCombinationMetric[] = Object.entries(sequenceStats).map(([sequence, data]) => ({
    sequence,
    avgLatency: Math.round(data.totalLatency / data.count),
    errorRate: Number((data.errors / data.count).toFixed(2)),
    totalAttempts: data.count,
  }));

  // Weakest sequences are defined by high error rates first, then high latency (>250ms)
  return metrics
    .filter((m) => m.totalAttempts >= 1)
    .sort((a, b) => b.errorRate - a.errorRate || b.avgLatency - a.avgLatency)
    .slice(0, 5); // Return top 5 weakest pairs
};

/**
 * Generates an end-of-session diagnostic report.
 */
export const generateSessionReport = (
  telemetryStream: KeystrokeDataPoint[],
  mode: 'practice' | 'game',
  targetCategory?: string
): TypingSessionReport => {
  if (telemetryStream.length === 0) {
    return {
      sessionId: crypto.randomUUID(),
      mode,
      targetCategory,
      wpm: 0,
      rawWpm: 0,
      accuracy: 0,
      totalTimeSeconds: 0,
      weakKeyTriples: [],
      recommendedContent: 'syntax',
      telemetryStream: [],
    };
  }

  const startTime = telemetryStream[0].timestamp;
  const endTime = telemetryStream[telemetryStream.length - 1].timestamp;
  const totalTimeSeconds = Math.max(1, (endTime - startTime) / 1000);
  const timeInMinutes = totalTimeSeconds / 60;

  const correctChars = telemetryStream.filter((t) => t.isCorrect).length;
  const totalChars = telemetryStream.length;

  // Standard WPM calculations: (Characters / 5) / Minutes
  const wpm = Math.max(0, Math.round(correctChars / 5 / timeInMinutes));
  const rawWpm = Math.max(0, Math.round(totalChars / 5 / timeInMinutes));
  const accuracy = Math.round((correctChars / totalChars) * 100);

  const weakPairs = calculateWeakKeyTriples(telemetryStream);

  // Content recommendation engine based on weak points
  let recommendedContent: 'prose' | 'syntax' | 'reports' = 'syntax';
  const hasShiftErrors = telemetryStream.some((t) => !t.isCorrect && t.modifiers.shift);
  const hasSymbolErrors = weakPairs.some((p) => /[{}[\]()=><;]/.test(p.sequence));

  if (hasSymbolErrors) {
    recommendedContent = 'syntax';
  } else if (hasShiftErrors) {
    recommendedContent = 'prose';
  } else {
    recommendedContent = 'reports';
  }

  return {
    sessionId: crypto.randomUUID(),
    mode,
    targetCategory,
    wpm,
    rawWpm,
    accuracy,
    totalTimeSeconds: Number(totalTimeSeconds.toFixed(1)),
    weakKeyTriples: weakPairs,
    recommendedContent,
    telemetryStream,
  };
};