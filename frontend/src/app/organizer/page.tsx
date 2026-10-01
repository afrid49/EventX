'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import api from '@/lib/api';
import AppShell from '@/components/app-shell/AppShell';

import {
  Organization,
  getActiveOrganizationId,
  getOrganizations,
  getUser,
  isAuthenticated,
} from '@/lib/auth';

interface Event {
  id: number;
  title: string;
  description: string;
  location: string | null;
  image: string | null;
  startDate: string;
  endDate: string;
  createdAt?: string;
  status:
    | 'DRAFT'
    | 'PUBLISHED'
    | 'ONGOING'
    | 'COMPLETED'
    | 'CANCELLED';
  organizationId: number;
  organizerId: number;

  organization: {
    id: number;
    name: string;
    slug: string;
  };

  organizer: {
    id: number;
    name: string;
    email: string;
  };

  _count: {
    registrations: number;
  };
}

interface Stat {
  label: string;
  value: number;
  description: string;
  icon: string;
  accent: 'cyan' | 'violet' | 'pink' | 'emerald' | 'neutral';
}

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
};

const globalCss = `
  @keyframes orbit {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
  }

  @keyframes pulseGlow {
    0%, 100% { opacity: .35; transform: scale(1); }
    50%      { opacity: .9;  transform: scale(1.5); }
  }

  @keyframes shimmerSweep {
    0%   { transform: translateX(-130%); }
    100% { transform: translateX(130%); }
  }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(14px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .fade-up   { animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) both; }
  .fade-up-1 { animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) .08s both; }
  .fade-up-2 { animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) .16s both; }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: .001ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: .001ms !important;
    }
  }
`;

const statusStyles: Record<
  Event['status'],
  { label: string; classes: string; dot: string; glow: string }
> = {
  DRAFT: {
    label: 'Draft',
    classes:
      'border-violet-300/30 bg-violet-300/[.10] text-violet-200',
    dot: 'bg-violet-300',
    glow: 'rgba(167,139,250,0.8)',
  },
  PUBLISHED: {
    label: 'Published',
    classes: 'border-cyan-300/30 bg-cyan-300/[.10] text-cyan-200',
    dot: 'bg-cyan-300',
    glow: 'rgba(34,211,238,0.8)',
  },
  ONGOING: {
    label: 'Live Now',
    classes:
      'border-emerald-300/30 bg-emerald-300/[.10] text-emerald-200',
    dot: 'bg-emerald-300',
    glow: 'rgba(52,211,153,0.8)',
  },
  COMPLETED: {
    label: 'Completed',
    classes: 'border-white/[.15] bg-white/[.05] text-white/60',
    dot: 'bg-white/50',
    glow: 'rgba(255,255,255,0.4)',
  },
  CANCELLED: {
    label: 'Cancelled',
    classes: 'border-rose-300/30 bg-rose-300/[.10] text-rose-200',
    dot: 'bg-rose-300',
    glow: 'rgba(251,113,133,0.8)',
  },
};

function formatDate(date: string) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(date));
}

function formatTime(date: string) {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(date));
}

function getInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

function Arrow() {
  return (
    <span
      aria-hidden
      className="transition-transform duration-300 group-hover:translate-x-1"
    >
      ↗
    </span>
  );
}

