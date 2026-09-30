'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { getUser, logout, User } from '@/lib/auth';

interface Event {
  id: number;
  title: string;
  description: string;
  location?: string | null;
  image?: string | null;
  startDate: string;
  endDate: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
  organizerId: number;
  _count: {
    registrations: number;
  };
}

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
};

const globalCss = `
  @keyframes drift {
    0% { transform: translate3d(0,0,0) scale(1); }
    50% { transform: translate3d(5%,-4%,0) scale(1.08); }
    100% { transform: translate3d(0,0,0) scale(1); }
  }

  @keyframes driftReverse {
    0% { transform: translate3d(0,0,0) scale(1); }
    50% { transform: translate3d(-5%,4%,0) scale(1.08); }
    100% { transform: translate3d(0,0,0) scale(1); }
  }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(18px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @keyframes shimmer {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }

  @keyframes pulseGlow {
    0%, 100% { opacity: .45; transform: scale(1); }
    50% { opacity: 1; transform: scale(1.25); }
  }

  @keyframes scan {
    0% { transform: translateY(-100%); opacity: 0; }
    15% { opacity: .8; }
    85% { opacity: .8; }
    100% { transform: translateY(700%); opacity: 0; }
  }

  @keyframes orbit {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  @property --glow-angle {
    syntax: '<angle>';
    initial-value: 0deg;
    inherits: false;
  }

  @keyframes borderGlow {
    from { --glow-angle: 0deg; }
    to { --glow-angle: 360deg; }
  }

  .fade-up {
    animation: fadeUp .8s cubic-bezier(.2,.7,.2,1) both;
  }

  .fade-up-1 {
    animation: fadeUp .8s cubic-bezier(.2,.7,.2,1) .08s both;
  }

  .fade-up-2 {
    animation: fadeUp .8s cubic-bezier(.2,.7,.2,1) .16s both;
  }

  .fade-up-3 {
    animation: fadeUp .8s cubic-bezier(.2,.7,.2,1) .24s both;
  }

  .org-event-card {
    position: relative;
    isolation: isolate;
    transition: transform 500ms cubic-bezier(.2,.7,.2,1);
  }

  .org-event-card:hover {
    transform: translateY(-4px);
  }

  .line-clamp-2 {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation-duration: .001ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: .001ms !important;
    }
  }
`;

