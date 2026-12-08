
'use client';

import React from 'react';

type CardVariant = 'glass' | 'solid' | 'outline' | 'gradient';
type CardAccent = 'cyan' | 'violet' | 'pink' | 'emerald' | 'rose' | 'none';
type CardRadius = 'md' | 'lg' | 'xl';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  variant?: CardVariant;
  glow?: boolean;
  accent?: CardAccent;
  scanlines?: boolean;
  interactive?: boolean;
  rounded?: CardRadius;
}

const accentMap: Record<
  CardAccent,
  { bar: string; ring: string; shadow: string }
> = {
  cyan: {
    bar: 'from-cyan-500 to-cyan-300',
    ring: 'ring-cyan-400/40',
    shadow: 'shadow-cyan-500/15',
  },
  violet: {
    bar: 'from-violet-500 to-violet-300',
    ring: 'ring-violet-400/40',
    shadow: 'shadow-violet-500/15',
  },
  pink: {
    bar: 'from-pink-500 to-pink-300',
    ring: 'ring-pink-400/40',
    shadow: 'shadow-pink-500/15',
  },
  emerald: {
    bar: 'from-emerald-500 to-emerald-300',
    ring: 'ring-emerald-400/40',
    shadow: 'shadow-emerald-500/15',
  },
  rose: {
    bar: 'from-rose-500 to-rose-300',
    ring: 'ring-rose-400/40',
    shadow: 'shadow-rose-500/15',
  },
  none: {
    bar: 'from-slate-300 to-slate-200',
    ring: 'ring-slate-300/50',
    shadow: 'shadow-slate-500/10',
  },
};

const radiusMap: Record<CardRadius, string> = {
  md: 'rounded-2xl',
  lg: 'rounded-3xl',
  xl: 'rounded-[2rem]',
};

const surfaces: Record<CardVariant, string> = {
  glass: 'border border-slate-200 bg-white shadow-sm',
  solid: 'border border-slate-300 bg-white shadow-md',
  outline: 'border border-slate-200 bg-slate-50',
  gradient:
    'border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-cyan-50 shadow-sm',
};

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  function Card(
    {
      children,
      className = '',
      variant = 'glass',
      glow = false,
      accent = 'cyan',
      scanlines: _scanlines = false,
      interactive = false,
      rounded = 'lg',
      ...rest
    },
    ref,
  ) {
    const accentConfig = accentMap[accent];
    const radius = radiusMap[rounded];

    const glowClass = glow
      ? `ring-2 ${accentConfig.ring} shadow-xl ${accentConfig.shadow}`
      : '';

    const hoverClass = interactive
      ? 'transition duration-300 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md'
      : '';

    return (
      <div
        ref={ref}
        className={`relative ${radius} ${className}`}
        {...rest}
      >
        <div
          className={`relative overflow-hidden ${radius} ${surfaces[variant]} ${glowClass} ${hoverClass}`}
        >
          {accent !== 'none' && (
            <div
              aria-hidden="true"
              className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${accentConfig.bar}`}
            />
          )}

          <div className="relative">{children}</div>
        </div>
      </div>
    );
  },
);

Card.displayName = 'Card';

export default Card;

/* -------------------------------------------------------------------------- */
/* Card Header                                                                */
/* -------------------------------------------------------------------------- */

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
      className={`flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5 ${className}`}
    >
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-sm font-medium text-indigo-600">
            {eyebrow}
          </p>
        )}

        {title && (
          <h3
            className={`${eyebrow ? 'mt-1' : ''} text-lg font-black leading-tight tracking-[-.02em] text-slate-900`}
            style={{
              fontFamily:
                'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
            }}
          >
            {title}
          </h3>
        )}

        {subtitle && (
          <p className="mt-1.5 text-sm leading-6 text-slate-600">
            {subtitle}
          </p>
        )}

        {children}
      </div>

      {actions && (
        <div className="flex shrink-0 items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Card Body                                                                  */
/* -------------------------------------------------------------------------- */

interface CardBodyProps {
  children: React.ReactNode;
  className?: string;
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

/* -------------------------------------------------------------------------- */
/* Card Footer                                                                */
/* -------------------------------------------------------------------------- */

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
      className={`flex items-center justify-between gap-4 border-t border-slate-100 bg-slate-50/60 px-6 py-4 ${className}`}
    >
      {children}
    </div>
  );
}
