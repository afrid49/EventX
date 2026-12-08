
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
  type = 'button',
  ...props
}: ButtonProps) {
  const base =
    'group inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none';

  const variants: Record<ButtonVariant, string> = {
    primary:
      'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-500',

    secondary:
      'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50',

    ghost:
      'text-slate-600 hover:bg-slate-100 hover:text-slate-900',

    danger:
      'bg-rose-600 text-white shadow-lg shadow-rose-600/20 hover:bg-rose-500',

    outline:
      'border border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100',

    violet:
      'border border-violet-300 bg-violet-50 text-violet-700 hover:bg-violet-100',
  };

  const sizes: Record<ButtonSize, string> = {
    sm: 'h-9 px-4 text-sm',
    md: 'h-11 px-5 text-sm',
    lg: 'h-12 px-7 text-base',
  };

  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current/30 border-t-current motion-reduce:animate-none"
        />
      )}

      <span>{children}</span>

      {withArrow && !loading && (
        <span
          aria-hidden="true"
          className="transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
        >
          →
        </span>
      )}
    </button>
  );
}
