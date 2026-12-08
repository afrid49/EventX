'use client';

import React from 'react';
import Card from './Card';

type StatAccent =
  | 'cyan'
  | 'violet'
  | 'pink'
  | 'emerald'
  | 'rose'
  | 'neutral';

interface StatCardProps {
  label: string;
  value: string | number;
  description?: string;
  icon?: React.ReactNode;
  iconLabel?: string;
  accent?: StatAccent;
  trend?: {
    value: string;
    direction: 'up' | 'down' | 'neutral';
  };
  prefix?: string;
  suffix?: string;
  glow?: boolean;
  interactive?: boolean;
  className?: string;
  pad?: boolean;
  valueClassName?: string;
}

const accentMap: Record<
  StatAccent,
  {
    dot: string;
    iconBg: string;
    iconColor: string;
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
    dot: 'bg-cyan-500',
    iconBg: 'bg-cyan-50 border-cyan-100',
    iconColor: 'text-cyan-700',
    cardAccent: 'cyan',
  },
  violet: {
    dot: 'bg-violet-500',
    iconBg: 'bg-violet-50 border-violet-100',
    iconColor: 'text-violet-700',
    cardAccent: 'violet',
  },
  pink: {
    dot: 'bg-pink-500',
    iconBg: 'bg-pink-50 border-pink-100',
    iconColor: 'text-pink-700',
    cardAccent: 'pink',
  },
  emerald: {
    dot: 'bg-emerald-500',
    iconBg: 'bg-emerald-50 border-emerald-100',
    iconColor: 'text-emerald-700',
    cardAccent: 'emerald',
  },
  rose: {
    dot: 'bg-rose-500',
    iconBg: 'bg-rose-50 border-rose-100',
    iconColor: 'text-rose-700',
    cardAccent: 'rose',
  },
  neutral: {
    dot: 'bg-slate-400',
    iconBg: 'bg-slate-100 border-slate-200',
    iconColor: 'text-slate-600',
    cardAccent: 'none',
  },
};

const trendMap = {
  up: {
    icon: '↑',
    classes: 'text-emerald-700 bg-emerald-50',
  },
  down: {
    icon: '↓',
    classes: 'text-rose-700 bg-rose-50',
  },
  neutral: {
    icon: '→',
    classes: 'text-slate-600 bg-slate-100',
  },
} as const;

export default function StatCard({
  label,
  value,
  description,
  icon,
  iconLabel,
  accent = 'neutral',
  trend,
  prefix,
  suffix,
  glow = false,
  interactive = false,
  className = '',
  pad = false,
  valueClassName = '',
}: StatCardProps) {
  const accentConfig = accentMap[accent];
  const trendConfig = trend ? trendMap[trend.direction] : null;

  const displayValue =
    typeof value === 'number' && pad
      ? String(value).padStart(2, '0')
      : value;

  return (
    <Card
      glow={glow}
      accent={accentConfig.cardAccent}
      interactive={interactive}
      rounded="lg"
      className={className}
    >
      <div className="relative min-w-0 p-5 sm:p-6">
        <div className="flex min-w-0 items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${accentConfig.dot}`}
              aria-hidden="true"
            />

            <span
              title={label}
              className="truncate text-xs font-semibold tracking-wide text-slate-500"
            >
              {label}
            </span>
          </div>

          {icon && (
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${accentConfig.iconBg} ${accentConfig.iconColor}`}
              role={iconLabel ? 'img' : undefined}
              aria-label={iconLabel}
              aria-hidden={iconLabel ? undefined : true}
            >
              {icon}
            </div>
          )}
        </div>

        <div className="mt-5 flex min-w-0 items-baseline gap-2">
          {prefix && (
            <span className="shrink-0 text-sm font-semibold text-slate-500">
              {prefix}
            </span>
          )}

          <span
            className={`min-w-0 truncate text-3xl font-bold leading-tight tracking-tight tabular-nums sm:text-4xl ${
              valueClassName || 'text-slate-900'
            }`}
            title={String(displayValue)}
            style={{
              fontFamily:
                'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
            }}
          >
            {displayValue}
          </span>

          {suffix && (
            <span className="shrink-0 text-xs font-medium text-slate-500">
              {suffix}
            </span>
          )}
        </div>

        {(description || trend) && (
          <div className="mt-4 flex min-w-0 items-center justify-between gap-3 border-t border-slate-100 pt-3">
            {description ? (
              <p
                title={description}
                className="min-w-0 truncate text-xs text-slate-500"
              >
                {description}
              </p>
            ) : (
              <span />
            )}

            {trend && trendConfig && (
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold ${trendConfig.classes}`}
              >
                <span aria-hidden="true">{trendConfig.icon}</span>
                {trend.value}
              </span>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}