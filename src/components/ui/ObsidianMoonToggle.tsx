'use client';

import React, { useEffect, useId, useRef } from 'react';
import {
  ACCENT_PALETTES,
  type ToggleAccent,
  type ToggleBackdrop,
} from '@/features/theme/theme-config';
import { useThemeSettings } from '@/features/theme/ThemeProvider';

const MOON_PATH =
  'M 276.46 152.73 A 22.5 22.5 0 0 0 306.86 185.89 A 27.5 27.5 0 1 1 276.46 152.73 Z';
const DIAGONAL_GLASS_PATH = 'M 145 112 L 326 112 L 214 248 L 145 248 Z';
const TOP_LEFT_BLOOM = 'M 164 148 A 62 62 0 0 1 214 118 L 268 118';
const BOT_RIGHT_BLOOM = 'M 302 242 L 346 242 A 62 62 0 0 0 396 212';

let sharedAudioCtx: AudioContext | null = null;

function playToggleHardwareAudio(turningOn: boolean) {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    const ctx = sharedAudioCtx;
    const now = ctx.currentTime;

    const oscClick = ctx.createOscillator();
    const gainClick = ctx.createGain();
    oscClick.type = 'triangle';
    oscClick.frequency.setValueAtTime(turningOn ? 185 : 240, now);
    oscClick.frequency.exponentialRampToValueAtTime(turningOn ? 62 : 95, now + 0.048);
    gainClick.gain.setValueAtTime(0.12, now);
    gainClick.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    oscClick.connect(gainClick);
    gainClick.connect(ctx.destination);
    oscClick.start(now);
    oscClick.stop(now + 0.06);

    if (turningOn) {
      const chime = ctx.createOscillator();
      const cGain = ctx.createGain();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(660, now + 0.08);
      chime.frequency.exponentialRampToValueAtTime(988, now + 0.3);
      cGain.gain.setValueAtTime(0.0001, now + 0.08);
      cGain.gain.linearRampToValueAtTime(0.036, now + 0.16);
      cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);
      chime.connect(cGain);
      cGain.connect(ctx.destination);
      chime.start(now + 0.08);
      chime.stop(now + 0.58);
    }
  } catch {
    // Ignore autoplay restriction or missing Web Audio API
  }
}

