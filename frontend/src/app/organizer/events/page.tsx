'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import api from '@/lib/api';

import {
  Organization,
  getActiveOrganizationId,
  getOrganizations,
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
  createdAt: string;
  updatedAt: string;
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

type Filter =
  | 'ALL'
  | 'DRAFT'
  | 'PUBLISHED'
  | 'ONGOING'
  | 'COMPLETED'
  | 'CANCELLED';

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
};

const globalCss = `
  @keyframes aurora {
    0%,100% { transform: translate3d(0,0,0) scale(1); }
    35%     { transform: translate3d(7%,-5%,0) scale(1.12); }
    70%     { transform: translate3d(-5%,6%,0) scale(.94); }
  }

  @keyframes drift {
    0%,100% { transform: translate3d(0,0,0) scale(1); }
    50%     { transform: translate3d(5%,-4%,0) scale(1.08); }
  }

  @keyframes driftReverse {
    0%,100% { transform: translate3d(0,0,0) scale(1); }
    50%     { transform: translate3d(-5%,4%,0) scale(1.08); }
  }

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

  .line-clamp-1 {
    display: -webkit-box;
    -webkit-line-clamp: 1;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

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
    classes: 'border-violet-300/30 bg-violet-300/[.10] text-violet-200',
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

export default function OrganizerEventsPage() {
  const router = useRouter();

  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [activeOrganizationId, setActiveOrganizationId] =
    useState<number | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace('/login');
      return;
    }

    loadEvents();
  }, [router]);

  const loadEvents = async () => {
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
      setEvents(eventsResponse.data);

      const activeId =
        getActiveOrganizationId() ??
        fetchedOrganizations[0]?.id ??
        null;

      setActiveOrganizationId(activeId);
    } catch (err: unknown) {
      console.error('Failed to load events:', err);
      setError('Unable to load your organization events.');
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

  const filteredEvents = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return organizationEvents
      .filter((event) => {
        if (filter !== 'ALL' && event.status !== filter) {
          return false;
        }

        if (!normalizedSearch) return true;

        return (
          event.title.toLowerCase().includes(normalizedSearch) ||
          event.description
            .toLowerCase()
            .includes(normalizedSearch) ||
          event.location?.toLowerCase().includes(normalizedSearch)
        );
      })
      .sort(
        (a, b) =>
          new Date(a.startDate).getTime() -
          new Date(b.startDate).getTime(),
      );
  }, [organizationEvents, filter, search]);

  const counts = useMemo(() => {
    return {
      ALL: organizationEvents.length,
      DRAFT: organizationEvents.filter((event) => event.status === 'DRAFT')
        .length,
      PUBLISHED: organizationEvents.filter(
        (event) => event.status === 'PUBLISHED',
      ).length,
      ONGOING: organizationEvents.filter(
        (event) => event.status === 'ONGOING',
      ).length,
      COMPLETED: organizationEvents.filter(
        (event) => event.status === 'COMPLETED',
      ).length,
      CANCELLED: organizationEvents.filter(
        (event) => event.status === 'CANCELLED',
      ).length,
    };
  }, [organizationEvents]);

  const handlePublish = async (eventId: number) => {
    try {
      setActionLoading(eventId);
      setError('');

      await api.patch(`/events/${eventId}/publish`);
      await loadEvents();
    } catch (err: unknown) {
      console.error('Failed to publish event:', err);
      setError('Unable to publish this event.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleCancel = async (eventId: number) => {
    const confirmed = window.confirm(
      'Are you sure you want to cancel this event?',
    );

    if (!confirmed) return;

    try {
      setActionLoading(eventId);
      setError('');

      await api.patch(`/events/${eventId}/cancel`);
      await loadEvents();
    } catch (err: unknown) {
      console.error('Failed to cancel event:', err);
      setError('Unable to cancel this event.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (eventId: number) => {
    const confirmed = window.confirm(
      'This will permanently delete this draft event. Continue?',
    );

    if (!confirmed) return;

    try {
      setActionLoading(eventId);
      setError('');

      await api.delete(`/events/${eventId}`);
      await loadEvents();
    } catch (err: unknown) {
      console.error('Failed to delete event:', err);
      setError('Unable to delete this event.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleOrganizationChange = (organizationId: number) => {
    setActiveOrganizationId(organizationId);

    if (typeof window !== 'undefined') {
      localStorage.setItem(
        'activeOrganizationId',
        String(organizationId),
      );
    }
  };

  /* ============================================================
     LOADING
  ============================================================ */

  if (loading) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#03040B] text-white">
        <style dangerouslySetInnerHTML={{ __html: globalCss }} />

        <div
          aria-hidden
          className="absolute left-1/2 top-1/2 h-[32rem] w-[32rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(34,211,238,.08),transparent_65%)] blur-3xl"
        />

        <div className="relative flex flex-col items-center gap-7">
          <div className="relative h-14 w-14">
            <span className="absolute inset-0 rounded-full border border-white/[.08]" />
            <span className="absolute inset-0 animate-spin rounded-full border border-transparent border-t-cyan-300 border-r-violet-500" />
            <span className="absolute inset-2 rounded-full border border-violet-400/20" />
            <span className="absolute inset-5 rounded-full bg-cyan-300 shadow-[0_0_20px_rgba(103,232,249,.8)]" />
          </div>

          <p className="font-mono text-[9px] font-bold uppercase tracking-[.45em] text-white/40">
            Loading events
          </p>
        </div>
      </main>
    );
  }

  /* ============================================================
     MAIN
  ============================================================ */

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#03040B] text-white antialiased selection:bg-cyan-300/30 selection:text-white">
      <style dangerouslySetInnerHTML={{ __html: globalCss }} />

      {/* Ambient background */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-10%,rgba(82,42,180,.28),transparent_38%),radial-gradient(circle_at_8%_30%,rgba(0,221,255,.10),transparent_25%),radial-gradient(circle_at_92%_65%,rgba(255,90,156,.09),transparent_25%)]" />

        <div
          className="absolute -left-64 -top-64 h-[46rem] w-[46rem] rounded-full bg-[radial-gradient(circle,rgba(34,211,238,.10),transparent_68%)] blur-3xl"
          style={{ animation: 'drift 30s ease-in-out infinite' }}
        />

        <div
          className="absolute -right-72 top-[18%] h-[44rem] w-[44rem] rounded-full bg-[radial-gradient(circle,rgba(139,92,246,.10),transparent_68%)] blur-3xl"
          style={{
            animation: 'driftReverse 36s ease-in-out infinite',
          }}
        />

        <div className="absolute inset-0 opacity-[.11] [background-image:linear-gradient(rgba(255,255,255,.12)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_at_top,#000_10%,transparent_72%)]" />

        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_0%,rgba(3,4,11,.2)_45%,#03040B_100%)]" />

        <div className="absolute inset-0 opacity-[.025] [background-image:repeating-linear-gradient(0deg,#fff_0_1px,transparent_1px_5px)]" />
      </div>

      {/* ============================================================
          HEADER
      ============================================================ */}

      <header className="sticky top-0 z-50 px-4 pt-4 sm:px-8">
        <nav className="mx-auto flex max-w-7xl items-center justify-between rounded-2xl border border-white/10 bg-[#070914]/75 px-4 py-3 shadow-[0_20px_70px_-30px_rgba(0,0,0,.9)] backdrop-blur-2xl sm:px-6">
          <a
            href="/"
            className="group flex items-center gap-2"
            style={display}
          >
            <span className="relative grid h-9 w-9 place-items-center overflow-hidden rounded-xl border border-cyan-300/25 bg-cyan-300/10 shadow-[0_0_25px_rgba(34,211,238,.15)]">
              <span
                className="absolute inset-0 bg-[conic-gradient(from_0deg,transparent,#67e8f9,transparent_35%)] opacity-60"
                style={{ animation: 'orbit 5s linear infinite' }}
              />

              <span className="relative text-sm font-black text-cyan-200">
                X
              </span>
            </span>

            <span className="text-xl font-black tracking-[-.04em]">
              Event<span className="text-cyan-300">X</span>
            </span>

            <span className="ml-1 hidden rounded-full border border-cyan-300/25 bg-cyan-300/[.06] px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[.3em] text-cyan-200/70 sm:block">
              Organizer
            </span>
          </a>

          <button
            type="button"
            onClick={() => router.push('/organizer')}
            className="group inline-flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[.3em] text-white/45 transition hover:text-white"
          >
            <span className="transition-transform duration-300 group-hover:-translate-x-1">
              ←
            </span>
            Back to workspace
          </button>
        </nav>
      </header>

      {/* ============================================================
          CONTENT
      ============================================================ */}

      <div className="relative z-10 mx-auto max-w-[100rem] px-5 py-12 sm:px-8">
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
              Event Management · Online
            </span>
          </div>

          <div className="mt-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 style={display}>
                <span className="block text-4xl font-black leading-[1] tracking-[-.05em] text-white sm:text-5xl lg:text-6xl">
                  Events
                </span>

                <span className="mt-2 block text-xl font-bold italic leading-tight tracking-[-.04em] text-white/35 sm:text-2xl">
                  Every stage you&apos;re running.
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-8 text-white/50">
                Create, manage, publish and monitor your organization
                events.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              {/* Organization selector */}
              <div className="relative rounded-2xl border border-white/[.10] bg-white/[.04] px-4 py-3 backdrop-blur-xl">
                <div className="mb-1 font-mono text-[8px] font-bold uppercase tracking-[.28em] text-white/35">
                  Active organization
                </div>

                <select
                  value={activeOrganizationId ?? ''}
                  onChange={(event) =>
                    handleOrganizationChange(Number(event.target.value))
                  }
                  className="min-w-[210px] cursor-pointer appearance-none bg-transparent pr-5 font-mono text-[11px] font-bold uppercase tracking-[.15em] text-white outline-none"
                >
                  {organizations.map((organization) => (
                    <option
                      key={organization.id}
                      value={organization.id}
                      className="bg-[#080A12] text-white"
                    >
                      {organization.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => router.push('/organizer/events/create')}
                className="group relative overflow-hidden rounded-full border border-cyan-200/40 bg-gradient-to-r from-cyan-300 via-cyan-400 to-violet-400 px-5 py-3 font-mono text-[10px] font-bold uppercase tracking-[.28em] text-[#031016] shadow-[0_0_45px_-12px_rgba(34,211,238,.8)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_0_60px_-8px_rgba(139,92,246,.9)]"
              >
                <span className="relative z-10 inline-flex items-center gap-2">
                  Create event <Arrow />
                </span>

                <span className="absolute inset-y-0 left-0 w-1/2 -translate-x-[130%] skew-x-[-20deg] bg-white/60 blur-md group-hover:animate-[shimmerSweep_.7s_ease-out]" />
              </button>
            </div>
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
              <div>
                <p className="font-mono text-[9px] font-bold uppercase tracking-[.28em] text-white/40">
                  Managing events for
                </p>

                <h2
                  className="mt-2 text-lg font-black tracking-[-.02em] text-white"
                  style={display}
                >
                  {activeOrganization.name}
                </h2>
              </div>

              <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-cyan-300/30 bg-cyan-300/[.10] px-3 py-1.5 font-mono text-[9px] font-bold uppercase tracking-[.24em] text-cyan-200">
                <span className="h-1 w-1 rounded-full bg-cyan-300 shadow-[0_0_6px_rgba(103,232,249,.9)]" />
                {activeOrganization.role}
              </span>
            </div>
          </section>
        )}

        {/* ---------- ERROR ---------- */}
        {error && (
          <div
            role="alert"
            className="fade-up-1 mb-6 flex items-start gap-3 rounded-2xl border border-rose-300/25 bg-rose-300/[.08] px-5 py-4 text-sm text-rose-100/85"
          >
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-rose-300/30 bg-rose-300/15 text-[10px] font-bold text-rose-200">
              !
            </span>

            <span className="flex-1">{error}</span>

            <button
              type="button"
              onClick={() => setError('')}
              aria-label="Dismiss error"
              className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-white/40 transition hover:bg-white/[.06] hover:text-white"
            >
              <svg
                width="12"
                height="12"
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
          </div>
        )}

        {/* ---------- FILTERS + SEARCH ---------- */}
        <section className="fade-up-2 mb-6 rounded-[1.75rem] border border-white/[.10] bg-white/[.03] p-4 backdrop-blur-xl">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            {/* Filter pills */}
            <div className="flex flex-wrap gap-2">
              {(
                [
                  'ALL',
                  'DRAFT',
                  'PUBLISHED',
                  'ONGOING',
                  'COMPLETED',
                  'CANCELLED',
                ] as Filter[]
              ).map((item) => {
                const isActive = filter === item;
                const label =
                  item === 'ALL' ? 'All' : statusStyles[item].label;

                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setFilter(item)}
                    className={`group inline-flex items-center gap-2 rounded-full border px-3.5 py-2 font-mono text-[9px] font-bold uppercase tracking-[.22em] transition duration-300 ${
                      isActive
                        ? 'border-cyan-300/40 bg-cyan-300/[.10] text-cyan-200 shadow-[0_0_20px_-8px_rgba(34,211,238,.7)]'
                        : 'border-white/[.08] bg-white/[.02] text-white/45 hover:-translate-y-0.5 hover:border-cyan-300/25 hover:text-white/80'
                    }`}
                  >
                    {isActive && (
                      <span className="h-1 w-1 rounded-full bg-cyan-300 shadow-[0_0_6px_rgba(103,232,249,.9)]" />
                    )}

                    {label}

                    <span
                      className={`${
                        isActive ? 'text-cyan-200/70' : 'text-white/25'
                      }`}
                    >
                      {String(counts[item]).padStart(2, '0')}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Search */}
            <div className="relative lg:w-72">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/30">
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
                >
                  <circle cx="7" cy="7" r="5" />
                  <path d="M11 11L14 14" />
                </svg>
              </span>

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search events..."
                className="h-10 w-full rounded-xl border border-white/[.09] bg-black/[.18] pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-cyan-300/40 focus:bg-black/[.25] focus:ring-4 focus:ring-cyan-300/[.06]"
              />
            </div>
          </div>
        </section>

        {/* ---------- EVENT LIST ---------- */}
        {filteredEvents.length === 0 ? (
          <div className="fade-up-2 relative overflow-hidden rounded-[2rem] border border-dashed border-white/[.10] bg-white/[.015] px-6 py-20 text-center">
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/30 to-transparent"
            />

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-300/25 bg-cyan-300/[.06] text-xl text-cyan-200">
              ◇
            </div>

            <p className="mt-6 font-mono text-[9px] font-bold uppercase tracking-[.32em] text-white/40">
              {search || filter !== 'ALL'
                ? 'No matching events'
                : 'Workspace ready'}
            </p>

            <h2
              className="mt-4 text-2xl font-black tracking-[-.03em] text-white"
              style={display}
            >
              {search || filter !== 'ALL'
                ? 'Nothing matches that.'
                : 'Nothing on the schedule yet.'}
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-white/45">
              {search || filter !== 'ALL'
                ? 'Try changing your search or filter.'
                : 'Create your first event to start managing your organization schedule.'}
            </p>

            {!search && filter === 'ALL' && (
              <button
                type="button"
                onClick={() => router.push('/organizer/events/create')}
                className="group mt-8 inline-flex items-center gap-2 rounded-full border border-cyan-200/40 bg-gradient-to-r from-cyan-300 via-cyan-400 to-violet-400 px-6 py-3 font-mono text-[10px] font-bold uppercase tracking-[.28em] text-[#031016] shadow-[0_0_45px_-12px_rgba(34,211,238,.8)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_0_60px_-8px_rgba(139,92,246,.9)]"
              >
                Create event <Arrow />
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredEvents.map((event) => {
              const status = statusStyles[event.status];
              const busy = actionLoading === event.id;

              return (
                <EventRow
                  key={event.id}
                  event={event}
                  status={status}
                  busy={busy}
                  onView={() =>
                    router.push(`/organizer/events/${event.id}`)
                  }
                  onEdit={() =>
                    router.push(`/organizer/events/${event.id}/edit`)
                  }
                  onPublish={() => handlePublish(event.id)}
                  onCancel={() => handleCancel(event.id)}
                  onDelete={() => handleDelete(event.id)}
                />
              );
            })}
          </div>
        )}

        {/* ---------- FOOTER ---------- */}
        <div className="mt-10 flex flex-col gap-3 border-t border-white/[.08] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <span className="font-mono text-[9px] font-bold uppercase tracking-[.28em] text-white/25">
            {filteredEvents.length} event
            {filteredEvents.length !== 1 ? 's' : ''}
          </span>

          <span className="font-mono text-[9px] font-bold uppercase tracking-[.28em] text-white/25">
            {activeOrganization?.name ?? 'EventX'} · © 2026
          </span>
        </div>
      </div>
    </main>
  );
}

/* ======================================================================
   EVENT ROW
====================================================================== */

function EventRow({
  event,
  status,
  busy,
  onView,
  onEdit,
  onPublish,
  onCancel,
  onDelete,
}: {
  event: Event;
  status: {
    label: string;
    classes: string;
    dot: string;
    glow: string;
  };
  busy: boolean;
  onView: () => void;
  onEdit: () => void;
  onPublish: () => void;
  onCancel: () => void;
  onDelete: () => void;
}) {
  const isDraft = event.status === 'DRAFT';
  const isLiveOrPublished =
    event.status === 'PUBLISHED' || event.status === 'ONGOING';

  return (
    <article className="group relative overflow-hidden rounded-[1.75rem] border border-white/[.10] bg-[#131A33]/70 p-5 backdrop-blur-2xl shadow-[0_20px_60px_-25px_rgba(0,0,0,.7)] transition duration-500 hover:-translate-y-1 hover:border-cyan-300/25 hover:bg-[#131A33]/85">
      {/* Top accent line */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/30 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"
      />

      <div className="flex flex-col gap-5 xl:flex-row xl:items-center">
        {/* Date tile */}
        <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-300/[.06]">
          <span className="font-mono text-[9px] font-bold uppercase tracking-[.18em] text-cyan-200/70">
            {new Intl.DateTimeFormat('en-US', {
              month: 'short',
            }).format(new Date(event.startDate))}
          </span>

          <span
            className="text-xl font-black leading-none text-white"
            style={{
              fontFamily:
                'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
            }}
          >
            {new Date(event.startDate).getDate()}
          </span>
        </div>

        {/* Main info */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              className="text-base font-black tracking-[-.02em] text-white"
              style={{
                fontFamily:
                  'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
              }}
            >
              {event.title}
            </h2>

            <StatusChip status={status} />
          </div>

          <p className="mt-2 line-clamp-1 text-xs leading-5 text-white/40">
            {event.description}
          </p>

          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[9px] font-bold uppercase tracking-[.18em] text-white/35">
            <span>{formatDate(event.startDate)}</span>

            <span className="text-white/15">•</span>

            <span>
              {formatTime(event.startDate)} —{' '}
              {formatTime(event.endDate)}
            </span>

            {event.location && (
              <>
                <span className="text-white/15">•</span>
                <span className="truncate">{event.location}</span>
              </>
            )}
          </div>
        </div>

        {/* Registrations */}
        <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-white/[.08] bg-white/[.025] px-4 py-3">
          <span className="grid h-8 w-8 place-items-center rounded-xl border border-cyan-300/20 bg-cyan-300/[.06] text-xs text-cyan-200">
            ◎
          </span>

          <div>
            <div
              className="text-sm font-black leading-none text-white"
              style={{
                fontFamily:
                  'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
              }}
            >
              {event._count.registrations}
            </div>

            <div className="mt-1 font-mono text-[8px] font-bold uppercase tracking-[.22em] text-white/35">
              registrations
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={onView} label="View" />

          {isDraft && (
            <>
              <ActionButton
                onClick={onEdit}
                disabled={busy}
                label="Edit"
                variant="violet"
              />

              <ActionButton
                onClick={onPublish}
                disabled={busy}
                loading={busy}
                label="Publish"
                variant="primary"
              />

              <ActionButton
                onClick={onDelete}
                disabled={busy}
                label="Delete"
                variant="danger"
              />
            </>
          )}

          {isLiveOrPublished && (
            <ActionButton
              onClick={onCancel}
              disabled={busy}
              loading={busy}
              label="Cancel"
              variant="danger"
            />
          )}
        </div>
      </div>
    </article>
  );
}

/* ======================================================================
   STATUS CHIP
====================================================================== */

function StatusChip({
  status,
}: {
  status: {
    label: string;
    classes: string;
    dot: string;
    glow: string;
  };
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[.22em] ${status.classes}`}
    >
      <span
        className={`h-1 w-1 shrink-0 rounded-full ${status.dot}`}
        style={{ boxShadow: `0 0 6px ${status.glow}` }}
      />
      {status.label}
    </span>
  );
}

