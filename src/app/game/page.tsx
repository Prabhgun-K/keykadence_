'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useTheme } from '@/context/ThemeContext';
import { TypingCanvas } from '@/components/engine/TypingCanvas';
import { AudioToggle } from '@/components/ui/AudioToggle';
import { generateSessionReport } from '@/lib/telemetry';
import { saveSessionToDatabase } from '@/lib/db';
import { KeystrokeDataPoint } from '@/types';
import {
  getStagesForCategory,
  buildGeneralStages,
  identifyWeakDigrams,
  generateProceduralDrill,
  GameStageConfig,
  ArcadeCategory,
} from '@/lib/gameEngine';
import { ThemeBackdrop } from '@/components/ui/ThemeBackdrop';

interface SessionStageRecord {
  stage: number;
  track: string;
  title: string;
  wpm: number;
  accuracy: number;
  errors: number;
  passed: boolean;
}

const TRACK_TABS: { id: ArcadeCategory; label: string }[] = [
  { id: 'general', label: '🎲 General (Jumbled)' },
  { id: 'syntax', label: 'Syntax' },
  { id: 'prose', label: 'Prose' },
  { id: 'reports', label: 'Reports' },
  { id: 'random', label: '⚡ Random Combos' },
];

const INITIAL_UNLOCKS: Record<ArcadeCategory, number> = {
  general: 1,
  syntax: 1,
  prose: 1,
  reports: 1,
  random: 1,
};

const SAVE_PREF_KEY = 'arcade_save_progress';
const UNLOCKS_STORAGE_KEY = 'arcade_unlocked_tracks';
const MAX_STAGE_ATTEMPTS = 5;

const WARMUP_CONTENT_BY_TRACK: Record<string, string> = {
  syntax:
    'function add(a: number, b: number): number {\n  return a + b;\n}\n\nconst total = add(12, 24);',
  prose:
    'A steady rhythm always beats frantic speed. Keep your shoulders relaxed, let your fingers return lightly to the home row, and focus on clean keystrokes.',
  reports:
    '1. WARMUP BRIEF\nSystem latency remained stable at 24ms across all active nodes with zero dropped packets during the five-minute baseline check.',
  random: 'ab cd ef gh ij kl mn op qr st uv wx yz 12 34 56 78 90 () [] {}',
};

function buildFoundationWarmupStage(
  baseStage: GameStageConfig,
  activeTrack: ArcadeCategory
): GameStageConfig {
  const effectiveTrack = baseStage.sourceTrack || activeTrack;
  const fallbackContent =
    WARMUP_CONTENT_BY_TRACK[effectiveTrack] || WARMUP_CONTENT_BY_TRACK.prose;

  const firstBlock = baseStage.content.split('\n\n')[0]?.trim();
  const warmupContent =
    firstBlock && firstBlock.length >= 40 && firstBlock.length <= 220
      ? firstBlock
      : fallbackContent;

  return {
    stage: 0,
    title: `Warmup [${effectiveTrack.toUpperCase()}]: Foundation Pace`,
    targetWpm: Math.max(12, baseStage.targetWpm - 10),
    targetAccuracy: Math.max(85, baseStage.targetAccuracy - 4),
    maxAllowedErrors: baseStage.maxAllowedErrors + 2,
    description:
      'Lower-threshold foundation stage to rebuild clean keystroke rhythm before returning to Stage 1.',
    content: warmupContent,
    sourceTrack: baseStage.sourceTrack,
  };
}

