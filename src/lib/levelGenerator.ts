// src/lib/levelGenerator.ts

import { KeyCombinationMetric } from '@/lib/telemetry';

export interface LevelConfig {
  title: string;
  text: string;
  minWpm: number;
  minAccuracy: number;
}

export const generateCustomLevel = (
  weakPairs: KeyCombinationMetric[],
  levelNumber: number
): LevelConfig => {
  if (!weakPairs || weakPairs.length === 0) {
    return {
      title: `Level ${levelNumber}.5 - Speed Polish`,
      text: "practice makes perfect consistency builds speed and precision",
      minWpm: 25,
      minAccuracy: 92,
    };
  }

  // Extract problematic target transitions
  const targets = weakPairs.map((p) => p.sequence);
  const words: string[] = [];

  // Generate targeted words embedding the user's weak sequences
  for (let i = 0; i < 12; i++) {
    const targetSeq = targets[i % targets.length];
    
    if (i % 3 === 0) {
      words.push(`pre${targetSeq}test`);
    } else if (i % 3 === 1) {
      words.push(`data_${targetSeq}_val`);
    } else {
      words.push(`${targetSeq}${targetSeq}`);
    }
  }

  return {
    title: `Level ${levelNumber}.5 - Adaptive Remediation`,
    text: words.join(' '),
    minWpm: 25,
    minAccuracy: 90,
  };
};