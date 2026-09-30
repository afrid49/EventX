'use client';

import {
  useEffect,
  useState,
  MouseEvent as ReactMouseEvent,
} from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

import api from '@/lib/api';
import { getUser, logout, User } from '@/lib/auth';

interface Event {
  id: number;
  title: string;
  description: string;
  location: string | null;
  image: string | null;
  startDate: string;
  endDate: string;
  status: string;
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatTime(date: string) {
  return new Date(date).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function EventCard({
  event,
  index,
}: {
  event: Event;
  index: number;
}) {
  const handleMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    card.style.setProperty('--mouse-x', `${x}px`);
    card.style.setProperty('--mouse-y', `${y}px`);
  };

  return (
    <article
      onMouseMove={handleMove}
      className="event-card group relative overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.035] transition-all duration-500 hover:-translate-y-1 hover:border-white/20"
    >
      {/* Spotlight */}
      <div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background:
            'radial-gradient(500px circle at var(--mouse-x) var(--mouse-y), rgba(255,255,255,0.08), transparent 40%)',
        }}
      />

      {/* Image / visual */}
      <div className="relative h-[240px] overflow-hidden">
        {event.image ? (
          <img
            src={event.image}
            alt={event.title}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-white/[0.08] via-white/[0.025] to-transparent">
            <div className="absolute inset-0 opacity-40">
              <div className="absolute left-[20%] top-[20%] h-32 w-32 rounded-full border border-white/10" />
              <div className="absolute left-[28%] top-[28%] h-20 w-20 rounded-full border border-white/10" />
              <div className="absolute right-[10%] top-[10%] h-48 w-48 rounded-full border border-white/5" />
            </div>

            <div className="absolute inset-0 bg-[linear-gradient(115deg,transparent_0%,rgba(255,255,255,0.05)_45%,transparent_60%)] bg-[length:200%_100%] animate-shimmer" />

            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-7xl font-semibold tracking-[-0.08em] text-white/[0.08]">
                EX
              </span>
            </div>
          </div>
        )}

        {/* Image overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />

        {/* Event number */}
        <div className="absolute left-5 top-5">
          <span className="rounded-full border border-white/15 bg-black/30 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.22em] text-white/70 backdrop-blur-md">
            Event {String(index + 1).padStart(2, '0')}
          </span>
        </div>

        {/* Registration status */}
        <div className="absolute right-5 top-5">
          <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-emerald-300 backdrop-blur-md">
            Registration open
          </span>
        </div>

        {/* Date */}
        <div className="absolute bottom-5 left-5">
          <div className="text-[11px] uppercase tracking-[0.2em] text-white/45">
            {formatDate(event.startDate)}
          </div>

          <div className="mt-1 text-sm font-medium text-white/85">
            {formatTime(event.startDate)}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="relative p-6">
        <div className="mb-4 flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-white/50" />

          <span className="text-[10px] uppercase tracking-[0.22em] text-white/35">
            Published Event
          </span>
        </div>

        <h3 className="line-clamp-2 text-xl font-medium tracking-[-0.025em] text-white">
          {event.title}
        </h3>

        <p className="mt-3 line-clamp-2 text-sm leading-6 text-white/45">
          {event.description}
        </p>

        <div className="mt-5 flex items-center gap-2 text-xs text-white/40">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
            <circle cx="12" cy="10" r="2.5" />
          </svg>

          <span className="truncate">
            {event.location || 'Location TBA'}
          </span>
        </div>

