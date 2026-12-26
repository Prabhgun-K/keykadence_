'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useTheme } from '@/context/ThemeContext';
import { TypingCanvas } from '@/components/engine/TypingCanvas';
import { SummaryCard } from '@/components/reports/SummaryCard';
import { ThemeSelector } from '@/components/ui/ThemeSelector';
import { AudioToggle } from '@/components/ui/AudioToggle';
import { generateSessionReport } from '@/lib/telemetry';
import { saveSessionToDatabase } from '@/lib/db';
import { generateRandomCombinations } from '@/lib/randomCombinations';
import syntaxData from '@/data/syntax.json';
import reportsData from '@/data/reports.json';
import proseData from '@/data/prose.json';
import { KeystrokeDataPoint, TypingSessionReport } from '@/types';
import { ThemeBackdrop } from '@/components/ui/ThemeBackdrop';


const SYNTAX_LANGUAGES = [
  { id: 'C', label: 'C', badge: 'Low-level & Pointers' },
  { id: 'C++', label: 'C++', badge: 'STL & Algorithms' },
  { id: 'Java', label: 'Java', badge: 'OOP & Collections' },
  { id: 'Python', label: 'Python', badge: 'Clean & Concise' },
  { id: 'C#', label: 'C#', badge: '.NET & Strongly Typed' },
  { id: 'JavaScript', label: 'JavaScript', badge: 'ES Modules & Async' },
  { id: 'TypeScript', label: 'TypeScript', badge: 'Types & Generics' },
] as const;

const DEMO_KEYS = ['K', 'E', 'Y', 'K', 'A', 'D', 'E', 'N', 'C', 'E'];

function normalizeCatalog(rawData: unknown): any[] {
  if (Array.isArray(rawData)) return rawData;
  if (rawData && typeof rawData === 'object') {
    const obj = rawData as Record<string, any>;
    return (
      obj.snippets ||
      obj.syntax ||
      obj.prose ||
      obj.reports ||
      obj.data ||
      []
    );
  }
  return [];
}

function shuffleIds(ids: string[], avoidFirst?: string): string[] {
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (avoidFirst && arr.length > 1 && arr[0] === avoidFirst) {
    [arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]];
  }
  return arr;
}

