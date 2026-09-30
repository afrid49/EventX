'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

interface TopbarProps {
  userName?: string;
  userEmail?: string;
  organizationName?: string;
  onMenuClick?: () => void;
}

const pageTitles: Record<string, string> = {
  '/dashboard': 'Overview',
  '/dashboard/events': 'My Events',
  '/dashboard/qr': 'QR Passes',
  '/dashboard/certificates': 'Certificates',
  '/dashboard/profile': 'Profile',

  '/organizer': 'Overview',
  '/organizer/events': 'Events',
  '/organizer/registrations': 'Registrations',
  '/organizer/attendance': 'Attendance',
  '/organizer/feedback': 'Feedback',
  '/organizer/certificates': 'Certificates',
  '/organizer/members': 'Members',
  '/organizer/settings': 'Settings',

  '/admin': 'Overview',
  '/admin/users': 'Users',
  '/admin/organizations': 'Organizations',
  '/admin/events': 'Events',
  '/admin/registrations': 'Registrations',
};

function getPageTitle(pathname: string) {
  if (pageTitles[pathname]) {
    return pageTitles[pathname];
  }

  const matchingPath = Object.keys(pageTitles)
    .sort((a, b) => b.length - a.length)
    .find((path) => pathname.startsWith(`${path}/`));

  if (matchingPath) {
    return pageTitles[matchingPath];
  }

  return 'EventX';
}