/* ======================================================================
   ACTION BUTTON
====================================================================== */

function ActionButton({
  onClick,
  label,
  disabled = false,
  loading = false,
  variant = 'default',
}: {
  onClick: () => void;
  label: string;
  disabled?: boolean;
  loading?: boolean;
  variant?: 'default' | 'primary' | 'violet' | 'danger';
}) {
  const variants = {
    default:
      'border-white/[.10] bg-white/[.04] text-white/65 hover:border-white/[.20] hover:bg-white/[.07] hover:text-white',
    primary:
      'border-cyan-300/30 bg-cyan-300/[.10] text-cyan-200 hover:border-cyan-300/50 hover:bg-cyan-300/[.18] hover:text-cyan-100',
    violet:
      'border-violet-300/30 bg-violet-300/[.10] text-violet-200 hover:border-violet-300/50 hover:bg-violet-300/[.18] hover:text-violet-100',
    danger:
      'border-rose-300/25 bg-rose-300/[.06] text-rose-200/85 hover:border-rose-300/45 hover:bg-rose-300/[.12] hover:text-rose-100',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 font-mono text-[9px] font-bold uppercase tracking-[.24em] backdrop-blur-md transition duration-300 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 ${variants[variant]}`}
    >
      {loading && (
        <span
          aria-hidden
          className="h-3 w-3 animate-spin rounded-full border-2 border-current/30 border-t-current"
        />
      )}

      {label}
    </button>
  );
}