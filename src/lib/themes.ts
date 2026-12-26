// src/lib/themes.ts

export interface Theme {
  id: string;
  name: string;
  bg: string;
  surface: string;
  text: string;
  accent: string;
  border: string;
  unlockThreshold?: number; // Optional unlock milestone
}

export const BASE_MODE_THEMES: Theme[] = [
  {
    id: 'system',
    name: 'System Default',
    bg: 'bg-zinc-950 dark:bg-zinc-950 light:bg-zinc-50',
    surface: 'bg-zinc-900',
    text: 'text-zinc-100',
    accent: 'bg-cyan-500',
    border: 'border-zinc-800',
  },
  {
    id: 'dark',
    name: 'Dark Mode',
    bg: 'bg-zinc-950',
    surface: 'bg-zinc-900',
    text: 'text-zinc-100',
    accent: 'bg-cyan-400',
    border: 'border-zinc-800',
  },
  {
    id: 'light',
    name: 'Light Mode',
    bg: 'bg-zinc-100',
    surface: 'bg-white',
    text: 'text-zinc-900',
    accent: 'bg-cyan-600',
    border: 'border-zinc-300',
  },
];

export const CUSTOM_PRESET_THEMES: Theme[] = [
  {
    id: 'cyberpunk',
    name: 'Cyberpunk Neon',
    bg: 'bg-slate-950',
    surface: 'bg-slate-900',
    text: 'text-pink-400',
    accent: 'bg-yellow-400',
    border: 'border-pink-900/50',
    unlockThreshold: 0,
  },
  {
    id: 'monokai',
    name: 'Monokai Pro',
    bg: 'bg-stone-950',
    surface: 'bg-stone-900',
    text: 'text-emerald-400',
    accent: 'bg-amber-400',
    border: 'border-stone-800',
    unlockThreshold: 2,
  },
  {
    id: 'synthwave',
    name: 'Synthwave 84',
    bg: 'bg-purple-950',
    surface: 'bg-purple-900/80',
    text: 'text-fuchsia-300',
    accent: 'bg-cyan-400',
    border: 'border-fuchsia-900/60',
    unlockThreshold: 5,
  },
];

export const THEMES: Theme[] = [...BASE_MODE_THEMES, ...CUSTOM_PRESET_THEMES];