function KeyKadenceLogo() {
  return (
    <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center shrink-0 shadow-sm">
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="text-emerald-500"
      >
        <rect
          x="3"
          y="3"
          width="18"
          height="18"
          rx="4"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path
          d="M9 8V16M9 12L14.5 8M11 10.6L15 16"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export default function Home() {
  const syntaxQueuesRef = useRef<Record<string, string[]>>({});
  const [queueProgress, setQueueProgress] = useState<{
    position: number;
    total: number;
  } | null>(null);

  const router = useRouter();
  const {
    activeTheme,
    setActiveTheme,
    completedSessions,
    setCompletedSessions,
    selectedCategory,
    setSelectedCategory,
  } = useTheme();

  const [activeSnippet, setActiveSnippet] = useState<any | null>(null);
  const [selectedSyntaxLang, setSelectedSyntaxLang] = useState<string | null>(
    null
  );
  const [sessionReport, setSessionReport] =
    useState<TypingSessionReport | null>(null);
  const [modeView, setModeView] = useState<'home' | 'practice'>('home');
  const [pressedDemoKey, setPressedDemoKey] = useState<string | null>(null);
  const [mounted, setMounted] = useState<boolean>(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isTypingActive = Boolean(activeSnippet && !sessionReport);

  // Subtle interactive keycap pulse on the home screen when user presses keys
  useEffect(() => {
    if (modeView !== 'home' || activeSnippet) return;

    const handleLandingKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const upper = e.key.toUpperCase();
      if (upper.length === 1) {
        setPressedDemoKey(upper);
      }
    };

    const handleLandingKeyUp = () => {
      setPressedDemoKey(null);
    };

    window.addEventListener('keydown', handleLandingKey);
    window.addEventListener('keyup', handleLandingKeyUp);
    return () => {
      window.removeEventListener('keydown', handleLandingKey);
      window.removeEventListener('keyup', handleLandingKeyUp);
    };
  }, [modeView, activeSnippet]);

  // Allow pressing Escape during active typing to return to the selection menu
  useEffect(() => {
    if (!isTypingActive) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveSnippet(null);
      }
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isTypingActive]);

  const syntaxCatalog = normalizeCatalog(syntaxData);

  const getCategoryCatalog = (
    overrideCat?: 'syntax' | 'prose' | 'reports'
  ): any[] => {
    const target = overrideCat || selectedCategory;
    const rawData =
      target === 'prose'
        ? proseData
        : target === 'reports'
        ? reportsData
        : syntaxData;

    return normalizeCatalog(rawData);
  };

  const getSnippetsForLanguage = useCallback(
    (lang: string) => {
      return syntaxCatalog.filter(
        (item) => (item.language || '').toLowerCase() === lang.toLowerCase()
      );
    },
    [syntaxCatalog]
  );

  const launchRandomSyntaxForLanguage = useCallback(
    (lang: string, excludeId?: string) => {
      const pool = getSnippetsForLanguage(lang);
      if (pool.length === 0) return;

      let queue = syntaxQueuesRef.current[lang];
      if (!queue || queue.length === 0) {
        queue = shuffleIds(
          pool.map((item) => item.id),
          excludeId
        );
      }

      const [nextId, ...remaining] = queue;
      syntaxQueuesRef.current[lang] = remaining;

      const picked = pool.find((item) => item.id === nextId) || pool[0];
      setQueueProgress({
        position: pool.length - remaining.length,
        total: pool.length,
      });
      setSelectedCategory('syntax');
      setSelectedSyntaxLang(lang);
      setSessionReport(null);
      setModeView('practice');
      setActiveSnippet(picked);
    },
    [getSnippetsForLanguage, setSelectedCategory]
  );

  const launchQuickCatalogPiece = (cat: 'prose' | 'reports') => {
    const items = getCategoryCatalog(cat);
    if (items.length === 0) {
      setSelectedCategory(cat);
      setModeView('practice');
      return;
    }
    const randomItem = items[Math.floor(Math.random() * items.length)];
    setSelectedCategory(cat);
    setSelectedSyntaxLang(null);
    setQueueProgress(null);
    setSessionReport(null);
    setModeView('practice');
    setActiveSnippet(randomItem);
  };

  const launchRandomCombinations = () => {
    setSelectedCategory('random');
    setSelectedSyntaxLang(null);
    setQueueProgress(null);
    setSessionReport(null);
    setModeView('practice');
    setActiveSnippet({
      id: `random-${Date.now()}`,
      title: 'Random Keyboard Combinations',
      content: generateRandomCombinations(6, 8),
    });
  };

  const returnToMainMenu = () => {
    setActiveSnippet(null);
    setSessionReport(null);
    setSelectedSyntaxLang(null);
    setQueueProgress(null);
    setModeView('home');
  };

  const handleFinishSession = async (telemetry: KeystrokeDataPoint[]) => {
    const report = generateSessionReport(
      telemetry,
      'practice',
      selectedCategory || 'syntax'
    );
    setSessionReport(report);
    setCompletedSessions((prev) => prev + 1);
    await saveSessionToDatabase(report);
  };

  if (!mounted) {
    return <div className="min-h-screen bg-zinc-950" />;
  }

  // Distraction-Free Edge-to-Edge Active Typing Screen
    if (isTypingActive) {
    return (
      <main
        className={`min-h-screen w-full ${activeTheme.bg} ${activeTheme.text} transition-colors duration-300 font-mono`}
      >
        {selectedCategory === 'syntax' && activeSnippet?.question && (
          <div
            className={`w-full px-4 md:px-6 py-2.5 border-b ${activeTheme.surface} ${activeTheme.border} flex flex-wrap items-center justify-between gap-2 text-xs`}
          >
            <div className="flex flex-wrap items-center gap-2.5 min-w-0">
              <span
                className={`px-2 py-0.5 rounded border font-bold uppercase shrink-0 ${activeTheme.accentBadge}`}
              >
                {activeSnippet.language || selectedSyntaxLang}
              </span>
              {queueProgress && (
                <span className="px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-500 border border-cyan-500/20 font-bold shrink-0">
                  {queueProgress.position} / {queueProgress.total}
                </span>
              )}
              <span className="font-bold text-cyan-500 shrink-0">
                {activeSnippet.title}
              </span>
              <span className="opacity-40 hidden sm:inline">|</span>
              <span className="opacity-85 truncate sm:whitespace-normal">
                <strong className="opacity-70 mr-1">Task:</strong>
                {activeSnippet.question}
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                launchRandomSyntaxForLanguage(
                  activeSnippet.language || selectedSyntaxLang || 'TypeScript',
                  activeSnippet.id
                )
              }
              className="text-[11px] font-bold text-cyan-500 hover:underline shrink-0 cursor-pointer"
            >
              ↻ Skip / Next Question
            </button>
          </div>
        )}

        <TypingCanvas
          key={activeSnippet?.id || 'canvas'}
          textToType={
            activeSnippet?.content ||
            activeSnippet?.text ||
            activeSnippet?.code ||
            ''
          }
          onFinish={handleFinishSession}
          onExit={() => setActiveSnippet(null)}
        />
      </main>
    );
  }

  return (
    <ThemeBackdrop
      theme={activeTheme}
      header={
        <>
          <button
            type="button"
            onClick={returnToMainMenu}
            className="flex items-center gap-3 text-left cursor-pointer group"
          >
            <KeyKadenceLogo />
            <div>
              <div className="flex items-center gap-2">
                <h1
                  className={`text-xl font-extrabold tracking-tight ${activeTheme.accentText} group-hover:opacity-90 transition-opacity`}
                >
                  KeyKadence
                </h1>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded border font-bold ${activeTheme.accentBadge}`}
                >
                  v1.0
                </span>
              </div>
              <p className="text-xs opacity-70 mt-0.5">
                Synthetic Mechanical Audio & Real-time Telemetry
              </p>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-3">
            {completedSessions > 0 && (
              <div
                className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border ${activeTheme.surface} ${activeTheme.border}`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="opacity-70">Sessions:</span>
                <span className={`font-bold ${activeTheme.accentText}`}>
                  {completedSessions}
                </span>
              </div>
            )}

            <AudioToggle />

            <ThemeSelector
              activeTheme={activeTheme}
              onSelectTheme={setActiveTheme}
              completedSessions={completedSessions}
            />

            <button
              type="button"
              onClick={() => router.push('/game')}
              className={`px-4 py-2 ${activeTheme.accentBtn} font-extrabold rounded-lg text-xs transition-all shadow-lg cursor-pointer`}
            >
              Enter Arcade Campaign →
            </button>
          </div>
        </>
      }
      footer={<span>KeyKadence | React + Next.js + Web Audio API</span>}
    >
      {modeView === 'home' && !activeSnippet ? (
        <div className="space-y-8">
          {/* Hero Intro + Interactive Keycap Strip */}
          <section
            className={`${activeTheme.surface} border ${activeTheme.border} ${activeTheme.cardStyle} p-6 md:p-8 relative overflow-hidden transition-all`}
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="max-w-2xl">
                <div
                  className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-full border text-[11px] font-bold mb-3 ${activeTheme.accentBadge}`}
                >
                  <span>⚡</span>
                  <span>PRECISION KEYSTROKE TELEMETRY ENGINE</span>
                </div>
                <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight leading-snug">
                  Train syntax, prose, and muscle memory with{' '}
                  <span className={activeTheme.accentText}>
                    zero distractions
                  </span>
                  .
                </h2>
                <p className="text-xs md:text-sm opacity-75 mt-2.5 leading-relaxed">
                  Every keystroke is synthesized locally via the Web Audio API
                  and analyzed in real time for flight latency, weak digrams,
                  and pacing consistency.
                </p>

                {/* Feature Pills */}
                <div className="flex flex-wrap gap-2 mt-4 text-[11px] font-bold">
                  <span
                    className={`px-2.5 py-1 rounded-md border ${activeTheme.bg} ${activeTheme.border} opacity-85`}
                  >
                    🔊 Mechanical Switch Synth
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-md border ${activeTheme.bg} ${activeTheme.border} opacity-85`}
                  >
                    💻 7 Languages · 70 Drills
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-md border ${activeTheme.bg} ${activeTheme.border} opacity-85`}
                  >
                    🛡️ Adaptive Remediation
                  </span>
                </div>
              </div>

              {/* Tactile Keycap Visualizer */}
              <div
                className={`${activeTheme.bg} border ${activeTheme.border} rounded-xl p-4 shrink-0`}
              >
                <div className="flex items-center justify-between text-[10px] uppercase tracking-wider opacity-60 mb-2.5">
                  <span>Switch Deck</span>
                  <span>Type any key</span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {DEMO_KEYS.map((letter, index) => {
                    const isPressed = pressedDemoKey === letter;
                    return (
                      <button
                        key={`${letter}-${index}`}
                        type="button"
                        onMouseDown={() => setPressedDemoKey(letter)}
                        onMouseUp={() => setPressedDemoKey(null)}
                        onMouseLeave={() => setPressedDemoKey(null)}
                        className={`w-9 h-9 rounded-lg font-extrabold text-xs border transition-all flex items-center justify-center cursor-pointer select-none ${
                          isPressed
                            ? `translate-y-0.5 ${activeTheme.accentBtn} shadow-inner`
                            : `${activeTheme.surface} ${activeTheme.border} hover:opacity-90 shadow-[0_2px_0_0_rgba(16,185,129,0.25)]`
                        }`}
                      >
                        {letter}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Primary Mode Cards */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-bold opacity-60 uppercase tracking-widest">
                Choose Training Mode
              </h2>
              <span className="text-[11px] opacity-50">
                Press Esc anytime during a run to exit
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Free Practice Card */}
              <div
                className={`p-7 ${activeTheme.surface} border ${activeTheme.border} ${activeTheme.cardStyle} flex flex-col justify-between transition-all group`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center text-xl ${activeTheme.accentBadge}`}
                    >
                      🎯
                    </span>
                    <span
                      className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded border ${activeTheme.accentBadge}`}
                    >
                      Self-Paced Telemetry
                    </span>
                  </div>

                  <h3
                    className={`text-xl font-extrabold ${activeTheme.text} mb-2`}
                  >
                    Free Practice & Telemetry
                  </h3>
                  <p className="text-xs opacity-75 leading-relaxed mb-4">
                    Pick a language-specific code queue, full literary prose,
                    technical engineering reports, or procedural symbol drills.
                  </p>

                  <ul className="space-y-1.5 text-xs opacity-80 border-t border-current/10 pt-3">
                    <li className="flex items-center gap-2">
                      <span className={`${activeTheme.accentText} font-bold`}>
                        ✓
                      </span>
                      <span>
                        7 languages with problem briefs & exhaustive queues
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className={`${activeTheme.accentText} font-bold`}>
                        ✓
                      </span>
                      <span>
                        Weak key-triple latency breakdown after every run
                      </span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (!selectedCategory) setSelectedCategory('syntax');
                    setModeView('practice');
                  }}
                  className={`mt-6 w-full py-3 ${activeTheme.accentBtn} font-extrabold rounded-xl text-xs transition-all shadow-md cursor-pointer`}
                >
                  Launch Free Practice →
                </button>
              </div>

              {/* Adaptive Arcade Card */}
              <div
                className={`p-7 ${activeTheme.surface} border ${activeTheme.border} ${activeTheme.cardStyle} flex flex-col justify-between transition-all group`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-xl">
                      🕹️
                    </span>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded bg-cyan-500/10 text-cyan-500 border border-cyan-500/25">
                      10-Stage Gauntlet
                    </span>
                  </div>

                  <h3
                    className={`text-xl font-extrabold ${activeTheme.text} mb-2`}
                  >
                    Adaptive Arcade Campaign
                  </h3>
                  <p className="text-xs opacity-75 leading-relaxed mb-4">
                    Climb 10 escalating WPM & accuracy benchmarks with error
                    shields, digram remediation drills, and automatic step-down
                    coaching.
                  </p>

                  <ul className="space-y-1.5 text-xs opacity-80 border-t border-current/10 pt-3">
                    <li className="flex items-center gap-2">
                      <span className="text-cyan-500 font-bold">✓</span>
                      <span>
                        Jumbled General Bag or dedicated category tracks
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-cyan-500 font-bold">✓</span>
                      <span>
                        Session-only runs with optional persistent save toggle
                      </span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => router.push('/game')}
                  className="mt-6 w-full py-3 bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-extrabold rounded-xl text-xs transition-colors shadow-md cursor-pointer"
                >
                  Start Arcade Campaign →
                </button>
              </div>
            </div>
          </section>

          {/* Instant 1-Click Quick-Start Strip */}
          <section
            className={`${activeTheme.surface} border ${activeTheme.border} ${activeTheme.cardStyle} p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all`}
          >
            <div>
              <div
                className={`text-xs font-extrabold uppercase tracking-wider ${activeTheme.accentText}`}
              >
                ⚡ Instant Jump-In
              </div>
              <p className="text-xs opacity-70 mt-0.5">
                Skip the menus and launch a randomized drill immediately:
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => launchRandomSyntaxForLanguage('Python')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold border ${activeTheme.bg} ${activeTheme.border} ${activeTheme.accentText} hover:opacity-90 transition-all cursor-pointer`}
              >
                🐍 Python Syntax
              </button>
              <button
                type="button"
                onClick={() => launchRandomSyntaxForLanguage('TypeScript')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold border ${activeTheme.bg} ${activeTheme.border} hover:border-cyan-500/60 text-cyan-500 transition-all cursor-pointer`}
              >
                🔷 TypeScript Syntax
              </button>
              <button
                type="button"
                onClick={() => launchQuickCatalogPiece('prose')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold border ${activeTheme.bg} ${activeTheme.border} hover:opacity-90 transition-all cursor-pointer`}
              >
                📖 Literary Prose
              </button>
              <button
                type="button"
                onClick={launchRandomCombinations}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold border ${activeTheme.bg} border-amber-500/40 text-amber-400 hover:border-amber-400 transition-all cursor-pointer`}
              >
                ⚡ Random Combos
              </button>
            </div>
          </section>
        </div>
      ) : !activeSnippet ? (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-sm font-bold opacity-60 uppercase tracking-widest">
              {selectedCategory === 'syntax'
                ? 'Select Programming Language'
                : 'Select Full Piece'}{' '}
              —{' '}
              <span className={activeTheme.accentText}>
                {selectedCategory || 'syntax'}
              </span>
            </h2>
            <button
              type="button"
              onClick={returnToMainMenu}
              className="text-xs opacity-70 hover:opacity-100 transition-opacity cursor-pointer"
            >
              ← Back to Main Menu
            </button>
          </div>

          <div className="flex flex-wrap gap-2 mb-6">
            {(['syntax', 'prose', 'reports'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setSelectedSyntaxLang(null);
                  setQueueProgress(null);
                }}
                className={`px-4 py-2 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? activeTheme.accentBtn
                    : `${activeTheme.surface} opacity-70 hover:opacity-100 border ${activeTheme.border}`
                }`}
              >
                {cat}
              </button>
            ))}

            <button
              type="button"
              onClick={launchRandomCombinations}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                selectedCategory === 'random'
                  ? 'bg-amber-500 text-zinc-950'
                  : `${activeTheme.surface} opacity-80 hover:opacity-100 border border-amber-500/40 text-amber-400`
              }`}
            >
              ⚡ Random Combinations
            </button>
          </div>

          {selectedCategory === 'syntax' ? (
            <div>
              <p className="text-xs opacity-70 mb-4">
                Pick a language to launch a shuffled queue of challenges with
                each problem description displayed above the code.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {SYNTAX_LANGUAGES.map((lang) => {
                  const count = getSnippetsForLanguage(lang.id).length;
                  const disabled = count === 0;

                  return (
                    <button
                      key={lang.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => launchRandomSyntaxForLanguage(lang.id)}
                      className={`p-5 text-left border transition-all flex flex-col justify-between gap-3 ${
                        disabled
                          ? `opacity-40 ${activeTheme.surface} ${activeTheme.border} ${activeTheme.cardStyle} cursor-not-allowed`
                          : `${activeTheme.surface} ${activeTheme.border} ${activeTheme.cardStyle} hover:-translate-y-0.5 cursor-pointer`
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <span
                          className={`text-lg font-extrabold ${activeTheme.accentText}`}
                        >
                          {lang.label}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-500 font-bold">
                          {count} {count === 1 ? 'problem' : 'problems'}
                        </span>
                      </div>
                      <div>
                        <div className="text-xs opacity-75">{lang.badge}</div>
                        <div className="text-[11px] font-bold text-cyan-500 mt-2">
                          {disabled
                            ? 'Add snippets to syntax.json'
                            : 'Launch Queue →'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {getCategoryCatalog().map((item: any, idx: number) => {
                const fullText = item.content || item.text || item.code || '';
                const wordCount = fullText
                  .trim()
                  .split(/\s+/)
                  .filter(Boolean).length;

                return (
                  <button
                    key={item.id || idx}
                    type="button"
                    onClick={() => {
                      setActiveSnippet(item);
                      setSessionReport(null);
                    }}
                    className={`p-5 ${activeTheme.surface} hover:opacity-95 border ${activeTheme.border} ${activeTheme.cardStyle} text-left transition-all cursor-pointer flex flex-col justify-between gap-2`}
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div>
                        <div className={`font-bold text-sm ${activeTheme.text}`}>
                          {item.title || item.name || `Piece ${idx + 1}`}
                        </div>
                        {item.author && (
                          <div
                            className={`text-xs font-semibold mt-0.5 ${activeTheme.accentText}`}
                          >
                            By {item.author}
                          </div>
                        )}
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-500 font-bold shrink-0">
                        {wordCount} words
                      </span>
                    </div>
                    <div className="text-xs opacity-60 mt-1 line-clamp-2 leading-relaxed">
                      {fullText}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div>
          <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
            <div>
              <h2
                className={`text-sm font-bold uppercase tracking-widest ${activeTheme.accentText}`}
              >
                Session Telemetry Report
              </h2>
              {selectedCategory === 'syntax' && activeSnippet?.title && (
                <p className="text-xs opacity-70 mt-0.5">
                  {activeSnippet.language || selectedSyntaxLang} —{' '}
                  {activeSnippet.title}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={returnToMainMenu}
                className={`px-4 py-2 ${activeTheme.surface} hover:opacity-85 border ${activeTheme.border} rounded-lg text-xs font-bold transition-opacity cursor-pointer`}
              >
                ← Return to Main Menu
              </button>

              {selectedCategory === 'syntax' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setSessionReport(null);
                      setActiveSnippet(null);
                    }}
                    className={`px-4 py-2 ${activeTheme.surface} hover:opacity-85 border border-cyan-500/40 text-cyan-500 rounded-lg text-xs font-bold transition-opacity cursor-pointer`}
                  >
                    Change Language
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      launchRandomSyntaxForLanguage(
                        selectedSyntaxLang ||
                          activeSnippet?.language ||
                          'TypeScript',
                        activeSnippet?.id
                      )
                    }
                    className={`px-4 py-2 ${activeTheme.accentBtn} rounded-lg text-xs font-extrabold transition-all cursor-pointer`}
                  >
                    Next Question →
                  </button>
                </>
              )}

              {selectedCategory === 'random' && (
                <button
                  type="button"
                  onClick={launchRandomCombinations}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-zinc-950 rounded-lg text-xs font-extrabold transition-colors cursor-pointer"
                >
                  ↻ Next Random Drill
                </button>
              )}

              {(selectedCategory === 'prose' ||
                selectedCategory === 'reports') && (
                <button
                  type="button"
                  onClick={() => setSessionReport(null)}
                  className={`px-4 py-2 ${activeTheme.accentBtn} rounded-lg text-xs font-extrabold transition-all cursor-pointer`}
                >
                  ↻ Type Again
                </button>
              )}
            </div>
          </div>
          {sessionReport && (
            <SummaryCard
              report={sessionReport}
              onRestart={() => {
                if (selectedCategory === 'random') {
                  launchRandomCombinations();
                } else if (selectedCategory === 'syntax') {
                  launchRandomSyntaxForLanguage(
                    selectedSyntaxLang ||
                      activeSnippet?.language ||
                      'TypeScript',
                    activeSnippet?.id
                  );
                } else {
                  setSessionReport(null);
                }
              }}
            />
          )}
        </div>
      )}
    </ThemeBackdrop>
  );
}