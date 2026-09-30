'use client';

import { useState } from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import OrganizationSwitcher from './OrganizationSwitcher';

type PlatformRole = 'SUPER_ADMIN' | 'PARTICIPANT';

type OrganizationRole =
  | 'OWNER'
  | 'ADMIN'
  | 'ORGANIZER'
  | 'STAFF'
  | 'PARTICIPANT';

interface Organization {
  id: number;
  name: string;
  role: OrganizationRole;
}

interface AppShellProps {
  children: React.ReactNode;

  role?: PlatformRole;

  userName?: string;
  userEmail?: string;

  organizations?: Organization[];
  activeOrganizationId?: number;

  organizationRole?: OrganizationRole;

  onOrganizationChange?: (organization: Organization) => void;
}

const globalCss = `
  @keyframes appShellDrift {
    0%   { transform: translate3d(0, 0, 0) scale(1); }
    50%  { transform: translate3d(4%, -3%, 0) scale(1.08); }
    100% { transform: translate3d(0, 0, 0) scale(1); }
  }

  @keyframes appShellDriftReverse {
    0%   { transform: translate3d(0, 0, 0) scale(1); }
    50%  { transform: translate3d(-4%, 3%, 0) scale(1.08); }
    100% { transform: translate3d(0, 0, 0) scale(1); }
  }

  @keyframes appShellOrbit {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: .001ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: .001ms !important;
    }
  }
`;

export default function AppShell({
  children,
  role = 'PARTICIPANT',
  userName = 'User',
  userEmail = '',
  organizations = [],
  activeOrganizationId,
  organizationRole,
  onOrganizationChange,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeOrganization =
    organizations.find(
      (organization) =>
        organization.id === activeOrganizationId,
    ) ?? organizations[0];

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#03040B] text-white antialiased selection:bg-cyan-300/30 selection:text-white">
      <style dangerouslySetInnerHTML={{ __html: globalCss }} />

      {/* ============================================================
          AMBIENT BACKGROUND — aurora glows + grid + scanlines
      ============================================================ */}

      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        {/* Base color washes */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-10%,rgba(82,42,180,.28),transparent_40%),radial-gradient(circle_at_8%_30%,rgba(0,221,255,.10),transparent_25%),radial-gradient(circle_at_92%_65%,rgba(255,90,156,.08),transparent_25%)]" />

        {/* Drifting aurora blobs */}
        <div
          className="absolute -left-[22rem] -top-[22rem] h-[52rem] w-[52rem] rounded-full bg-[radial-gradient(circle,rgba(34,211,238,.10),transparent_68%)] blur-3xl"
          style={{
            animation: 'appShellDrift 32s ease-in-out infinite',
          }}
        />

        <div
          className="absolute -right-[20rem] top-[25%] h-[48rem] w-[48rem] rounded-full bg-[radial-gradient(circle,rgba(139,92,246,.10),transparent_68%)] blur-3xl"
          style={{
            animation: 'appShellDriftReverse 38s ease-in-out infinite',
          }}
        />

        <div
          className="absolute left-[35%] bottom-[10%] h-[38rem] w-[38rem] rounded-full bg-[radial-gradient(circle,rgba(236,72,153,.06),transparent_70%)] blur-3xl"
          style={{
            animation: 'appShellDrift 44s ease-in-out infinite',
          }}
        />

        {/* Grid overlay with radial mask */}
        <div className="absolute inset-0 opacity-[.11] [background-image:linear-gradient(rgba(255,255,255,.12)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_at_top,#000_10%,transparent_72%)]" />

        {/* Bottom fade to solid */}
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_0%,rgba(3,4,11,.2)_45%,#03040B_100%)]" />

        {/* Faint scanlines */}
        <div className="absolute inset-0 opacity-[.025] [background-image:repeating-linear-gradient(0deg,#fff_0_1px,transparent_1px_5px)]" />
      </div>

      {/* ============================================================
          DESKTOP SIDEBAR
      ============================================================ */}

      <Sidebar
        role={role}
        organizationRole={organizationRole}
      />

      {/* ============================================================
          MOBILE SIDEBAR DRAWER
      ============================================================ */}

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          {/* Backdrop */}
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 cursor-default bg-black/75 backdrop-blur-md"
            style={{
              animation: 'appShellFadeIn .2s ease-out both',
            }}
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Drawer */}
          <div
            className="relative h-full w-72 max-w-[85vw]"
            style={{
              animation: 'appShellSlideIn .28s cubic-bezier(.2,.7,.2,1) both',
            }}
          >
            {/* Sidebar mounts fresh — hidden lg:flex overridden via wrapper */}
            <div className="h-full bg-[#070914]/95 backdrop-blur-2xl border-r border-white/[.08] shadow-[0_30px_100px_-20px_rgba(0,0,0,.9)]">
              <Sidebar
                role={role}
                organizationRole={organizationRole}
              />
            </div>

            {/* Close button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation"
              className="group absolute right-3 top-4 grid h-9 w-9 place-items-center rounded-xl border border-white/[.10] bg-white/[.04] text-white/50 backdrop-blur-md transition duration-300 hover:-translate-y-0.5 hover:border-cyan-300/30 hover:bg-cyan-300/[.08] hover:text-cyan-200"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden
              >
                <path d="M3 3L11 11M11 3L3 11" />
              </svg>
            </button>

            {/* Top accent line inside drawer */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 left-0 w-px bg-gradient-to-b from-transparent via-cyan-300/25 to-transparent"
            />
          </div>
        </div>
      )}

      {/* ============================================================
          MAIN APPLICATION
      ============================================================ */}

      <div className="relative z-10 lg:ml-64">
        <Topbar
          userName={userName}
          userEmail={userEmail}
          organizationName={activeOrganization?.name}
          onMenuClick={() => setMobileMenuOpen(true)}
        />

        <main className="min-h-[calc(100vh-5rem)] px-4 pb-16 pt-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[100rem]">
            {/* Organization switcher */}
            {role !== 'SUPER_ADMIN' &&
              organizations.length > 0 && (
                <div className="mb-6 max-w-sm">
                  <OrganizationSwitcher
                    organizations={organizations}
                    activeOrganizationId={
                      activeOrganizationId
                    }
                    onChange={onOrganizationChange}
                  />
                </div>
              )}

            {children}
          </div>
        </main>
      </div>

      {/* Additional keyframes — must live outside the injected block so it's global */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @keyframes appShellFadeIn {
              from { opacity: 0; }
              to   { opacity: 1; }
            }

            @keyframes appShellSlideIn {
              from { opacity: 0; transform: translateX(-16px); }
              to   { opacity: 1; transform: translateX(0); }
            }
          `,
        }}
      />
    </div>
  );
}