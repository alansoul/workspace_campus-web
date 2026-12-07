'use client';

import React, { useId, useState } from 'react';
import { BarChart3, TrendingUp } from 'lucide-react';

export interface InteractiveGraphPoint {
  key: string;
  label: string;
  value: number;
  displayValue: string;
  meta?: string;
}

interface InteractiveTrendGraphProps {
  title: string;
  subtitle?: string;
  points: InteractiveGraphPoint[];
  accent?: 'emerald' | 'indigo' | 'sky';
  thresholdValue?: number;
  thresholdLabel?: string;
  defaultMode?: 'area' | 'bars';
  maxValueOverride?: number;
}

function buildSmoothPath(coords: Array<{ x: number; y: number }>): string {
  if (coords.length === 0) return '';
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
  let d = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[Math.max(0, i - 1)];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[Math.min(coords.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

/**
 * Interactive Modern Smooth Bezier Area + Pillar Bar Graph
 * with hover/tap scrub crosshair, floating readout pill, optional statutory threshold line,
 * and full Light + Obsidian Dark Mode support.
 */
export function InteractiveTrendGraph({
  title,
  subtitle,
  points,
  accent = 'emerald',
  thresholdValue,
  thresholdLabel,
  defaultMode = 'area',
  maxValueOverride,
}: InteractiveTrendGraphProps) {
  const gradId = useId().replace(/:/g, '');
  const [chartMode, setChartMode] = useState<'area' | 'bars'>(defaultMode);
  const [activeIdx, setActiveIdx] = useState<number>(Math.max(0, points.length - 1));

  const safePoints =
    points.length > 0
      ? points
      : [{ key: 'empty', label: 'Now', value: 0, displayValue: '0' }];

  const clampedIdx = Math.min(activeIdx, safePoints.length - 1);
  const activePoint = safePoints[clampedIdx];

  const palette =
    accent === 'indigo'
      ? {
          stroke: '#6366F1',
          strokeDark: '#818CF8',
          fillTop: 'rgba(99, 102, 241, 0.34)',
          fillBottom: 'rgba(99, 102, 241, 0.0)',
          badge: 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/30',
        }
      : accent === 'sky'
        ? {
            stroke: '#0284C7',
            strokeDark: '#38BDF8',
            fillTop: 'rgba(56, 189, 248, 0.32)',
            fillBottom: 'rgba(56, 189, 248, 0.0)',
            badge: 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-500/30',
          }
        : {
            stroke: '#14A800',
            strokeDark: '#22C55E',
            fillTop: 'rgba(20, 168, 0, 0.32)',
            fillBottom: 'rgba(20, 168, 0, 0.0)',
            badge: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30',
          };

  const width = 420;
  const height = 160;
  const padX = 28;
  const padTop = 20;
  const padBottom = 26;
  const plotH = height - padTop - padBottom;
  const plotW = width - padX * 2;

  const maxVal = Math.max(
    maxValueOverride ?? 0,
    thresholdValue ?? 0,
    1,
    ...safePoints.map((p) => p.value),
  );

  const coords = safePoints.map((pt, idx) => {
    const x =
      safePoints.length === 1
        ? width / 2
        : padX + (idx / (safePoints.length - 1)) * plotW;
    const ratio = Math.max(0, Math.min(1, pt.value / maxVal));
    const y = padTop + plotH - ratio * plotH;
    return { x, y, pt };
  });

  const linePath = buildSmoothPath(coords);
  const baselineY = padTop + plotH;
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baselineY} L ${coords[0].x.toFixed(1)} ${baselineY} Z`
      : '';

  const thresholdY =
    thresholdValue !== undefined
      ? padTop + plotH - Math.max(0, Math.min(1, thresholdValue / maxVal)) * plotH
      : null;

  return (
    <div className="rounded-2xl border border-zinc-200/80 dark:border-white/10 bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-3 shadow-2xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-white">
            {title}
          </p>
          {subtitle && (
            <p className="text-[11px] text-zinc-500 dark:text-slate-400">{subtitle}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {/* Interactive Hover / Active Readout Pill */}
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold tabular-nums ${palette.badge}`}
          >
            <span>{activePoint.label}:</span>
            <span className="font-bold">{activePoint.displayValue}</span>
            {activePoint.meta && (
              <span className="hidden sm:inline opacity-80">· {activePoint.meta}</span>
            )}
          </div>

          {/* Smooth Area / Bar Switcher */}
          <div className="inline-flex rounded-full border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => setChartMode('area')}
              aria-label={`Area chart for ${title}`}
              className={`rounded-full p-1.5 transition cursor-pointer ${
                chartMode === 'area'
                  ? 'bg-white dark:bg-slate-800 text-zinc-900 dark:text-white shadow-2xs'
                  : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-slate-200'
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setChartMode('bars')}
              aria-label={`Bar chart for ${title}`}
              className={`rounded-full p-1.5 transition cursor-pointer ${
                chartMode === 'bars'
                  ? 'bg-white dark:bg-slate-800 text-zinc-900 dark:text-white shadow-2xs'
                  : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-slate-200'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-44 min-w-[280px] select-none"
          role="img"
          aria-label={title}
        >
          <defs>
            <linearGradient id={`area-${gradId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.stroke} stopOpacity="0.34" />
              <stop offset="100%" stopColor={palette.stroke} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Subtle horizontal gridlines */}
          {[0.25, 0.5, 0.75, 1].map((r) => {
            const gy = padTop + plotH - r * plotH;
            return (
              <line
                key={r}
                x1={padX}
                x2={width - padX}
                y1={gy}
                y2={gy}
                stroke="currentColor"
                className="text-zinc-200/70 dark:text-white/10"
                strokeWidth="1"
                strokeDasharray="3 4"
              />
            );
          })}

          {/* Optional statutory threshold reference line (e.g. 75% attendance) */}
          {thresholdY !== null && (
            <g>
              <line
                x1={padX}
                x2={width - padX}
                y1={thresholdY}
                y2={thresholdY}
                stroke="#F59E0B"
                strokeWidth="1.25"
                strokeDasharray="5 4"
              />
              {thresholdLabel && (
                <text
                  x={width - padX}
                  y={thresholdY - 4}
                  textAnchor="end"
                  fontSize="9"
                  fontWeight="700"
                  fill="#F59E0B"
                >
                  {thresholdLabel}
                </text>
              )}
            </g>
          )}

          {chartMode === 'area' ? (
            <>
              <path d={areaPath} fill={`url(#area-${gradId})`} />
              <path
                d={linePath}
                fill="none"
                stroke={palette.stroke}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Active crosshair */}
              {coords[clampedIdx] && (
                <line
                  x1={coords[clampedIdx].x}
                  x2={coords[clampedIdx].x}
                  y1={padTop}
                  y2={baselineY}
                  stroke={palette.stroke}
                  strokeOpacity="0.35"
                  strokeWidth="1.25"
                  strokeDasharray="3 3"
                />
              )}
              {coords.map((c, idx) => {
                const active = idx === clampedIdx;
                return (
                  <g
                    key={c.pt.key}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => setActiveIdx(idx)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={c.x - Math.max(16, plotW / (safePoints.length * 2))}
                      y={padTop}
                      width={Math.max(32, plotW / safePoints.length)}
                      height={plotH + padBottom}
                      fill="transparent"
                    />
                    {active && (
                      <circle
                        cx={c.x}
                        cy={c.y}
                        r={9}
                        fill={palette.stroke}
                        fillOpacity="0.18"
                      />
                    )}
                    <circle
                      cx={c.x}
                      cy={c.y}
                      r={active ? 5 : 3.2}
                      fill={active ? palette.stroke : '#FFFFFF'}
                      stroke={palette.stroke}
                      strokeWidth="2"
                    />
                  </g>
                );
              })}
            </>
          ) : (
            coords.map((c, idx) => {
              const active = idx === clampedIdx;
              const barW = Math.min(34, Math.max(14, plotW / safePoints.length - 12));
              const barH = Math.max(c.pt.value > 0 ? 8 : 4, baselineY - c.y);
              return (
                <g
                  key={c.pt.key}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => setActiveIdx(idx)}
                  className="cursor-pointer"
                >
                  <rect
                    x={c.x - barW / 2}
                    y={baselineY - barH}
                    width={barW}
                    height={barH}
                    rx={7}
                    fill={palette.stroke}
                    fillOpacity={active ? 1 : c.pt.value > 0 ? 0.55 : 0.16}
                  />
                </g>
              );
            })
          )}

          {/* X-axis labels */}
          {coords.map((c, idx) => {
            const active = idx === clampedIdx;
            return (
              <text
                key={`lbl-${c.pt.key}`}
                x={c.x}
                y={height - 6}
                textAnchor="middle"
                fontSize="10"
                fontWeight={active ? '700' : '500'}
                className={
                  active
                    ? 'fill-zinc-900 dark:fill-white'
                    : 'fill-zinc-400 dark:fill-slate-500'
                }
              >
                {c.pt.label}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