export default function OrganizerDashboard() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [publishingId, setPublishingId] = useState<number | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const currentUser = getUser();

    if (!currentUser) {
      router.replace('/login');
      return;
    }

    if (
      currentUser.role !== 'ORGANIZER' &&
      currentUser.role !== 'ADMIN'
    ) {
      router.replace('/dashboard');
      return;
    }

    setUser(currentUser);
    loadEvents();
  }, [router]);

  async function loadEvents() {
    try {
      setLoading(true);
      setError('');

      const response = await api.get<Event[]>('/events/my');
      setEvents(response.data);
    } catch (err: any) {
      console.error(err);

      if (err?.response?.status === 401) {
        logout();
        router.replace('/login');
        return;
      }

      setError(
        err?.response?.data?.message || 'Failed to load your events.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function handlePublish(eventId: number) {
    try {
      setPublishingId(eventId);
      setError('');

      await api.patch(`/events/${eventId}/publish`);
      await loadEvents();
    } catch (err: any) {
      console.error(err);

      setError(
        err?.response?.data?.message ||
          'Failed to publish the event.',
      );
    } finally {
      setPublishingId(null);
    }
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }

  function formatShortDate(date: string) {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  const totalEvents = events.length;

  const publishedEvents = events.filter(
    (event) => event.status === 'PUBLISHED',
  ).length;

  const draftEvents = events.filter(
    (event) => event.status === 'DRAFT',
  ).length;

  const ongoingEvents = events.filter(
    (event) => event.status === 'ONGOING',
  ).length;

  const completedEvents = events.filter(
    (event) => event.status === 'COMPLETED',
  ).length;

  const totalRegistrations = events.reduce(
    (total, event) => total + event._count.registrations,
    0,
  );

  const upcomingEvents = useMemo(() => {
    return events
      .filter(
        (event) =>
          event.status === 'PUBLISHED' || event.status === 'ONGOING',
      )
      .sort(
        (a, b) =>
          new Date(a.startDate).getTime() -
          new Date(b.startDate).getTime(),
      )
      .slice(0, 3);
  }, [events]);

  if (loading && !user) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#03040B] text-white">
        <style dangerouslySetInnerHTML={{ __html: globalCss }} />

        <div
          aria-hidden
          className="absolute left-1/2 top-1/2 h-[32rem] w-[32rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.08),transparent_65%)] blur-3xl"
        />

        <div className="relative flex flex-col items-center gap-7">
          <div className="relative h-14 w-14">
            <span className="absolute inset-0 rounded-full border border-white/[0.08]" />

            <span className="absolute inset-0 animate-spin rounded-full border border-transparent border-t-cyan-300 border-r-violet-500" />

            <span className="absolute inset-2 rounded-full border border-violet-400/20" />

            <span className="absolute inset-5 rounded-full bg-cyan-300 shadow-[0_0_20px_rgba(103,232,249,0.8)]" />
          </div>

          <p className="font-mono text-[9px] font-bold uppercase tracking-[0.45em] text-white/40">
            Initializing workspace
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#03040B] text-white antialiased">
      <style dangerouslySetInnerHTML={{ __html: globalCss }} />

      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div
          className="absolute -left-[18rem] -top-[18rem] h-[48rem] w-[48rem] rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.09),transparent_68%)] blur-3xl"
          style={{ animation: 'drift 28s ease-in-out infinite' }}
        />

        <div
          className="absolute -right-[16rem] top-[18rem] h-[44rem] w-[44rem] rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.09),transparent_68%)] blur-3xl"
          style={{ animation: 'driftReverse 34s ease-in-out infinite' }}
        />

        <div
          className="absolute left-[35%] top-[55%] h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(236,72,153,0.055),transparent_70%)] blur-3xl"
          style={{ animation: 'drift 38s ease-in-out infinite' }}
        />

        <div
          className="absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.025) 1px, transparent 1px)',
            backgroundSize: '80px 80px',
            maskImage:
              'radial-gradient(ellipse 100% 80% at 50% 0%, #000 15%, transparent 85%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 100% 80% at 50% 0%, #000 15%, transparent 85%)',
          }}
        />

        <div
          className="absolute inset-0 opacity-[0.025] mix-blend-overlay"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          }}
        />
      </div>

      <header className="relative z-50 mx-auto max-w-[120rem] px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8">
        <nav className="flex items-center justify-between rounded-2xl border border-white/[0.075] bg-white/[0.025] px-4 py-3 shadow-[0_20px_80px_-40px_rgba(0,0,0,0.8)] backdrop-blur-2xl sm:px-6">
          <Link
            href="/"
            className="group flex items-center gap-2 focus-visible:outline-none"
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

            <span className="text-xl font-black tracking-[-.04em] text-white">
              Event<span className="text-cyan-300">X</span>
            </span>

            <span className="ml-1 hidden rounded-full border border-cyan-300/15 bg-cyan-300/[0.05] px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-cyan-200/60 sm:block">
              Organizer
            </span>
          </Link>

          <div className="flex items-center gap-3 sm:gap-6">
            <span className="hidden h-4 w-px bg-white/[0.08] sm:block" />
            <button
              type="button"
              onClick={() => {
                logout();
                router.replace('/login');
              }}
              className="font-mono text-[9px] font-bold uppercase tracking-[0.32em] text-white/45 transition hover:text-white"
            >
              Sign out
            </button>
          </div>
        </nav>
      </header>

      <section className="relative z-10 mx-auto max-w-[120rem] px-5 pb-14 pt-14 sm:px-8 sm:pt-18 lg:pb-18 lg:pt-20">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <div className="fade-up inline-flex items-center gap-3 rounded-full border border-cyan-300/20 bg-cyan-300/[0.05] px-4 py-2 backdrop-blur-md">
              <span className="relative flex h-1.5 w-1.5">
                <span
                  className="absolute inset-0 rounded-full bg-cyan-300"
                  style={{ animation: 'pulseGlow 2s ease-in-out infinite' }}
                />
                <span className="relative h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.9)]" />
              </span>

              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.38em] text-cyan-200/80">
                Organizer workspace · Online
              </span>
            </div>

            <div className="fade-up-1">
              <h1 className="mt-8">
                <span
                  className="block font-black leading-[.98] tracking-[-0.05em] text-white"
                  style={{
                    ...display,
                    fontSize: 'clamp(2.25rem, 5vw, 4.25rem)',
                  }}
                >
                  Build the room.
                </span>

                <span
                  className="mt-2 block font-bold italic leading-[1.05] tracking-[-0.04em] text-white/40"
                  style={{
                    ...display,
                    fontSize: 'clamp(1.5rem, 3vw, 2.5rem)',
                  }}
                >
                  Fill the room.
                </span>
              </h1>

              <p className="mt-7 max-w-2xl text-base leading-8 text-white/50">
                Your command center for creating events, managing
                registrations, collecting feedback, and keeping every
                detail moving.
              </p>
            </div>

            <div className="fade-up-2 mt-9 flex flex-wrap items-center gap-4">
              <Link
                href="/organizer/create-event"
                className="group relative inline-flex items-center gap-3 overflow-hidden rounded-full border border-cyan-300/30 bg-gradient-to-r from-cyan-300/15 via-violet-400/15 to-pink-400/15 px-6 py-3.5 font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-white shadow-[0_0_45px_-12px_rgba(34,211,238,0.8)] transition duration-300 hover:-translate-y-0.5 hover:border-cyan-300/50 hover:from-cyan-300/25 hover:via-violet-400/25 hover:to-pink-400/25"
              >
                <span className="relative z-10">Create event</span>

                <span className="relative z-10 text-cyan-200 transition-transform duration-500 group-hover:translate-x-1">
                  →
                </span>

                <span className="absolute inset-y-0 left-[-40%] w-[35%] -skew-x-12 bg-gradient-to-r from-transparent via-white/[0.14] to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              </Link>

              <button
                type="button"
                onClick={loadEvents}
                disabled={loading}
                className="group inline-flex items-center gap-3 rounded-full border border-white/[0.10] bg-white/[0.04] px-5 py-3.5 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-white/55 backdrop-blur-xl transition hover:border-cyan-300/30 hover:text-cyan-200 disabled:opacity-50"
              >
                <span className={loading ? 'animate-spin' : ''}>↻</span>
                Refresh
              </button>
            </div>
          </div>
          <div className="fade-up-2 lg:col-span-5">
            <div className="relative">
              <div
                aria-hidden
                className="pointer-events-none absolute -inset-[3px] rounded-[2.15rem] opacity-50 blur-xl"
                style={{
                  background:
                    'conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.9) 334deg, #ffffff 357deg, transparent 360deg)',
                  animation: 'borderGlow 11s linear infinite',
                }}
              />

              <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-[#131A33]/85 shadow-[0_30px_100px_-50px_rgba(34,211,238,0.35)] backdrop-blur-2xl">
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 z-30 rounded-[2rem] p-px"
                  style={{
                    background:
                      'conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.95) 334deg, #ffffff 357deg, transparent 360deg)',
                    WebkitMask:
                      'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
                    mask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
                    WebkitMaskComposite: 'xor',
                    maskComposite: 'exclude',
                    animation: 'borderGlow 11s linear infinite',
                  }}
                />

                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent" />

                <div className="relative p-6 sm:p-7">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[9px] font-bold uppercase tracking-[0.4em] text-white/40">
                      System overview
                    </span>

                    <span className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_12px_rgba(103,232,249,0.9)]" />
                      <span className="font-mono text-[8px] font-bold uppercase tracking-[0.25em] text-cyan-300/70">
                        Live
                      </span>
                    </span>
                  </div>

                  <div className="mt-7">
                    <p className="font-mono text-[8px] font-bold uppercase tracking-[0.35em] text-white/40">
                      Total registrations
                    </p>

                    <div className="mt-2 flex items-end gap-3">
                      <span
                        className="text-[3.75rem] font-black leading-none tracking-[-0.05em] text-white"
                        style={display}
                      >
                        {loading
                          ? '—'
                          : String(totalRegistrations).padStart(2, '0')}
                      </span>

                      <span className="mb-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-white/40">
                        people
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 h-px bg-white/[0.10]" />

                  <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4">
                    <StatMini label="Events" value={totalEvents} />
                    <StatMini label="Published" value={publishedEvents} />
                    <StatMini label="Drafts" value={draftEvents} />
                    <StatMini label="Ongoing" value={ongoingEvents} />
                  </div>
                </div>

                <div
                  aria-hidden
                  className="absolute -bottom-24 -right-24 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.12),transparent_68%)] blur-2xl"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-[120rem] px-5 pb-10 sm:px-8">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <QuickStat
            label="Published"
            value={publishedEvents}
            caption="Visible to participants"
            accent="cyan"
          />

          <QuickStat
            label="Drafts"
            value={draftEvents}
            caption="Waiting to launch"
            accent="violet"
          />

          <QuickStat
            label="Ongoing"
            value={ongoingEvents}
            caption="Currently active"
            accent="pink"
          />

          <QuickStat
            label="Completed"
            value={completedEvents}
            caption="Finished events"
            accent="neutral"
          />
        </div>
      </section>
      <section className="relative z-10 mx-auto max-w-[120rem] px-5 pb-24 pt-6 sm:px-8">
        <div className="h-px bg-gradient-to-r from-cyan-300/30 via-white/[0.06] to-violet-500/30" />

        <div className="py-12 sm:py-14">
          {error && (
            <div
              role="alert"
              className="mb-10 flex items-start gap-3 rounded-2xl border border-rose-300/25 bg-rose-300/[0.08] px-5 py-4 text-sm text-rose-200"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-rose-300/30 bg-rose-300/15 text-[10px] font-bold text-rose-200">
                !
              </span>

              <span>{error}</span>
            </div>
          )}

          <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.42em] text-cyan-300/60">
                [ 01 ] · Event database
              </p>

              <h2
                className="mt-4 font-black text-white"
                style={{
                  ...display,
                  fontSize: 'clamp(1.75rem, 3.5vw, 2.75rem)',
                  lineHeight: 1.05,
                  letterSpacing: '-0.045em',
                }}
              >
                Everything{' '}
                <span className="font-bold italic text-white/45">
                  you&apos;re running.
                </span>
              </h2>
            </div>

            {!loading && events.length > 0 && (
              <div className="rounded-full border border-white/[0.10] bg-white/[0.04] px-4 py-2 font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-white/45">
                {String(events.length).padStart(2, '0')}{' '}
                {events.length === 1 ? 'event' : 'events'}
              </div>
            )}
          </div>

          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <SkeletonEvent key={index} />
              ))}
            </div>
          ) : events.length === 0 ? (
            <EmptyState
              onCreate={() => router.push('/organizer/create-event')}
            />
          ) : (
            <div className="space-y-4">
              {events.map((event, index) => {
                const isDraft = event.status === 'DRAFT';
                const isPublishing = publishingId === event.id;

                return (
                  <EventCard
                    key={event.id}
                    event={event}
                    index={index}
                    isDraft={isDraft}
                    isPublishing={isPublishing}
                    formatDate={formatDate}
                    formatShortDate={formatShortDate}
                    onPublish={() => handlePublish(event.id)}
                    onEdit={() =>
                      router.push(
                        `/organizer/events/${event.id}/edit`,
                      )
                    }
                    onRegistrations={() =>
                      router.push(
                        `/organizer/events/${event.id}/registrations`,
                      )
                    }
                    onFeedback={() =>
                      router.push(
                        `/organizer/events/${event.id}/feedback`,
                      )
                    }
                  />
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ============================================================
          UPCOMING EVENTS
      ============================================================ */}

      {!loading && upcomingEvents.length > 0 && (
        <section className="relative z-10 border-t border-white/[0.06]">
          <div className="mx-auto max-w-[120rem] px-5 py-16 sm:px-8 lg:py-20">
            <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-4">
                <p className="font-mono text-[9px] font-bold uppercase tracking-[0.42em] text-cyan-300/60">
                  [ 02 ] · Upcoming
                </p>

                <h2
                  className="mt-4 font-black text-white"
                  style={{
                    ...display,
                    fontSize: 'clamp(1.75rem, 3.5vw, 2.75rem)',
                    lineHeight: 1.05,
                    letterSpacing: '-0.045em',
                  }}
                >
                  Next on{' '}
                  <span className="font-bold italic text-white/45">
                    the stage.
                  </span>
                </h2>

                <p className="mt-6 max-w-sm text-sm leading-7 text-white/50">
                  A quick view of the events currently moving toward
                  their start time.
                </p>
              </div>

              <div className="lg:col-span-8">
                <div className="space-y-3">
                  {upcomingEvents.map((event, index) => (
                    <div
                      key={event.id}
                      className="group relative flex flex-col gap-5 overflow-hidden rounded-2xl border border-white/[0.10] bg-white/[0.04] p-5 transition duration-500 hover:-translate-y-0.5 hover:border-cyan-300/30 hover:bg-white/[0.06] sm:flex-row sm:items-center sm:justify-between sm:p-6"
                    >
                      <Link
                        href={`/events/${event.id}`}
                        className="flex flex-1 items-start gap-5"
                      >
                        <span className="mt-1 font-mono text-[9px] font-bold text-white/40">
                          {String(index + 1).padStart(2, '0')}
                        </span>

                        <div>
                          <h3
                            className="text-lg font-black tracking-[-0.035em] text-white transition group-hover:text-cyan-100"
                            style={display}
                          >
                            {event.title}
                          </h3>

                          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[8px] font-bold uppercase tracking-[0.22em] text-white/50">
                            <span>{formatShortDate(event.startDate)}</span>

                            <span>{event.location || 'Location TBA'}</span>

                            <span>
                              {event._count.registrations} registrations
                            </span>
                          </div>
                        </div>
                      </Link>

                      <div className="flex shrink-0 items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            router.push(
                              `/organizer/events/${event.id}/edit`,
                            )
                          }
                          className="rounded-full border border-white/[0.10] bg-white/[0.04] px-3.5 py-2 font-mono text-[8px] font-bold uppercase tracking-[0.22em] text-white/60 transition hover:border-violet-300/40 hover:bg-violet-300/[0.08] hover:text-violet-200"
                        >
                          Edit
                        </button>

                        <Link
                          href={`/events/${event.id}`}
                          className="text-white/40 transition group-hover:translate-x-1 group-hover:text-cyan-300"
                        >
                          →
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ============================================================
          FOOTER
      ============================================================ */}

      <footer className="relative z-10 border-t border-white/[0.06]">
        <div className="mx-auto max-w-[120rem] px-5 py-10 sm:px-8">
          <div className="flex flex-col items-center justify-between gap-5 sm:flex-row">
            <Link
              href="/"
              className="group flex items-center gap-2"
              style={display}
            >
              <span className="relative grid h-8 w-8 place-items-center overflow-hidden rounded-lg border border-cyan-300/25 bg-cyan-300/10">
                <span
                  className="absolute inset-0 bg-[conic-gradient(from_0deg,transparent,#67e8f9,transparent_35%)] opacity-60"
                  style={{ animation: 'orbit 5s linear infinite' }}
                />

                <span className="relative text-xs font-black text-cyan-200">
                  X
                </span>
              </span>

              <span className="text-lg font-black tracking-[-0.04em] text-white">
                Event<span className="text-cyan-300">X</span>
              </span>

              <span className="ml-1 font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-white/35">
                Organizer Console
              </span>
            </Link>

            <p className="font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-white/30">
              © 2026 EventX · Build something worth attending
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}

/* ================================================================
   STAT MINI
================================================================ */

function StatMini({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-white/40">
        {label}
      </p>

      <p
        className="mt-2 text-xl font-black leading-none text-white"
        style={display}
      >
        {String(value).padStart(2, '0')}
      </p>
    </div>
  );
}

/* ================================================================
   QUICK STAT
================================================================ */

function QuickStat({
  label,
  value,
  caption,
  accent,
}: {
  label: string;
  value: number;
  caption: string;
  accent: 'cyan' | 'violet' | 'pink' | 'neutral';
}) {
  const accentMap = {
    cyan: {
      dot: 'bg-cyan-300',
      glow: 'shadow-[0_0_14px_rgba(103,232,249,0.8)]',
      text: 'text-cyan-200',
    },
    violet: {
      dot: 'bg-violet-300',
      glow: 'shadow-[0_0_14px_rgba(167,139,250,0.8)]',
      text: 'text-violet-200',
    },
    pink: {
      dot: 'bg-pink-300',
      glow: 'shadow-[0_0_14px_rgba(249,168,212,0.8)]',
      text: 'text-pink-200',
    },
    neutral: {
      dot: 'bg-white/50',
      glow: '',
      text: 'text-white/80',
    },
  };

  const colors = accentMap[accent];

  return (
    <div className="group rounded-2xl border border-white/[0.10] bg-white/[0.04] p-5 backdrop-blur-xl transition duration-500 hover:border-white/[0.18] hover:bg-white/[0.06]">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[8px] font-bold uppercase tracking-[0.32em] text-white/45">
          {label}
        </span>

        <span
          className={`h-1.5 w-1.5 rounded-full ${colors.dot} ${colors.glow}`}
        />
      </div>

      <div className="mt-5 flex items-end justify-between">
        <span
          className={`text-3xl font-black leading-none tracking-[-0.045em] ${colors.text}`}
          style={display}
        >
          {String(value).padStart(2, '0')}
        </span>

        <span className="max-w-[120px] text-right font-mono text-[8px] font-bold uppercase leading-4 tracking-[0.15em] text-white/40">
          {caption}
        </span>
      </div>
    </div>
  );
}

/* ================================================================
   EVENT CARD — with Edit option
================================================================ */

function EventCard({
  event,
  index,
  isDraft,
  isPublishing,
  formatDate,
  formatShortDate,
  onPublish,
  onEdit,
  onRegistrations,
  onFeedback,
}: {
  event: Event;
  index: number;
  isDraft: boolean;
  isPublishing: boolean;
  formatDate: (date: string) => string;
  formatShortDate: (date: string) => string;
  onPublish: () => void;
  onEdit: () => void;
  onRegistrations: () => void;
  onFeedback: () => void;
}) {
  const status = getStatusConfig(event.status);

  // Completed and cancelled events are locked from editing.
  const isLocked =
    event.status === 'COMPLETED' || event.status === 'CANCELLED';

  return (
    <article className="org-event-card group relative rounded-[1.75rem]">
      {/* Rotating glow halo */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-[3px] rounded-[1.9rem] opacity-40 blur-xl transition-opacity duration-700 group-hover:opacity-90"
        style={{
          background:
            'conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.9) 334deg, #ffffff 357deg, transparent 360deg)',
          animation: 'borderGlow 11s linear infinite',
        }}
      />

      {/* Card surface */}
      <div className="relative overflow-hidden rounded-[1.75rem] border border-white/15 bg-[#131A33]/85 shadow-[0_20px_60px_-20px_rgba(0,0,0,.7)] backdrop-blur-2xl">
        {/* Rotating border light */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-30 rounded-[1.75rem] p-px"
          style={{
            background:
              'conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.95) 334deg, #ffffff 357deg, transparent 360deg)',
            WebkitMask:
              'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
            mask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
            animation: 'borderGlow 11s linear infinite',
          }}
        />

        {/* Top status line */}
        <div
          className="absolute inset-x-0 top-0 h-px"
          style={{
            background: `linear-gradient(90deg, transparent, ${status.glow}, transparent)`,
          }}
        />

        <div className="relative grid gap-7 p-5 sm:p-7 lg:grid-cols-12 lg:gap-8">
          {/* TITLE */}
          <div className="lg:col-span-5">
            <div className="flex items-center gap-3">
              <span className="font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-white/40">
                {String(index + 1).padStart(2, '0')}
              </span>

              <StatusBadge eventStatus={event.status} />
            </div>

            <h3
              className="mt-5 text-xl font-black leading-tight tracking-[-0.04em] text-white transition group-hover:text-cyan-100 sm:text-2xl"
              style={display}
            >
              {event.title}
            </h3>

            <p className="line-clamp-2 mt-3 max-w-xl text-sm leading-6 text-white/55">
              {event.description}
            </p>

            {event.image && (
              <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/[0.10] bg-white/[0.04] px-3 py-1.5 font-mono text-[7px] font-bold uppercase tracking-[0.25em] text-white/50">
                <span className="h-1 w-1 rounded-full bg-cyan-300 shadow-[0_0_6px_rgba(103,232,249,0.9)]" />
                Cover image attached
              </div>
            )}
          </div>

          {/* META */}
          <div className="lg:col-span-4">
            <div className="grid grid-cols-2 gap-5">
              <MetaItem label="Start" value={formatDate(event.startDate)} />

              <MetaItem label="End" value={formatDate(event.endDate)} />

              <MetaItem
                label="Location"
                value={event.location || 'Location TBA'}
              />

              <MetaItem
                label="Registrations"
                value={String(event._count.registrations)}
                highlighted
              />
            </div>

            <div className="mt-6 border-t border-white/[0.10] pt-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[8px] font-bold uppercase tracking-[0.28em] text-white/40">
                  Event date
                </span>

                <span className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-white/60">
                  {formatShortDate(event.startDate)}
                </span>
              </div>
            </div>
          </div>

          {/* ACTIONS */}
          <div className="lg:col-span-3">
            <div className="flex h-full flex-col items-start justify-between gap-6 lg:items-end">
              <div className="hidden text-right lg:block font-mono">
                <p className="text-[7px] font-bold uppercase tracking-[0.3em] text-white/40">
                  Event ID
                </p>

                <p className="mt-1 text-[9px] font-bold text-white/60">
                  EVX-{String(event.id).padStart(5, '0')}
                </p>
              </div>

              <div className="flex flex-wrap gap-x-5 gap-y-3 lg:flex-col lg:items-end">
                {/* EDIT — always visible unless the event is locked */}
                {!isLocked ? (
                  <button
                    type="button"
                    onClick={onEdit}
                    className="group/edit inline-flex items-center gap-2 font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-violet-200/90 transition hover:text-violet-100"
                  >
                    Edit event
                    <span className="transition-transform duration-300 group-hover/edit:translate-x-1">
                      ↗
                    </span>
                  </button>
                ) : (
                  <span
                    className="inline-flex items-center gap-2 font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-white/25"
                    title="Completed and cancelled events can no longer be edited."
                  >
                    Edit locked
                    <span aria-hidden>🔒</span>
                  </span>
                )}

                {isDraft && (
                  <button
                    type="button"
                    onClick={onPublish}
                    disabled={isPublishing}
                    className="group/pub inline-flex items-center gap-2 font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-emerald-200/90 transition hover:text-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isPublishing ? (
                      <>
                        <span className="h-2.5 w-2.5 animate-spin rounded-full border border-emerald-300/30 border-t-emerald-300" />
                        Publishing
                      </>
                    ) : (
                      <>
                        Publish event
                        <span className="transition-transform duration-300 group-hover/pub:translate-x-1">
                          →
                        </span>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onRegistrations}
                  className="group/reg inline-flex items-center gap-2 font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-white/60 transition hover:text-cyan-200"
                >
                  Registrations
                  <span className="transition-transform duration-300 group-hover/reg:translate-x-1">
                    →
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onFeedback}
                  className="group/fb inline-flex items-center gap-2 font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-white/50 transition hover:text-violet-200"
                >
                  Feedback
                  <span className="transition-transform duration-300 group-hover/fb:translate-x-1">
                    →
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

/* ================================================================
   META ITEM
================================================================ */

function MetaItem({
  label,
  value,
  highlighted = false,
}: {
  label: string;
  value: string;
  highlighted?: boolean;
}) {
  return (
    <div className="min-w-0">
      <p className="font-mono text-[7px] font-bold uppercase tracking-[0.3em] text-white/40">
        {label}
      </p>

      <p
        className={`mt-2 truncate ${
          highlighted
            ? 'text-xl font-black text-cyan-200'
            : 'font-mono text-[10px] font-bold text-white/70'
        }`}
        style={highlighted ? display : undefined}
      >
        {value}
      </p>
    </div>
  );
}

/* ================================================================
   STATUS BADGE
================================================================ */

function StatusBadge({
  eventStatus,
}: {
  eventStatus: Event['status'];
}) {
  const status = getStatusConfig(eventStatus);

  return (
    <span
      className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[7px] font-bold uppercase tracking-[0.24em]"
      style={{
        color: status.text,
        borderColor: status.border,
        backgroundColor: status.background,
      }}
    >
      <span
        className="h-1 w-1 rounded-full"
        style={{
          backgroundColor: status.dot,
          boxShadow: `0 0 8px ${status.glow}`,
        }}
      />

      {status.label}
    </span>
  );
}

/* ================================================================
   STATUS CONFIG
================================================================ */

function getStatusConfig(status: Event['status']) {
  const configs = {
    PUBLISHED: {
      label: 'Published',
      dot: '#22D3EE',
      text: '#67E8F9',
      border: 'rgba(34,211,238,0.30)',
      background: 'rgba(34,211,238,0.10)',
      glow: '#22D3EE',
    },

    DRAFT: {
      label: 'Draft',
      dot: '#A78BFA',
      text: '#C4B5FD',
      border: 'rgba(139,92,246,0.30)',
      background: 'rgba(139,92,246,0.10)',
      glow: '#8B5CF6',
    },

    ONGOING: {
      label: 'Ongoing',
      dot: '#34D399',
      text: '#6EE7B7',
      border: 'rgba(52,211,153,0.30)',
      background: 'rgba(52,211,153,0.10)',
      glow: '#34D399',
    },

    COMPLETED: {
      label: 'Completed',
      dot: '#A1A1AA',
      text: '#D4D4D8',
      border: 'rgba(161,161,170,0.30)',
      background: 'rgba(161,161,170,0.10)',
      glow: '#A1A1AA',
    },

    CANCELLED: {
      label: 'Cancelled',
      dot: '#FB7185',
      text: '#FDA4AF',
      border: 'rgba(251,113,133,0.30)',
      background: 'rgba(251,113,133,0.10)',
      glow: '#FB7185',
    },
  };

  return configs[status];
}

/* ================================================================
   SKELETON
================================================================ */

function SkeletonEvent() {
  const shimmerStyle = {
    backgroundImage:
      'linear-gradient(90deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.09) 50%, rgba(255,255,255,0.04) 100%)',
    backgroundSize: '200% 100%',
    animation: 'shimmer 2.2s ease-in-out infinite',
  } as const;

  return (
    <div className="relative rounded-[1.75rem]">
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-[2px] rounded-[1.9rem] opacity-25 blur-xl"
        style={{
          background:
            'conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.9) 334deg, #ffffff 357deg, transparent 360deg)',
          animation: 'borderGlow 11s linear infinite',
        }}
      />

      <div className="relative overflow-hidden rounded-[1.75rem] border border-white/15 bg-[#131A33]/85 p-6 backdrop-blur-2xl sm:p-7">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-30 rounded-[1.75rem] p-px"
          style={{
            background:
              'conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.95) 334deg, #ffffff 357deg, transparent 360deg)',
            WebkitMask:
              'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
            mask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
            animation: 'borderGlow 11s linear infinite',
          }}
        />

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="h-3 w-28 rounded" style={shimmerStyle} />
            <div className="h-7 w-3/4 rounded" style={shimmerStyle} />
            <div className="h-3 w-full rounded" style={shimmerStyle} />
            <div className="h-3 w-2/3 rounded" style={shimmerStyle} />
          </div>

          <div className="grid grid-cols-2 gap-6 lg:col-span-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="space-y-3">
                <div className="h-2 w-16 rounded" style={shimmerStyle} />
                <div className="h-3 w-full rounded" style={shimmerStyle} />
              </div>
            ))}
          </div>

          <div className="space-y-4 lg:col-span-3 lg:flex lg:flex-col lg:items-end">
            <div className="h-3 w-20 rounded" style={shimmerStyle} />
            <div className="h-3 w-28 rounded" style={shimmerStyle} />
            <div className="h-3 w-24 rounded" style={shimmerStyle} />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================================================================
   EMPTY STATE
================================================================ */

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-white/[0.10] bg-white/[0.035] px-6 py-20 text-center backdrop-blur-xl sm:px-10">
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent"
      />

      <div
        aria-hidden
        className="absolute left-1/2 top-0 h-72 w-72 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.08),transparent_68%)] blur-3xl"
      />

      <div className="relative mx-auto max-w-xl">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-300/25 bg-cyan-300/[0.08]">
          <span
            className="text-2xl font-black text-cyan-200"
            style={display}
          >
            +
          </span>
        </div>

        <p className="mt-8 font-mono text-[8px] font-bold uppercase tracking-[0.42em] text-white/40">
          Workspace ready
        </p>

        <h3 className="mt-5">
          <span
            className="block text-3xl font-black leading-[1.05] tracking-[-0.045em] text-white sm:text-4xl"
            style={display}
          >
            Nothing is
          </span>

          <span
            className="mt-2 block text-3xl font-bold italic leading-[1.05] tracking-[-0.035em] text-white/35 sm:text-4xl"
            style={display}
          >
            on the schedule.
          </span>
        </h3>

        <p className="mx-auto mt-7 max-w-md text-sm leading-7 text-white/50">
          Create your first event, publish it, and start bringing your
          audience together.
        </p>

        <button
          type="button"
          onClick={onCreate}
          className="group relative mt-9 inline-flex items-center gap-3 overflow-hidden rounded-full border border-cyan-300/30 bg-gradient-to-r from-cyan-300/15 via-violet-400/15 to-pink-400/15 px-6 py-3.5 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-white transition duration-300 hover:-translate-y-0.5 hover:border-cyan-300/50 hover:from-cyan-300/25 hover:via-violet-400/25 hover:to-pink-400/25"
        >
          Create first event

          <span className="text-cyan-200 transition-transform duration-300 group-hover:translate-x-1">
            →
          </span>
        </button>
      </div>
    </div>
  );
}