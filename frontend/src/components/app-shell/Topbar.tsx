
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';

import type {
  OrganizationRole,
  PlatformRole,
} from '@/types/auth';

import { useAuth } from '@/providers/auth-provider';

interface TopbarProps {
  userName?: string;
  userEmail?: string;
  organizationName?: string;
  role?: PlatformRole;
  organizationRole?: OrganizationRole;
  onMenuClick?: () => void;
}

const pageTitles: Record<string, string> = {
  '/dashboard': 'Overview',
  '/dashboard/my-events': 'My Events',
  '/dashboard/events/feedback': 'Event Feedback',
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

function getPageTitle(pathname: string): string {
  if (pageTitles[pathname]) {
    return pageTitles[pathname];
  }

  const matchingPath = Object.keys(pageTitles)
    .sort((a, b) => b.length - a.length)
    .find((path) => pathname.startsWith(`${path}/`));

  return matchingPath ? pageTitles[matchingPath] : 'EventX';
}

function getProfileRoute(
  role: PlatformRole,
  organizationRole?: OrganizationRole,
): string {
  if (role === 'SUPER_ADMIN') {
    return '/admin';
  }

  if (
    organizationRole === 'OWNER' ||
    organizationRole === 'ADMIN' ||
    organizationRole === 'ORGANIZER' ||
    organizationRole === 'STAFF'
  ) {
    return '/organizer';
  }

  return '/dashboard/profile';
}

export default function Topbar({
  userName = 'User',
  userEmail = '',
  organizationName,
  role = 'PARTICIPANT',
  organizationRole,
  onMenuClick,
}: TopbarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const { signOut } = useAuth();

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const userMenuRef = useRef<HTMLDivElement>(null);
  const userMenuButtonRef = useRef<HTMLButtonElement>(null);
  const logoutLock = useRef(false);

  const pageTitle = getPageTitle(pathname);
  const profileRoute = getProfileRoute(role, organizationRole);

  const initials = userName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((name) => name.charAt(0))
    .join('')
    .toUpperCase();

  const closeUserMenu = useCallback((restoreFocus = false) => {
    setUserMenuOpen(false);

    if (restoreFocus) {
      requestAnimationFrame(() => {
        userMenuButtonRef.current?.focus();
      });
    }
  }, []);

  const handleLogout = useCallback(async () => {
    if (logoutLock.current) return;

    logoutLock.current = true;
    setLoggingOut(true);
    setUserMenuOpen(false);

    try {
      await signOut();
      router.replace('/login');
    } catch {
      logoutLock.current = false;
      setLoggingOut(false);
    }
  }, [signOut, router]);

  // Close the menu when navigating to another route.
  useEffect(() => {
    setUserMenuOpen(false);
  }, [pathname]);

  // Close the menu when clicking or tapping outside it.
  useEffect(() => {
    if (!userMenuOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeUserMenu(true);
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [userMenuOpen, closeUserMenu]);

  return (
    <header className="sticky top-0 z-30 px-4 pt-4 sm:px-6 lg:px-8">
      <div className="relative flex h-16 items-center justify-between rounded-2xl bg-indigo-950 px-4 shadow-lg shadow-indigo-950/20 sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
        >
          <div className="absolute -top-16 left-1/4 h-32 w-64 bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,.35),transparent_70%)]" />
        </div>

        {/* Left: menu and page title */}
        <div className="relative flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Open navigation"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/5 text-indigo-200 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 lg:hidden"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 18 18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M2 5H16M2 9H16M2 13H10" />
            </svg>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="hidden text-sm text-indigo-300 sm:inline">
                Workspace
              </span>

              <span className="hidden text-sm text-indigo-400 sm:inline">
                /
              </span>

              <h1
                className="truncate text-base font-black tracking-[-.03em] text-white sm:text-lg"
                style={{
                  fontFamily:
                    'var(--font-geist-sans), Inter, ui-sans-serif, system-ui, sans-serif',
                  fontWeight: 800,
                  letterSpacing: '-0.03em',
                }}
              >
                {pageTitle}
              </h1>
            </div>

            {organizationName && (
              <div className="mt-0.5 flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />

                <p className="truncate text-xs font-medium text-indigo-300">
                  {organizationName}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right: workspace actions and user menu */}
        <div className="relative flex items-center gap-2 sm:gap-3">
          {/* Search is not connected to a search feature yet. */}
          <button
            type="button"
            disabled
            aria-label="Search coming soon"
            title="Search coming soon"
            className="hidden h-10 cursor-not-allowed items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3 text-indigo-300/60 opacity-70 md:flex"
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
              aria-hidden="true"
            >
              <circle cx="7" cy="7" r="5" />
              <path d="M11 11L14 14" />
            </svg>

            <span className="text-sm font-medium">Search</span>

            <kbd className="ml-4 rounded-md border border-white/15 bg-white/5 px-1.5 py-0.5 text-xs font-semibold text-indigo-300">
              /
            </kbd>
          </button>

          {/* Notifications are not connected to a notification service yet. */}
          <button
            type="button"
            disabled
            aria-label="Notifications coming soon"
            title="Notifications coming soon"
            className="relative grid h-10 w-10 cursor-not-allowed place-items-center rounded-xl border border-white/10 bg-white/5 text-indigo-300/60 opacity-70"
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
              aria-hidden="true"
            >
              <path d="M13.5 6.5a4.5 4.5 0 0 0-9 0c0 5-2 6-2 6h13s-2-1-2-6" />
              <path d="M10.5 15.5a1.5 1.5 0 0 1-3 0" />
            </svg>

            <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-cyan-300 ring-2 ring-indigo-950" />
          </button>

          {/* User menu */}
          <div ref={userMenuRef} className="relative">
            <button
              ref={userMenuButtonRef}
              type="button"
              onClick={() => setUserMenuOpen((value) => !value)}
              aria-expanded={userMenuOpen}
              aria-haspopup="menu"
              aria-controls="topbar-user-menu"
              disabled={loggingOut}
              className={`flex h-10 items-center gap-2 rounded-xl border p-1 pr-2.5 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:cursor-wait disabled:opacity-60 ${
                userMenuOpen
                  ? 'border-cyan-300/40 bg-white/10'
                  : 'border-white/10 bg-white/5 hover:bg-white/10'
              }`}
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-400 text-[11px] font-black tracking-wide text-white">
                {initials || 'U'}
              </span>

              <div className="hidden max-w-[10rem] text-left sm:block">
                <p className="truncate text-sm font-semibold text-white">
                  {userName}
                </p>

                {userEmail && (
                  <p className="truncate text-xs text-indigo-300">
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
                className={`hidden text-indigo-300 transition-transform duration-300 sm:inline ${
                  userMenuOpen ? 'rotate-180 text-white' : ''
                }`}
                aria-hidden="true"
              >
                <path d="M3 4.5L6 7.5L9 4.5" />
              </svg>
            </button>

            {userMenuOpen && (
              <div
                id="topbar-user-menu"
                role="menu"
                aria-label="User menu"
                className="absolute right-0 top-[calc(100%+10px)] z-50 w-64 origin-top-right overflow-hidden rounded-2xl border border-white/10 bg-indigo-950 shadow-2xl shadow-indigo-950/40"
              >
                <div className="flex items-center gap-3 border-b border-white/10 p-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-400 text-xs font-black tracking-wide text-white">
                    {initials || 'U'}
                  </span>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {userName}
                    </p>

                    {userEmail && (
                      <p className="mt-0.5 truncate text-xs text-indigo-300">
                        {userEmail}
                      </p>
                    )}
                  </div>
                </div>

                <div className="p-2">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      closeUserMenu();
                      router.push(profileRoute);
                    }}
                    className="group flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-cyan-300"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/5 text-indigo-300 transition group-hover:text-white">
                      ○
                    </span>

                    <span className="text-sm font-medium text-indigo-100 transition group-hover:text-white">
                      {profileRoute === '/dashboard/profile'
                        ? 'Profile'
                        : 'Workspace'}
                    </span>
                  </button>
                </div>

                <div className="border-t border-white/10 p-2">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="group flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition hover:bg-rose-500/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-rose-300 disabled:cursor-wait disabled:opacity-60"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-rose-500/10 text-rose-300">
                      ↪
                    </span>

                    <span className="text-sm font-medium text-rose-300 transition group-hover:text-rose-200">
                      {loggingOut ? 'Signing out...' : 'Sign out'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
