'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useTypingEngine } from '@/hooks/useTypingEngine';
import { useTheme } from '@/context/ThemeContext';
import { KeystrokeDataPoint } from '@/types';
import { soundEngine } from '@/lib/audioEngine';
import { AudioToggle, getIsAudioMuted } from '@/components/ui/AudioToggle';

interface TypingCanvasProps {
  textToType?: string;
  onFinish: (telemetry: KeystrokeDataPoint[], totalErrors?: number) => void;
  onExit?: () => void;
  maxErrors?: number;
  onFail?: (telemetry: KeystrokeDataPoint[], totalErrors?: number) => void;
  targetWpm?: number;
}

function playDistinctErrorTone() {
  try {
    const anyEngine = soundEngine as any;
    if (typeof anyEngine.playErrorSound === 'function') {
      anyEngine.playErrorSound();
      return;
    }
    if (typeof anyEngine.playError === 'function') {
      anyEngine.playError();
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(95, ctx.currentTime + 0.09);
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.095);
  } catch {
    // Ignore audio context restrictions
  }
}

export const TypingCanvas = ({
  textToType = '',
  onFinish,
  onExit,
  maxErrors,
  onFail,
  targetWpm,
}: TypingCanvasProps) => {
  const safeText = useMemo(
    () => (textToType || '').replace(/\t/g, '  '),
    [textToType]
  );

  const { activeTheme } = useTheme();
  const isLight = activeTheme.id === 'light';
  const [mistakeCount, setMistakeCount] = useState<number>(0);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [now, setNow] = useState<number>(() => Date.now());

  const activeCursorRef = useRef<HTMLSpanElement | null>(null);
  const hasFailedRef = useRef<boolean>(false);
  const cursorIndexRef = useRef<number>(0);
  const mistakeCountRef = useRef<number>(0);
  const startTimeRef = useRef<number | null>(null);

  const handleEngineComplete = useCallback(
    (telemetry: KeystrokeDataPoint[]) => {
      onFinish(telemetry, mistakeCountRef.current);
    },
    [onFinish]
  );

  const { cursorIndex, inputHistory, telemetryStream } = useTypingEngine({
    targetText: safeText,
    onComplete: handleEngineComplete,
  });

  useEffect(() => {
    cursorIndexRef.current = cursorIndex;
  }, [cursorIndex]);

  // Keep live WPM ticking every 500ms while a session is in progress
  useEffect(() => {
    if (startTime === null || cursorIndex >= safeText.length) return;
    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 500);
    return () => window.clearInterval(interval);
  }, [startTime, cursorIndex, safeText.length]);

  const progressPercent = useMemo(() => {
    if (safeText.length === 0) return 0;
    return Math.min(100, (cursorIndex / safeText.length) * 100);
  }, [cursorIndex, safeText.length]);

  const liveWpm = useMemo(() => {
    if (startTime === null || cursorIndex === 0) return 0;
    const elapsedSeconds = (now - startTime) / 1000;
    if (elapsedSeconds < 1) return 0;
    const elapsedMinutes = elapsedSeconds / 60;
    return Math.round(cursorIndex / 5 / elapsedMinutes);
  }, [startTime, now, cursorIndex]);

  const liveWpmColor = useMemo(() => {
    if (typeof targetWpm !== 'number') return 'text-cyan-500';
    if (liveWpm === 0) return 'opacity-70';
    if (liveWpm >= targetWpm) return 'text-emerald-500';
    if (liveWpm >= targetWpm - 8) return 'text-amber-400';
    return 'text-rose-500';
  }, [liveWpm, targetWpm]);

  const liveAccuracy = useMemo(() => {
    const totalAttempts = cursorIndex + mistakeCount;
    if (totalAttempts === 0) return '100.0';
    const accurate = Math.max(0, totalAttempts - mistakeCount);
    return ((accurate / totalAttempts) * 100).toFixed(1);
  }, [cursorIndex, mistakeCount]);

  useEffect(() => {
    if (
      typeof maxErrors === 'number' &&
      onFail &&
      mistakeCount > maxErrors &&
      !hasFailedRef.current
    ) {
      hasFailedRef.current = true;
      onFail(telemetryStream, mistakeCount);
    }
  }, [mistakeCount, maxErrors, onFail, telemetryStream]);

  const lines = useMemo(() => {
    const rawLines = safeText.split('\n');
    let runningIndex = 0;

    return rawLines.map((lineText, lineIdx) => {
      const hasNewline = lineIdx < rawLines.length - 1;
      const startIndex = runningIndex;
      runningIndex += lineText.length + (hasNewline ? 1 : 0);

      return {
        lineNumber: lineIdx + 1,
        text: lineText,
        startIndex,
        hasNewline,
      };
    });
  }, [safeText]);

  useEffect(() => {
    if (activeCursorRef.current) {
      activeCursorRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [cursorIndex]);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (
        ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Escape'].includes(
          e.key
        )
      ) {
        return;
      }

      const muted = getIsAudioMuted();

      if (e.key === 'Backspace') {
        if (!muted) {
          soundEngine.playKeySound('blue');
        }
        return;
      }

      const idx = cursorIndexRef.current;
      if (idx >= safeText.length) return;

      const expectedChar = safeText[idx];
      let isMatch = false;

      if (e.key === 'Enter') {
        isMatch = expectedChar === '\n';
      } else if (e.key === 'Tab') {
        isMatch = expectedChar === ' ';
      } else if (e.key.length === 1) {
        isMatch = e.key === expectedChar;
      } else {
        return;
      }

      // Start the live WPM clock on the first valid typing keystroke
      if (startTimeRef.current === null) {
        const ts = Date.now();
        startTimeRef.current = ts;
        setStartTime(ts);
        setNow(ts);
      }

      if (isMatch) {
        if (!muted) {
          soundEngine.playKeySound('blue');
        }
      } else {
        mistakeCountRef.current += 1;
        setMistakeCount(mistakeCountRef.current);
        if (!muted) {
          playDistinctErrorTone();
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown, true);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown, true);
  }, [safeText]);

  const renderChar = (char: string, globalIndex: number, displayChar?: string) => {
    const typedChar = inputHistory[globalIndex];
    const isCurrent = globalIndex === cursorIndex;
    const isTyped = globalIndex < cursorIndex;
    const isCorrect = typedChar === char;

    let charStyle = isLight ? 'text-zinc-400' : 'text-zinc-500';

    if (isTyped) {
      if (isCorrect) {
        charStyle = isLight ? 'text-emerald-600 font-semibold' : 'text-emerald-400';
      } else {
        charStyle = isLight
          ? 'text-rose-600 bg-rose-100 rounded font-semibold'
          : 'text-rose-400 bg-rose-950/80 rounded';
      }
    } else if (isCurrent) {
      charStyle = isLight
        ? 'text-zinc-900 bg-cyan-200/70 rounded-xs font-bold'
        : 'text-zinc-100 bg-cyan-500/25 rounded-xs font-bold';
    }

    return (
      <span
        key={globalIndex}
        ref={isCurrent ? activeCursorRef : null}
        className="relative"
      >
        {isCurrent && (
          <span className="absolute bottom-0 left-0 w-full h-[2px] bg-cyan-500 animate-pulse" />
        )}
        <span className={charStyle}>{displayChar ?? char}</span>
      </span>
    );
  };

  const remainingShields =
    typeof maxErrors === 'number' ? Math.max(0, maxErrors - mistakeCount) : null;

  return (
    <div className="w-full min-h-screen flex flex-col">
      {/* Ultra-Compact Sticky Top Strip */}
      <div
        className={`sticky top-0 z-10 w-full px-4 md:px-6 py-2 flex justify-between items-center border-b ${activeTheme.bg} ${activeTheme.border}`}
      >
        <div className="flex items-center gap-3">
          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="text-xs font-mono opacity-60 hover:opacity-100 transition-opacity cursor-pointer"
            >
              ← Back (Esc)
            </button>
          )}
          <AudioToggle compact />
        </div>

        <div className="flex items-center gap-5 md:gap-6 font-mono text-xs md:text-sm font-bold">
          {/* Live Arcade Shield Hearts */}
          {typeof maxErrors === 'number' && remainingShields !== null && (
            <div
              className="flex items-center gap-1.5"
              title={`${remainingShields} mistakes remaining`}
            >
              <span className="opacity-50 text-xs uppercase tracking-wider mr-1">
                Shield
              </span>
              <span className="tracking-widest text-sm">
                <span
                  className={
                    remainingShields === 0 ? 'text-amber-400' : 'text-rose-500'
                  }
                >
                  {'♥'.repeat(remainingShields)}
                </span>
                <span className="opacity-25">
                  {'♡'.repeat(Math.min(maxErrors, mistakeCount))}
                </span>
              </span>
            </div>
          )}

          {/* Live WPM Readout */}
          <div>
            <span className="opacity-50 mr-1.5 text-xs uppercase tracking-wider">
              WPM
            </span>
            <span className={liveWpmColor}>{liveWpm}</span>
            {typeof targetWpm === 'number' && (
              <span className="opacity-40 text-xs ml-1">/ {targetWpm}</span>
            )}
          </div>

          {/* Live Error Counter */}
          <div>
            <span className="opacity-50 mr-1.5 text-xs uppercase tracking-wider">
              Errors
            </span>
            <span className={mistakeCount > 0 ? 'text-rose-500' : 'opacity-70'}>
              {mistakeCount}
            </span>
          </div>

          <span className="opacity-50">
            {cursorIndex} / {safeText.length}
          </span>

          <div>
            <span className="opacity-50 mr-2 text-xs uppercase tracking-wider">
              Accuracy
            </span>
            <span
              className={
                parseFloat(liveAccuracy) >= 95
                  ? 'text-emerald-500'
                  : parseFloat(liveAccuracy) >= 85
                  ? 'text-amber-400'
                  : 'text-rose-500'
              }
            >
              {liveAccuracy}%
            </span>
          </div>
        </div>

        {/* Thin Real-Time Progress Bar along bottom edge */}
        <div
          className={`absolute bottom-0 left-0 w-full h-[2px] pointer-events-none ${
            isLight ? 'bg-zinc-200/80' : 'bg-white/10'
          }`}
          role="progressbar"
          aria-valuenow={Math.round(progressPercent)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Typing progress"
        >
          <div
            className={`h-full transition-all duration-150 ease-out ${
              progressPercent >= 100 ? 'bg-emerald-500' : 'bg-cyan-500'
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* High-Density Full-Viewport Text Canvas */}
      <div className="flex-1 w-full px-3 md:px-6 py-4 font-mono text-base md:text-lg leading-7 select-none">
        {safeText.length > 0 ? (
          <div className="w-full space-y-0.5">
            {lines.map((line) => {
              const newlineGlobalIndex = line.startIndex + line.text.length;
              const isActiveLine =
                cursorIndex >= line.startIndex &&
                cursorIndex <= newlineGlobalIndex;

              return (
                <div
                  key={line.lineNumber}
                  className={`flex items-start px-1.5 rounded transition-colors ${
                    isActiveLine
                      ? isLight
                        ? 'bg-zinc-200/50'
                        : 'bg-white/[0.03]'
                      : ''
                  }`}
                >
                  <span
                    className={`w-7 shrink-0 text-right pr-3 text-[11px] leading-7 select-none ${
                      isActiveLine ? 'text-cyan-500 font-bold' : 'opacity-25'
                    }`}
                  >
                    {line.lineNumber}
                  </span>

                  <div className="whitespace-pre-wrap break-words flex-1 min-w-0">
                    {line.text.length > 0 ? (
                      line.text.split('').map((char, offset) =>
                        renderChar(char, line.startIndex + offset)
                      )
                    ) : (
                      <span>&nbsp;</span>
                    )}
                    {line.hasNewline &&
                      renderChar('\n', newlineGlobalIndex, '↵')}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <span className="opacity-50 italic text-sm">
            No text content available to render.
          </span>
        )}
      </div>
    </div>
  );
};