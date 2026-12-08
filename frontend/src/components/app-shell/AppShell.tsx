
'use client';

import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';

import Sidebar from './Sidebar';
import Topbar from './Topbar';
import Footer from './Footer';

import { useAuth } from '@/providers/auth-provider';

interface AppShellProps {
  children: ReactNode;
}

const globalCss = `
  @keyframes appShellFadeIn {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  @keyframes appShellSlideIn {
    from {
      opacity: 0;
      transform: translateX(-16px);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .eventx *,
    .eventx *::before,
    .eventx *::after {
      animation: none !important;
      transition: none !important;
      scroll-behavior: auto !important;
    }
  }
`;

export default function AppShell({ children }: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const {
    user,
    activeOrganization,
    isAuthenticated,
    loading,
  } = useAuth();

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = 'hidden';

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    }

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  if (loading) {
    return (
      <div className="eventx grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-600">
        Loading…
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  const platformRole = user.role;
  const organizationRole = activeOrganization?.role;

  return (
    <div className="eventx relative min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 antialiased selection:bg-indigo-200">
      <style>{globalCss}</style>

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[32rem] bg-[radial-gradient(ellipse_at_20%_0%,rgba(99,102,241,.10),transparent_55%),radial-gradient(ellipse_at_85%_10%,rgba(6,182,212,.10),transparent_50%)]"
      />

      <Sidebar role={platformRole} />

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 cursor-default bg-slate-900/40 backdrop-blur-sm"
            style={{
              animation: 'appShellFadeIn .2s ease-out both',
            }}
            onClick={() => setMobileMenuOpen(false)}
          />

          <div
            className="relative h-full w-72 max-w-[85vw]"
            style={{
              animation:
                'appShellSlideIn .28s cubic-bezier(.2,.7,.2,1) both',
            }}
          >
            <Sidebar role={platformRole} mobile />

            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-4 z-10 grid h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-indigo-300 hover:text-indigo-600"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M3 3L11 11M11 3L3 11" />
              </svg>
            </button>
          </div>
        </div>
      )}

      <div className="relative z-10 flex min-h-screen flex-col lg:ml-64">
        <Topbar
          userName={user.name}
          userEmail={user.email}
          organizationName={activeOrganization?.name}
          role={platformRole}
          organizationRole={organizationRole}
          onMenuClick={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 px-4 pb-16 pt-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[100rem]">
            {children}
          </div>
        </main>

        <Footer />
      </div>
    </div>
  );
}
