
import React from 'react';

type BadgeVariant =
  | 'default'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'draft'
  | 'published'
  | 'ongoing'
  | 'completed'
  | 'cancelled';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  children: React.ReactNode;
  variant?: BadgeVariant;
  withDot?: boolean;
}

export default function Badge({
  children,
  variant = 'default',
  withDot = false,
  className = '',
  ...props
}: BadgeProps) {
  const variants: Record<
    BadgeVariant,
    { classes: string; dot: string; glow: string }
  > = {
    default: {
      classes: 'border-white/[.10] bg-white/[.06] text-white/70',
      dot: 'bg-white/50',
      glow: 'rgba(255,255,255,0.4)',
    },
    info: {
      classes: 'border-cyan-300/30 bg-cyan-300/[.10] text-cyan-200',
      dot: 'bg-cyan-300',
      glow: 'rgba(34,211,238,0.8)',
    },
    success: {
      classes:
        'border-emerald-300/30 bg-emerald-300/[.10] text-emerald-200',
      dot: 'bg-emerald-300',
      glow: 'rgba(110,231,183,0.8)',
    },
    warning: {
      classes: 'border-amber-300/30 bg-amber-300/[.10] text-amber-200',
      dot: 'bg-amber-300',
      glow: 'rgba(252,211,77,0.8)',
    },
    danger: {
      classes: 'border-rose-300/30 bg-rose-300/[.10] text-rose-200',
      dot: 'bg-rose-300',
      glow: 'rgba(253,164,175,0.8)',
    },
    draft: {
      classes:
        'border-violet-300/30 bg-violet-300/[.10] text-violet-200',
      dot: 'bg-violet-300',
      glow: 'rgba(167,139,250,0.8)',
    },
    published: {
      classes: 'border-cyan-300/30 bg-cyan-300/[.10] text-cyan-200',
      dot: 'bg-cyan-300',
      glow: 'rgba(34,211,238,0.8)',
    },
    ongoing: {
      classes:
        'border-emerald-300/30 bg-emerald-300/[.10] text-emerald-200',
      dot: 'bg-emerald-300',
      glow: 'rgba(52,211,153,0.8)',
    },
    completed: {
      classes: 'border-white/[.15] bg-white/[.06] text-white/60',
      dot: 'bg-white/40',
      glow: 'rgba(255,255,255,0.4)',
    },
    cancelled: {
      classes: 'border-rose-300/30 bg-rose-300/[.10] text-rose-200',
      dot: 'bg-rose-300',
      glow: 'rgba(251,113,133,0.8)',
    },
  };

  const config = variants[variant];

  return (
    <span
      {...props}
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[9px] font-bold uppercase tracking-[.24em] backdrop-blur-md ${config.classes} ${className}`}
    >
      {withDot && (
        <span
          aria-hidden="true"
          className={`h-1 w-1 shrink-0 rounded-full ${config.dot}`}
          style={{ boxShadow: `0 0 8px ${config.glow}` }}
        />
      )}

      <span className="leading-none">{children}</span>
    </span>
  );
}
