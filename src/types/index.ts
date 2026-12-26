// src/types/index.ts

export interface Modifiers {
  shift: boolean;
  ctrl: boolean;
  alt: boolean;
}

export interface KeystrokeDataPoint {
  expectedKey: string;
  pressedKey: string;
  code: string;
  timestamp: number;             // High-resolution timestamp via performance.now()
  latencyFromPrevious: number;    // Inter-key flight time in ms
  modifiers: Modifiers;
  isCorrect: boolean;
}

export interface TypingSessionReport {
  sessionId: string;
  mode: 'practice' | 'game';
  targetCategory?: string;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  totalTimeSeconds: number;
  weakKeyTriples: Array<{ sequence: string; avgLatency: number; errorRate: number }>;
  recommendedContent: 'prose' | 'syntax' | 'reports'| 'random' | null;
  telemetryStream: KeystrokeDataPoint[];
}