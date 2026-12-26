// src/hooks/useTypingEngine.ts

import { useEffect, useRef, useState, useCallback } from 'react';
import { KeystrokeDataPoint } from '@/types';

interface UseTypingEngineProps {
  targetText: string;
  onComplete?: (telemetry: KeystrokeDataPoint[]) => void;
}

export const useTypingEngine = ({ targetText, onComplete }: UseTypingEngineProps) => {
  const [cursorIndex, setCursorIndex] = useState<number>(0);
  const [inputHistory, setInputHistory] = useState<string[]>([]);

  const cursorIndexRef = useRef<number>(0);
  const inputHistoryRef = useRef<string[]>([]);
  const telemetryStream = useRef<KeystrokeDataPoint[]>([]);
  const lastKeyTime = useRef<number | null>(null);

  const resetEngine = useCallback(() => {
    cursorIndexRef.current = 0;
    inputHistoryRef.current = [];
    telemetryStream.current = [];
    lastKeyTime.current = null;
    setCursorIndex(0);
    setInputHistory([]);
  }, []);

  // Automatically reset state whenever a new snippet or stage loads
  useEffect(() => {
    resetEngine();
  }, [targetText, resetEngine]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      const { key, code, shiftKey, ctrlKey, altKey } = event;

      // Ignore standalone modifier presses & function keys (F1-F12)
      if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(key)) return;
      if (code.startsWith('F') && code.length <= 3) return;

      // Prevent browser default scrolling/focus shifts on Space, Tab, Enter, Alt, and shortcuts
      if (
        key === ' ' ||
        key === 'Tab' ||
        key === 'Enter' ||
        key === 'Alt' ||
        (ctrlKey && ['s', 'p', 'f', 'g'].includes(key.toLowerCase()))
      ) {
        event.preventDefault();
      }

      const prevIndex = cursorIndexRef.current;

      // Handle Backspace (including Ctrl+Backspace word deletion)
      if (key === 'Backspace') {
        event.preventDefault();
        if (prevIndex <= 0) return;

        let nextIndex = prevIndex - 1;
        if (ctrlKey) {
          nextIndex = findPreviousWordBoundary(targetText, prevIndex);
        }

        const updatedHistory = inputHistoryRef.current.slice(0, nextIndex);
        cursorIndexRef.current = nextIndex;
        inputHistoryRef.current = updatedHistory;

        setCursorIndex(nextIndex);
        setInputHistory(updatedHistory);
        return;
      }

      // Stop input if text length reached
      if (prevIndex >= targetText.length) return;

      const now = performance.now();
      const latency = lastKeyTime.current ? now - lastKeyTime.current : 0;
      lastKeyTime.current = now;

      const expectedKey = targetText[prevIndex];
      let processedPressedKey = key;

      if (key === 'Enter') {
        processedPressedKey = '\n';
      } else if (key === 'Tab') {
        // Treat Tab as a 2-space indent unit matching TypingCanvas normalization
        const charsToInsert: string[] = [];
        let scanIdx = prevIndex;

        for (let i = 0; i < 2 && scanIdx < targetText.length; i++) {
          if (targetText[scanIdx] === ' ') {
            charsToInsert.push(' ');
            scanIdx++;
          } else if (i === 0) {
            charsToInsert.push(' ');
            scanIdx++;
            break;
          } else {
            break;
          }
        }

        const updatedHistory = [...inputHistoryRef.current, ...charsToInsert];
        const nextIndex = prevIndex + charsToInsert.length;

        charsToInsert.forEach((ch, offset) => {
          const exp = targetText[prevIndex + offset];
          telemetryStream.current.push({
            expectedKey: exp,
            pressedKey: ch,
            code,
            timestamp: now,
            latencyFromPrevious: offset === 0 ? Math.round(latency) : 0,
            modifiers: { shift: shiftKey, ctrl: ctrlKey, alt: altKey },
            isCorrect: ch === exp,
          });
        });

        cursorIndexRef.current = nextIndex;
        inputHistoryRef.current = updatedHistory;
        setCursorIndex(nextIndex);
        setInputHistory(updatedHistory);

        if (nextIndex === targetText.length && onComplete) {
          onComplete(telemetryStream.current);
        }
        return;
      }

      const isCorrect = processedPressedKey === expectedKey;

      // Log single high-precision keystroke outside React state updaters (prevents StrictMode duplicates)
      telemetryStream.current.push({
        expectedKey,
        pressedKey: processedPressedKey,
        code,
        timestamp: now,
        latencyFromPrevious: Math.round(latency),
        modifiers: { shift: shiftKey, ctrl: ctrlKey, alt: altKey },
        isCorrect,
      });

      const updatedHistory = [...inputHistoryRef.current, processedPressedKey];
      let nextIndex = prevIndex + 1;

      // IDE-style Auto-Indent: when pressing Enter on a newline, automatically fill leading spaces of the next line
      if (processedPressedKey === '\n' && isCorrect) {
        while (nextIndex < targetText.length && targetText[nextIndex] === ' ') {
          updatedHistory.push(' ');
          nextIndex++;
        }
      }

      cursorIndexRef.current = nextIndex;
      inputHistoryRef.current = updatedHistory;

      setCursorIndex(nextIndex);
      setInputHistory(updatedHistory);

      if (nextIndex === targetText.length && onComplete) {
        onComplete(telemetryStream.current);
      }
    },
    [targetText, onComplete]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return {
    cursorIndex,
    inputHistory,
    telemetryStream: telemetryStream.current,
    resetEngine,
  };
};

// Helper: Word-boundary backspacing for Ctrl + Backspace
const findPreviousWordBoundary = (text: string, currentIndex: number): number => {
  if (currentIndex <= 0) return 0;
  let idx = currentIndex - 1;
  while (idx > 0 && (text[idx] === ' ' || text[idx] === '\n')) idx--;
  while (idx > 0 && text[idx - 1] !== ' ' && text[idx - 1] !== '\n') idx--;
  return idx;
};