'use client';

import Link from 'next/link';
import { useRef, type ReactNode } from 'react';

type Props = {
  href: string;
  children: ReactNode;
  className?: string;
  strength?: number;
};

/**
 * Wraps a Link with a subtle magnetic pull toward the cursor.
 */
export default function MagneticButton({
  href,
  children,
  className = '',
  strength = 18,
}: Props) {
  const ref = useRef<HTMLAnchorElement>(null);

  const handleMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    el.style.transform = `translate(${(x / rect.width) * strength}px, ${
      (y / rect.height) * strength
    }px)`;
  };

  const handleLeave = () => {
    const el = ref.current;
    if (el) el.style.transform = 'translate(0, 0)';
  };

  return (
    <Link
      ref={ref}
      href={href}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`magnetic-btn ${className}`}
    >
      {children}
    </Link>
  );
}