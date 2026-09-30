'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

interface SidebarProps {
  role: 'SUPER_ADMIN' | 'PARTICIPANT';
  organizationRole?:
    | 'OWNER'
    | 'ADMIN'
    | 'ORGANIZER'
    | 'STAFF'
    | 'PARTICIPANT';
}

interface NavItem {
  label: string;
  href: string;
  icon: string;
}

const participantNavigation: NavItem[] = [
  { label: 'Overview', href: '/dashboard', icon: '⌂' },
  { label: 'My Events', href: '/dashboard/events', icon: '◈' },
  { label: 'QR Passes', href: '/dashboard/qr', icon: '▦' },
  { label: 'Certificates', href: '/dashboard/certificates', icon: '◇' },
  { label: 'Profile', href: '/dashboard/profile', icon: '○' },
];

const organizationNavigation: NavItem[] = [
  { label: 'Overview', href: '/organizer', icon: '⌂' },
  { label: 'Events', href: '/organizer/events', icon: '◈' },
  { label: 'Registrations', href: '/organizer/registrations', icon: '◎' },
  { label: 'Attendance', href: '/organizer/attendance', icon: '✓' },
  { label: 'Feedback', href: '/organizer/feedback', icon: '◇' },
  { label: 'Certificates', href: '/organizer/certificates', icon: '▱' },
  { label: 'Members', href: '/organizer/members', icon: '◌' },
  { label: 'Settings', href: '/organizer/settings', icon: '⚙' },
];

const adminNavigation: NavItem[] = [
  { label: 'Overview', href: '/admin', icon: '⌂' },
  { label: 'Users', href: '/admin/users', icon: '◎' },
  { label: 'Organizations', href: '/admin/organizations', icon: '▣' },
  { label: 'Events', href: '/admin/events', icon: '◈' },
  { label: 'Registrations', href: '/admin/registrations', icon: '▤' },
];

function isOrganizationRole(
  role?: SidebarProps['organizationRole'],
) {
  return (
    role === 'OWNER' ||
    role === 'ADMIN' ||
    role === 'ORGANIZER' ||
    role === 'STAFF'
  );
}

function getNavigation(
  role: SidebarProps['role'],
  organizationRole?: SidebarProps['organizationRole'],
) {
  if (role === 'SUPER_ADMIN') {
    return adminNavigation;
  }

  if (isOrganizationRole(organizationRole)) {
    if (organizationRole === 'STAFF') {
      return organizationNavigation.filter(
        (item) =>
          item.label !== 'Settings' && item.label !== 'Members',
      );
    }

    if (organizationRole === 'ORGANIZER') {
      return organizationNavigation.filter(
        (item) => !['Members', 'Settings'].includes(item.label),
      );
    }

    return organizationNavigation;
  }

  return participantNavigation;
}

function getWorkspaceLabel(
  role: SidebarProps['role'],
  organizationRole?: SidebarProps['organizationRole'],
) {
  if (role === 'SUPER_ADMIN') return 'Platform Admin';
  if (organizationRole === 'OWNER') return 'Organization Owner';
  if (organizationRole === 'ADMIN') return 'Organization Admin';
  if (organizationRole === 'ORGANIZER') return 'Event Organizer';
  if (organizationRole === 'STAFF') return 'Event Staff';
  return 'Participant';
}

function getWorkspaceCode(
  role: SidebarProps['role'],
  organizationRole?: SidebarProps['organizationRole'],
) {
  if (role === 'SUPER_ADMIN') return 'SA';
  if (organizationRole) return organizationRole.slice(0, 2);
  return 'PT';
}

