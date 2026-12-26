'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
} from 'react';

export type CategoryType = 'syntax' | 'prose' | 'reports' | 'random';

export type ThemeSceneType =
  | 'none'
  | 'forest'
  | 'sakura'
  | 'ocean'
  | 'sunset'
  | 'comic'
  | 'pixel'
  | 'lofi'
  | 'clouds';

export interface ThemeConfig {
  id: string;
  name: string;
  tag: string;
  group: 'core' | 'nature' | 'cartoon';
  scene: ThemeSceneType;
  bg: string;
  surface: string;
  text: string;
  border: string;
  cardStyle: string;
  accentText: string;
  accentBtn: string;
  accentBadge: string;
  swatches: [string, string, string];
  unlockSessions?: number;
}

const LIGHT_BASE: ThemeConfig = {
  id: 'light',
  name: 'Daylight Paper',
  tag: 'Clean Light',
  group: 'core',
  scene: 'none',
  bg: 'bg-[#f8fafc]',
  surface: 'bg-[#ffffff]',
  text: 'text-[#0f172a]',
  border: 'border-[#cbd5e1]',
  cardStyle: 'rounded-2xl shadow-sm',
  accentText: 'text-emerald-600',
  accentBtn: 'bg-emerald-600 hover:bg-emerald-500 text-white',
  accentBadge: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30',
  swatches: ['#f8fafc', '#ffffff', '#059669'],
  unlockSessions: 0,
};

const DARK_BASE: ThemeConfig = {
  id: 'dark',
  name: 'Obsidian Studio',
  tag: 'Classic Dark',
  group: 'core',
  scene: 'none',
  bg: 'bg-[#09090b]',
  surface: 'bg-[#18181b]',
  text: 'text-[#f4f4f5]',
  border: 'border-[#27272a]',
  cardStyle: 'rounded-2xl shadow-xl',
  accentText: 'text-emerald-500',
  accentBtn: 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950',
  accentBadge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  swatches: ['#09090b', '#18181b', '#10b981'],
  unlockSessions: 0,
};

