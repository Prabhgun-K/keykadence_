'use client';

import { useState, useRef, useEffect } from 'react';
import { THEMES, ThemeConfig } from '@/context/ThemeContext';

interface ThemeSelectorProps {
  activeTheme: ThemeConfig;
  onSelectTheme: (theme: ThemeConfig) => void;
  completedSessions?: number;
}

export function ThemeSelector({
  activeTheme,
  onSelectTheme,
}: ThemeSelectorProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open]);

  const groups: { key: ThemeConfig['group']; label: string }[] = [
    { key: 'core', label: 'Core Modes' },
    { key: 'nature', label: '🌿 Nature Worlds' },
    { key: 'cartoon', label: '🎨 Cartoon & Stylized' },
  ];

  const renderSwatchDots = (swatches: [string, string, string]) => (
    <span className="inline-flex items-center -space-x-1 shrink-0">
      {swatches.map((hex, i) => (
        <span
          key={`${hex}-${i}`}
          style={{ backgroundColor: hex }}
          className="w-3 h-3 rounded-full border border-black/25 shadow-xs"
        />
      ))}
    </span>
  );

  const renderOption = (theme: ThemeConfig) => {
    const isSelected = activeTheme.id === theme.id;

    return (
      <button
        key={theme.id}
        type="button"
        onClick={() => {
          onSelectTheme(theme);
          setOpen(false);
        }}
        className={`w-full px-3 py-2 rounded-lg text-left text-xs flex items-center justify-between gap-2 transition-all cursor-pointer ${
          isSelected
            ? `${activeTheme.accentBadge} border font-bold`
            : 'hover:bg-current/5 border border-transparent opacity-85 hover:opacity-100'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {renderSwatchDots(theme.swatches)}
          <span className="truncate">{theme.name}</span>
        </div>
        <span className="text-[10px] opacity-65 shrink-0 font-semibold">
          {isSelected ? '✓ Active' : theme.tag}
        </span>
      </button>
    );
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Select color theme"
        className={`px-3.5 py-2 ${activeTheme.surface} hover:opacity-90 border ${activeTheme.border} rounded-lg text-xs font-bold flex items-center gap-2.5 transition-all cursor-pointer shadow-xs`}
      >
        {renderSwatchDots(activeTheme.swatches)}
        <span className="max-w-[140px] truncate">{activeTheme.name}</span>
        <span className="opacity-60 text-[10px]">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div
          className={`absolute right-0 mt-2 w-76 ${activeTheme.surface} ${activeTheme.text} border ${activeTheme.border} rounded-2xl p-3 shadow-2xl z-50 max-h-[75vh] overflow-y-auto space-y-3`}
        >
          {groups.map((grp, idx) => (
            <div
              key={grp.key}
              className={
                idx > 0 ? `border-t ${activeTheme.border} pt-2.5` : undefined
              }
            >
              <div className="px-2 pb-1.5 text-[10px] font-extrabold uppercase tracking-wider opacity-60">
                {grp.label}
              </div>
              <div className="space-y-1">
                {THEMES.filter((t) => t.group === grp.key).map(renderOption)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}