export default function Sidebar({
  role,
  organizationRole,
}: SidebarProps) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const navigation = getNavigation(role, organizationRole);
  const workspaceLabel = getWorkspaceLabel(role, organizationRole);
  const workspaceCode = getWorkspaceCode(role, organizationRole);

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:flex lg:flex-col">
      {/* Ambient background — matches header glass */}
      <div className="absolute inset-0 border-r border-white/[.08] bg-[#070914]/85 backdrop-blur-2xl" />

      {/* Subtle radial glow at bottom */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-[radial-gradient(ellipse_at_bottom,rgba(103,232,249,.06),transparent_60%)]"
      />

      {/* Right edge highlight */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-cyan-300/20 to-transparent"
      />

      {/* ============================================================
          BRAND
      ============================================================ */}
      <div className="relative flex h-20 shrink-0 items-center border-b border-white/[.08] px-5">
        <Link
          href="/"
          className="group flex items-center gap-3"
          style={{
            fontFamily:
              'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
          }}
        >
          <span className="relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-xl border border-cyan-300/25 bg-cyan-300/10 shadow-[0_0_25px_rgba(34,211,238,.15)]">
            <span
              className="absolute inset-0 bg-[conic-gradient(from_0deg,transparent,#67e8f9,transparent_35%)] opacity-60"
              style={{ animation: 'orbit 5s linear infinite' }}
            />

            <span className="relative text-sm font-black text-cyan-200">
              X
            </span>
          </span>

          <div className="min-w-0">
            <p className="text-base font-black tracking-[-.04em] text-white">
              Event<span className="text-cyan-300">X</span>
            </p>

            <p className="mt-0.5 truncate font-mono text-[8px] font-bold uppercase tracking-[.28em] text-white/40">
              {workspaceLabel}
            </p>
          </div>
        </Link>
      </div>

      {/* ============================================================
          NAVIGATION
      ============================================================ */}
      <div className="relative flex-1 overflow-y-auto px-3 py-6">
        <p className="mb-4 flex items-center gap-2 px-3 font-mono text-[9px] font-bold uppercase tracking-[.32em] text-white/30">
          <span className="h-px w-3 bg-white/20" />
          Workspace
        </p>

        <nav className="space-y-1">
          {navigation.map((item, index) => {
            const isActive =
              item.href === '/dashboard' ||
              item.href === '/organizer' ||
              item.href === '/admin'
                ? pathname === item.href
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 transition-all duration-300 ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-300/[.12] via-cyan-300/[.06] to-transparent text-cyan-100'
                    : 'text-white/50 hover:bg-white/[.04] hover:text-white'
                }`}
              >
                {/* Active left indicator */}
                {isActive && (
                  <span
                    aria-hidden
                    className="absolute left-0 top-1/2 h-6 w-[2px] -translate-y-1/2 rounded-full bg-cyan-300 shadow-[0_0_12px_2px_rgba(103,232,249,.8)]"
                  />
                )}

                {/* Active background halo */}
                {isActive && (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-0 rounded-xl bg-[radial-gradient(circle_at_left,rgba(34,211,238,.08),transparent_60%)]"
                  />
                )}

                {/* Icon tile */}
                <span
                  className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm transition-all duration-300 ${
                    isActive
                      ? 'border border-cyan-300/25 bg-cyan-300/[.10] text-cyan-200 shadow-[0_0_16px_-4px_rgba(34,211,238,.6)]'
                      : 'bg-white/[.025] text-white/40 group-hover:text-white/70'
                  }`}
                >
                  {item.icon}
                </span>

                {/* Label */}
                <span
                  className={`relative font-mono text-[10px] font-bold uppercase tracking-[.20em] ${
                    isActive ? 'text-cyan-100' : ''
                  }`}
                >
                  {item.label}
                </span>

                {/* Sequence number on the right (subtle) */}
                <span
                  className={`ml-auto font-mono text-[8px] font-bold tracking-[.15em] transition-opacity duration-300 ${
                    isActive
                      ? 'text-cyan-300/50'
                      : 'text-white/15 group-hover:text-white/30'
                  }`}
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* ============================================================
          STATUS FOOTER
      ============================================================ */}
      <div className="relative shrink-0 border-t border-white/[.08] p-4">
        <div className="group relative overflow-hidden rounded-xl border border-white/[.08] bg-white/[.025] p-3 backdrop-blur-md transition duration-500 hover:border-cyan-300/25 hover:bg-white/[.045]">
          {/* Corner glow */}
          <span
            aria-hidden
            className="pointer-events-none absolute -right-8 -top-8 h-20 w-20 rounded-full bg-[radial-gradient(circle,rgba(103,232,249,.18),transparent_65%)] blur-xl"
          />

          <div className="relative flex items-center gap-3">
            {/* Avatar */}
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-cyan-300/25 bg-gradient-to-br from-cyan-400/20 to-violet-500/20">
              <span className="relative font-mono text-[10px] font-black tracking-[.1em] text-cyan-100">
                {workspaceCode}
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate font-mono text-[9px] font-bold uppercase tracking-[.2em] text-white/70">
                {workspaceLabel}
              </p>

              <div className="mt-1 flex items-center gap-1.5">
                <span className="h-1 w-1 rounded-full bg-emerald-300 shadow-[0_0_6px_rgba(110,231,183,.9)]" />

                <span className="font-mono text-[8px] font-bold uppercase tracking-[.28em] text-emerald-300/70">
                  Online
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* System footer */}
        <div className="mt-3 flex items-center justify-between px-1">
          <span className="font-mono text-[7px] font-bold uppercase tracking-[.3em] text-white/25">
            v1.0.0
          </span>

          <span className="font-mono text-[7px] font-bold uppercase tracking-[.3em] text-white/25">
            © 2026
          </span>
        </div>
      </div>

      {/* Keyframes — injected once per mount */}
      {mounted && (
        <style
          dangerouslySetInnerHTML={{
            __html: `
              @keyframes orbit {
                from { transform: rotate(0deg); }
                to   { transform: rotate(360deg); }
              }
            `,
          }}
        />
      )}
    </aside>
  );
}