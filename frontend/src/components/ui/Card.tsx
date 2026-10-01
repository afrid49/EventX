'use client';

import React from 'react';

type CardVariant = 'glass' | 'solid' | 'outline' | 'gradient';
type CardAccent = 'cyan' | 'violet' | 'pink' | 'emerald' | 'rose' | 'none';

interface CardProps {
  children: React.ReactNode;
  className?: string;

  /** Surface style — controls background + border treatment. */
  variant?: CardVariant;

  /** Optional rotating gradient border glow. */
  glow?: boolean;

  /** Accent color for the top status line + glow. */
  accent?: CardAccent;

  /** Adds subtle scanline texture overlay. */
  scanlines?: boolean;

  /** Adds a hover-lift transition. */
  interactive?: boolean;

  /** Rounds corners more aggressively (matches hero cards). */
  rounded?: 'md' | 'lg' | 'xl';
}

const accentMap: Record<
  CardAccent,
  { line: string; glow: string; conic: string }
> = {
  cyan: {
    line: 'via-cyan-300/60',
    glow: 'rgba(34,211,238,0.35)',
    conic:
      'rgba(103,232,249,.35) 292deg, rgba(139,92,246,.9) 334deg, #ffffff 357deg',
  },
  violet: {
    line: 'via-violet-300/60',
    glow: 'rgba(139,92,246,0.35)',
    conic:
      'rgba(139,92,246,.4) 292deg, rgba(103,232,249,.9) 334deg, #ffffff 357deg',
  },
  pink: {
    line: 'via-pink-300/60',
    glow: 'rgba(236,72,153,0.35)',
    conic:
      'rgba(244,114,182,.4) 292deg, rgba(139,92,246,.9) 334deg, #ffffff 357deg',
  },
  emerald: {
    line: 'via-emerald-300/60',
    glow: 'rgba(52,211,153,0.35)',
    conic:
      'rgba(110,231,183,.4) 292deg, rgba(34,211,238,.85) 334deg, #ffffff 357deg',
  },
  rose: {
    line: 'via-rose-300/60',
    glow: 'rgba(251,113,133,0.35)',
    conic:
      'rgba(253,164,175,.4) 292deg, rgba(236,72,153,.85) 334deg, #ffffff 357deg',
  },
  none: {
    line: 'via-white/20',
    glow: 'rgba(255,255,255,0.15)',
    conic:
      'rgba(255,255,255,.25) 292deg, rgba(255,255,255,.5) 334deg, #ffffff 357deg',
  },
};

const radiusMap = {
  md: { outer: 'rounded-2xl', inner: 'rounded-2xl', halo: 'rounded-[1.35rem]' },
  lg: { outer: 'rounded-[1.5rem]', inner: 'rounded-[1.5rem]', halo: 'rounded-[1.7rem]' },
  xl: { outer: 'rounded-[2rem]', inner: 'rounded-[2rem]', halo: 'rounded-[2.15rem]' },
};