export const THEMES: ThemeConfig[] = [
  // --- CORE MODES ---
  {
    id: 'system',
    name: 'System Default',
    tag: 'Auto OS',
    group: 'core',
    scene: 'none',
    bg: DARK_BASE.bg,
    surface: DARK_BASE.surface,
    text: DARK_BASE.text,
    border: DARK_BASE.border,
    cardStyle: DARK_BASE.cardStyle,
    accentText: DARK_BASE.accentText,
    accentBtn: DARK_BASE.accentBtn,
    accentBadge: DARK_BASE.accentBadge,
    swatches: ['#09090b', '#f8fafc', '#10b981'],
    unlockSessions: 0,
  },
  LIGHT_BASE,
  DARK_BASE,

  // --- NATURE WORLDS ---
  {
    id: 'misty-forest',
    name: 'Misty Pine Canopy',
    tag: 'Woodland',
    group: 'nature',
    scene: 'forest',
    bg: 'bg-[#0d1914]',
    surface: 'bg-[#14261e]/90 backdrop-blur-md',
    text: 'text-[#e2f1e8]',
    border: 'border-[#2a4d3d]',
    cardStyle: 'rounded-2xl shadow-xl',
    accentText: 'text-[#6ee7b7]',
    accentBtn: 'bg-[#34d399] hover:bg-[#6ee7b7] text-[#062419]',
    accentBadge: 'bg-[#34d399]/15 text-[#6ee7b7] border-[#34d399]/35',
    swatches: ['#0d1914', '#14261e', '#34d399'],
    unlockSessions: 0,
  },
  {
    id: 'sakura-garden',
    name: 'Kyoto Sakura Drift',
    tag: 'Blossom',
    group: 'nature',
    scene: 'sakura',
    bg: 'bg-[#fff5f7]',
    surface: 'bg-[#ffffff]/90 backdrop-blur-md',
    text: 'text-[#3b1826]',
    border: 'border-[#f9c6d4]',
    cardStyle: 'rounded-2xl shadow-md',
    accentText: 'text-[#db2777]',
    accentBtn: 'bg-[#ec4899] hover:bg-[#db2777] text-white',
    accentBadge: 'bg-[#ec4899]/10 text-[#be185d] border-[#ec4899]/30',
    swatches: ['#fff5f7', '#ffffff', '#ec4899'],
    unlockSessions: 0,
  },
  {
    id: 'coral-lagoon',
    name: 'Deep Coral Lagoon',
    tag: 'Oceanic',
    group: 'nature',
    scene: 'ocean',
    bg: 'bg-[#071921]',
    surface: 'bg-[#0d2836]/90 backdrop-blur-md',
    text: 'text-[#dff6ff]',
    border: 'border-[#1b4960]',
    cardStyle: 'rounded-2xl shadow-xl',
    accentText: 'text-[#38bdf8]',
    accentBtn: 'bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#06202e]',
    accentBadge: 'bg-[#38bdf8]/15 text-[#7dd3fc] border-[#38bdf8]/35',
    swatches: ['#071921', '#0d2836', '#38bdf8'],
    unlockSessions: 0,
  },
  {
    id: 'canyon-sunset',
    name: 'Amber Canyon Dusk',
    tag: 'Golden Hour',
    group: 'nature',
    scene: 'sunset',
    bg: 'bg-[#1f110d]',
    surface: 'bg-[#2e1913]/90 backdrop-blur-md',
    text: 'text-[#fde8dc]',
    border: 'border-[#5c3024]',
    cardStyle: 'rounded-2xl shadow-xl',
    accentText: 'text-[#fb923c]',
    accentBtn: 'bg-[#fb923c] hover:bg-[#fdba74] text-[#291008]',
    accentBadge: 'bg-[#fb923c]/15 text-[#fdba74] border-[#fb923c]/35',
    swatches: ['#1f110d', '#2e1913', '#fb923c'],
    unlockSessions: 0,
  },

  // --- CARTOON & STYLIZED ---
  {
    id: 'comic-pop',
    name: 'Comic Halftone Pop',
    tag: 'Ink & Dots',
    group: 'cartoon',
    scene: 'comic',
    bg: 'bg-[#fef08a]',
    surface: 'bg-[#ffffff]',
    text: 'text-[#18181b]',
    border: 'border-[#18181b] border-2',
    cardStyle: 'rounded-xl shadow-[4px_4px_0px_#18181b]',
    accentText: 'text-[#e11d48]',
    accentBtn:
      'bg-[#fb7185] hover:bg-[#f43f5e] text-[#18181b] border-2 border-[#18181b] shadow-[3px_3px_0px_#18181b]',
    accentBadge: 'bg-[#38bdf8] text-[#18181b] border-2 border-[#18181b]',
    swatches: ['#fef08a', '#ffffff', '#fb7185'],
    unlockSessions: 0,
  },
  {
    id: 'pixel-quest',
    name: '8-Bit Arcade Quest',
    tag: 'Retro RPG',
    group: 'cartoon',
    scene: 'pixel',
    bg: 'bg-[#1a1c2c]',
    surface: 'bg-[#292d47]',
    text: 'text-[#f4f4f4]',
    border: 'border-[#5d6899] border-2',
    cardStyle: 'rounded-none shadow-[4px_4px_0px_#0f101a]',
    accentText: 'text-[#ffcd75]',
    accentBtn:
      'bg-[#38b764] hover:bg-[#4cd17b] text-[#11181c] border-2 border-[#11181c] shadow-[3px_3px_0px_#0f101a]',
    accentBadge: 'bg-[#ffcd75]/20 text-[#ffcd75] border-[#ffcd75]/50',
    swatches: ['#1a1c2c', '#38b764', '#ffcd75'],
    unlockSessions: 0,
  },
  {
    id: 'lofi-anime',
    name: 'Lo-Fi Rooftop Night',
    tag: 'Anime Chill',
    group: 'cartoon',
    scene: 'lofi',
    bg: 'bg-[#16132b]',
    surface: 'bg-[#231e42]/90 backdrop-blur-md',
    text: 'text-[#ede9fe]',
    border: 'border-[#4c3f82]',
    cardStyle: 'rounded-2xl shadow-xl',
    accentText: 'text-[#f472b6]',
    accentBtn: 'bg-[#f472b6] hover:bg-[#f9a8d4] text-[#1f1029]',
    accentBadge: 'bg-[#c084fc]/20 text-[#e879f9] border-[#c084fc]/40',
    swatches: ['#16132b', '#231e42', '#f472b6'],
    unlockSessions: 0,
  },
  {
    id: 'pastel-cloudland',
    name: 'Pastel Sky Kingdom',
    tag: 'Daydream',
    group: 'cartoon',
    scene: 'clouds',
    bg: 'bg-[#e0f2fe]',
    surface: 'bg-[#ffffff]/95',
    text: 'text-[#1e293b]',
    border: 'border-[#7dd3fc] border-2',
    cardStyle: 'rounded-3xl shadow-[0_6px_0_#bae6fd]',
    accentText: 'text-[#0284c7]',
    accentBtn: 'bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#082f49]',
    accentBadge: 'bg-[#fef08a] text-[#854d0e] border-[#fde047]',
    swatches: ['#e0f2fe', '#ffffff', '#38bdf8'],
    unlockSessions: 0,
  },
];

