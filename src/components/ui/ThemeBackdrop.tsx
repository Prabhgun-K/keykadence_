'use client';

import React from 'react';
import { ThemeConfig } from '@/context/ThemeContext';

interface ThemeBackdropProps {
  theme: ThemeConfig;
  header: React.ReactNode;
  children: React.ReactNode;
  footer: React.ReactNode;
}

function SceneArt({ scene }: { scene: ThemeConfig['scene'] }) {
  if (scene === 'none') {
    return (
      <div className="mx-auto -mt-32 w-[680px] h-[260px] rounded-full bg-emerald-500/10 blur-3xl" />
    );
  }

  if (scene === 'forest') {
    return (
      <>
        <div
          className="absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 15%, rgba(52, 211, 153, 0.22), transparent 45%), radial-gradient(circle at 80% 10%, rgba(16, 185, 129, 0.16), transparent 40%)',
          }}
        />
        {/* Layered Pine Tree Silhouettes at Bottom */}
        <svg
          viewBox="0 0 1440 220"
          preserveAspectRatio="none"
          className="absolute bottom-0 inset-x-0 w-full h-44 text-[#193327] opacity-70"
        >
          <path
            fill="currentColor"
            d="M0,220 L0,170 L45,115 L85,165 L130,90 L180,165 L230,105 L285,175 L340,85 L400,170 L460,110 L520,175 L590,80 L660,170 L730,115 L800,175 L870,95 L940,170 L1010,110 L1080,175 L1150,85 L1220,170 L1290,105 L1360,170 L1440,110 L1440,220 Z"
          />
        </svg>
      </>
    );
  }

  if (scene === 'sakura') {
    return (
      <>
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at 85% 12%, rgba(244, 114, 182, 0.22), transparent 45%), radial-gradient(circle at 15% 80%, rgba(251, 207, 232, 0.45), transparent 50%)',
          }}
        />
        {/* Floating Cherry Blossom Petals */}
        <svg
          viewBox="0 0 1200 600"
          className="absolute inset-0 w-full h-full opacity-55"
        >
          {[
            [120, 90, 15],
            [280, 180, -25],
            [490, 70, 40],
            [740, 140, -15],
            [980, 95, 30],
            [1090, 240, -35],
            [190, 420, 20],
            [880, 460, -20],
            [620, 340, 50],
          ].map(([cx, cy, rot], idx) => (
            <ellipse
              key={idx}
              cx={cx}
              cy={cy}
              rx="10"
              ry="5"
              transform={`rotate(${rot} ${cx} ${cy})`}
              fill="#f472b6"
            />
          ))}
        </svg>
      </>
    );
  }

  if (scene === 'ocean') {
    return (
      <>
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 0%, rgba(56, 189, 248, 0.22), transparent 55%)',
          }}
        />
        <svg
          viewBox="0 0 1440 200"
          preserveAspectRatio="none"
          className="absolute bottom-0 inset-x-0 w-full h-40 text-[#12384a] opacity-75"
        >
          <path
            fill="currentColor"
            d="M0,120 C240,180 480,60 720,120 C960,180 1200,60 1440,120 L1440,200 L0,200 Z"
          />
          <path
            fill="#1a4e66"
            opacity="0.6"
            d="M0,150 C320,90 640,200 960,140 C1200,100 1340,150 1440,145 L1440,200 L0,200 Z"
          />
        </svg>
      </>
    );
  }

  if (scene === 'sunset') {
    return (
      <>
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 25%, rgba(251, 146, 60, 0.25), rgba(225, 29, 72, 0.08) 45%, transparent 70%)',
          }}
        />
        <svg
          viewBox="0 0 1440 200"
          preserveAspectRatio="none"
          className="absolute bottom-0 inset-x-0 w-full h-36 text-[#3b1d15] opacity-80"
        >
          <path
            fill="currentColor"
            d="M0,200 L0,130 L180,130 L220,95 L390,95 L430,140 L760,140 L810,85 L1040,85 L1090,135 L1440,135 L1440,200 Z"
          />
        </svg>
      </>
    );
  }

  if (scene === 'comic') {
    return (
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'radial-gradient(#18181b 1.35px, transparent 1.35px)',
          backgroundSize: '18px 18px',
        }}
      />
    );
  }

  if (scene === 'pixel') {
    return (
      <>
        {/* Subtle 8-bit Pixel Grid */}
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(93, 104, 153, 0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(93, 104, 153, 0.35) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />
        {/* Blocky Pixel Clouds */}
        <svg
          viewBox="0 0 1200 260"
          className="absolute top-12 inset-x-0 w-full h-44 text-[#3b4269] opacity-55"
        >
          <path
            fill="currentColor"
            d="M120,80 h60 v-20 h60 v20 h40 v40 h-160 z M840,60 h80 v-20 h60 v20 h60 v40 h-200 z"
          />
        </svg>
      </>
    );
  }

  if (scene === 'lofi') {
    return (
      <>
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at 78% 18%, rgba(244, 114, 182, 0.25), transparent 40%), radial-gradient(circle at 20% 25%, rgba(129, 140, 248, 0.2), transparent 45%)',
          }}
        />
        {/* Crescent Moon & Twinkling Stars */}
        <svg
          viewBox="0 0 1200 400"
          className="absolute inset-0 w-full h-80 opacity-65"
        >
          <circle cx="960" cy="75" r="28" fill="#fde68a" opacity="0.85" />
          <circle cx="972" cy="68" r="24" fill="#16132b" />
          {[
            [140, 60],
            [310, 110],
            [520, 50],
            [710, 95],
            [840, 45],
            [1110, 120],
            [210, 180],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="2" fill="#f5d0fe" />
          ))}
        </svg>
      </>
    );
  }

  if (scene === 'clouds') {
    return (
      <svg
        viewBox="0 0 1440 240"
        preserveAspectRatio="none"
        className="absolute bottom-0 inset-x-0 w-full h-44 text-white opacity-85"
      >
        <path
          fill="currentColor"
          d="M0,240 L0,165 Q90,115 180,160 Q280,95 400,155 Q520,105 640,160 Q780,90 920,155 Q1060,100 1190,160 Q1320,115 1440,160 L1440,240 Z"
        />
      </svg>
    );
  }

  return null;
}

export function ThemeBackdrop({
  theme,
  header,
  children,
  footer,
}: ThemeBackdropProps) {
  return (
    <div
      className={`min-h-screen w-full ${theme.bg} ${theme.text} transition-colors duration-300 font-mono relative`}
    >
      {/* Full-Viewport Decorative Background Layer (z-0, non-interactive) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <SceneArt scene={theme.scene} />
      </div>

      {/* Centered Content Column */}
      <div className="min-h-screen p-6 max-w-6xl mx-auto flex flex-col justify-between relative">
        {/* Header always at z-30 so ThemeSelector dropdown renders above everything */}
        <header
          className={`relative z-30 flex flex-wrap justify-between items-center gap-4 pb-6 border-b ${theme.border}`}
        >
          {header}
        </header>

        {/* Main View at z-10 */}
        <main className="relative z-10 my-8">{children}</main>

        {/* Footer at z-10 */}
        <footer
          className={`relative z-10 text-center text-xs opacity-60 pt-6 border-t ${theme.border}`}
        >
          {footer}
        </footer>
      </div>
    </div>
  );
}