export interface ObsidianMoonToggleProps {
  /** Override dark/checked state (defaults to global workspace theme) */
  checked?: boolean;
  /** Override toggle handler (defaults to global workspace toggleMode) */
  onChange?: (checked: boolean) => void;
  /** Pill visual width in px (frame scales cleanly around pill) */
  size?: number;
  /** Glow color accent */
  accent?: ToggleAccent;
  /** Transparent pill for UI vs Full Studio Stage card */
  backdrop?: ToggleBackdrop;
  /** Animation speed multiplier (0.5 - 2.0) */
  speed?: number;
  /** Enable tactile Web Audio click + harmonic chime */
  soundEnabled?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function ObsidianMoonToggle({
  checked,
  onChange,
  size = 64,
  accent,
  backdrop,
  speed,
  soundEnabled,
  className = '',
  ariaLabel = 'Toggle Dark Mode',
}: ObsidianMoonToggleProps) {
  const { settings, toggleMode } = useThemeSettings();
  const isChecked = checked ?? settings.mode === 'dark';
  const resolvedAccent = accent ?? settings.accent;
  const resolvedBackdrop = backdrop ?? settings.backdrop;
  const resolvedSpeed = Math.max(0.5, Math.min(2.0, speed ?? settings.speed));
  const resolvedSound = soundEnabled ?? settings.soundEnabled;

  const rawId = useId();
  const uid = `oct${rawId.replace(/[^a-zA-Z0-9]/g, '')}_`;
  const svgRef = useRef<SVGSVGElement | null>(null);
  const prevChecked = useRef(isChecked);
  const pal = ACCENT_PALETTES[resolvedAccent] || ACCENT_PALETTES.ice;

  useEffect(() => {
    const el = svgRef.current;
    if (!el || prevChecked.current === isChecked) return;
    prevChecked.current = isChecked;
    el.classList.remove(`${uid}ignite`, `${uid}release`);
    void el.getBoundingClientRect();
    el.classList.add(isChecked ? `${uid}ignite` : `${uid}release`);
  }, [isChecked, uid]);

  const isStudio = resolvedBackdrop === 'studio';
  const frameWidth = isStudio
    ? Math.round(size * (390 / 256))
    : Math.round(size * (316 / 270));
  const sparkDur = (0.48 / resolvedSpeed).toFixed(2);
  const traceDur = (0.62 / resolvedSpeed).toFixed(2);
  const flashDur = (0.24 / resolvedSpeed).toFixed(2);
  const transDur = (0.38 / resolvedSpeed).toFixed(2);

  const handlePress = () => {
    const next = !isChecked;
    if (resolvedSound) {
      playToggleHardwareAudio(next);
    }
    if (onChange) {
      onChange(next);
    } else {
      toggleMode();
    }
  };

  const styles = `
    .${uid}pill { transform-box: fill-box; transform-origin: center; transition: transform ${(0.44 / resolvedSpeed).toFixed(2)}s cubic-bezier(0.34, 1.48, 0.64, 1); }
    .${uid}on .${uid}pill { transform: translateY(2px) scale(0.962); transition: transform ${(0.24 / resolvedSpeed).toFixed(2)}s cubic-bezier(0.22, 1, 0.36, 1); }
    .${uid}dark, .${uid}pool, .${uid}lit { opacity: 0; transition: opacity ${transDur}s cubic-bezier(0.22, 1, 0.36, 1); }
    .${uid}light { opacity: 1; transition: opacity ${transDur}s cubic-bezier(0.22, 1, 0.36, 1); }
    .${uid}on .${uid}dark { opacity: 1; }
    .${uid}on .${uid}light { opacity: 0; }
    .${uid}on .${uid}pool { opacity: 1; transition: opacity ${transDur}s ease-out ${(0.22 / resolvedSpeed).toFixed(2)}s; }
    .${uid}on .${uid}lit { opacity: 1; transition: opacity ${transDur}s ease-out ${(0.24 / resolvedSpeed).toFixed(2)}s; }
    .${uid}spark { transform-box: fill-box; transform-origin: center; opacity: 0; }
    .${uid}trace { stroke-dasharray: 100 100; stroke-dashoffset: 100; opacity: 0; }
    .${uid}flash { opacity: 0; }
    .${uid}ignite .${uid}spark { animation: ${uid}kfSpark ${sparkDur}s ease-out 0.06s forwards; }
    .${uid}ignite .${uid}trace { animation: ${uid}kfTrace ${traceDur}s cubic-bezier(0.32, 0.04, 0.18, 1) 0.12s forwards; }
    .${uid}release .${uid}flash { animation: ${uid}kfFlash ${flashDur}s ease-out forwards; }
    @keyframes ${uid}kfSpark { 0%{opacity:0;transform:scale(0.2);} 28%{opacity:1;transform:scale(1.38);} 72%{opacity:0.78;transform:scale(0.92);} 100%{opacity:0;transform:scale(0.35);} }
    @keyframes ${uid}kfTrace { 0%{stroke-dashoffset:100;opacity:0;} 12%{opacity:1;} 76%{stroke-dashoffset:0;opacity:1;} 100%{stroke-dashoffset:0;opacity:0;} }
    @keyframes ${uid}kfFlash { 0%{opacity:0.98;} 55%{opacity:0.92;} 100%{opacity:0;} }
  `;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isChecked}
      aria-label={ariaLabel}
      title={isChecked ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      onClick={handlePress}
      className={`inline-flex items-center justify-center rounded-full border-0 bg-transparent p-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${className}`}
      style={{ width: frameWidth, minHeight: 36 }}
    >
      <svg
        ref={svgRef}
        className={isChecked ? `${uid}on` : undefined}
        xmlns="http://www.w3.org/2000/svg"
        viewBox={isStudio ? '0 0 560 360' : '122 92 316 176'}
        style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
        aria-hidden="true"
      >
        <style>{styles}</style>
        <defs>
          <filter
            id={`${uid}drop`}
            x="-60%"
            y="-60%"
            width="220%"
            height="220%"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur in="SourceAlpha" stdDeviation="20" result="b1" />
            <feOffset in="b1" dx="-16" dy="26" result="o1" />
            <feFlood floodColor="#05060a" floodOpacity="0.46" result="c1" />
            <feComposite in="c1" in2="o1" operator="in" result="s1" />
            <feGaussianBlur in="SourceAlpha" stdDeviation="6.5" result="b2" />
            <feOffset in="b2" dx="-3" dy="8" result="o2" />
            <feFlood floodColor="#030407" floodOpacity="0.54" result="c2" />
            <feComposite in="c2" in2="o2" operator="in" result="s2" />
            <feMerge>
              <feMergeNode in="s1" />
              <feMergeNode in="s2" />
            </feMerge>
          </filter>
          <filter id={`${uid}bw`} x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="19" />
          </filter>
          <filter id={`${uid}bm`} x="-70%" y="-70%" width="240%" height="240%">
            <feGaussianBlur stdDeviation="6.5" />
          </filter>
          <filter id={`${uid}bh`} x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="1.6" />
          </filter>
          <filter id={`${uid}mh`} x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="14" result="g1" />
            <feGaussianBlur in="SourceGraphic" stdDeviation="4.5" result="g2" />
            <feMerge>
              <feMergeNode in="g1" />
              <feMergeNode in="g2" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id={`${uid}tg`} x="-70%" y="-70%" width="240%" height="240%">
            <feGaussianBlur stdDeviation="4.2" />
          </filter>
          <filter id={`${uid}sp`} x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="3.8" />
          </filter>
          <radialGradient id={`${uid}bgL`} cx="32%" cy="24%" r="84%">
            <stop offset="0%" stopColor="#c8cbd4" />
            <stop offset="46%" stopColor="#9397a4" />
            <stop offset="100%" stopColor="#585c69" />
          </radialGradient>
          <radialGradient id={`${uid}bgD`} cx="50%" cy="44%" r="76%">
            <stop offset="0%" stopColor="#141822" />
            <stop offset="52%" stopColor="#0a0c11" />
            <stop offset="100%" stopColor="#050609" />
          </radialGradient>
          <linearGradient id={`${uid}cBody`} x1="12%" y1="6%" x2="88%" y2="94%">
            <stop offset="0%" stopColor="#e3e6ee" />
            <stop offset="32%" stopColor="#c5c9d5" />
            <stop offset="66%" stopColor="#9fa4b3" />
            <stop offset="100%" stopColor="#848998" />
          </linearGradient>
          <linearGradient id={`${uid}cRim`} x1="8%" y1="4%" x2="92%" y2="96%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="28%" stopColor="#eef2fc" />
            <stop offset="54%" stopColor="#7c8291" />
            <stop offset="82%" stopColor="#ced4e2" />
            <stop offset="100%" stopColor="#ffffff" />
          </linearGradient>
          <linearGradient id={`${uid}cGlass`} x1="16%" y1="10%" x2="72%" y2="88%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={0.46} />
            <stop offset="48%" stopColor="#f3f6ff" stopOpacity={0.22} />
            <stop offset="100%" stopColor="#ffffff" stopOpacity={0.06} />
          </linearGradient>
          <linearGradient id={`${uid}sRim`} x1="14%" y1="8%" x2="86%" y2="92%">
            <stop offset="0%" stopColor="#040508" />
            <stop offset="48%" stopColor="#10131b" />
            <stop offset="82%" stopColor="#232836" />
            <stop offset="100%" stopColor="#343b4e" />
          </linearGradient>
          <linearGradient id={`${uid}oBody`} x1="12%" y1="8%" x2="88%" y2="92%">
            <stop offset="0%" stopColor="#1e222d" />
            <stop offset="46%" stopColor="#11141c" />
            <stop offset="100%" stopColor="#090b0f" />
          </linearGradient>
          <linearGradient id={`${uid}oRim`} x1="10%" y1="6%" x2="90%" y2="94%">
            <stop offset="0%" stopColor="#3a4154" stopOpacity={0.88} />
            <stop offset="42%" stopColor="#181c26" stopOpacity={0.72} />
            <stop offset="100%" stopColor="#2b3142" stopOpacity={0.78} />
          </linearGradient>
          <linearGradient id={`${uid}oGlass`} x1="18%" y1="8%" x2="72%" y2="90%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={0.095} />
            <stop offset="56%" stopColor="#c9d7f2" stopOpacity={0.042} />
            <stop offset="100%" stopColor="#ffffff" stopOpacity={0.008} />
          </linearGradient>
          <linearGradient id={`${uid}mOff`} x1="16%" y1="12%" x2="84%" y2="88%">
            <stop offset="0%" stopColor="#242730" />
            <stop offset="48%" stopColor="#373b47" />
            <stop offset="100%" stopColor="#535867" />
          </linearGradient>
          <linearGradient id={`${uid}mBev`} x1="14%" y1="10%" x2="86%" y2="90%">
            <stop offset="0%" stopColor="#11131a" />
            <stop offset="46%" stopColor="#383d4a" />
            <stop offset="100%" stopColor="#f2f5ff" />
          </linearGradient>
          <linearGradient id={`${uid}mOn`} x1="20%" y1="10%" x2="80%" y2="92%">
            <stop offset="0%" stopColor={pal.coreTop} />
            <stop offset="62%" stopColor={pal.coreBot} />
            <stop offset="100%" stopColor={pal.mid} />
          </linearGradient>
          <radialGradient id={`${uid}pool`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={pal.glow} stopOpacity={0.44} />
            <stop offset="42%" stopColor={pal.pool} stopOpacity={0.16} />
            <stop offset="100%" stopColor={pal.pool} stopOpacity={0} />
          </radialGradient>
          <clipPath id={`${uid}clip`}>
            <rect x="153.5" y="119.5" width="253" height="121" rx="60.5" />
          </clipPath>
        </defs>

        {resolvedBackdrop === 'studio' && (
          <>
            <rect
              className={`${uid}light`}
              x="0"
              y="0"
              width="560"
              height="360"
              rx="28"
              fill={`url(#${uid}bgL)`}
            />
            <rect
              className={`${uid}dark`}
              x="0"
              y="0"
              width="560"
              height="360"
              rx="28"
              fill={`url(#${uid}bgD)`}
            />
          </>
        )}

        <g className={`${uid}dark`}>
          <rect
            x="145"
            y="111"
            width="270"
            height="138"
            rx="69"
            fill="#030407"
            stroke={`url(#${uid}sRim)`}
            strokeWidth={2.2}
          />
          <rect
            x="149"
            y="115"
            width="262"
            height="130"
            rx="65"
            fill="none"
            stroke="#000000"
            strokeWidth={3}
            opacity={0.88}
          />
        </g>

        <g className={`${uid}light`}>
          <rect
            x="152"
            y="118"
            width="256"
            height="124"
            rx="62"
            fill="#05060a"
            filter={`url(#${uid}drop)`}
          />
        </g>

        <g className={`${uid}pill`}>
          <g className={`${uid}light`}>
            <rect x="152" y="118" width="256" height="124" rx="62" fill={`url(#${uid}cBody)`} />
            <g clipPath={`url(#${uid}clip)`}>
              <path d={DIAGONAL_GLASS_PATH} fill={`url(#${uid}cGlass)`} />
              <ellipse
                cx="364"
                cy="236"
                rx="74"
                ry="26"
                fill="#ffffff"
                opacity={0.22}
                filter={`url(#${uid}bm)`}
              />
            </g>
            <rect
              x="152.8"
              y="118.8"
              width="254.4"
              height="122.4"
              rx="61.2"
              fill="none"
              stroke={`url(#${uid}cRim)`}
              strokeWidth={2.1}
            />
          </g>

          <g className={`${uid}dark`}>
            <rect x="152" y="118" width="256" height="124" rx="62" fill={`url(#${uid}oBody)`} />
            <g clipPath={`url(#${uid}clip)`}>
              <path d={DIAGONAL_GLASS_PATH} fill={`url(#${uid}oGlass)`} />
              <ellipse
                className={`${uid}pool`}
                cx="280"
                cy="182"
                rx="92"
                ry="56"
                fill={`url(#${uid}pool)`}
              />
            </g>
            <rect
              x="152.8"
              y="118.8"
              width="254.4"
              height="122.4"
              rx="61.2"
              fill="none"
              stroke={`url(#${uid}oRim)`}
              strokeWidth={1.8}
            />
          </g>

          <g className={`${uid}light`}>
            <path
              d={TOP_LEFT_BLOOM}
              fill="none"
              stroke="#ffffff"
              strokeWidth={24}
              strokeLinecap="round"
              opacity={0.62}
              filter={`url(#${uid}bw)`}
            />
            <path
              d={TOP_LEFT_BLOOM}
              fill="none"
              stroke="#ffffff"
              strokeWidth={10.5}
              strokeLinecap="round"
              opacity={0.92}
              filter={`url(#${uid}bm)`}
            />
            <path
              d={TOP_LEFT_BLOOM}
              fill="none"
              stroke="#ffffff"
              strokeWidth={3.2}
              strokeLinecap="round"
              filter={`url(#${uid}bh)`}
            />
            <path
              d={BOT_RIGHT_BLOOM}
              fill="none"
              stroke="#ffffff"
              strokeWidth={22}
              strokeLinecap="round"
              opacity={0.58}
              filter={`url(#${uid}bw)`}
            />
            <path
              d={BOT_RIGHT_BLOOM}
              fill="none"
              stroke="#ffffff"
              strokeWidth={9.5}
              strokeLinecap="round"
              opacity={0.9}
              filter={`url(#${uid}bm)`}
            />
            <path
              d={BOT_RIGHT_BLOOM}
              fill="none"
              stroke="#ffffff"
              strokeWidth={3}
              strokeLinecap="round"
              filter={`url(#${uid}bh)`}
            />
          </g>

          <g className={`${uid}light`}>
            <path
              d={MOON_PATH}
              fill="none"
              stroke="#f6f8ff"
              strokeWidth={2.8}
              strokeLinejoin="round"
              transform="translate(1.2, 1.4)"
              opacity={0.88}
            />
            <path
              d={MOON_PATH}
              fill="none"
              stroke="#141720"
              strokeWidth={2.4}
              strokeLinejoin="round"
              transform="translate(-0.9, -1.0)"
              opacity={0.85}
            />
            <path
              d={MOON_PATH}
              fill={`url(#${uid}mOff)`}
              stroke={`url(#${uid}mBev)`}
              strokeWidth={1.6}
              strokeLinejoin="round"
            />
          </g>

          <g className={`${uid}spark`}>
            <circle cx={276.46} cy={152.73} r={11} fill={pal.glow} filter={`url(#${uid}sp)`} />
            <circle cx={276.46} cy={152.73} r={4.2} fill="#ffffff" />
          </g>
          <path
            className={`${uid}trace`}
            pathLength={100}
            d={MOON_PATH}
            fill="none"
            stroke={pal.glow}
            strokeWidth={5.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            filter={`url(#${uid}tg)`}
          />
          <path
            className={`${uid}trace`}
            pathLength={100}
            d={MOON_PATH}
            fill="none"
            stroke={pal.traceCore}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          <g className={`${uid}lit`}>
            <path
              d={MOON_PATH}
              fill={pal.glow}
              stroke={pal.deep}
              strokeWidth={4}
              strokeLinejoin="round"
              opacity={0.92}
              filter={`url(#${uid}mh)`}
            />
            <path
              d={MOON_PATH}
              fill={`url(#${uid}mOn)`}
              stroke="#ffffff"
              strokeWidth={1.4}
              strokeLinejoin="round"
            />
          </g>

          <g className={`${uid}flash`}>
            <path
              d={MOON_PATH}
              fill={pal.flash}
              stroke={pal.deep}
              strokeWidth={5}
              strokeLinejoin="round"
              filter={`url(#${uid}mh)`}
            />
            <path
              d={MOON_PATH}
              fill={pal.flash}
              stroke="#ffffff"
              strokeWidth={1.2}
              strokeLinejoin="round"
            />
          </g>
        </g>
      </svg>
    </button>
  );
}