interface ThemeContextValue {
  activeTheme: ThemeConfig;
  selectedThemeId: string;
  setActiveTheme: (theme: ThemeConfig) => void;
  completedSessions: number;
  setCompletedSessions: React.Dispatch<React.SetStateAction<number>>;
  selectedCategory: CategoryType;
  setSelectedCategory: React.Dispatch<React.SetStateAction<CategoryType>>;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);
const THEME_STORAGE_KEY = 'keykadence_theme_id';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [selectedThemeId, setSelectedThemeId] = useState<string>('system');
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(true);
  const [completedSessions, setCompletedSessions] = useState<number>(0);
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryType>('syntax');

  useEffect(() => {
    try {
      const savedId = localStorage.getItem(THEME_STORAGE_KEY);
      if (savedId && THEMES.some((t) => t.id === savedId)) {
        setSelectedThemeId(savedId);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    setSystemPrefersDark(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setSystemPrefersDark(e.matches);
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const setActiveTheme = (theme: ThemeConfig) => {
    setSelectedThemeId(theme.id);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme.id);
    } catch {
      // Ignore storage errors
    }
  };

  const activeTheme = useMemo<ThemeConfig>(() => {
    if (selectedThemeId === 'system') {
      const resolved = systemPrefersDark ? DARK_BASE : LIGHT_BASE;
      return {
        ...resolved,
        id: 'system',
        name: `System (${systemPrefersDark ? 'Dark' : 'Light'})`,
        tag: 'Auto OS',
        group: 'core',
        swatches: ['#09090b', '#f8fafc', '#10b981'],
      };
    }
    return THEMES.find((t) => t.id === selectedThemeId) || DARK_BASE;
  }, [selectedThemeId, systemPrefersDark]);

  // Keep <body> synced so overscroll and viewport edges never show mismatched black bars
  useEffect(() => {
    document.body.className = `${activeTheme.bg} ${activeTheme.text} transition-colors duration-300 antialiased`;
  }, [activeTheme]);

  return (
    <ThemeContext.Provider
      value={{
        activeTheme,
        selectedThemeId,
        setActiveTheme,
        completedSessions,
        setCompletedSessions,
        selectedCategory,
        setSelectedCategory,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}