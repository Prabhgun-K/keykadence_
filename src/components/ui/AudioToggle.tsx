'use client';

import React, { useState, useEffect } from 'react';
import { useTheme } from '@/context/ThemeContext';

const AUDIO_STORAGE_KEY = 'typing_engine_muted';
const AUDIO_EVENT_NAME = 'typing_engine_audio_change';

export function getIsAudioMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(AUDIO_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export const AudioToggle = ({ compact = false }: { compact?: boolean }) => {
  const { activeTheme } = useTheme();
  const [isMuted, setIsMuted] = useState<boolean>(false);

  useEffect(() => {
    setIsMuted(getIsAudioMuted());

    const handleSync = () => {
      setIsMuted(getIsAudioMuted());
    };

    window.addEventListener(AUDIO_EVENT_NAME, handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener(AUDIO_EVENT_NAME, handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const toggleAudio = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    try {
      localStorage.setItem(AUDIO_STORAGE_KEY, String(nextMuted));
      window.dispatchEvent(new Event(AUDIO_EVENT_NAME));
    } catch {
      // Ignore storage errors
    }
  };

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggleAudio}
        title={isMuted ? 'Unmute Keystroke Audio' : 'Mute Keystroke Audio'}
        className={`px-2.5 py-1 rounded text-xs font-mono font-bold border transition-all cursor-pointer ${
          isMuted
            ? `${activeTheme.surface} ${activeTheme.border} text-rose-500 opacity-80 hover:opacity-100`
            : `${activeTheme.surface} ${activeTheme.border} text-emerald-500 hover:opacity-90`
        }`}
      >
        {isMuted ? '🔇 Audio Off' : '🔊 Audio On'}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleAudio}
      title={isMuted ? 'Unmute Keystroke Audio' : 'Mute Keystroke Audio'}
      className={`px-3.5 py-2 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
        isMuted
          ? `${activeTheme.surface} ${activeTheme.border} text-rose-500 opacity-85 hover:opacity-100`
          : `${activeTheme.surface} ${activeTheme.border} text-emerald-500 hover:opacity-90`
      }`}
    >
      <span>{isMuted ? '🔇' : '🔊'}</span>
      <span>{isMuted ? 'Audio Off' : 'Audio On'}</span>
    </button>
  );
};