export default function GamePage() {
  const router = useRouter();
  const {
    activeTheme,
    selectedCategory,
    setSelectedCategory,
    setCompletedSessions,
  } = useTheme();

  const [activeTrack, setActiveTrack] = useState<ArcadeCategory>('general');
  const [stages, setStages] = useState<GameStageConfig[]>(() =>
    getStagesForCategory('general')
  );
  const [bagSeed, setBagSeed] = useState<number>(0);

  const [currentStageIndex, setCurrentStageIndex] = useState<number>(0);
  const [activeWarmupStage, setActiveWarmupStage] =
    useState<GameStageConfig | null>(null);
  const [unlockedByTrack, setUnlockedByTrack] =
    useState<Record<ArcadeCategory, number>>(INITIAL_UNLOCKS);
  const [saveProgress, setSaveProgress] = useState<boolean>(false);

  // Synchronous ref + state mirror so failure counts are always exact
  const stageFailuresRef = useRef<Record<string, number>>({});
  const attemptResolvedRef = useRef<boolean>(false);
  const [stageFailures, setStageFailures] = useState<Record<string, number>>({});

  const [gameState, setGameState] = useState<
    | 'selecting'
    | 'playing'
    | 'remediation'
    | 'stage_passed'
    | 'stage_failed'
    | 'step_down_required'
    | 'session_summary'
  >('selecting');

  const [sessionHistory, setSessionHistory] = useState<SessionStageRecord[]>(
    []
  );
  const [weakDigrams, setWeakDigrams] = useState<string[]>([]);
  const [remediationText, setRemediationText] = useState<string>('');
  const [stageStats, setStageStats] = useState<{
    wpm: number;
    accuracy: number;
    errors: number;
  } | null>(null);
  const [mounted, setMounted] = useState<boolean>(false);

  // Reset per-attempt resolution guard whenever a round begins
  useEffect(() => {
    if (gameState === 'playing') {
      attemptResolvedRef.current = false;
    }
  }, [gameState, currentStageIndex, activeWarmupStage, bagSeed]);

  // Load save preference & saved progress ONLY if the user opted in
  useEffect(() => {
    setMounted(true);
    try {
      const wantsSave = localStorage.getItem(SAVE_PREF_KEY) === 'true';
      setSaveProgress(wantsSave);

      if (wantsSave) {
        const saved = localStorage.getItem(UNLOCKS_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          setUnlockedByTrack((prev) => ({ ...prev, ...parsed }));
        }
      } else {
        localStorage.removeItem(UNLOCKS_STORAGE_KEY);
      }
    } catch (e) {
      console.warn('Failed to load arcade preferences:', e);
    }
  }, []);

  // Sync initial track if user came from a specific Practice category
  useEffect(() => {
    if (
      selectedCategory === 'syntax' ||
      selectedCategory === 'prose' ||
      selectedCategory === 'reports' ||
      selectedCategory === 'random'
    ) {
      const nextStages = getStagesForCategory(selectedCategory);
      setActiveTrack(selectedCategory);
      setStages(nextStages);
      setCurrentStageIndex(0);
      setActiveWarmupStage(null);
    }
  }, [selectedCategory]);

  const unlockedStage = unlockedByTrack[activeTrack] || 1;

  const sessionSummary = useMemo(() => {
    const totalAttempts = sessionHistory.length;
    const stagesCleared = sessionHistory.filter((r) => r.passed).length;
    if (totalAttempts === 0) {
      return {
        totalAttempts: 0,
        stagesCleared: 0,
        avgWpm: 0,
        avgAccuracy: 0,
        totalErrors: 0,
      };
    }

    const totalWpm = sessionHistory.reduce((sum, r) => sum + r.wpm, 0);
    const totalAccuracy = sessionHistory.reduce(
      (sum, r) => sum + r.accuracy,
      0
    );
    const totalErrors = sessionHistory.reduce((sum, r) => sum + r.errors, 0);

    return {
      totalAttempts,
      stagesCleared,
      avgWpm: Math.round(totalWpm / totalAttempts),
      avgAccuracy: Math.round((totalAccuracy / totalAttempts) * 10) / 10,
      totalErrors,
    };
  }, [sessionHistory]);

  const recordFailureForKey = (key: string): number => {
    const nextCount = (stageFailuresRef.current[key] || 0) + 1;
    stageFailuresRef.current = {
      ...stageFailuresRef.current,
      [key]: nextCount,
    };
    setStageFailures(stageFailuresRef.current);
    return nextCount;
  };

  const clearFailureForKey = (key: string) => {
    stageFailuresRef.current = {
      ...stageFailuresRef.current,
      [key]: 0,
    };
    setStageFailures(stageFailuresRef.current);
  };

  const toggleSaveProgress = () => {
    const nextSave = !saveProgress;
    setSaveProgress(nextSave);
    try {
      localStorage.setItem(SAVE_PREF_KEY, String(nextSave));
      if (nextSave) {
        localStorage.setItem(
          UNLOCKS_STORAGE_KEY,
          JSON.stringify(unlockedByTrack)
        );
      } else {
        localStorage.removeItem(UNLOCKS_STORAGE_KEY);
      }
    } catch (e) {
      console.warn('Failed to update save preference:', e);
    }
  };

  const resetProgressState = () => {
    setUnlockedByTrack({ ...INITIAL_UNLOCKS });
    setCurrentStageIndex(0);
    setActiveWarmupStage(null);
    setStageStats(null);
    setWeakDigrams([]);
    setSessionHistory([]);
    stageFailuresRef.current = {};
    setStageFailures({});
    if (activeTrack === 'general') {
      setStages(buildGeneralStages());
      setBagSeed((prev) => prev + 1);
    }
    try {
      localStorage.removeItem(UNLOCKS_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const handleEndOrResetSession = () => {
    if (sessionHistory.length > 0) {
      setGameState('session_summary');
    } else {
      resetProgressState();
      setGameState('selecting');
    }
  };

  const handleStartFreshSession = () => {
    resetProgressState();
    setGameState('selecting');
  };

  const handleSelectTrack = (track: ArcadeCategory) => {
    const nextStages = getStagesForCategory(track);
    setActiveTrack(track);
    setStages(nextStages);
    setActiveWarmupStage(null);
    setCurrentStageIndex(
      Math.min((unlockedByTrack[track] || 1) - 1, nextStages.length - 1)
    );
    if (track !== 'general') {
      setSelectedCategory(track);
    }
  };

  const reshuffleGeneralBag = useCallback(() => {
    setStages((prevStages) => {
      let nextBag = buildGeneralStages();
      if (
        prevStages[0]?.sourceTrack &&
        nextBag[0]?.sourceTrack === prevStages[0].sourceTrack
      ) {
        nextBag = buildGeneralStages();
      }
      return nextBag;
    });
    setActiveWarmupStage(null);
    setBagSeed((prev) => prev + 1);
  }, []);

  const isTypingActive = gameState === 'playing' || gameState === 'remediation';

  // Keyboard shortcuts: Esc exits active typing; Enter advances on stage_passed
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTypingActive && e.key === 'Escape') {
        setActiveWarmupStage(null);
        setGameState('selecting');
      } else if (gameState === 'stage_passed' && e.key === 'Enter') {
        e.preventDefault();
        if (activeWarmupStage) {
          setActiveWarmupStage(null);
          setCurrentStageIndex(0);
          setGameState('playing');
        } else if (currentStageIndex < stages.length - 1) {
          setCurrentStageIndex((prev) => prev + 1);
          setGameState('playing');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isTypingActive,
    gameState,
    activeWarmupStage,
    currentStageIndex,
    stages.length,
  ]);

  if (!mounted) {
    return <div className="min-h-screen bg-zinc-950" />;
  }

  const baseStageConfig: GameStageConfig =
    stages[currentStageIndex] || stages[0];
  const currentConfig: GameStageConfig = activeWarmupStage || baseStageConfig;

  const currentStageKey = `${activeTrack}-${currentConfig.stage}`;
  const currentStageFails = stageFailures[currentStageKey] || 0;

  // Preview what the easier stage will be when stepping down
  const nextEasierStage: GameStageConfig = activeWarmupStage
    ? {
        ...activeWarmupStage,
        title: `Warmup [${(
          activeWarmupStage.sourceTrack || activeTrack
        ).toUpperCase()}]: Gentle Pace`,
        targetWpm: Math.max(10, activeWarmupStage.targetWpm - 4),
        targetAccuracy: Math.max(80, activeWarmupStage.targetAccuracy - 2),
        maxAllowedErrors: activeWarmupStage.maxAllowedErrors + 2,
      }
    : currentStageIndex > 0
    ? stages[currentStageIndex - 1]
    : buildFoundationWarmupStage(baseStageConfig, activeTrack);

  const handleLaunchSimplerStage = () => {
    clearFailureForKey(currentStageKey);

    if (activeWarmupStage || currentStageIndex === 0) {
      setActiveWarmupStage(nextEasierStage);
      setGameState('playing');
    } else {
      setCurrentStageIndex(currentStageIndex - 1);
      setGameState('playing');
    }
  };

  const handleInstantShieldBreak = (
    telemetry: KeystrokeDataPoint[],
    totalErrors: number = 0
  ) => {
    if (attemptResolvedRef.current) return;
    attemptResolvedRef.current = true;

    const totalAttempts = telemetry.length + totalErrors;
    const accuracyVal =
      totalAttempts > 0
        ? (Math.max(0, totalAttempts - totalErrors) / totalAttempts) * 100
        : 0;

    let wpmVal = 0;
    if (telemetry.length >= 2) {
      const elapsedMinutes =
        (telemetry[telemetry.length - 1].timestamp - telemetry[0].timestamp) /
        60000;
      if (elapsedMinutes > 0) {
        wpmVal = telemetry.length / 5 / elapsedMinutes;
      }
    }

    const roundedWpm = Math.round(wpmVal);
    const roundedAcc = Math.round(accuracyVal * 10) / 10;

    setStageStats({
      wpm: roundedWpm,
      accuracy: roundedAcc,
      errors: totalErrors,
    });

    const failCount = recordFailureForKey(currentStageKey);

    setSessionHistory((prev) => [
      ...prev,
      {
        stage: currentConfig.stage,
        track: currentConfig.sourceTrack || activeTrack,
        title: currentConfig.title,
        wpm: roundedWpm,
        accuracy: roundedAcc,
        errors: totalErrors,
        passed: false,
      },
    ]);

    const weak = identifyWeakDigrams(telemetry, 4);
    setWeakDigrams(weak);
    const drill = generateProceduralDrill(
      weak,
      Math.max(1, currentConfig.stage)
    );
    setRemediationText(drill);

    if (failCount >= MAX_STAGE_ATTEMPTS) {
      setGameState('step_down_required');
    } else {
      setGameState('stage_failed');
    }
  };

  const handleStageComplete = async (
    telemetry: KeystrokeDataPoint[],
    totalErrors: number = 0
  ) => {
    if (attemptResolvedRef.current) return;
    attemptResolvedRef.current = true;

    const reportCategory = currentConfig.sourceTrack || activeTrack;
    const report: any = generateSessionReport(
      telemetry,
      'game',
      reportCategory
    );

    const metrics = report?.summary || report?.stats || report || {};
    const wpmVal = metrics.wpm ?? metrics.grossWpm ?? metrics.netWpm ?? 0;

    const totalAttempts = telemetry.length + totalErrors;
    const accuracyVal =
      totalAttempts > 0
        ? (Math.max(0, totalAttempts - totalErrors) / totalAttempts) * 100
        : 100;

    const roundedWpm = Math.round(wpmVal);
    const roundedAcc = Math.round(accuracyVal * 10) / 10;

    setStageStats({
      wpm: roundedWpm,
      accuracy: roundedAcc,
      errors: totalErrors,
    });

    const passed =
      wpmVal >= currentConfig.targetWpm &&
      accuracyVal >= currentConfig.targetAccuracy &&
      totalErrors <= currentConfig.maxAllowedErrors;

    setSessionHistory((prev) => [
      ...prev,
      {
        stage: currentConfig.stage,
        track: reportCategory,
        title: currentConfig.title,
        wpm: roundedWpm,
        accuracy: roundedAcc,
        errors: totalErrors,
        passed,
      },
    ]);

    setCompletedSessions((prev) => prev + 1);
    await saveSessionToDatabase(report);

    if (passed) {
      clearFailureForKey(currentStageKey);

      if (!activeWarmupStage) {
        const nextStageNum = currentConfig.stage + 1;
        if (nextStageNum > unlockedStage && nextStageNum <= stages.length) {
          const updated = { ...unlockedByTrack, [activeTrack]: nextStageNum };
          setUnlockedByTrack(updated);
          if (saveProgress) {
            try {
              localStorage.setItem(
                UNLOCKS_STORAGE_KEY,
                JSON.stringify(updated)
              );
            } catch {
              // Ignore storage errors
            }
          }
        }
      }
      setGameState('stage_passed');
    } else {
      const failCount = recordFailureForKey(currentStageKey);

      const weak = identifyWeakDigrams(telemetry, 4);
      setWeakDigrams(weak);
      const drill = generateProceduralDrill(
        weak,
        Math.max(1, currentConfig.stage)
      );
      setRemediationText(drill);

      if (failCount >= MAX_STAGE_ATTEMPTS) {
        setGameState('step_down_required');
      } else {
        setGameState('stage_failed');
      }
    }
  };

  const handleRemediationComplete = () => {
    setGameState('playing');
  };

  // Edge-to-Edge Distraction-Free Canvas for Active Stages & Remediation Gauntlets
    if (isTypingActive) {
    return (
      <main
        className={`min-h-screen w-full ${activeTheme.bg} ${activeTheme.text} transition-colors duration-300 font-mono`}
      >
        <div
          className={`w-full px-4 md:px-6 py-1.5 text-xs flex flex-wrap justify-between items-center gap-2 border-b ${activeTheme.surface} ${activeTheme.border}`}
        >
          {gameState === 'playing' ? (
            <>
              <span className={`font-bold ${activeTheme.accentText}`}>
                [{activeTrack.toUpperCase()}] {currentConfig.title}
              </span>
              <span className="opacity-75">
                Target: {currentConfig.targetWpm} WPM ·{' '}
                {currentConfig.targetAccuracy}% Acc · Shield:{' '}
                {'♥'.repeat(currentConfig.maxAllowedErrors)}
              </span>
            </>
          ) : (
            <>
              <span className="font-bold text-amber-400">
                ⚠️ REMEDIATION DRILL — Weak Digrams: {weakDigrams.join(', ')}
              </span>
              <span className="opacity-75">
                Clear drill to continue{' '}
                {activeWarmupStage
                  ? 'Foundation Warmup'
                  : `Stage ${currentConfig.stage}`}
              </span>
            </>
          )}
        </div>

        <TypingCanvas
          key={`${activeTrack}-${bagSeed}-${gameState}-${currentConfig.stage}-${currentStageFails}`}
          textToType={
            gameState === 'playing' ? currentConfig.content : remediationText
          }
          targetWpm={
            gameState === 'playing' ? currentConfig.targetWpm : undefined
          }
          maxErrors={
            gameState === 'playing' ? currentConfig.maxAllowedErrors : undefined
          }
          onFail={
            gameState === 'playing' ? handleInstantShieldBreak : undefined
          }
          onFinish={
            gameState === 'playing'
              ? handleStageComplete
              : handleRemediationComplete
          }
          onExit={() => {
            setActiveWarmupStage(null);
            setGameState('selecting');
          }}
        />
      </main>
    );
  }

  return (
    <ThemeBackdrop
      theme={activeTheme}
      header={
        <>
          <div>
            <div className="flex items-center gap-3">
              <h1
                className={`text-xl font-bold tracking-tight ${activeTheme.accentText}`}
              >
                KEYKADENCE ARCADE
              </h1>
              <span
                className={`px-2 py-0.5 border rounded text-[10px] uppercase font-bold ${activeTheme.accentBadge}`}
              >
                Stage {unlockedStage} / {stages.length}
              </span>
            </div>
            <p className="text-xs opacity-70 mt-0.5">
              {saveProgress
                ? 'Persistent Mode — Progress is saved across reloads'
                : 'Session Mode — Progress resets on reload or quit'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Optional Save Progress Toggle */}
            <button
              type="button"
              onClick={toggleSaveProgress}
              title="Toggle whether Arcade progress persists across reloads"
              className={`px-3.5 py-2 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer ${
                saveProgress
                  ? `${activeTheme.surface} border-emerald-500/50 ${activeTheme.accentText}`
                  : `${activeTheme.surface} ${activeTheme.border} opacity-80 hover:opacity-100`
              }`}
            >
              {saveProgress ? '💾 Save Progress: ON' : '⏱️ Session Only'}
            </button>

            <AudioToggle />

            <button
              type="button"
              onClick={() => router.push('/')}
              className={`px-4 py-2 ${activeTheme.surface} hover:opacity-85 border ${activeTheme.border} rounded-lg text-xs transition-opacity cursor-pointer`}
            >
              ← Return to Main Menu
            </button>
          </div>
        </>
      }
      footer={<span>KeyKadence | Adaptive Arcade Campaign</span>}
    >
      {gameState === 'selecting' && (
        <div>
          {/* Track Switcher + Reshuffle & Session Reset Controls */}
          <div className="flex flex-wrap justify-between items-center gap-4 mb-5">
            <div className="flex flex-wrap gap-2">
              {TRACK_TABS.map((track) => (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => handleSelectTrack(track.id)}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    activeTrack === track.id
                      ? activeTheme.accentBtn
                      : `${activeTheme.surface} opacity-75 hover:opacity-100 border ${activeTheme.border}`
                  }`}
                >
                  {track.label} ({unlockedByTrack[track.id] || 1}/10)
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              {activeTrack === 'general' && (
                <button
                  type="button"
                  onClick={reshuffleGeneralBag}
                  className={`px-3.5 py-2 ${activeTheme.surface} hover:opacity-90 border ${activeTheme.border} ${activeTheme.accentText} rounded-lg text-xs font-bold transition-all cursor-pointer`}
                >
                  🔀 Reshuffle Random Bag
                </button>
              )}

              {(unlockedStage > 1 || sessionHistory.length > 0) && (
                <button
                  type="button"
                  onClick={handleEndOrResetSession}
                  className={`px-3.5 py-2 ${activeTheme.surface} hover:opacity-90 border border-rose-500/40 text-rose-500 rounded-lg text-xs font-bold transition-all cursor-pointer`}
                >
                  ↺ End Session
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 mb-8">
            {stages.map((stage, idx) => {
              const isUnlocked = stage.stage <= unlockedStage;
              const isCleared = stage.stage < unlockedStage;
              const isCurrent = idx === currentStageIndex;

              return (
                <button
                  key={`${stage.stage}-${stage.sourceTrack || activeTrack}`}
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => {
                    setActiveWarmupStage(null);
                    setCurrentStageIndex(idx);
                  }}
                  className={`p-4 text-left border transition-all ${
                    activeTheme.cardStyle
                  } ${
                    !isUnlocked
                      ? `opacity-40 ${activeTheme.surface} ${activeTheme.border} cursor-not-allowed`
                      : isCurrent
                      ? `${activeTheme.surface} border-current ring-1 ring-current/40`
                      : `${activeTheme.surface} ${activeTheme.border} hover:opacity-95 cursor-pointer`
                  }`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-bold opacity-60">
                      STAGE {stage.stage}
                    </span>
                    {stage.isBossStage ? (
                      <span className="text-[10px] font-extrabold text-amber-400">
                        ⚡ BOSS
                      </span>
                    ) : isCleared ? (
                      <span
                        className={`text-[10px] font-bold ${activeTheme.accentText}`}
                      >
                        ✓ CLEARED
                      </span>
                    ) : null}
                  </div>
                  <div className="font-bold text-sm truncate">
                    {stage.title.split(':')[1] || stage.title}
                  </div>
                  <div className="flex justify-between items-center text-[10px] opacity-65 mt-2">
                    <span>
                      {stage.targetWpm} WPM · {stage.targetAccuracy}%
                    </span>
                    {stage.sourceTrack && (
                      <span
                        className={`uppercase font-bold ${activeTheme.accentText}`}
                      >
                        {stage.sourceTrack}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Stage Detail Box */}
          <div
            className={`${activeTheme.surface} border ${activeTheme.border} ${activeTheme.cardStyle} p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 transition-all`}
          >
            <div>
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <h3 className="text-xl font-bold">{baseStageConfig.title}</h3>
                {baseStageConfig.sourceTrack && (
                  <span
                    className={`px-2.5 py-1 border rounded text-xs font-bold uppercase ${activeTheme.accentBadge}`}
                  >
                    {baseStageConfig.sourceTrack}
                  </span>
                )}
                {baseStageConfig.isBossStage && (
                  <span className="px-2.5 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/30 rounded text-xs font-bold">
                    BOSS BENCHMARK
                  </span>
                )}
              </div>
              <p className="text-xs opacity-75 max-w-xl leading-relaxed">
                {baseStageConfig.description}
              </p>
              <div className="flex flex-wrap gap-4 mt-4 text-xs font-mono font-bold">
                <span className={activeTheme.accentText}>
                  Target Speed: {baseStageConfig.targetWpm} WPM
                </span>
                <span className="text-emerald-500">
                  Min Accuracy: {baseStageConfig.targetAccuracy}%
                </span>
                <span className="text-rose-500">
                  Error Shield:{' '}
                  {'♥'.repeat(baseStageConfig.maxAllowedErrors)} (
                  {baseStageConfig.maxAllowedErrors} max)
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveWarmupStage(null);
                setGameState('playing');
              }}
              className={`px-6 py-3 ${activeTheme.accentBtn} font-extrabold rounded-xl text-xs transition-all shadow-lg cursor-pointer whitespace-nowrap`}
            >
              Launch Stage {baseStageConfig.stage} →
            </button>
          </div>
        </div>
      )}

      {gameState === 'stage_passed' && (
        <div
          className={`${activeTheme.surface} border border-emerald-500/40 ${activeTheme.cardStyle} p-8 text-center max-w-xl mx-auto my-8`}
        >
          <div className="text-4xl mb-3">🎉</div>
          <h2 className="text-2xl font-bold text-emerald-500 mb-2">
            {activeWarmupStage
              ? 'FOUNDATION WARMUP PASSED'
              : `STAGE ${currentConfig.stage} PASSED`}
          </h2>
          <p className="text-xs opacity-75 mb-6">
            You cleared all thresholds for {currentConfig.title}.
          </p>

          {stageStats && (
            <div
              className={`grid grid-cols-3 gap-3 ${activeTheme.bg} p-4 rounded-xl border ${activeTheme.border} mb-6 font-mono text-xs`}
            >
              <div>
                <div className="opacity-60">Speed</div>
                <div className={`text-base font-bold ${activeTheme.accentText}`}>
                  {stageStats.wpm} WPM
                </div>
              </div>
              <div>
                <div className="opacity-60">Accuracy</div>
                <div className="text-base font-bold text-emerald-500">
                  {stageStats.accuracy}%
                </div>
              </div>
              <div>
                <div className="opacity-60">Errors</div>
                <div className="text-base font-bold">{stageStats.errors}</div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3 justify-center">
            <button
              type="button"
              onClick={() => {
                setActiveWarmupStage(null);
                setGameState('selecting');
              }}
              className={`px-4 py-2 ${activeTheme.bg} hover:opacity-80 border ${activeTheme.border} text-xs rounded-lg font-bold transition-opacity cursor-pointer`}
            >
              Stage Select
            </button>
            <button
              type="button"
              onClick={handleEndOrResetSession}
              className={`px-4 py-2 ${activeTheme.bg} hover:opacity-80 border border-rose-500/40 text-rose-500 text-xs rounded-lg font-bold transition-opacity cursor-pointer`}
            >
              End Session
            </button>
            {activeWarmupStage ? (
              <button
                type="button"
                onClick={() => {
                  setActiveWarmupStage(null);
                  setCurrentStageIndex(0);
                  setGameState('playing');
                }}
                className={`px-5 py-2 ${activeTheme.accentBtn} text-xs rounded-lg font-extrabold transition-all cursor-pointer`}
              >
                Continue to Stage 1 (Enter) →
              </button>
            ) : (
              currentStageIndex < stages.length - 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setCurrentStageIndex((prev) => prev + 1);
                    setGameState('playing');
                  }}
                  className={`px-5 py-2 ${activeTheme.accentBtn} text-xs rounded-lg font-extrabold transition-all cursor-pointer`}
                >
                  Next Stage (Enter) →
                </button>
              )
            )}
          </div>
        </div>
      )}

      {/* Failures 1–4: Normal Failure Screen with Retry Stage */}
      {gameState === 'stage_failed' && (
        <div
          className={`${activeTheme.surface} border border-rose-500/40 ${activeTheme.cardStyle} p-8 text-center max-w-xl mx-auto my-8`}
        >
          <div className="text-4xl mb-3">💥</div>
          <h2 className="text-2xl font-bold text-rose-500 mb-2">
            STAGE THRESHOLD MISSED
          </h2>
          <p className="text-xs opacity-75 mb-2">
            Required: {currentConfig.targetWpm} WPM ·{' '}
            {currentConfig.targetAccuracy}% Accuracy · Max{' '}
            {currentConfig.maxAllowedErrors} errors
          </p>
          <p className="text-[11px] font-bold opacity-60 mb-6">
            Attempt {currentStageFails} of {MAX_STAGE_ATTEMPTS} (
            {MAX_STAGE_ATTEMPTS - currentStageFails}{' '}
            {MAX_STAGE_ATTEMPTS - currentStageFails === 1
              ? 'retry'
              : 'retries'}{' '}
            left)
          </p>

          {stageStats && (
            <div
              className={`grid grid-cols-3 gap-3 ${activeTheme.bg} p-4 rounded-xl border ${activeTheme.border} mb-6 font-mono text-xs`}
            >
              <div>
                <div className="opacity-60">Your Speed</div>
                <div
                  className={`text-base font-bold ${
                    stageStats.wpm >= currentConfig.targetWpm
                      ? 'text-emerald-500'
                      : 'text-rose-500'
                  }`}
                >
                  {stageStats.wpm} WPM
                </div>
              </div>
              <div>
                <div className="opacity-60">Your Accuracy</div>
                <div
                  className={`text-base font-bold ${
                    stageStats.accuracy >= currentConfig.targetAccuracy
                      ? 'text-emerald-500'
                      : 'text-rose-500'
                  }`}
                >
                  {stageStats.accuracy}%
                </div>
              </div>
              <div>
                <div className="opacity-60">Errors</div>
                <div
                  className={`text-base font-bold ${
                    stageStats.errors <= currentConfig.maxAllowedErrors
                      ? 'text-emerald-500'
                      : 'text-rose-500'
                  }`}
                >
                  {stageStats.errors}
                </div>
              </div>
            </div>
          )}

          {weakDigrams.length > 0 && (
            <div
              className={`${activeTheme.bg} p-4 rounded-xl border ${activeTheme.border} mb-6 text-left`}
            >
              <div className="text-xs font-bold text-amber-400 mb-2">
                Slowest Key Transitions Detected:
              </div>
              <div className="flex flex-wrap gap-2">
                {weakDigrams.map((d) => (
                  <span
                    key={d}
                    className="px-2.5 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded font-mono text-xs font-bold"
                  >
                    "{d}"
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3 justify-center">
            <button
              type="button"
              onClick={() => {
                setActiveWarmupStage(null);
                setGameState('selecting');
              }}
              className={`px-4 py-2 ${activeTheme.bg} hover:opacity-80 border ${activeTheme.border} text-xs rounded-lg font-bold transition-opacity cursor-pointer`}
            >
              Stage Select
            </button>
            <button
              type="button"
              onClick={handleEndOrResetSession}
              className={`px-4 py-2 ${activeTheme.bg} hover:opacity-80 border border-rose-500/40 text-rose-500 text-xs rounded-lg font-bold transition-opacity cursor-pointer`}
            >
              End Session
            </button>
            <button
              type="button"
              onClick={() => setGameState('playing')}
              className={`px-4 py-2 ${activeTheme.bg} hover:opacity-80 border ${activeTheme.border} ${activeTheme.accentText} text-xs rounded-lg font-bold transition-opacity cursor-pointer`}
            >
              Retry Stage
            </button>
            <button
              type="button"
              onClick={() => setGameState('remediation')}
              className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs rounded-lg font-extrabold transition-colors cursor-pointer"
            >
              Remediation Drill →
            </button>
          </div>
        </div>
      )}

      {/* 5th Failure: Retry Stage is removed & Simpler Stage is presented */}
      {gameState === 'step_down_required' && (
        <div
          className={`${activeTheme.surface} border ${activeTheme.border} ${activeTheme.cardStyle} p-8 text-center max-w-xl mx-auto my-8`}
        >
          <div className="text-4xl mb-3">🧭</div>
          <h2 className={`text-2xl font-bold ${activeTheme.accentText} mb-2`}>
            5 ATTEMPTS REACHED — EASIER STAGE READY
          </h2>
          <p className="text-xs opacity-75 mb-6 leading-relaxed">
            You missed{' '}
            <strong>
              {activeWarmupStage
                ? 'Foundation Warmup'
                : `Stage ${currentConfig.stage}`}
            </strong>{' '}
            5 times. Direct retry has been replaced with a gentler stage so
            you can build momentum and accuracy first.
          </p>

          {/* Preview Card for the Simpler Stage */}
          <div
            className={`${activeTheme.bg} border ${activeTheme.border} rounded-xl p-4 mb-6 text-left`}
          >
            <div
              className={`text-[11px] uppercase font-bold ${activeTheme.accentText} mb-1`}
            >
              Next Up (Simpler Stage)
            </div>
            <div className="font-bold text-sm mb-1">
              {nextEasierStage.title}
            </div>
            <p className="text-xs opacity-70 mb-3">
              {nextEasierStage.description}
            </p>
            <div className="flex flex-wrap gap-4 text-xs font-mono font-bold">
              <span className={activeTheme.accentText}>
                Target: {nextEasierStage.targetWpm} WPM
              </span>
              <span className="text-emerald-500">
                Accuracy: {nextEasierStage.targetAccuracy}%
              </span>
              <span className="text-rose-500">
                Shield: {'♥'.repeat(nextEasierStage.maxAllowedErrors)} (
                {nextEasierStage.maxAllowedErrors} max)
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 justify-center">
            <button
              type="button"
              onClick={() => {
                setActiveWarmupStage(null);
                setGameState('selecting');
              }}
              className={`px-4 py-2 ${activeTheme.bg} hover:opacity-80 border ${activeTheme.border} text-xs rounded-lg font-bold transition-opacity cursor-pointer`}
            >
              Stage Select
            </button>
            <button
              type="button"
              onClick={handleEndOrResetSession}
              className={`px-4 py-2 ${activeTheme.bg} hover:opacity-80 border border-rose-500/40 text-rose-500 text-xs rounded-lg font-bold transition-opacity cursor-pointer`}
            >
              End Session
            </button>
            <button
              type="button"
              onClick={handleLaunchSimplerStage}
              className={`px-6 py-2.5 ${activeTheme.accentBtn} text-xs rounded-lg font-extrabold transition-all cursor-pointer shadow-lg`}
            >
              Start Easier Stage →
            </button>
          </div>
        </div>
      )}

      {gameState === 'session_summary' && (
        <div
          className={`${activeTheme.surface} border ${activeTheme.border} ${activeTheme.cardStyle} p-8 max-w-2xl mx-auto my-6`}
        >
          <div className="text-center mb-6">
            <div className="text-4xl mb-2">🏁</div>
            <h2 className={`text-2xl font-bold ${activeTheme.accentText} mb-1`}>
              ARCADE SESSION SUMMARY
            </h2>
            <p className="text-xs opacity-70">
              Snapshot of your completed run across{' '}
              {sessionSummary.totalAttempts}{' '}
              {sessionSummary.totalAttempts === 1 ? 'attempt' : 'attempts'}
            </p>
          </div>

          {/* Aggregate Metrics */}
          <div
            className={`grid grid-cols-2 md:grid-cols-4 gap-3 ${activeTheme.bg} p-4 rounded-xl border ${activeTheme.border} mb-6 font-mono text-xs text-center`}
          >
            <div>
              <div className="opacity-60">Stages Cleared</div>
              <div className="text-lg font-bold text-emerald-500 mt-0.5">
                {sessionSummary.stagesCleared}
              </div>
            </div>
            <div>
              <div className="opacity-60">Avg WPM</div>
              <div
                className={`text-lg font-bold ${activeTheme.accentText} mt-0.5`}
              >
                {sessionSummary.avgWpm}
              </div>
            </div>
            <div>
              <div className="opacity-60">Avg Accuracy</div>
              <div className="text-lg font-bold text-emerald-500 mt-0.5">
                {sessionSummary.avgAccuracy}%
              </div>
            </div>
            <div>
              <div className="opacity-60">Total Errors</div>
              <div
                className={`text-lg font-bold mt-0.5 ${
                  sessionSummary.totalErrors > 0
                    ? 'text-rose-500'
                    : 'opacity-80'
                }`}
              >
                {sessionSummary.totalErrors}
              </div>
            </div>
          </div>

          {/* Stage Run Log */}
          <div
            className={`${activeTheme.bg} border ${activeTheme.border} rounded-xl p-4 mb-6 max-h-56 overflow-y-auto space-y-2`}
          >
            <div className="text-[11px] font-bold uppercase tracking-wider opacity-60 mb-2">
              Stage Log
            </div>
            {sessionHistory.map((entry, idx) => (
              <div
                key={`${entry.stage}-${idx}`}
                className={`flex flex-wrap justify-between items-center gap-2 text-xs py-1.5 px-2.5 rounded-lg border ${activeTheme.border}`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`font-bold ${
                      entry.passed ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                  >
                    {entry.passed ? '✓' : '✗'}
                  </span>
                  <span className="font-bold truncate">
                    {entry.stage === 0 ? 'Warmup' : `Stage ${entry.stage}`}
                  </span>
                  <span className="text-[10px] uppercase opacity-60">
                    [{entry.track}]
                  </span>
                </div>
                <div className="flex items-center gap-3 font-mono">
                  <span className={`${activeTheme.accentText} font-bold`}>
                    {entry.wpm} WPM
                  </span>
                  <span className="text-emerald-500 font-bold">
                    {entry.accuracy}%
                  </span>
                  <span
                    className={
                      entry.errors > 0 ? 'text-rose-500' : 'opacity-60'
                    }
                  >
                    {entry.errors} err
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 justify-center">
            <button
              type="button"
              onClick={() => router.push('/')}
              className={`px-4 py-2 ${activeTheme.bg} hover:opacity-80 border ${activeTheme.border} text-xs rounded-lg font-bold transition-opacity cursor-pointer`}
            >
              ← Main Menu
            </button>
            <button
              type="button"
              onClick={handleStartFreshSession}
              className={`px-5 py-2 ${activeTheme.accentBtn} text-xs rounded-lg font-extrabold transition-all cursor-pointer`}
            >
              Start Fresh Session →
            </button>
          </div>
        </div>
      )}
    </ThemeBackdrop>
  );
}