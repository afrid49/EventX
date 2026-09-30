'use client';

import React from 'react';
import Card from './Card';

type StatAccent = 'cyan' | 'violet' | 'pink' | 'emerald' | 'rose' | 'neutral';

interface StatCardProps {
  label: string;
  value: string | number;

  /** Optional short caption under the value. */
  description?: string;

  /** Optional icon shown in the top-right corner. */
  icon?: React.ReactNode;

  /** Accent color for the dot, value glow, and top line. */
  accent?: StatAccent;

  /** Optional trend indicator (e.g. +12%, -3%). */
  trend?: {
    value: string;
    direction: 'up' | 'down' | 'neutral';
  };

  /** Optional prefix shown before the value (e.g. "$", "#"). */
  prefix?: string;

  /** Optional suffix shown after the value (e.g. "people", "%"). */
  suffix?: string;

  /** Enables the rotating gradient glow border. */
  glow?: boolean;

  /** Enables hover lift. Default: true. */
  interactive?: boolean;

  className?: string;

  /** Formats the number with leading zero padding (e.g. 5 → "05"). */
  pad?: boolean;
}

const accentMap: Record<
  StatAccent,
  {
    dot: string;
    glow: string;
    text: string;
    iconBg: string;
    cardAccent:
      | 'cyan'
      | 'violet'
      | 'pink'
      | 'emerald'
      | 'rose'
      | 'none';
  }
> = {
  cyan: {
    dot: 'bg-cyan-300',
    glow: 'rgba(34,211,238,0.8)',
    text: 'text-cyan-200',
    iconBg: 'border-cyan-300/25 bg-cyan-300/[.08] text-cyan-200',
    cardAccent: 'cyan',
  },
  violet: {
    dot: 'bg-violet-300',
    glow: 'rgba(167,139,250,0.8)',
    text: 'text-violet-200',
    iconBg: 'border-violet-300/25 bg-violet-300/[.08] text-violet-200',
    cardAccent: 'violet',
  },
  pink: {
    dot: 'bg-pink-300',
    glow: 'rgba(244,114,182,0.8)',
    text: 'text-pink-200',
    iconBg: 'border-pink-300/25 bg-pink-300/[.08] text-pink-200',
    cardAccent: 'pink',
  },
  emerald: {
    dot: 'bg-emerald-300',
    glow: 'rgba(110,231,183,0.8)',
    text: 'text-emerald-200',
    iconBg:
      'border-emerald-300/25 bg-emerald-300/[.08] text-emerald-200',
    cardAccent: 'emerald',
  },
  rose: {
    dot: 'bg-rose-300',
    glow: 'rgba(253,164,175,0.8)',
    text: 'text-rose-200',
    iconBg: 'border-rose-300/25 bg-rose-300/[.08] text-rose-200',
    cardAccent: 'rose',
  },
  neutral: {
    dot: 'bg-white/60',
    glow: 'rgba(255,255,255,0.5)',
    text: 'text-white',
    iconBg: 'border-white/[.12] bg-white/[.04] text-white/70',
    cardAccent: 'none',
  },
};

const trendMap = {
  up: {
    icon: '↑',
    classes: 'text-emerald-300',
    glow: 'rgba(110,231,183,0.5)',
  },
  down: {
    icon: '↓',
    classes: 'text-rose-300',
    glow: 'rgba(253,164,175,0.5)',
  },
  neutral: {
    icon: '→',
    classes: 'text-white/40',
    glow: 'transparent',
  },
};

export default function StatCard({
  label,
  value,
  description,
  icon,
  accent = 'cyan',
  trend,
  prefix,
  suffix,
  glow = false,
  interactive = true,
  className = '',
  pad = false,
}: StatCardProps) {
  const a = accentMap[accent];
  const t = trend ? trendMap[trend.direction] : null;

  const displayValue =
    typeof value === 'number' && pad
      ? String(value).padStart(2, '0')
      : value;

  return (
    <Card
      glow={glow}
      accent={a.cardAccent}
      interactive={interactive}
      rounded="lg"
      className={className}
    >
      <div className="relative p-6">
        {/* Top row: label + icon */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2">
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${a.dot}`}
              style={{ boxShadow: `0 0 12px ${a.glow}` }}
              aria-hidden
            />

            <span className="font-mono text-[9px] font-bold uppercase tracking-[.32em] text-white/45">
              {label}
            </span>
          </div>

          {icon && (
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border backdrop-blur-md ${a.iconBg}`}
            >
              {icon}
            </div>
          )}
        </div>

        {/* Value */}
        <div className="mt-6 flex items-end gap-2">
          {prefix && (
            <span
              className={`mb-1.5 font-mono text-sm font-bold uppercase tracking-[.2em] ${a.text} opacity-60`}
            >
              {prefix}
            </span>
          )}

          <span
            className={`text-[2.75rem] font-black leading-none tracking-[-.05em] ${a.text}`}
            style={{
              fontFamily:
                'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
            }}
          >
            {displayValue}
          </span>

          {suffix && (
            <span className="mb-1.5 font-mono text-[9px] font-bold uppercase tracking-[.3em] text-white/40">
              {suffix}
            </span>
          )}
        </div>

        {/* Bottom row: description + trend */}
        {(description || trend) && (
          <div className="mt-4 flex items-center justify-between gap-4 border-t border-white/[.07] pt-4">
            {description ? (
              <p className="truncate font-mono text-[8px] font-bold uppercase tracking-[.22em] text-white/35">
                {description}
              </p>
            ) : (
              <span />
            )}

            {trend && t && (
              <span
                className={`inline-flex items-center gap-1 font-mono text-[9px] font-bold tracking-[.15em] ${t.classes}`}
              >
                <span className="text-xs" aria-hidden>
                  {t.icon}
                </span>
                {trend.value}
              </span>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}