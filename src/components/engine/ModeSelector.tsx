// src/components/engine/ModeSelector.tsx

'use client';

import React from 'react';

interface ModeSelectorProps {
  selectedCategory: string;
  onSelectCategory: (category: 'syntax' | 'reports' | 'prose') => void;
}

export const ModeSelector: React.FC<ModeSelectorProps> = ({
  selectedCategory,
  onSelectCategory,
}) => {
  const categories = [
    { id: 'syntax', label: 'Code Syntax', desc: 'Brackets, symbols, and indentation' },
    { id: 'reports', label: 'Research Papers', desc: 'Formal vocabulary and numbers' },
    { id: 'prose', label: 'Prose & Sonnets', desc: 'Poetry and classical literature' },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl mx-auto mb-6">
      {categories.map((cat) => {
        const isActive = selectedCategory === cat.id;
        return (
          <button
            key={cat.id}
            onClick={() => onSelectCategory(cat.id as 'syntax' | 'reports' | 'prose')}
            className={`p-4 rounded-xl border text-left transition-all ${
              isActive
                ? 'bg-zinc-800 border-cyan-500 shadow-lg shadow-cyan-950/30'
                : 'bg-zinc-900/60 border-zinc-800 hover:border-zinc-700'
            }`}
          >
            <div className={`font-bold font-mono text-sm ${isActive ? 'text-cyan-400' : 'text-zinc-200'}`}>
              {cat.label}
            </div>
            <div className="text-xs text-zinc-400 mt-1">{cat.desc}</div>
          </button>
        );
      })}
    </div>
  );
};