export default function Card({
  children,
  className = '',
  variant = 'glass',
  glow = false,
  accent = 'cyan',
  scanlines = false,
  interactive = false,
  rounded = 'lg',
}: CardProps) {
  const a = accentMap[accent];
  const r = radiusMap[rounded];

  const surfaces: Record<CardVariant, string> = {
    /* Frosted glass panel — matches dashboard cards */
    glass:
      'border border-white/[.10] bg-[#131A33]/85 backdrop-blur-2xl shadow-[0_20px_60px_-20px_rgba(0,0,0,.7)]',

    /* Lighter glass — matches nav bar */
    solid:
      'border border-white/[.10] bg-[#070914]/75 backdrop-blur-2xl shadow-[0_20px_70px_-30px_rgba(0,0,0,.9)]',

    /* Barely-there outline — matches feature tiles */
    outline:
      'border border-white/[.08] bg-white/[.025] backdrop-blur-xl shadow-[0_20px_60px_rgba(0,0,0,.18)]',

    /* Gradient border wrapper — matches Event Pass / login card */
    gradient:
      'border border-transparent bg-[linear-gradient(135deg,rgba(255,255,255,.35),rgba(255,255,255,.04)_28%,rgba(103,232,249,.25)_58%,rgba(139,92,246,.4))] p-px',
  };

  const hover = interactive
    ? 'transition duration-500 hover:-translate-y-1 hover:border-white/[.18]'
    : '';

  return (
    <div className={`relative ${r.halo} ${className}`}>
      {/* Rotating gradient halo (blurred behind card) */}
      {glow && (
        <div
          aria-hidden
          className={`pointer-events-none absolute -inset-[3px] ${r.halo} opacity-50 blur-xl`}
          style={{
            background: `conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, ${a.conic}, transparent 360deg)`,
            animation: 'borderGlow 11s linear infinite',
          }}
        />
      )}

      {/* Main surface */}
      <div
        className={`relative overflow-hidden ${r.outer} ${surfaces[variant]} ${hover}`}
      >
        {/* Rotating border light (for glass/solid variants) */}
        {glow && variant !== 'gradient' && (
          <div
            aria-hidden
            className={`pointer-events-none absolute inset-0 z-30 ${r.outer} p-px`}
            style={{
              background: `conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, ${a.conic}, transparent 360deg)`,
              WebkitMask:
                'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
              mask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
              animation: 'borderGlow 11s linear infinite',
            }}
          />
        )}

        {/* Top accent line */}
        {accent !== 'none' && (
          <div
            className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent ${a.line} to-transparent`}
          />
        )}

        {/* Scanline texture */}
        {scanlines && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[.04] [background-image:repeating-linear-gradient(0deg,#fff_0_1px,transparent_1px_4px)]"
          />
        )}

        {/* Inner content (when gradient wrapper is used, the "surface" wraps content) */}
        {variant === 'gradient' ? (
          <div
            className={`relative ${r.inner} bg-[#070914]/95 backdrop-blur-2xl`}
          >
            {children}
          </div>
        ) : (
          <div className="relative">{children}</div>
        )}
      </div>
    </div>
  );
}

/* ================================================================
   CARD HEADER
================================================================ */

interface CardHeaderProps {
  children?: React.ReactNode;
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function CardHeader({
  children,
  title,
  subtitle,
  eyebrow,
  actions,
  className = '',
}: CardHeaderProps) {
  return (
    <div
      className={`flex items-start justify-between gap-4 border-b border-white/[.08] px-6 py-5 ${className}`}
    >
      <div className="min-w-0">
        {eyebrow && (
          <p className="font-mono text-[9px] font-bold uppercase tracking-[.32em] text-cyan-300/60">
            {eyebrow}
          </p>
        )}

        {title && (
          <h3
            className="mt-2 text-lg font-black leading-tight tracking-[-.03em] text-white"
            style={{
              fontFamily:
                'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
            }}
          >
            {title}
          </h3>
        )}

        {subtitle && (
          <p className="mt-1.5 text-sm leading-6 text-white/45">
            {subtitle}
          </p>
        )}

        {children}
      </div>

      {actions && (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      )}
    </div>
  );
}

/* ================================================================
   CARD BODY
================================================================ */

interface CardBodyProps {
  children: React.ReactNode;
  className?: string;
  /** Removes default padding. */
  bare?: boolean;
}

export function CardBody({
  children,
  className = '',
  bare = false,
}: CardBodyProps) {
  return (
    <div className={`${bare ? '' : 'px-6 py-6'} ${className}`}>
      {children}
    </div>
  );
}

/* ================================================================
   CARD FOOTER
================================================================ */

interface CardFooterProps {
  children: React.ReactNode;
  className?: string;
}

export function CardFooter({
  children,
  className = '',
}: CardFooterProps) {
  return (
    <div
      className={`flex items-center justify-between gap-4 border-t border-white/[.08] px-6 py-4 ${className}`}
    >
      {children}
    </div>
  );
}