        <Link
          href={`/events/${event.id}`}
          className="mt-6 flex items-center justify-between border-t border-white/10 pt-5 text-sm text-white/65 transition-colors duration-300 group-hover:text-white"
        >
          <span>View event</span>

          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 transition-all duration-300 group-hover:border-white/25 group-hover:bg-white/10">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M5 12h14" />
              <path d="m13 6 6 6-6 6" />
            </svg>
          </span>
        </Link>
      </div>
    </article>
  );
}

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const currentUser = getUser();

    if (!currentUser) {
      router.replace('/login');
      return;
    }

    setUser(currentUser);

    const loadEvents = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await api.get<Event[]>('/events');

        const publishedEvents = response.data.filter(
          (event) => event.status === 'PUBLISHED',
        );

        setEvents(publishedEvents);
      } catch (err) {
        console.error('Failed to load events:', err);
        setError(
          'Unable to load published events right now. Please try again.',
        );
      } finally {
        setLoading(false);
      }
    };

    loadEvents();
  }, [router]);

  const handleLogout = () => {
    logout();
    router.replace('/login');
  };

  if (!user) {
    return (
      <main className="min-h-screen bg-[#050505] text-white">
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border border-white/20 border-t-white" />
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#050505] text-white">
      {/* ========================================================= */}
      {/* BACKGROUND */}
      {/* ========================================================= */}

      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {/* Aurora */}
        <div className="absolute left-[-15%] top-[-15%] h-[600px] w-[600px] rounded-full bg-white/[0.025] blur-[120px] animate-drift" />

        <div className="absolute right-[-15%] top-[20%] h-[500px] w-[500px] rounded-full bg-white/[0.02] blur-[120px] animate-drift-reverse" />

        <div className="absolute bottom-[-20%] left-[25%] h-[500px] w-[500px] rounded-full bg-white/[0.015] blur-[120px]" />

        {/* Grid */}
        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)',
            backgroundSize: '70px 70px',
          }}
        />

        {/* Noise */}
        <div className="absolute inset-0 opacity-[0.025] [background-image:url('data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%22.9%22 numOctaves=%224%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22 opacity=%22.5%22/%3E%3C/svg%3E')]" />
      </div>

      {/* ========================================================= */}
      {/* NAVIGATION */}
      {/* ========================================================= */}

      <header className="relative z-20 border-b border-white/[0.07]">
        <div className="mx-auto flex h-[76px] max-w-[1400px] items-center justify-between px-6 lg:px-10">
          {/* Logo */}
          <Link
            href="/dashboard"
            className="group flex items-center gap-3"
          >
            <div className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-white/[0.04]">
              <div className="absolute inset-0 bg-white/[0.04] transition-opacity group-hover:opacity-0" />

              <span className="relative text-sm font-semibold tracking-[-0.08em]">
                EX
              </span>
            </div>

            <div>
              <div className="text-sm font-semibold tracking-[0.12em]">
                EVENTX
              </div>

              <div className="text-[8px] uppercase tracking-[0.25em] text-white/30">
                Event management platform
              </div>
            </div>
          </Link>

          {/* Center badge */}
          <div className="hidden items-center gap-3 md:flex">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />

            <span className="text-[10px] uppercase tracking-[0.22em] text-white/35">
              Participant dashboard · Active
            </span>
          </div>

          {/* User */}
          <div className="flex items-center gap-4">
            <div className="hidden text-right sm:block">
              <div className="text-xs font-medium text-white/75">
                {user.name}
              </div>

              <div className="mt-0.5 text-[9px] uppercase tracking-[0.18em] text-white/30">
                Participant
              </div>
            </div>

            <div className="h-9 w-9 overflow-hidden rounded-full border border-white/10 bg-white/[0.05]">
              <div className="flex h-full w-full items-center justify-center text-xs font-medium text-white/65">
                {user.name.charAt(0).toUpperCase()}
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="rounded-full border border-white/10 px-4 py-2 text-[10px] uppercase tracking-[0.16em] text-white/45 transition-all hover:border-white/20 hover:bg-white/[0.05] hover:text-white"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      {/* ========================================================= */}
      {/* HERO */}
      {/* ========================================================= */}

      <section className="relative z-10">
        <div className="mx-auto max-w-[1400px] px-6 pb-20 pt-20 lg:px-10 lg:pb-28 lg:pt-28">
          <div className="grid items-end gap-14 lg:grid-cols-[1.4fr_0.6fr]">
            {/* Left */}
            <div className="animate-fadeUp">
              {/* Eyebrow */}
              <div className="mb-7 flex items-center gap-3">
                <span className="h-px w-8 bg-white/30" />

                <span className="text-[10px] uppercase tracking-[0.3em] text-white/35">
                  Participant space · {new Date().getFullYear()}
                </span>
              </div>

              {/* Heading */}
              <h1 className="max-w-4xl text-[clamp(3.4rem,7vw,6.5rem)] font-medium leading-[0.9] tracking-[-0.07em]">
                Discover events.
               
              </h1>

              {/* Description */}
              <p className="mt-8 max-w-2xl text-base leading-7 text-white/45 sm:text-lg">
                Welcome back,{' '}
                <span className="text-white/80">
                  {user.name}
                </span>
                . Browse published events, register for the ones
                you want to attend, and manage your registrations,
                QR check-ins, feedback, and certificates from one
                place.
              </p>

              {/* Actions */}
              <div className="mt-9 flex flex-wrap gap-3">
                <Link
                  href="#published-events"
                  className="group flex items-center gap-3 rounded-full bg-white px-6 py-3.5 text-xs font-medium text-black transition-all duration-300 hover:bg-white/90"
                >
                  <span>Browse events</span>

                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  >
                    <path d="M12 5v14" />
                    <path d="m19 12-7 7-7-7" />
                  </svg>
                </Link>

                <Link
                  href="/dashboard/my-events"
                  className="rounded-full border border-white/10 bg-white/[0.03] px-6 py-3.5 text-xs text-white/60 transition-all duration-300 hover:border-white/20 hover:bg-white/[0.06] hover:text-white"
                >
                  My registrations
                </Link>

                <Link
                  href="/dashboard/certificates"
                  className="rounded-full border border-white/10 bg-white/[0.03] px-6 py-3.5 text-xs text-white/60 transition-all duration-300 hover:border-white/20 hover:bg-white/[0.06] hover:text-white"
                >
                  Certificates
                </Link>
              </div>
            </div>

            {/* Right stats */}
            <div className="animate-fadeUp [animation-delay:150ms]">
              <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.025] p-7 backdrop-blur-xl">
                {/* top line */}
                <div className="mb-10 flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-[0.24em] text-white/30">
                    Event management platform
                  </span>

                  <div className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />

                    <span className="text-[9px] uppercase tracking-[0.18em] text-emerald-300/70">
                      Available
                    </span>
                  </div>
                </div>

                {/* Count */}
                <div className="flex items-end gap-3">
                  <span className="text-6xl font-medium tracking-[-0.07em]">
                    {loading ? '—' : events.length}
                  </span>

                  <span className="pb-2 text-xs text-white/30">
                    published
                  </span>
                </div>

                <div className="mt-2 text-sm text-white/50">
                  Published events
                </div>

                <p className="mt-5 max-w-sm text-xs leading-5 text-white/30">
                  Events currently published and available for
                  registration on EventX.
                </p>

                {/* Divider */}
                <div className="my-7 h-px bg-white/[0.07]" />

                {/* Platform flow */}
                <div className="grid grid-cols-2 gap-5">
                  <div>
                    <div className="text-[9px] uppercase tracking-[0.18em] text-white/25">
                      Registration
                    </div>

                    <div className="mt-1 text-xs text-white/55">
                      Join events
                    </div>
                  </div>

                  <div>
                    <div className="text-[9px] uppercase tracking-[0.18em] text-white/25">
                      Attendance
                    </div>

                    <div className="mt-1 text-xs text-white/55">
                      QR check-in
                    </div>
                  </div>

                  <div>
                    <div className="text-[9px] uppercase tracking-[0.18em] text-white/25">
                      Feedback
                    </div>

                    <div className="mt-1 text-xs text-white/55">
                      Optional
                    </div>
                  </div>

                  <div>
                    <div className="text-[9px] uppercase tracking-[0.18em] text-white/25">
                      Certificates
                    </div>

                    <div className="mt-1 text-xs text-white/55">
                      Access online
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* PUBLISHED EVENTS */}
      {/* ========================================================= */}

      <section
        id="published-events"
        className="relative z-10 border-t border-white/[0.07]"
      >
        <div className="mx-auto max-w-[1400px] px-6 py-20 lg:px-10 lg:py-28">
          {/* Section header */}
          <div className="mb-12 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <div className="mb-4 flex items-center gap-3">
                <span className="font-mono text-[10px] text-white/25">
                  [ 01 ]
                </span>

                <span className="text-[10px] uppercase tracking-[0.25em] text-white/30">
                  Published events
                </span>
              </div>

              <h2 className="text-3xl font-medium tracking-[-0.04em] sm:text-4xl">
                Find your next event.
              </h2>
            </div>

            <div className="text-xs text-white/30">
              {new Date().toLocaleDateString('en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </div>
          </div>

          {/* Loading */}
          {loading && (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="overflow-hidden rounded-[28px] border border-white/[0.07] bg-white/[0.025]"
                >
                  <div className="h-[240px] animate-pulse bg-white/[0.04]" />

                  <div className="p-6">
                    <div className="h-3 w-20 animate-pulse rounded bg-white/[0.06]" />

                    <div className="mt-5 h-6 w-3/4 animate-pulse rounded bg-white/[0.06]" />

                    <div className="mt-4 h-4 w-full animate-pulse rounded bg-white/[0.04]" />

                    <div className="mt-2 h-4 w-2/3 animate-pulse rounded bg-white/[0.04]" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <div className="rounded-[28px] border border-red-400/10 bg-red-400/[0.03] p-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-red-400/10 bg-red-400/[0.04]">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 8v4" />
                  <path d="M12 16h.01" />
                </svg>
              </div>

              <h3 className="mt-5 text-lg font-medium">
                Events unavailable
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm text-white/35">
                {error}
              </p>
            </div>
          )}

          {/* Empty */}
          {!loading && !error && events.length === 0 && (
            <div className="relative overflow-hidden rounded-[32px] border border-white/[0.07] bg-white/[0.02] px-6 py-20 text-center">
              <div className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.04]" />

              <div className="relative">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-white/[0.03]">
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                  >
                    <rect
                      x="3"
                      y="4"
                      width="18"
                      height="17"
                      rx="2"
                    />

                    <path d="M8 2v4" />
                    <path d="M16 2v4" />
                    <path d="M3 10h18" />
                  </svg>
                </div>

                <div className="mt-7 text-[10px] uppercase tracking-[0.28em] text-white/25">
                  EventX
                </div>

                <h3 className="mt-3 text-2xl font-medium tracking-[-0.03em]">
                  No published events
                </h3>

                <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-white/35">
                  There are no published events available for
                  registration right now. Check back later for new
                  EventX events.
                </p>
              </div>
            </div>
          )}

          {/* Events */}
          {!loading && !error && events.length > 0 && (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {events.map((event, index) => (
                <EventCard
                  key={event.id}
                  event={event}
                  index={index}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ========================================================= */}
      {/* EVENTX PARTICIPANT FLOW */}
      {/* ========================================================= */}

      <section className="relative z-10 border-t border-white/[0.07]">
        <div className="mx-auto max-w-[1400px] px-6 py-20 lg:px-10 lg:py-28">
          <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
            {/* Left */}
            <div>
              <div className="mb-5 text-[10px] uppercase tracking-[0.28em] text-white/25">
                EventX participant
              </div>

              <h2 className="max-w-xl text-3xl font-medium leading-tight tracking-[-0.04em] sm:text-4xl">
                Your registration,
                <br />
                attendance & certificates
                <br />
                <span className="text-white/30">
                  in one place.
                </span>
              </h2>

              <p className="mt-6 max-w-lg text-sm leading-7 text-white/35">
                Register for published events, check in with your
                QR pass, submit optional feedback after attending,
                and access certificates issued for your
                participation.
              </p>

              <Link
                href="/dashboard/my-events"
                className="mt-8 inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.03] px-5 py-3 text-xs text-white/60 transition-all hover:border-white/20 hover:bg-white/[0.06] hover:text-white"
              >
                <span>View my registrations</span>

                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path d="M5 12h14" />
                  <path d="m13 6 6 6-6 6" />
                </svg>
              </Link>
            </div>

            {/* Right process */}
            <div className="relative">
              <div className="absolute left-[19px] top-5 bottom-5 w-px bg-white/[0.07]" />

              <div className="space-y-7">
                {/* Step 1 */}
                <div className="relative flex gap-6">
                  <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#050505] text-[10px] text-white/50">
                    01
                  </div>

                  <div className="pt-1">
                    <h3 className="text-sm font-medium text-white/80">
                      Register for an event
                    </h3>

                    <p className="mt-1.5 text-xs leading-5 text-white/30">
                      Choose a published event and reserve your
                      place through EventX.
                    </p>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="relative flex gap-6">
                  <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#050505] text-[10px] text-white/50">
                    02
                  </div>

                  <div className="pt-1">
                    <h3 className="text-sm font-medium text-white/80">
                      Check in with your QR pass
                    </h3>

                    <p className="mt-1.5 text-xs leading-5 text-white/30">
                      Present your unique QR code at the event for
                      fast attendance verification.
                    </p>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="relative flex gap-6">
                  <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#050505] text-[10px] text-white/50">
                    03
                  </div>

                  <div className="pt-1">
                    <h3 className="text-sm font-medium text-white/80">
                      Share optional feedback
                    </h3>

                    <p className="mt-1.5 text-xs leading-5 text-white/30">
                      After attending, you can optionally rate the
                      event and leave a comment.
                    </p>
                  </div>
                </div>

                {/* Step 4 */}
                <div className="relative flex gap-6">
                  <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#050505] text-[10px] text-white/50">
                    04
                  </div>

                  <div className="pt-1">
                    <h3 className="text-sm font-medium text-white/80">
                      Access your certificate
                    </h3>

                    <p className="mt-1.5 text-xs leading-5 text-white/30">
                      View and access certificates issued for
                      events you attended.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* FOOTER */}
      {/* ========================================================= */}

      <footer className="relative z-10 border-t border-white/[0.07]">
        <div className="mx-auto flex max-w-[1400px] flex-col justify-between gap-4 px-6 py-8 sm:flex-row sm:items-center lg:px-10">
          <div className="text-[10px] uppercase tracking-[0.2em] text-white/20">
            © {new Date().getFullYear()} EventX
          </div>

          <div className="text-[10px] uppercase tracking-[0.2em] text-white/20">
            Register · Check in · Attend · Feedback · Certificate
          </div>
        </div>
      </footer>

      {/* ========================================================= */}
      {/* GLOBAL ANIMATIONS */}
      {/* ========================================================= */}

      <style jsx global>{`
        @keyframes drift {
          0%,
          100% {
            transform: translate3d(0, 0, 0) scale(1);
          }

          50% {
            transform: translate3d(40px, 30px, 0) scale(1.08);
          }
        }

        @keyframes driftReverse {
          0%,
          100% {
            transform: translate3d(0, 0, 0) scale(1);
          }

          50% {
            transform: translate3d(-35px, 25px, 0) scale(1.06);
          }
        }

        @keyframes fadeUp {
          from {
            opacity: 0;
            transform: translateY(18px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes shimmer {
          0% {
            background-position: 200% 0;
          }

          100% {
            background-position: -200% 0;
          }
        }

        .animate-drift {
          animation: drift 14s ease-in-out infinite;
        }

        .animate-drift-reverse {
          animation: driftReverse 17s ease-in-out infinite;
        }

        .animate-fadeUp {
          animation: fadeUp 0.8s ease-out both;
        }

        .animate-shimmer {
          animation: shimmer 5s linear infinite;
        }

        .event-card {
          --mouse-x: 50%;
          --mouse-y: 50%;
        }

        .line-clamp-2 {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        html {
          scroll-behavior: smooth;
        }

        ::selection {
          background: rgba(255, 255, 255, 0.15);
          color: white;
        }
      `}</style>
    </main>
  );
}