export default function Topbar({
  userName = 'User',
  userEmail = '',
  organizationName,
  onMenuClick,
}: TopbarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const pageTitle = getPageTitle(pathname);

  const initials = userName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((name) => name[0])
    .join('')
    .toUpperCase();

  const handleLogout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
    localStorage.removeItem('organizations');

    router.replace('/login');
  };

  // Close user menu on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    }

    if (userMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () =>
        document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [userMenuOpen]);

  return (
    <header className="sticky top-0 z-30 px-4 pt-4 sm:px-6 lg:ml-64 lg:px-8">
      <div className="relative flex h-16 items-center justify-between rounded-2xl border border-white/[.10] bg-[#070914]/75 px-4 shadow-[0_20px_70px_-30px_rgba(0,0,0,.9)] backdrop-blur-2xl sm:px-6">
        {/* Top accent line */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/40 to-transparent"
        />

        {/* ============================================================
            LEFT — menu button + breadcrumb
        ============================================================ */}
        <div className="flex min-w-0 items-center gap-3">
          {/* Mobile menu */}
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Open navigation"
            className="group grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/[.10] bg-white/[.03] text-white/60 transition duration-300 hover:-translate-y-0.5 hover:border-cyan-300/30 hover:bg-cyan-300/[.06] hover:text-cyan-200 lg:hidden"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 18 18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden
            >
              <path d="M2 5H16M2 9H16M2 13H10" />
            </svg>
          </button>

          {/* Breadcrumb */}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="hidden font-mono text-[9px] font-bold uppercase tracking-[.32em] text-white/30 sm:inline">
                Workspace
              </span>

              <span className="hidden font-mono text-[10px] text-white/20 sm:inline">
                /
              </span>

              <h1
                className="truncate text-base font-black tracking-[-.03em] text-white sm:text-lg"
                style={{
                  fontFamily:
                    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
                }}
              >
                {pageTitle}
              </h1>
            </div>

            {organizationName && (
              <div className="mt-0.5 flex items-center gap-1.5">
                <span className="h-1 w-1 rounded-full bg-cyan-300 shadow-[0_0_6px_rgba(103,232,249,.8)]" />

                <p className="truncate font-mono text-[8px] font-bold uppercase tracking-[.28em] text-white/40">
                  {organizationName}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* ============================================================
            RIGHT — search + notifications + user
        ============================================================ */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Search */}
          <button
            type="button"
            className="group hidden h-10 items-center gap-2.5 rounded-xl border border-white/[.10] bg-white/[.03] px-3 text-white/40 backdrop-blur-md transition duration-300 hover:-translate-y-0.5 hover:border-cyan-300/30 hover:bg-white/[.06] hover:text-white/70 md:flex"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
              className="transition group-hover:text-cyan-200"
            >
              <circle cx="7" cy="7" r="5" />
              <path d="M11 11L14 14" />
            </svg>

            <span className="font-mono text-[10px] font-bold uppercase tracking-[.22em]">
              Search
            </span>

            <kbd className="ml-4 rounded-md border border-white/[.10] bg-white/[.03] px-1.5 py-0.5 font-mono text-[9px] font-bold text-white/30">
              /
            </kbd>
          </button>

          {/* Notifications */}
          <button
            type="button"
            aria-label="Notifications"
            className="group relative grid h-10 w-10 place-items-center rounded-xl border border-white/[.10] bg-white/[.03] text-white/55 backdrop-blur-md transition duration-300 hover:-translate-y-0.5 hover:border-cyan-300/30 hover:bg-cyan-300/[.06] hover:text-cyan-200"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 18 18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M13.5 6.5a4.5 4.5 0 0 0-9 0c0 5-2 6-2 6h13s-2-1-2-6" />
              <path d="M10.5 15.5a1.5 1.5 0 0 1-3 0" />
            </svg>

            {/* Pulsing badge */}
            <span className="absolute right-2.5 top-2.5 flex h-1.5 w-1.5">
              <span
                className="absolute inset-0 rounded-full bg-cyan-300 opacity-60"
                style={{ animation: 'pulseGlow 2s ease-in-out infinite' }}
              />
              <span className="relative h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(103,232,249,.9)]" />
            </span>
          </button>

          {/* User dropdown */}
          <div ref={userMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setUserMenuOpen((value) => !value)}
              aria-expanded={userMenuOpen}
              aria-haspopup="menu"
              className={`group flex h-10 items-center gap-2 rounded-xl border bg-white/[.03] p-1 pr-2.5 backdrop-blur-md transition duration-300 ${
                userMenuOpen
                  ? 'border-cyan-300/30 bg-cyan-300/[.06]'
                  : 'border-white/[.10] hover:-translate-y-0.5 hover:border-cyan-300/25 hover:bg-white/[.06]'
              }`}
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-cyan-300/25 bg-gradient-to-br from-cyan-400/20 to-violet-500/20 font-mono text-[10px] font-black tracking-[.05em] text-cyan-100">
                {initials || 'U'}
              </span>

              <div className="hidden max-w-[10rem] text-left sm:block">
                <p className="truncate text-xs font-bold tracking-[-.01em] text-white">
                  {userName}
                </p>

                {userEmail && (
                  <p className="truncate font-mono text-[9px] text-white/40">
                    {userEmail}
                  </p>
                )}
              </div>

              <svg
                width="10"
                height="10"
                viewBox="0 0 12 12"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`hidden text-white/40 transition-transform duration-300 sm:inline ${
                  userMenuOpen ? 'rotate-180 text-cyan-200' : ''
                }`}
                aria-hidden
              >
                <path d="M3 4.5L6 7.5L9 4.5" />
              </svg>
            </button>

            {/* User menu dropdown */}
            {userMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-[calc(100%+10px)] z-50 w-64 origin-top-right overflow-hidden rounded-2xl border border-white/[.10] bg-[#070914]/95 backdrop-blur-2xl shadow-[0_30px_80px_-20px_rgba(0,0,0,.9)]"
              >
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/50 to-transparent"
                />

                {/* User info header */}
                <div className="flex items-center gap-3 border-b border-white/[.08] p-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-cyan-300/25 bg-gradient-to-br from-cyan-400/20 to-violet-500/20 font-mono text-[11px] font-black tracking-[.05em] text-cyan-100">
                    {initials || 'U'}
                  </span>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold tracking-[-.02em] text-white">
                      {userName}
                    </p>
                    {userEmail && (
                      <p className="mt-0.5 truncate font-mono text-[9px] text-white/40">
                        {userEmail}
                      </p>
                    )}
                  </div>
                </div>

                {/* Menu items */}
                <div className="p-2">
                  <button
                    type="button"
                    role="menuitem"
                    className="group flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition hover:bg-white/[.045]"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/[.10] bg-white/[.03] text-white/50 transition group-hover:border-cyan-300/30 group-hover:text-cyan-200">
                      ○
                    </span>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[.22em] text-white/60 transition group-hover:text-white">
                      Profile
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    className="group flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition hover:bg-white/[.045]"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/[.10] bg-white/[.03] text-white/50 transition group-hover:border-cyan-300/30 group-hover:text-cyan-200">
                      ⚙
                    </span>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[.22em] text-white/60 transition group-hover:text-white">
                      Settings
                    </span>
                  </button>
                </div>

                {/* Sign out */}
                <div className="border-t border-white/[.08] p-2">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="group flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition hover:bg-rose-300/[.06]"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-rose-300/20 bg-rose-300/[.06] text-rose-200/80 transition group-hover:border-rose-300/40 group-hover:text-rose-200">
                      ↪
                    </span>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[.22em] text-rose-200/70 transition group-hover:text-rose-200">
                      Sign out
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Keyframes */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @keyframes pulseGlow {
              0%, 100% { opacity: .35; transform: scale(1); }
              50%      { opacity: .9;  transform: scale(1.6); }
            }
          `,
        }}
      />
    </header>
  );
}