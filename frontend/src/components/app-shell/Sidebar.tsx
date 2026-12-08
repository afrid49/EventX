
'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

import OrganizationSwitcher from '@/components/app-shell/OrganizationSwitcher';
import { useAuth } from '@/providers/auth-provider';

import type {
  OrganizationRole,
  PlatformRole,
} from '@/types/auth';

interface SidebarProps {
  role: PlatformRole;
  mobile?: boolean;
}

interface NavItem {
  label: string;
  href: string;
  icon: string;
}

const participantNavigation: NavItem[] = [
  { label: 'Overview', href: '/dashboard', icon: '⌂' },
  { label: 'My Events', href: '/dashboard/my-events', icon: '◈' },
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
  { label: 'Profile', href: '/dashboard/profile', icon: '○' },
];

const adminNavigation: NavItem[] = [
  { label: 'Overview', href: '/admin', icon: '⌂' },
  { label: 'Users', href: '/admin/users', icon: '◎' },
  { label: 'Organizations', href: '/admin/organizations', icon: '▣' },
  { label: 'Events', href: '/admin/events', icon: '◈' },
  { label: 'Registrations', href: '/admin/registrations', icon: '▤' },
];

function getNavigation(
  role: PlatformRole,
  organizationRole?: OrganizationRole,
): NavItem[] {
  if (role === 'SUPER_ADMIN') {
    return adminNavigation;
  }

  if (organizationRole === 'STAFF') {
  return organizationNavigation.filter(
    (item) =>
      item.label === 'Attendance' ||
      item.label === 'Registrations' ||
      item.label === 'Profile',
  );
}

  if (organizationRole === 'ORGANIZER') {
    return organizationNavigation.filter(
      (item) =>
        item.label !== 'Members' &&
        item.label !== 'Settings',
    );
  }

  if (
    organizationRole === 'OWNER' ||
    organizationRole === 'ADMIN'
  ) {
    return organizationNavigation;
  }

  return participantNavigation;
}

function isRouteActive(pathname: string, href: string): boolean {
  if (pathname === href) {
    return true;
  }

  if (
    href === '/dashboard' ||
    href === '/organizer' ||
    href === '/admin'
  ) {
    return false;
  }

  return pathname.startsWith(`${href}/`);
}

export default function Sidebar({
  role,
  mobile = false,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const {
    organizations,
    activeOrganization,
    switchOrganization,
    returnToParticipantWorkspace,
  } = useAuth();

  const organizationRole = activeOrganization?.role;

  const navigation = getNavigation(role, organizationRole);

  const sidebarClass = mobile
    ? 'relative flex h-full w-72 max-w-[85vw] flex-col'
    : 'fixed inset-y-0 left-0 z-40 hidden w-64 lg:flex lg:flex-col';

  function handleOrganizationChange(organizationId: number) {
    switchOrganization(organizationId);
    router.push('/organizer');
  }

  function handleParticipantWorkspace() {
    returnToParticipantWorkspace();
    router.push('/dashboard');
  }

  return (
    <aside className={sidebarClass}>
      <div className="absolute inset-0 bg-indigo-950" />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,.28),transparent_70%)]"
      />

      <div className="relative flex h-20 shrink-0 items-center border-b border-white/10 px-5">
        <Link
          href="/"
          aria-label="EventX home"
          className="group flex items-center gap-3"
          style={{
            fontFamily:
              'var(--font-geist-sans), Inter, ui-sans-serif, system-ui, sans-serif',
            fontWeight: 800,
            letterSpacing: '-0.03em',
          }}
        >
          <span className="relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-xl border border-cyan-300/30 bg-cyan-300/10 shadow-[0_0_25px_rgba(34,211,238,.2)]">
            <span
              className="absolute inset-0 bg-[conic-gradient(from_0deg,transparent,#67e8f9,transparent_35%)] opacity-60"
              style={{ animation: 'orbit 5s linear infinite' }}
            />

            <span className="relative text-sm font-black text-cyan-200">
              X
            </span>
          </span>

          <span className="text-base font-black tracking-[-.04em] text-white">
            Event<span className="text-cyan-300">X</span>
          </span>
        </Link>
      </div>

      <div className="relative flex-1 overflow-y-auto px-3 py-6">
        {role !== 'SUPER_ADMIN' && (
          <div className="mb-6">
            <p className="mb-3 px-3 text-xs font-semibold text-indigo-300">
              Workspace
            </p>

            <OrganizationSwitcher
              organizations={organizations}
              activeOrganizationId={activeOrganization?.id ?? null}
              onChange={(organization) =>
                handleOrganizationChange(organization.id)
              }
              onReturnToParticipant={handleParticipantWorkspace}
            />
          </div>
        )}

        {role === 'SUPER_ADMIN' && (
          <p className="mb-3 px-3 text-xs font-semibold text-indigo-300">
            Platform Administration
          </p>
        )}

        <nav
          className="space-y-1"
          aria-label="Main navigation"
        >
          {navigation.map((item) => {
            const isActive = isRouteActive(pathname, item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-200 ${
                  isActive
                    ? 'bg-white/10 text-white'
                    : 'text-indigo-200 hover:bg-white/5 hover:text-white'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-full bg-cyan-300"
                  />
                )}

                <span
                  aria-hidden="true"
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm transition-colors ${
                    isActive
                      ? 'bg-cyan-300/15 text-cyan-200'
                      : 'bg-white/5 text-indigo-300 group-hover:text-white'
                  }`}
                >
                  {item.icon}
                </span>

                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="relative shrink-0 border-t border-white/10 p-4">
        <div className="flex items-center justify-between px-1 text-xs text-indigo-300">
          <span>v1.0.0</span>
          <span>© 2026</span>
        </div>
      </div>
    </aside>
  );
}
