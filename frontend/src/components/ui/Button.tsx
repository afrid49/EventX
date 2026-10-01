'use client';

import React from 'react';

type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'danger'
  | 'outline'
  | 'violet';

type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  withArrow?: boolean;
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  withArrow = false,
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  const base =
    'group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full font-mono font-bold uppercase tracking-[.22em] transition duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#03040B] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0';

  const variants: Record<ButtonVariant, string> = {
    /* Cyan → violet gradient, matches landing CTA + login submit */
    primary:
      'border border-cyan-200/40 bg-gradient-to-r from-cyan-300 via-cyan-400 to-violet-400 text-[#031016] shadow-[0_0_45px_-12px_rgba(34,211,238,.8)] hover:-translate-y-0.5 hover:shadow-[0_0_60px_-8px_rgba(139,92,246,.9)]',

    /* Glass panel — matches nav / card surfaces */
    secondary:
      'border border-white/[.10] bg-white/[.04] text-white/80 backdrop-blur-xl hover:-translate-y-0.5 hover:border-white/[.20] hover:bg-white/[.07] hover:text-white',

    /* Text-only — matches footer links / subtle actions */
    ghost:
      'text-white/50 hover:bg-white/[.05] hover:text-white',

    /* Rose — destructive actions */
    danger:
      'border border-rose-300/30 bg-rose-300/[.10] text-rose-200 backdrop-blur-xl hover:-translate-y-0.5 hover:border-rose-300/50 hover:bg-rose-300/[.18] hover:text-rose-100',

    /* Cyan outline — for less prominent primary actions */
    outline:
      'border border-cyan-300/30 bg-cyan-300/[.05] text-cyan-100 backdrop-blur-xl hover:-translate-y-0.5 hover:border-cyan-300/50 hover:bg-cyan-300/[.12]',

    /* Violet — for "edit" / management actions */
    violet:
      'border border-violet-300/30 bg-violet-300/[.10] text-violet-100 backdrop-blur-xl hover:-translate-y-0.5 hover:border-violet-300/50 hover:bg-violet-300/[.18]',
  };

  const sizes: Record<ButtonSize, string> = {
    sm: 'h-9 px-4 text-[9px]',
    md: 'h-11 px-5 text-[10px]',
    lg: 'h-12 px-7 text-[11px]',
  };

  const showShimmer =
    variant === 'primary' ||
    variant === 'danger' ||
    variant === 'outline' ||
    variant === 'violet';

  return (
    <button
      disabled={disabled || loading}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      <span className="relative z-10 inline-flex items-center gap-2">
        {loading && (
          <span
            aria-hidden
            className="h-3 w-3 animate-spin rounded-full border-2 border-current/30 border-t-current"
          />
        )}

        <span>{children}</span>

        {withArrow && !loading && (
          <span className="transition-transform duration-300 group-hover:translate-x-1">
            →
          </span>
        )}
      </span>

      {showShimmer && !loading && (
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-1/2 -translate-x-[130%] skew-x-[-20deg] bg-white/60 blur-md group-hover:animate-[shimmerSweep_.7s_ease-out]"
        />
      )}
    </button>
  );
}