export default function OrganizerPage() {
  const router = useRouter();

  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');

  const [organizations, setOrganizations] = useState<Organization[]>([]);

  const [activeOrganizationId, setActiveOrganizationId] =
    useState<number | null>(null);

  const [events, setEvents] = useState<Event[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace('/login');
      return;
    }

    const user = getUser();
    const storedOrganizations = getOrganizations();
    const storedActiveOrganizationId = getActiveOrganizationId();

    if (!user) {
      router.replace('/login');
      return;
    }

    setUserName(user.name);
    setUserEmail(user.email);
    setOrganizations(storedOrganizations);
    setActiveOrganizationId(
      storedActiveOrganizationId ??
        storedOrganizations[0]?.id ??
        null,
    );

    loadDashboard();
  }, [router]);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError('');

      const [organizationsResponse, eventsResponse] =
        await Promise.all([
          api.get<Organization[]>('/organizations/my'),
          api.get<Event[]>('/events/my'),
        ]);

      const fetchedOrganizations = organizationsResponse.data;

      setOrganizations(fetchedOrganizations);

      const activeId =
        getActiveOrganizationId() ??
        fetchedOrganizations[0]?.id ??
        null;

      setActiveOrganizationId(activeId);
      setEvents(eventsResponse.data);
    } catch (err: unknown) {
      console.error('Failed to load organizer dashboard:', err);

      if (
        typeof err === 'object' &&
        err !== null &&
        'response' in err
      ) {
        const axiosError = err as {
          response?: {
            data?: {
              message?: string | string[];
            };
          };
        };

        const message = axiosError.response?.data?.message;

        if (Array.isArray(message)) {
          setError(message.join(', '));
        } else if (message) {
          setError(message);
        } else {
          setError('Failed to load organizer dashboard.');
        }
      } else {
        setError('Unable to connect to the EventX server.');
      }
    } finally {
      setLoading(false);
    }
  };

  const activeOrganization = useMemo(() => {
    return (
      organizations.find(
        (organization) =>
          organization.id === activeOrganizationId,
      ) ?? null
    );
  }, [organizations, activeOrganizationId]);

  const organizationEvents = useMemo(() => {
    if (!activeOrganizationId) return [];

    return events.filter(
      (event) => event.organizationId === activeOrganizationId,
    );
  }, [events, activeOrganizationId]);

  const stats = useMemo<Stat[]>(() => {
    const total = organizationEvents.length;

    const published = organizationEvents.filter(
      (event) => event.status === 'PUBLISHED',
    ).length;

    const ongoing = organizationEvents.filter(
      (event) => event.status === 'ONGOING',
    ).length;

    const completed = organizationEvents.filter(
      (event) => event.status === 'COMPLETED',
    ).length;

    const drafts = organizationEvents.filter(
      (event) => event.status === 'DRAFT',
    ).length;

    return [
      {
        label: 'Total Events',
        value: total,
        description: 'Across this organization',
        icon: '◈',
        accent: 'cyan',
      },
      {
        label: 'Published',
        value: published,
        description: 'Open and scheduled',
        icon: '◎',
        accent: 'cyan',
      },
      {
        label: 'Live Now',
        value: ongoing,
        description: 'Currently ongoing',
        icon: '◉',
        accent: 'emerald',
      },
      {
        label: 'Completed',
        value: completed,
        description: 'Successfully finished',
        icon: '✓',
        accent: 'violet',
      },
      {
        label: 'Drafts',
        value: drafts,
        description: 'Not published yet',
        icon: '◇',
        accent: 'pink',
      },
    ];
  }, [organizationEvents]);

  const totalRegistrations = useMemo(() => {
    return organizationEvents.reduce(
      (total, event) => total + event._count.registrations,
      0,
    );
  }, [organizationEvents]);

  const upcomingEvents = useMemo(() => {
    return [...organizationEvents]
      .filter(
        (event) =>
          event.status === 'PUBLISHED' &&
          new Date(event.startDate) > new Date(),
      )
      .sort(
        (a, b) =>
          new Date(a.startDate).getTime() -
          new Date(b.startDate).getTime(),
      )
      .slice(0, 5);
  }, [organizationEvents]);

  const recentEvents = useMemo(() => {
    return [...organizationEvents]
      .sort(
        (a, b) =>
          new Date(b.createdAt ?? b.startDate).getTime() -
          new Date(a.createdAt ?? a.startDate).getTime(),
      )
      .slice(0, 5);
  }, [organizationEvents]);

  const handleOrganizationChange = (organization: Organization) => {
    setActiveOrganizationId(organization.id);

    if (typeof window !== 'undefined') {
      localStorage.setItem(
        'activeOrganizationId',
        String(organization.id),
      );
    }
  };

  /* ============================================================
     LOADING
  ============================================================ */

  if (loading) {
    return (
      <AppShell
        role="PARTICIPANT"
        userName={userName}
        userEmail={userEmail}
      >
        <style dangerouslySetInnerHTML={{ __html: globalCss }} />

        <div className="relative flex min-h-[60vh] items-center justify-center">
          <div className="relative flex flex-col items-center gap-7">
            <div className="relative h-14 w-14">
              <span className="absolute inset-0 rounded-full border border-white/[.08]" />
              <span className="absolute inset-0 animate-spin rounded-full border border-transparent border-t-cyan-300 border-r-violet-500" />
              <span className="absolute inset-2 rounded-full border border-violet-400/20" />
              <span className="absolute inset-5 rounded-full bg-cyan-300 shadow-[0_0_20px_rgba(103,232,249,.8)]" />
            </div>

            <p className="font-mono text-[9px] font-bold uppercase tracking-[.45em] text-white/40">
              Loading workspace
            </p>
          </div>
        </div>
      </AppShell>
    );
  }

  /* ============================================================
     ERROR
  ============================================================ */

  if (error) {
    return (
      <AppShell
        role="PARTICIPANT"
        userName={userName}
        userEmail={userEmail}
      >
        <style dangerouslySetInnerHTML={{ __html: globalCss }} />

        <div className="relative flex min-h-[60vh] items-center justify-center">
          <div className="relative w-full max-w-md rounded-[2rem] border border-rose-300/25 bg-rose-300/[.06] p-8 text-center backdrop-blur-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-300/30 bg-rose-300/[.12] text-xl font-bold text-rose-200">
              !
            </div>

            <p className="mt-6 font-mono text-[9px] font-bold uppercase tracking-[.32em] text-rose-300/60">
              Workspace unavailable
            </p>

            <h1
              className="mt-4 text-xl font-black tracking-[-.03em] text-white"
              style={display}
            >
              Something broke.
            </h1>

            <p className="mt-3 text-sm leading-6 text-white/50">
              {error}
            </p>

            <button
              type="button"
              onClick={loadDashboard}
              className="group mt-8 inline-flex items-center gap-2 rounded-full border border-cyan-200/40 bg-gradient-to-r from-cyan-300 via-cyan-400 to-violet-400 px-6 py-3 font-mono text-[10px] font-bold uppercase tracking-[.28em] text-[#031016] shadow-[0_0_45px_-12px_rgba(34,211,238,.8)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_0_60px_-8px_rgba(139,92,246,.9)]"
            >
              Try again <Arrow />
            </button>
          </div>
        </div>
      </AppShell>
    );
  }

  /* ============================================================
     MAIN
  ============================================================ */

  return (
    <AppShell
      role="PARTICIPANT"
      userName={userName}
      userEmail={userEmail}
      organizations={organizations}
      activeOrganizationId={activeOrganizationId ?? undefined}
      organizationRole={activeOrganization?.role}
      onOrganizationChange={handleOrganizationChange}
    >
      <style dangerouslySetInnerHTML={{ __html: globalCss }} />

      {/* ---------- HERO ---------- */}
      <section className="fade-up mb-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/[.06] px-3 py-1.5 backdrop-blur-md">
          <span className="relative flex h-1.5 w-1.5">
            <span
              aria-hidden
              className="absolute inset-0 rounded-full bg-cyan-300"
              style={{
                animation: 'pulseGlow 2s ease-in-out infinite',
              }}
            />
            <span className="relative h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(103,232,249,.9)]" />
          </span>

          <span className="font-mono text-[9px] font-bold uppercase tracking-[.32em] text-cyan-200/80">
            Organization Workspace · Online
          </span>
        </div>

        <div className="mt-8">
          <h1 style={display}>
            <span className="block text-4xl font-black leading-[1] tracking-[-.05em] text-white sm:text-5xl lg:text-6xl">
              Welcome back,{' '}
              <span className="bg-[linear-gradient(100deg,#67e8f9,#8b5cf6,#f472b6)] bg-clip-text text-transparent">
                {userName.split(' ')[0] || 'Organizer'}.
              </span>
            </span>

            <span className="mt-2 block text-xl font-bold italic leading-tight tracking-[-.04em] text-white/35 sm:text-2xl">
              Your stage is waiting.
            </span>
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-8 text-white/50">
            Manage your events, registrations, attendees and
            organization activity from one workspace.
          </p>
        </div>
      </section>

      {/* ---------- ORGANIZATION IDENTITY ---------- */}
      {activeOrganization && (
        <section className="fade-up-1 relative mb-8 overflow-hidden rounded-[2rem] border border-white/[.10] bg-[#131A33]/70 p-5 backdrop-blur-2xl shadow-[0_30px_80px_-30px_rgba(0,0,0,.7)] sm:p-7">
          <span
            aria-hidden
            className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/40 to-transparent"
          />

          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <span className="relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-2xl border border-cyan-300/25 bg-gradient-to-br from-cyan-400/20 to-violet-500/20">
                <span
                  aria-hidden
                  className="absolute inset-0 bg-[conic-gradient(from_0deg,transparent,#67e8f9,transparent_35%)] opacity-40"
                  style={{ animation: 'orbit 7s linear infinite' }}
                />
                <span className="relative font-mono text-sm font-black tracking-[.1em] text-cyan-100">
                  {getInitials(activeOrganization.name)}
                </span>
              </span>

              <div className="min-w-0">
                <h2
                  className="text-lg font-black tracking-[-.02em] text-white"
                  style={display}
                >
                  {activeOrganization.name}
                </h2>

                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[9px] font-bold uppercase tracking-[.22em] text-white/40">
                    @{activeOrganization.slug}
                  </span>

                  <span className="text-white/15">•</span>

                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-1 w-1 rounded-full bg-cyan-300 shadow-[0_0_6px_rgba(103,232,249,.9)]" />
                    <span className="font-mono text-[9px] font-bold uppercase tracking-[.22em] text-cyan-200/70">
                      {activeOrganization.role}
                    </span>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex gap-6 sm:gap-8">
              <OrgMetric
                label="Members"
                value={activeOrganization.counts?.members ?? 0}
              />
              <OrgMetric
                label="Events"
                value={activeOrganization.counts?.events ?? 0}
              />
              <OrgMetric
                label="Registrations"
                value={totalRegistrations}
              />
            </div>
          </div>
        </section>
      )}

      {/* ---------- STATS ---------- */}
      <section className="fade-up-2 mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {stats.map((stat) => (
          <StatTile
            key={stat.label}
            label={stat.label}
            value={stat.value}
            description={stat.description}
            icon={stat.icon}
            accent={stat.accent}
          />
        ))}
      </section>

      {/* ---------- MAIN CONTENT ---------- */}
      <section className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        {/* Upcoming events */}
        <div className="rounded-[2rem] border border-white/[.10] bg-[#131A33]/70 p-5 backdrop-blur-2xl sm:p-7">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[9px] font-bold uppercase tracking-[.32em] text-cyan-300/60">
                [ 01 ] · Schedule
              </p>

              <h2
                className="mt-3 text-2xl font-black tracking-[-.04em] text-white"
                style={display}
              >
                Upcoming events
              </h2>
            </div>

            <button
              type="button"
              onClick={() => router.push('/organizer/events')}
              className="group inline-flex items-center gap-1.5 font-mono text-[9px] font-bold uppercase tracking-[.24em] text-cyan-300 transition hover:text-cyan-200"
            >
              View all
              <span className="transition-transform duration-300 group-hover:translate-x-1">
                →
              </span>
            </button>
          </div>

          {upcomingEvents.length === 0 ? (
            <EmptyPanel
              icon="◇"
              eyebrow="No events scheduled"
              title="Nothing on the calendar yet."
              description="Create and publish your first event to start building your organization schedule."
              ctaLabel="Create your first event"
              onCta={() => router.push('/organizer/events/create')}
            />
          ) : (
            <div className="space-y-3">
              {upcomingEvents.map((event) => {
                const status = statusStyles[event.status];

                return (
                  <button
                    key={event.id}
                    type="button"
                    onClick={() =>
                      router.push(`/organizer/events/${event.id}`)
                    }
                    className="group relative flex w-full items-center gap-4 overflow-hidden rounded-2xl border border-white/[.08] bg-white/[.03] p-4 text-left transition duration-500 hover:-translate-y-0.5 hover:border-cyan-300/25 hover:bg-white/[.055]"
                  >
                    <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-300/[.06]">
                      <span className="font-mono text-[9px] font-bold uppercase tracking-[.18em] text-cyan-200/70">
                        {new Intl.DateTimeFormat('en-US', {
                          month: 'short',
                        }).format(new Date(event.startDate))}
                      </span>

                      <span
                        className="text-lg font-black leading-none text-white"
                        style={display}
                      >
                        {new Date(event.startDate).getDate()}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3
                          className="truncate text-sm font-black tracking-[-.02em] text-white"
                          style={display}
                        >
                          {event.title}
                        </h3>

                        <StatusChip status={event.status} />
                      </div>

                      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[9px] font-bold uppercase tracking-[.18em] text-white/40">
                        <span>
                          {formatTime(event.startDate)} —{' '}
                          {formatTime(event.endDate)}
                        </span>

                        {event.location && (
                          <>
                            <span className="text-white/15">•</span>
                            <span className="truncate">
                              {event.location}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="hidden text-right sm:block">
                      <div
                        className="text-lg font-black leading-none text-cyan-200"
                        style={display}
                      >
                        {event._count.registrations}
                      </div>

                      <div className="mt-1 font-mono text-[8px] font-bold uppercase tracking-[.22em] text-white/35">
                        registrations
                      </div>
                    </div>

                    <span className="font-mono text-white/25 transition duration-300 group-hover:translate-x-1 group-hover:text-cyan-300">
                      →
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent events */}
        <div className="rounded-[2rem] border border-white/[.10] bg-[#131A33]/70 p-5 backdrop-blur-2xl sm:p-7">
          <div className="mb-6">
            <p className="font-mono text-[9px] font-bold uppercase tracking-[.32em] text-violet-300/60">
              [ 02 ] · Activity
            </p>

            <h2
              className="mt-3 text-2xl font-black tracking-[-.04em] text-white"
              style={display}
            >
              Recent events
            </h2>
          </div>

          {recentEvents.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/[.10] bg-white/[.015] px-6 py-12 text-center">
              <p className="font-mono text-[9px] font-bold uppercase tracking-[.28em] text-white/35">
                No events yet
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {recentEvents.map((event) => (
                <button
                  key={event.id}
                  type="button"
                  onClick={() =>
                    router.push(`/organizer/events/${event.id}`)
                  }
                  className="group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition duration-300 hover:bg-white/[.04]"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-violet-300/20 bg-violet-300/[.06] font-mono text-[10px] font-black tracking-[.05em] text-violet-200">
                    {getInitials(event.title)}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold tracking-[-.01em] text-white/85">
                      {event.title}
                    </p>

                    <p className="mt-1 font-mono text-[9px] font-bold uppercase tracking-[.22em] text-white/35">
                      {formatDate(event.startDate)}
                    </p>
                  </div>

                  <StatusChip status={event.status} compact />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ---------- QUICK ACTIONS ---------- */}
      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            title: 'Manage Events',
            description: 'Create, edit and publish events',
            href: '/organizer/events',
            icon: '◈',
            accent: 'cyan' as const,
          },
          {
            title: 'Registrations',
            description: 'View participants and registrations',
            href: '/organizer/registrations',
            icon: '◎',
            accent: 'violet' as const,
          },
          {
            title: 'Attendance',
            description: 'Manage event check-ins',
            href: '/organizer/attendance',
            icon: '✓',
            accent: 'emerald' as const,
          },
          {
            title: 'Members',
            description: 'Manage organization members',
            href: '/organizer/members',
            icon: '◇',
            accent: 'pink' as const,
          },
        ].map((action) => (
          <QuickAction
            key={action.title}
            {...action}
            onClick={() => router.push(action.href)}
          />
        ))}
      </section>

      {/* ---------- FOOTER ---------- */}
      <div className="mt-10 flex flex-col gap-3 border-t border-white/[.08] pt-6 sm:flex-row sm:items-center sm:justify-between">
        <span className="font-mono text-[9px] font-bold uppercase tracking-[.28em] text-white/25">
          {userEmail}
        </span>

        <span className="font-mono text-[9px] font-bold uppercase tracking-[.28em] text-white/25">
          EventX · Organization Workspace · © 2026
        </span>
      </div>
    </AppShell>
  );
}

/* ======================================================================
   ORG METRIC
====================================================================== */

function OrgMetric({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div
        className="text-2xl font-black leading-none tracking-[-.03em] text-white"
        style={display}
      >
        {String(value).padStart(2, '0')}
      </div>

      <div className="mt-1.5 font-mono text-[8px] font-bold uppercase tracking-[.28em] text-white/40">
        {label}
      </div>
    </div>
  );
}

/* ======================================================================
   STAT TILE
====================================================================== */

function StatTile({
  label,
  value,
  description,
  icon,
  accent,
}: {
  label: string;
  value: number;
  description: string;
  icon: string;
  accent: 'cyan' | 'violet' | 'pink' | 'emerald' | 'neutral';
}) {
  const accents = {
    cyan: {
      dot: 'bg-cyan-300',
      glow: 'rgba(34,211,238,0.8)',
      text: 'text-cyan-200',
      icon: 'border-cyan-300/25 bg-cyan-300/[.08] text-cyan-200',
    },
    violet: {
      dot: 'bg-violet-300',
      glow: 'rgba(167,139,250,0.8)',
      text: 'text-violet-200',
      icon: 'border-violet-300/25 bg-violet-300/[.08] text-violet-200',
    },
    pink: {
      dot: 'bg-pink-300',
      glow: 'rgba(244,114,182,0.8)',
      text: 'text-pink-200',
      icon: 'border-pink-300/25 bg-pink-300/[.08] text-pink-200',
    },
    emerald: {
      dot: 'bg-emerald-300',
      glow: 'rgba(110,231,183,0.8)',
      text: 'text-emerald-200',
      icon: 'border-emerald-300/25 bg-emerald-300/[.08] text-emerald-200',
    },
    neutral: {
      dot: 'bg-white/50',
      glow: 'rgba(255,255,255,0.4)',
      text: 'text-white',
      icon: 'border-white/[.12] bg-white/[.04] text-white/70',
    },
  };

  const a = accents[accent];

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-white/[.10] bg-white/[.035] p-5 backdrop-blur-xl transition duration-500 hover:-translate-y-1 hover:border-white/[.18] hover:bg-white/[.055]">
      <div className="flex items-start justify-between">
        <span
          className={`grid h-9 w-9 place-items-center rounded-xl border text-sm ${a.icon}`}
        >
          {icon}
        </span>

        <span
          className={`h-1.5 w-1.5 rounded-full ${a.dot}`}
          style={{ boxShadow: `0 0 12px ${a.glow}` }}
        />
      </div>

      <div
        className={`mt-5 text-[2.25rem] font-black leading-none tracking-[-.05em] ${a.text}`}
        style={display}
      >
        {String(value).padStart(2, '0')}
      </div>

      <div className="mt-3 font-mono text-[9px] font-bold uppercase tracking-[.22em] text-white/55">
        {label}
      </div>

      <div className="mt-1 font-mono text-[9px] uppercase tracking-[.18em] text-white/30">
        {description}
      </div>
    </div>
  );
}

/* ======================================================================
   STATUS CHIP
====================================================================== */

function StatusChip({
  status,
  compact = false,
}: {
  status: Event['status'];
  compact?: boolean;
}) {
  const s = statusStyles[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[8px] font-bold uppercase tracking-[.22em] ${s.classes}`}
    >
      <span
        className={`h-1 w-1 shrink-0 rounded-full ${s.dot}`}
        style={{ boxShadow: `0 0 6px ${s.glow}` }}
      />
      {s.label}
    </span>
  );
}

/* ======================================================================
   EMPTY PANEL
====================================================================== */

function EmptyPanel({
  icon,
  eyebrow,
  title,
  description,
  ctaLabel,
  onCta,
}: {
  icon: string;
  eyebrow: string;
  title: string;
  description: string;
  ctaLabel: string;
  onCta: () => void;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-dashed border-white/[.10] bg-white/[.015] px-6 py-12 text-center">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/30 to-transparent"
      />

      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-300/25 bg-cyan-300/[.06] text-lg text-cyan-200">
        {icon}
      </div>

      <p className="mt-5 font-mono text-[9px] font-bold uppercase tracking-[.32em] text-white/40">
        {eyebrow}
      </p>

      <h3
        className="mt-4 text-lg font-black tracking-[-.03em] text-white"
        style={display}
      >
        {title}
      </h3>

      <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-white/45">
        {description}
      </p>

      <button
        type="button"
        onClick={onCta}
        className="group mt-7 inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-cyan-300/[.08] px-5 py-2.5 font-mono text-[9px] font-bold uppercase tracking-[.28em] text-cyan-100 transition duration-300 hover:-translate-y-0.5 hover:border-cyan-300/50 hover:bg-cyan-300/[.14]"
      >
        {ctaLabel}
        <span className="transition-transform duration-300 group-hover:translate-x-1">
          →
        </span>
      </button>
    </div>
  );
}

/* ======================================================================
   QUICK ACTION
====================================================================== */

function QuickAction({
  title,
  description,
  icon,
  accent,
  onClick,
}: {
  title: string;
  description: string;
  icon: string;
  accent: 'cyan' | 'violet' | 'emerald' | 'pink';
  onClick: () => void;
}) {
  const accents = {
    cyan: {
      icon: 'border-cyan-300/25 bg-cyan-300/[.08] text-cyan-200',
      hover:
        'hover:border-cyan-300/30 hover:shadow-[0_20px_60px_-30px_rgba(34,211,238,.6)]',
    },
    violet: {
      icon: 'border-violet-300/25 bg-violet-300/[.08] text-violet-200',
      hover:
        'hover:border-violet-300/30 hover:shadow-[0_20px_60px_-30px_rgba(139,92,246,.6)]',
    },
    emerald: {
      icon: 'border-emerald-300/25 bg-emerald-300/[.08] text-emerald-200',
      hover:
        'hover:border-emerald-300/30 hover:shadow-[0_20px_60px_-30px_rgba(110,231,183,.6)]',
    },
    pink: {
      icon: 'border-pink-300/25 bg-pink-300/[.08] text-pink-200',
      hover:
        'hover:border-pink-300/30 hover:shadow-[0_20px_60px_-30px_rgba(244,114,182,.6)]',
    },
  };

  const a = accents[accent];

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group rounded-2xl border border-white/[.10] bg-white/[.03] p-5 text-left backdrop-blur-xl transition duration-500 hover:-translate-y-1 hover:bg-white/[.055] ${a.hover}`}
    >
      <div
        className={`grid h-10 w-10 place-items-center rounded-xl border text-sm ${a.icon}`}
      >
        {icon}
      </div>

      <div
        className="mt-5 text-base font-black tracking-[-.02em] text-white"
        style={display}
      >
        {title}
      </div>

      <div className="mt-1.5 font-mono text-[9px] font-bold uppercase tracking-[.18em] text-white/40">
        {description}
      </div>

      <div className="mt-4 font-mono text-[10px] text-white/25 transition duration-300 group-hover:translate-x-1 group-hover:text-cyan-300">
        →
      </div>
    </button>
  );
}