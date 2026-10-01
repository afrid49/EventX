'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import {
  getActiveOrganizationId,
  getUser,
  type Organization,
  type User,
} from '@/lib/auth';

interface Event {
  id: number;
  title: string;
  description: string;
  location?: string | null;
  image?: string | null;
  startDate: string;
  endDate: string;
  status:
    | 'DRAFT'
    | 'PUBLISHED'
    | 'ONGOING'
    | 'COMPLETED'
    | 'CANCELLED';
  createdAt: string;
  updatedAt: string;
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
  _count?: {
    registrations: number;
  };
}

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

  @keyframes shimmer {
    0%   { background-position: 200% 0; }
    100% { background-position: -200% 0; }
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
  return new Date(date).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function formatTime(date: string) {
  return new Date(date).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatDateTime(date: string) {
  return `${formatDate(date)} at ${formatTime(date)}`;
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

export default function OrganizerEventDetailsPage() {
  const router = useRouter();
  const params = useParams();

  const eventId = Number(params.id);

  const [user, setUser] = useState<User | null>(null);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [event, setEvent] = useState<Event | null>(null);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');

  const activeOrganizationId = getActiveOrganizationId();

  const organization = useMemo(() => {
    if (!activeOrganizationId) {
      return organizations[0] ?? null;
    }

    return (
      organizations.find(
        (item) => item.id === activeOrganizationId,
      ) ??
      organizations[0] ??
      null
    );
  }, [organizations, activeOrganizationId]);

  useEffect(() => {
    const currentUser = getUser();

    if (!currentUser) {
      router.replace('/login');
      return;
    }

    setUser(currentUser);
    loadData();
  }, [router, eventId]);

  async function loadData() {
    try {
      setLoading(true);
      setError('');

      const [organizationsResponse, eventsResponse] =
        await Promise.all([
          api.get<Organization[]>('/organizations/my'),
          api.get<Event[]>('/events/my'),
        ]);

      const organizationsData = organizationsResponse.data;
      const eventsData = eventsResponse.data;

      setOrganizations(organizationsData);

      const foundEvent = eventsData.find(
        (item) => item.id === eventId,
      );

      if (!foundEvent) {
        setError(
          'Event not found or you do not have permission to view it.',
        );
        setEvent(null);
        return;
      }

      setEvent(foundEvent);
    } catch (err: any) {
      console.error(err);

      if (err?.response?.status === 401) {
        router.replace('/login');
        return;
      }

      setError(
        err?.response?.data?.message || 'Failed to load event.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function handlePublish() {
    if (!event) return;

    const confirmed = window.confirm(
      'Are you sure you want to publish this event?',
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);
      setError('');

      const response = await api.patch<Event>(
        `/events/${event.id}/publish`,
      );

      setEvent(response.data);
    } catch (err: any) {
      console.error(err);

      setError(
        err?.response?.data?.message || 'Failed to publish event.',
      );
    } finally {
      setActionLoading(false);
    }
  }

  async function handleCancel() {
    if (!event) return;

    const confirmed = window.confirm(
      'Are you sure you want to cancel this event?',
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);
      setError('');

      const response = await api.patch<Event>(
        `/events/${event.id}/cancel`,
      );

      setEvent(response.data);
    } catch (err: any) {
      console.error(err);

      setError(
        err?.response?.data?.message || 'Failed to cancel event.',
      );
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDelete() {
    if (!event) return;

    const confirmed = window.confirm(
      'This will permanently delete the draft event. Continue?',
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);
      setError('');

      await api.delete(`/events/${event.id}`);

      router.push('/organizer/events');
    } catch (err: any) {
      console.error(err);

      setError(
        err?.response?.data?.message || 'Failed to delete event.',
      );

      setActionLoading(false);
    }
  }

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
            Loading event
          </p>
        </div>
      </main>
    );
  }

  /* ============================================================
     EVENT NOT FOUND
  ============================================================ */

  if (!event) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#03040B] px-6 text-white">
        <style dangerouslySetInnerHTML={{ __html: globalCss }} />

        <div
          aria-hidden
          className="absolute left-1/2 top-1/2 h-[32rem] w-[32rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(251,113,133,.08),transparent_65%)] blur-3xl"
        />

        <div className="relative w-full max-w-md rounded-[2rem] border border-rose-300/25 bg-rose-300/[.06] p-8 text-center backdrop-blur-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-300/30 bg-rose-300/[.12] text-xl font-bold text-rose-200">
            !
          </div>

          <p className="mt-6 font-mono text-[9px] font-bold uppercase tracking-[.32em] text-rose-300/60">
            Event unavailable
          </p>

          <h1
            className="mt-4 text-xl font-black tracking-[-.03em] text-white"
            style={display}
          >
            Nothing here.
          </h1>

          <p className="mt-3 text-sm leading-6 text-white/50">
            {error || 'The event could not be found.'}
          </p>

          <button
            type="button"
            onClick={() => router.push('/organizer/events')}
            className="group mt-8 inline-flex items-center gap-2 rounded-full border border-cyan-200/40 bg-gradient-to-r from-cyan-300 via-cyan-400 to-violet-400 px-6 py-3 font-mono text-[10px] font-bold uppercase tracking-[.28em] text-[#031016] shadow-[0_0_45px_-12px_rgba(34,211,238,.8)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_0_60px_-8px_rgba(139,92,246,.9)]"
          >
            Back to events <Arrow />
          </button>
        </div>
      </main>
    );
  }

  const registrations = event._count?.registrations ?? 0;
  const status = statusStyles[event.status];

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
            onClick={() => router.push('/organizer/events')}
            className="group inline-flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[.3em] text-white/45 transition hover:text-white"
          >
            <span className="transition-transform duration-300 group-hover:-translate-x-1">
              ←
            </span>
            Back to events
          </button>
        </nav>
      </header>

      {/* ============================================================
          CONTENT
      ============================================================ */}

      <div className="relative z-10 mx-auto max-w-[100rem] px-5 py-12 sm:px-8">
        {/* ---------- HERO / HEADER ROW ---------- */}
        <section className="fade-up mb-8">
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
              Event Details · EVX-{String(event.id).padStart(5, '0')}
            </span>
          </div>

          <div className="mt-8 flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <StatusChip status={status} />

                {organization && (
                  <span className="font-mono text-[9px] font-bold uppercase tracking-[.24em] text-white/40">
                    {organization.name}
                  </span>
                )}
              </div>

              <h1
                className="mt-5 text-4xl font-black leading-[1.02] tracking-[-.05em] text-white sm:text-5xl"
                style={display}
              >
                {event.title}
              </h1>

              <p className="mt-3 font-mono text-[10px] font-bold uppercase tracking-[.28em] text-white/35">
                Event ID · #{String(event.id).padStart(5, '0')}
              </p>
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap items-center gap-2">
              {event.status === 'DRAFT' && (
                <>
                  <ActionButton
                    onClick={() =>
                      router.push(`/organizer/events/${event.id}/edit`)
                    }
                    disabled={actionLoading}
                    label="Edit"
                    variant="violet"
                  />

                  <ActionButton
                    onClick={handlePublish}
                    disabled={actionLoading}
                    loading={actionLoading}
                    label={actionLoading ? 'Publishing' : 'Publish'}
                    variant="primary"
                  />

                  <ActionButton
                    onClick={handleDelete}
                    disabled={actionLoading}
                    label="Delete"
                    variant="danger"
                  />
                </>
              )}

              {event.status === 'PUBLISHED' && (
                <>
                  <ActionButton
                    onClick={() =>
                      router.push(`/organizer/events/${event.id}/edit`)
                    }
                    disabled={actionLoading}
                    label="Edit"
                    variant="violet"
                  />

                  <ActionButton
                    onClick={handleCancel}
                    disabled={actionLoading}
                    loading={actionLoading}
                    label={actionLoading ? 'Cancelling' : 'Cancel'}
                    variant="danger"
                  />
                </>
              )}

              {event.status === 'ONGOING' && (
                <ActionButton
                  onClick={() =>
                    router.push(
                      `/organizer/events/${event.id}/registrations`,
                    )
                  }
                  label="View registrations"
                  variant="primary"
                />
              )}
            </div>
          </div>
        </section>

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

        {/* ---------- HERO CARD ---------- */}
        <section className="fade-up-1 relative overflow-hidden rounded-[2rem] border border-white/[.10] bg-[#131A33]/70 backdrop-blur-2xl shadow-[0_30px_100px_-40px_rgba(0,0,0,.9)]">
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/50 to-transparent"
          />

          {/* Cover image / gradient fallback */}
          <div className="relative min-h-[280px] overflow-hidden">
            {event.image ? (
              <>
                <img
                  src={event.image}
                  alt={event.title}
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#070914] via-[#070914]/60 to-transparent" />
              </>
            ) : (
              <>
                <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/25 via-violet-500/15 to-pink-500/25" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(103,232,249,.20),transparent_60%)]" />
                <div className="absolute inset-0 opacity-[.08] [background-image:repeating-linear-gradient(0deg,#fff_0_1px,transparent_1px_4px)]" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#070914] via-[#070914]/40 to-transparent" />
              </>
            )}

            <div className="relative flex min-h-[280px] items-end p-6 sm:p-8">
              <div>
                <p className="font-mono text-[9px] font-bold uppercase tracking-[.32em] text-cyan-200/80">
                  EventX Event
                </p>

                <h2
                  className="mt-3 max-w-3xl text-2xl font-black tracking-[-.04em] text-white sm:text-3xl"
                  style={display}
                >
                  {event.title}
                </h2>
              </div>
            </div>
          </div>

          {/* Stats row */}
          <div className="grid border-t border-white/[.08] sm:grid-cols-3">
            <HeroStat
              label="Registrations"
              value={String(registrations).padStart(2, '0')}
              accent
            />

            <HeroStat
              label="Starts"
              value={formatDate(event.startDate)}
              sub={formatTime(event.startDate)}
            />

            <HeroStat
              label="Ends"
              value={formatDate(event.endDate)}
              sub={formatTime(event.endDate)}
              last
            />
          </div>
        </section>

        {/* ---------- CONTENT GRID ---------- */}
        <section className="fade-up-2 mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          {/* Description */}
          <article className="relative overflow-hidden rounded-[2rem] border border-white/[.10] bg-[#131A33]/70 p-6 backdrop-blur-2xl shadow-[0_20px_60px_-25px_rgba(0,0,0,.7)] sm:p-8">
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/40 to-transparent"
            />

            <p className="font-mono text-[9px] font-bold uppercase tracking-[.32em] text-cyan-300/60">
              [ 01 ] · About event
            </p>

            <h2
              className="mt-3 text-2xl font-black tracking-[-.04em] text-white"
              style={display}
            >
              Description
            </h2>

            <p className="mt-6 whitespace-pre-wrap text-sm leading-7 text-white/60">
              {event.description}
            </p>
          </article>

          {/* Event information */}
          <article className="relative overflow-hidden rounded-[2rem] border border-white/[.10] bg-[#131A33]/70 p-6 backdrop-blur-2xl shadow-[0_20px_60px_-25px_rgba(0,0,0,.7)] sm:p-8">
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-300/40 to-transparent"
            />

            <p className="font-mono text-[9px] font-bold uppercase tracking-[.32em] text-violet-300/60">
              [ 02 ] · Event information
            </p>

            <h2
              className="mt-3 text-2xl font-black tracking-[-.04em] text-white"
              style={display}
            >
              Details
            </h2>

            <div className="mt-6 space-y-6">
              <InfoRow
                label="Location"
                value={event.location || 'Online / Not specified'}
              />

              <InfoRow
                label="Organization"
                value={event.organization.name}
                sub={`@${event.organization.slug}`}
              />

              <InfoRow
                label="Organizer"
                value={event.organizer.name}
                sub={event.organizer.email}
              />

              <InfoRow
                label="Created"
                value={formatDateTime(event.createdAt)}
              />

              <InfoRow
                label="Last updated"
                value={formatDateTime(event.updatedAt)}
              />
            </div>
          </article>
        </section>

        {/* ---------- REGISTRATION MANAGEMENT ---------- */}
        {(event.status === 'PUBLISHED' ||
          event.status === 'ONGOING' ||
          event.status === 'COMPLETED') && (
          <section className="fade-up-2 relative mt-6 overflow-hidden rounded-[2rem] border border-cyan-300/20 bg-[linear-gradient(135deg,rgba(103,232,249,.06),rgba(139,92,246,.05)_45%,rgba(244,114,182,.04))] p-6 backdrop-blur-2xl sm:p-8">
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/50 to-transparent"
            />

            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-mono text-[9px] font-bold uppercase tracking-[.32em] text-cyan-300/60">
                  [ 03 ] · Attendance & registration
                </p>

                <h2
                  className="mt-3 text-2xl font-black tracking-[-.04em] text-white"
                  style={display}
                >
                  Manage participants
                </h2>

                <p className="mt-3 max-w-lg text-sm leading-6 text-white/50">
                  View registrations, attendance, QR check-ins,
                  feedback, and certificates.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  router.push(
                    `/organizer/events/${event.id}/registrations`,
                  )
                }
                className="group relative inline-flex h-11 items-center justify-center gap-2 overflow-hidden rounded-full border border-cyan-200/40 bg-gradient-to-r from-cyan-300 via-cyan-400 to-violet-400 px-6 font-mono text-[10px] font-bold uppercase tracking-[.28em] text-[#031016] shadow-[0_0_45px_-12px_rgba(34,211,238,.8)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_0_60px_-8px_rgba(139,92,246,.9)]"
              >
                <span className="relative z-10 inline-flex items-center gap-2">
                  Manage registrations <Arrow />
                </span>

                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 w-1/2 -translate-x-[130%] skew-x-[-20deg] bg-white/60 blur-md group-hover:animate-[shimmerSweep_.7s_ease-out]"
                />
              </button>
            </div>
          </section>
        )}

        {/* ---------- FOOTER ---------- */}
        <div className="mt-10 flex flex-col gap-3 border-t border-white/[.08] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <span className="font-mono text-[9px] font-bold uppercase tracking-[.28em] text-white/25">
            {user ? `Signed in as ${user.email}` : 'EventX Organizer'}
          </span>

          <span className="font-mono text-[9px] font-bold uppercase tracking-[.28em] text-white/25">
            EVX-{String(event.id).padStart(5, '0')} · © 2026
          </span>
        </div>
      </div>
    </main>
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
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[.24em] ${status.classes}`}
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
      'border-cyan-300/40 bg-gradient-to-r from-cyan-300 via-cyan-400 to-violet-400 text-[#031016] hover:-translate-y-0.5 hover:shadow-[0_0_45px_-10px_rgba(34,211,238,.9)]',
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
      className={`group inline-flex h-10 items-center gap-2 rounded-full border px-4 font-mono text-[9px] font-bold uppercase tracking-[.26em] backdrop-blur-md transition duration-300 disabled:cursor-not-allowed disabled:opacity-40 ${
        variant === 'primary'
          ? variants.primary
          : `hover:-translate-y-0.5 ${variants[variant]}`
      }`}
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

/* ======================================================================
   HERO STAT
====================================================================== */

function HeroStat({
  label,
  value,
  sub,
  accent = false,
  last = false,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
  last?: boolean;
}) {
  return (
    <div
      className={`border-b border-white/[.08] p-6 sm:border-b-0 ${
        !last ? 'sm:border-r' : ''
      }`}
    >
      <p className="font-mono text-[9px] font-bold uppercase tracking-[.28em] text-white/40">
        {label}
      </p>

      <p
        className={`mt-3 font-black leading-none tracking-[-.04em] ${
          accent
            ? 'text-3xl text-cyan-200'
            : 'text-sm leading-6 text-white'
        }`}
        style={display}
      >
        {value}
      </p>

      {sub && (
        <p className="mt-2 font-mono text-[9px] font-bold uppercase tracking-[.24em] text-white/35">
          {sub}
        </p>
      )}
    </div>
  );
}

/* ======================================================================
   INFO ROW
====================================================================== */

function InfoRow({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div>
      <p className="font-mono text-[9px] font-bold uppercase tracking-[.28em] text-white/35">
        {label}
      </p>

      <p className="mt-2 text-sm font-medium leading-6 text-white/85">
        {value}
      </p>

      {sub && (
        <p className="mt-1 font-mono text-[9px] font-bold uppercase tracking-[.22em] text-white/30">
          {sub}
        </p>
      )}
    </div>
  );
}