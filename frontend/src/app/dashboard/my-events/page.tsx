'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import axios from 'axios';

import api from '@/lib/api';
import { getUser, logout } from '@/lib/auth';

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

interface Registration {
  id: number;
  status: 'REGISTERED' | 'ATTENDED' | 'CANCELLED';
  registeredAt: string;
  userId: number;
  eventId: number;
  checkInToken: string;
  event: Event;
}

/* ────────────────────────────────────────────────────────────────
   FONTS — matches login / dashboard
──────────────────────────────────────────────────────────────── */

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
};

/* ────────────────────────────────────────────────────────────────
   GLOBAL ANIMATIONS
──────────────────────────────────────────────────────────────── */

const globalCss = `
  @keyframes drift {
    0% { transform: translate3d(0, 0, 0) scale(1); }
    50% { transform: translate3d(5%, -4%, 0) scale(1.08); }
    100% { transform: translate3d(0, 0, 0) scale(1); }
  }

  @keyframes driftReverse {
    0% { transform: translate3d(0, 0, 0) scale(1); }
    50% { transform: translate3d(-4%, 5%, 0) scale(1.05); }
    100% { transform: translate3d(0, 0, 0) scale(1); }
  }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(18px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @keyframes pulseGlow {
    0%, 100% { opacity: 0.35; transform: scale(1); }
    50% { opacity: 0.8; transform: scale(1.15); }
  }

  @keyframes shimmer {
    0% { background-position: -700px 0; }
    100% { background-position: 700px 0; }
  }

  @keyframes orbit {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  /* ============================================================
     ROTATING BORDER GLOW — same mechanic as login / dashboard
  ============================================================ */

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
    animation: fadeUp 0.8s cubic-bezier(.2,.7,.2,1) both;
  }

  .fade-up-1 {
    animation: fadeUp 0.8s cubic-bezier(.2,.7,.2,1) .08s both;
  }

  .fade-up-2 {
    animation: fadeUp 0.8s cubic-bezier(.2,.7,.2,1) .16s both;
  }

  .fade-up-3 {
    animation: fadeUp 0.8s cubic-bezier(.2,.7,.2,1) .24s both;
  }

  .event-card {
    position: relative;
    isolation: isolate;
    transition:
      transform 500ms cubic-bezier(.2,.7,.2,1),
      box-shadow 500ms ease;
  }

  .event-card:hover {
    transform: translateY(-6px);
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

/* ────────────────────────────────────────────────────────────────
   PAGE
──────────────────────────────────────────────────────────────── */

export default function MyEventsPage() {
  const router = useRouter();

  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelLoading, setCancelLoading] = useState<number | null>(null);

  const [cancelTarget, setCancelTarget] =
    useState<Registration | null>(null);

  /* ──────────────────────────────────────────────────────────────
     AUTH + INITIAL LOAD
  ────────────────────────────────────────────────────────────── */

  useEffect(() => {
    const user = getUser();

    if (!user) {
      router.push('/login');
      return;
    }

    if (user.role !== 'PARTICIPANT') {
      router.push('/dashboard');
      return;
    }

    loadRegistrations();
  }, [router]);

  /* ──────────────────────────────────────────────────────────────
     LOAD REGISTRATIONS
  ────────────────────────────────────────────────────────────── */

  async function loadRegistrations() {
    try {
      setLoading(true);
      setError('');

      const response =
        await api.get<Registration[]>('/registrations/my');

      setRegistrations(response.data);
    } catch (error) {
      console.error(error);

      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message;

        setError(
          Array.isArray(message)
            ? message.join(', ')
            : message || 'Failed to load your registrations.',
        );
      } else {
        setError('Failed to load your registrations.');
      }
    } finally {
      setLoading(false);
    }
  }

  /* ──────────────────────────────────────────────────────────────
     OPEN CANCEL CONFIRMATION
  ────────────────────────────────────────────────────────────── */

  function openCancelConfirmation(registration: Registration) {
    if (registration.status !== 'REGISTERED') {
      return;
    }

    setError('');
    setCancelTarget(registration);
  }

  /* ──────────────────────────────────────────────────────────────
     CONFIRM CANCELLATION
  ────────────────────────────────────────────────────────────── */

  async function confirmCancel() {
    if (!cancelTarget) {
      return;
    }

    if (cancelTarget.status !== 'REGISTERED') {
      setCancelTarget(null);
      return;
    }

    const eventId = cancelTarget.eventId;

    try {
      setCancelLoading(eventId);
      setError('');

      await api.delete(`/registrations/events/${eventId}`);

      setCancelTarget(null);

      await loadRegistrations();
    } catch (error) {
      console.error(error);

      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message;

        setError(
          Array.isArray(message)
            ? message.join(', ')
            : message || 'Could not cancel registration.',
        );
      } else {
        setError('Could not cancel registration.');
      }
    } finally {
      setCancelLoading(null);
    }
  }

  /* ──────────────────────────────────────────────────────────────
     LOGOUT
  ────────────────────────────────────────────────────────────── */

  function handleLogout() {
    logout();
    router.replace('/login');
  }

  /* ──────────────────────────────────────────────────────────────
     DATE / TIME
  ────────────────────────────────────────────────────────────── */

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }

  function formatTime(date: string) {
    return new Date(date).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  /* ──────────────────────────────────────────────────────────────
     STATS
  ────────────────────────────────────────────────────────────── */

  const activeCount = registrations.filter(
    (registration) => registration.status !== 'CANCELLED',
  ).length;

  const attendedCount = registrations.filter(
    (registration) => registration.status === 'ATTENDED',
  ).length;

  const registeredCount = registrations.filter(
    (registration) => registration.status === 'REGISTERED',
  ).length;

  /* ──────────────────────────────────────────────────────────────
     LOADING
  ────────────────────────────────────────────────────────────── */

  if (loading) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#03040B] text-white">
        <style dangerouslySetInnerHTML={{ __html: globalCss }} />

        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 h-[32rem] w-[32rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(103,232,249,0.12),transparent_65%)] blur-3xl"
        />

        <div className="relative flex flex-col items-center gap-6">
          <div className="relative h-16 w-16">
            <span className="absolute inset-0 rounded-full border border-white/[0.08]" />

            <span className="absolute inset-0 animate-spin rounded-full border border-transparent border-t-cyan-300 border-r-violet-500" />

            <span className="absolute inset-3 rounded-full border border-white/[0.04]" />

            <span className="absolute inset-6 rounded-full bg-cyan-300 shadow-[0_0_25px_rgba(103,232,249,0.8)]" />
          </div>

          <div className="text-center">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.42em] text-white/35">
              Loading your tickets
            </p>

            <p className="mt-3 text-sm text-white/25">
              Preparing your EventX space
            </p>
          </div>
        </div>
      </main>
    );
  }

  /* ──────────────────────────────────────────────────────────────
     PAGE
  ────────────────────────────────────────────────────────────── */

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#03040B] text-white antialiased">
      <style dangerouslySetInnerHTML={{ __html: globalCss }} />

      {/* ═══════════════════════════════════════════════════════════
          BACKGROUND
      ═══════════════════════════════════════════════════════════ */}

      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div
          className="absolute left-[-18rem] top-[-15rem] h-[42rem] w-[42rem] rounded-full bg-cyan-400/[0.08] blur-[110px]"
          style={{ animation: 'drift 28s ease-in-out infinite' }}
        />

        <div
          className="absolute right-[-18rem] top-[10rem] h-[44rem] w-[44rem] rounded-full bg-violet-500/[0.08] blur-[120px]"
          style={{ animation: 'driftReverse 32s ease-in-out infinite' }}
        />

        <div
          className="absolute bottom-[20rem] left-[30%] h-[28rem] w-[28rem] rounded-full bg-pink-500/[0.045] blur-[120px]"
          style={{ animation: 'pulseGlow 8s ease-in-out infinite' }}
        />

        <div
          className="absolute inset-0 opacity-50"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.025) 1px, transparent 1px)',
            backgroundSize: '72px 72px',
            maskImage:
              'radial-gradient(ellipse 90% 75% at 50% 20%, black 10%, transparent 80%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 90% 75% at 50% 20%, black 10%, transparent 80%)',
          }}
        />

        <div
          className="absolute inset-0 opacity-[0.025] mix-blend-overlay"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='.6'/%3E%3C/svg%3E\")",
          }}
        />
      </div>

      {/* ═══════════════════════════════════════════════════════════
          NAVIGATION — logo matches login / dashboard
      ═══════════════════════════════════════════════════════════ */}

      <header className="relative z-50 mx-auto max-w-[120rem] px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8">
        <nav className="flex items-center justify-between rounded-2xl border border-white/[0.075] bg-white/[0.025] px-4 py-3 shadow-[0_20px_80px_rgba(0,0,0,0.2)] backdrop-blur-2xl sm:px-6">
          <Link
            href="/dashboard"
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

            <span className="text-xl font-black tracking-[-.04em]">
              Event<span className="text-cyan-300">X</span>
            </span>

            <span className="ml-1 hidden rounded-full border border-cyan-300/15 bg-cyan-300/[0.04] px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.25em] text-cyan-200/60 sm:block">
              Participant
            </span>
          </Link>

          <div className="flex items-center gap-3 sm:gap-6">
            <Link
              href="/dashboard"
              className="hidden font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/40 transition hover:text-white sm:block"
            >
              Discover
            </Link>

            <span className="hidden h-4 w-px bg-white/[0.08] sm:block" />

            <Link
              href="/dashboard/certificates"
              className="hidden font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/40 transition hover:text-white sm:block"
            >
              Certificates
            </Link>

            <span className="hidden h-4 w-px bg-white/[0.08] sm:block" />

            <button
              type="button"
              onClick={handleLogout}
              className="group inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/45 transition hover:text-white"
            >
              Sign out

              <span className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1">
                ↗
              </span>
            </button>
          </div>
        </nav>
      </header>

      {/* ═══════════════════════════════════════════════════════════
          HERO
      ═══════════════════════════════════════════════════════════ */}

      <section className="relative z-10 mx-auto max-w-[120rem] px-5 pb-16 pt-16 sm:px-8 sm:pt-20 lg:pb-20 lg:pt-24">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-end lg:gap-16">
          {/* Main copy */}
          <div className="lg:col-span-8 fade-up">
            <div className="inline-flex items-center gap-3 rounded-full border border-cyan-300/15 bg-cyan-300/[0.035] px-4 py-2 backdrop-blur-xl">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-300 opacity-50" />

                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_12px_rgba(103,232,249,0.9)]" />
              </span>

              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.38em] text-cyan-100/60">
                Personal event feed
              </span>
            </div>

            {/* Headings toned down to match dashboard scale */}
            <h1 className="mt-8">
              <span
                className="block font-black leading-[.98] tracking-[-0.05em] text-white"
                style={{
                  ...display,
                  fontSize: 'clamp(2.5rem, 5.5vw, 4.5rem)',
                }}
              >
                Your tickets.
              </span>

              <span
                className="mt-2 block bg-gradient-to-r from-cyan-200 via-violet-300 to-pink-300 bg-clip-text font-bold italic leading-[1.05] tracking-[-0.04em] text-transparent"
                style={{
                  ...display,
                  fontSize: 'clamp(1.5rem, 3vw, 2.5rem)',
                }}
              >
                Always within reach.
              </span>
            </h1>

            <p className="mt-7 max-w-2xl text-base leading-8 text-white/50">
              Your complete event history, live registration status, QR
              check-in access, and post-event feedback — all in one place.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/dashboard"
                className="group inline-flex items-center gap-3 rounded-full border border-cyan-200/20 bg-cyan-200/[0.07] px-5 py-3 font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-cyan-100 transition duration-500 hover:border-cyan-200/40 hover:bg-cyan-200/[0.12]"
              >
                <span>Discover events</span>

                <span className="transition-transform duration-500 group-hover:translate-x-1">
                  →
                </span>
              </Link>

              <Link
                href="/dashboard/certificates"
                className="group inline-flex items-center gap-3 rounded-full border border-white/[0.10] bg-white/[0.04] px-5 py-3 font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/55 transition duration-500 hover:border-white/[0.18] hover:bg-white/[0.07] hover:text-white"
              >
                Certificates

                <span className="transition-transform duration-500 group-hover:translate-x-1">
                  →
                </span>
              </Link>
            </div>
          </div>

          {/* Stats */}
          <div className="lg:col-span-4 fade-up-2">
            <div className="relative overflow-hidden rounded-[2rem] border border-white/[0.10] bg-white/[0.04] p-6 shadow-[0_30px_100px_rgba(0,0,0,0.28)] backdrop-blur-2xl sm:p-7">
              <div
                aria-hidden
                className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent"
              />

              <div
                aria-hidden
                className="absolute -right-20 -top-20 h-48 w-48 rounded-full bg-violet-500/[0.08] blur-3xl"
              />

              <div className="relative">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[9px] font-bold uppercase tracking-[0.36em] text-white/35">
                    Ticket overview
                  </span>

                  <span className="rounded-full border border-cyan-300/15 bg-cyan-300/[0.04] px-2 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.2em] text-cyan-200/60">
                    Live
                  </span>
                </div>

                <div className="mt-6 flex items-end gap-3">
                  <span
                    className="text-[3.75rem] font-black leading-none tracking-[-0.05em] text-white"
                    style={display}
                  >
                    {String(activeCount).padStart(2, '0')}
                  </span>

                  <span className="mb-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.28em] text-white/35">
                    Active
                  </span>
                </div>

                <div className="mt-4 h-px w-16 bg-gradient-to-r from-cyan-300 to-violet-500" />

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                    <p className="font-mono text-[8px] font-bold uppercase tracking-[0.22em] text-white/35">
                      Registered
                    </p>

                    <p
                      className="mt-1.5 text-base font-black text-white"
                      style={display}
                    >
                      {String(registeredCount).padStart(2, '0')}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                    <p className="font-mono text-[8px] font-bold uppercase tracking-[0.22em] text-white/35">
                      Attended
                    </p>

                    <p
                      className="mt-1.5 text-base font-black text-white"
                      style={display}
                    >
                      {String(attendedCount).padStart(2, '0')}
                    </p>
                  </div>
                </div>

                <p className="mt-5 text-sm leading-6 text-white/45">
                  Your cancelled registrations remain in your history while
                  active and attended tickets stay ready for your next step.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          TICKETS
      ═══════════════════════════════════════════════════════════ */}

      <section className="relative z-10 border-t border-white/[0.06]">
        <div className="mx-auto max-w-[120rem] px-5 pb-24 pt-16 sm:px-8 sm:pb-28 sm:pt-20">
          {error && (
            <div
              role="alert"
              className="mb-10 flex items-start gap-3 rounded-2xl border border-rose-300/25 bg-rose-300/[0.06] px-5 py-4 text-sm text-rose-200"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-rose-300/25 bg-rose-300/[0.08] text-[10px] font-bold text-rose-200">
                !
              </span>

              <span>{error}</span>
            </div>
          )}

          {/* Section heading */}
          <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
            <div className="fade-up">
              <div className="flex items-center gap-3">
                <span className="h-px w-8 bg-cyan-300/60" />

                <p className="font-mono text-[9px] font-bold uppercase tracking-[0.4em] text-cyan-300/60">
                  01 / Your collection
                </p>
              </div>

              <h2
                className="mt-4 font-black text-white"
                style={{
                  ...display,
                  fontSize: 'clamp(1.75rem, 3.5vw, 2.75rem)',
                  letterSpacing: '-0.045em',
                  lineHeight: 1.05,
                }}
              >
                Every reservation.{' '}
                <span className="font-bold italic text-white/45">
                  One timeline.
                </span>
              </h2>
            </div>

            {registrations.length > 0 && (
              <div className="rounded-full border border-white/[0.10] bg-white/[0.04] px-4 py-2 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-white/40">
                {String(registrations.length).padStart(2, '0')}{' '}
                {registrations.length === 1 ? 'record' : 'records'}
              </div>
            )}
          </div>

          {/* Empty */}
          {registrations.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {registrations.map((registration, index) => {
                const event = registration.event;

                const isCancelled =
                  registration.status === 'CANCELLED';

                const isAttended =
                  registration.status === 'ATTENDED';

                const isRegistered =
                  registration.status === 'REGISTERED';

                return (
                  <article
                    key={registration.id}
                    className={`event-card group relative rounded-[1.75rem] ${
                      isCancelled ? 'opacity-70' : ''
                    }`}
                  >
                    {/* Rotating glow halo — blurred aura behind the card */}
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

                      {/* Top accent */}
                      <div
                        aria-hidden
                        className={`absolute inset-x-0 top-0 h-px ${
                          isAttended
                            ? 'bg-gradient-to-r from-transparent via-emerald-300/70 to-transparent'
                            : isCancelled
                              ? 'bg-gradient-to-r from-transparent via-white/30 to-transparent'
                              : 'bg-gradient-to-r from-transparent via-cyan-300/70 to-transparent'
                        }`}
                      />

                      {/* Image */}
                      <Link
                        href={`/events/${event.id}`}
                        className="relative z-10 block aspect-[16/10] overflow-hidden"
                      >
                        {event.image ? (
                          <>
                            <img
                              src={event.image}
                              alt={event.title}
                              className="h-full w-full object-cover brightness-110 saturate-[1.05] transition duration-1000 ease-out group-hover:scale-[1.06] group-hover:brightness-115"
                            />

                            <div className="absolute inset-0 bg-gradient-to-t from-[#0d1224]/70 via-transparent to-transparent" />

                            <div className="absolute inset-0 bg-cyan-400/[0.01] mix-blend-screen transition duration-500 group-hover:bg-cyan-400/[0.06]" />
                          </>
                        ) : (
                          <div className="relative flex h-full items-center justify-center overflow-hidden bg-gradient-to-br from-cyan-400/[0.16] via-violet-500/[0.16] to-fuchsia-500/[0.16]">
                            <div
                              aria-hidden
                              className="absolute inset-0 opacity-[0.12]"
                              style={{
                                backgroundImage:
                                  'linear-gradient(135deg, transparent 0 45%, rgba(34,211,238,.6) 50%, transparent 55%)',
                                backgroundSize: '35px 35px',
                              }}
                            />

                            <div
                              aria-hidden
                              className="absolute left-1/4 top-1/4 h-32 w-32 rounded-full bg-cyan-300/20 blur-3xl"
                            />

                            <span
                              className="relative text-5xl font-black italic tracking-[-0.05em] text-white/30"
                              style={display}
                            >
                              Event
                              <span className="text-cyan-300/70">
                                X
                              </span>
                            </span>
                          </div>
                        )}

                        {/* Number badge */}
                        <span className="absolute left-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/35 font-mono text-[9px] font-bold text-white/85 shadow-[0_8px_24px_rgba(0,0,0,.35)] backdrop-blur-xl">
                          {String(index + 1).padStart(2, '0')}
                        </span>

                        {/* Status pill */}
                        <span
                          className={`absolute right-4 top-4 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[8px] font-bold uppercase tracking-[0.2em] shadow-[0_8px_24px_rgba(0,0,0,.35)] backdrop-blur-xl ${
                            isAttended
                              ? 'border-emerald-300/30 bg-emerald-300/[0.12] text-emerald-100'
                              : isCancelled
                                ? 'border-white/20 bg-black/40 text-white/60'
                                : 'border-cyan-300/30 bg-cyan-300/[0.12] text-cyan-100'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isAttended
                                ? 'bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.9)]'
                                : isCancelled
                                  ? 'bg-white/40'
                                  : 'bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.9)]'
                            }`}
                          />

                          {isAttended
                            ? 'Attended'
                            : isCancelled
                              ? 'Cancelled'
                              : 'Registered'}
                        </span>

                        {/* Time badge */}
                        <span className="absolute bottom-4 left-4 rounded-full border border-white/25 bg-black/35 px-3 py-1.5 font-mono text-[8px] font-bold uppercase tracking-[0.2em] text-white/90 shadow-[0_8px_24px_rgba(0,0,0,.35)] backdrop-blur-xl">
                          {formatTime(event.startDate)}
                        </span>
                      </Link>

                      {/* Content */}
                      <div className="relative z-10 p-6">
                        <div className="flex items-start justify-between gap-5">
                          <div>
                            <p className="font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-white/40">
                              {formatDate(event.startDate)}
                            </p>

                            <h3
                              className="mt-3 text-xl font-black leading-tight tracking-[-0.04em] text-white transition duration-300 group-hover:text-cyan-100"
                              style={display}
                            >
                              {event.title}
                            </h3>
                          </div>

                          <span className="mt-1 text-white/40 transition duration-500 group-hover:text-cyan-300">
                            ↗
                          </span>
                        </div>

                        <p className="line-clamp-2 mt-3 text-sm leading-6 text-white/60">
                          {event.description}
                        </p>

                        {/* Metadata */}
                        <div className="mt-5 space-y-2.5 border-t border-white/[0.10] pt-4 font-mono">
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-[8px] font-bold uppercase tracking-[0.24em] text-white/35">
                              Location
                            </span>

                            <span className="max-w-[65%] truncate text-right text-[9px] font-bold uppercase tracking-[0.14em] text-white/60">
                              {event.location || 'TBA'}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-4">
                            <span className="text-[8px] font-bold uppercase tracking-[0.24em] text-white/35">
                              Schedule
                            </span>

                            <span className="text-right text-[9px] font-bold uppercase tracking-[0.14em] text-white/60">
                              {formatTime(event.startDate)} —{' '}
                              {formatTime(event.endDate)}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-4">
                            <span className="text-[8px] font-bold uppercase tracking-[0.24em] text-white/35">
                              Reserved
                            </span>

                            <span className="text-right text-[9px] font-bold uppercase tracking-[0.14em] text-white/60">
                              {formatDate(registration.registeredAt)}
                            </span>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="mt-6 flex flex-wrap items-center gap-2">
                          <Link
                            href={`/events/${event.id}`}
                            className="group/action inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.05] px-4 py-2.5 font-mono text-[8px] font-bold uppercase tracking-[0.25em] text-white/75 transition duration-500 hover:border-cyan-300/40 hover:bg-cyan-300/[0.08] hover:text-cyan-200"
                          >
                            View event

                            <span className="transition-transform duration-300 group-hover/action:translate-x-1">
                              →
                            </span>
                          </Link>

                          {!isCancelled && (
                            <button
                              type="button"
                              onClick={() =>
                                router.push(
                                  `/dashboard/my-events/qr/${registration.id}`,
                                )
                              }
                              className="group/action inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-300/[0.08] px-4 py-2.5 font-mono text-[8px] font-bold uppercase tracking-[0.25em] text-cyan-200 transition duration-500 hover:border-cyan-300/45 hover:bg-cyan-300/[0.14]"
                            >
                              QR check-in

                              <span className="transition-transform duration-300 group-hover/action:translate-x-1">
                                →
                              </span>
                            </button>
                          )}

                          {isAttended && (
                            <button
                              type="button"
                              onClick={() =>
                                router.push(
                                  `/dashboard/my-events/feedback/${registration.eventId}`,
                                )
                              }
                              className="group/action inline-flex items-center gap-2 rounded-full border border-emerald-300/25 bg-emerald-300/[0.08] px-4 py-2.5 font-mono text-[8px] font-bold uppercase tracking-[0.25em] text-emerald-200 transition duration-500 hover:border-emerald-300/45 hover:bg-emerald-300/[0.14]"
                            >
                              Feedback

                              <span className="transition-transform duration-300 group-hover/action:translate-x-1">
                                →
                              </span>
                            </button>
                          )}

                          {isRegistered && (
                            <button
                              type="button"
                              onClick={() =>
                                openCancelConfirmation(registration)
                              }
                              disabled={cancelLoading === event.id}
                              className="group/action inline-flex items-center gap-2 rounded-full border border-rose-300/20 bg-rose-300/[0.05] px-4 py-2.5 font-mono text-[8px] font-bold uppercase tracking-[0.25em] text-rose-200/80 transition duration-500 hover:border-rose-300/40 hover:bg-rose-300/[0.10] hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              {cancelLoading === event.id ? (
                                <>
                                  <span className="h-2.5 w-2.5 animate-spin rounded-full border border-rose-300/25 border-t-rose-300" />

                                  Cancelling
                                </>
                              ) : (
                                <>
                                  Cancel

                                  <span className="transition-transform duration-300 group-hover/action:translate-x-1">
                                    →
                                  </span>
                                </>
                              )}
                            </button>
                          )}
                        </div>

                        {/* Attended info */}
                        {isAttended && (
                          <div className="mt-4 rounded-xl border border-emerald-300/20 bg-emerald-300/[0.06] px-4 py-3">
                            <p className="font-mono text-[8px] font-bold uppercase tracking-[0.24em] text-emerald-200/80">
                              Attendance confirmed
                            </p>

                            <p className="mt-1 text-xs leading-5 text-white/55">
                              You attended this event. Cancellation is no
                              longer available.
                            </p>
                          </div>
                        )}

                        {/* Cancelled info */}
                        {isCancelled && (
                          <div className="mt-4 rounded-xl border border-white/[0.10] bg-white/[0.03] px-4 py-3">
                            <p className="font-mono text-[8px] font-bold uppercase tracking-[0.24em] text-white/40">
                              Registration cancelled
                            </p>

                            <p className="mt-1 text-xs leading-5 text-white/45">
                              This registration is kept in your event history.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          FOOTER
      ═══════════════════════════════════════════════════════════ */}

      <footer className="relative z-10 border-t border-white/[0.06]">
        <div className="mx-auto max-w-[120rem] px-5 py-10 sm:px-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <Link
              href="/dashboard"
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
            </Link>

            <p className="font-mono text-[8px] font-bold uppercase tracking-[0.32em] text-white/25">
              © 2026 EventX · Made for people who show up
            </p>

            <div className="flex items-center gap-3">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(103,232,249,0.8)]" />

              <span className="font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-white/25">
                System online
              </span>
            </div>
          </div>
        </div>
      </footer>

      {/* ═══════════════════════════════════════════════════════════
          CANCEL CONFIRMATION MODAL
      ═══════════════════════════════════════════════════════════ */}

      {cancelTarget && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 px-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-dialog-title"
        >
          <button
            type="button"
            aria-label="Close cancellation dialog"
            className="absolute inset-0 cursor-default"
            onClick={() => {
              if (cancelLoading !== cancelTarget.eventId) {
                setCancelTarget(null);
              }
            }}
          />

          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/[0.14] bg-[#131A33]/95 shadow-[0_30px_100px_rgba(0,0,0,.7)] backdrop-blur-2xl">
            <div
              aria-hidden
              className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-rose-300/70 to-transparent"
            />

            <div
              aria-hidden
              className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-rose-400/[0.10] blur-[70px]"
            />

            <div className="relative p-7 sm:p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-300/25 bg-rose-300/[0.08]">
                <span className="text-xl font-black text-rose-200">
                  !
                </span>
              </div>

              <p className="mt-6 font-mono text-[9px] font-bold uppercase tracking-[0.4em] text-rose-200/70">
                Confirm cancellation
              </p>

              <h2
                id="cancel-dialog-title"
                className="mt-3 text-2xl font-black tracking-[-0.04em] text-white"
                style={display}
              >
                Cancel your registration?
              </h2>

              <p className="mt-4 text-sm leading-7 text-white/55">
                You are about to cancel your registration for{' '}
                <span className="font-medium text-white/90">
                  {cancelTarget.event.title}
                </span>
                .
              </p>

              <p className="mt-3 text-xs leading-6 text-white/40">
                You can register again later if registration is still
                available.
              </p>

              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setCancelTarget(null)}
                  disabled={cancelLoading === cancelTarget.eventId}
                  className="rounded-xl border border-white/[0.12] bg-white/[0.05] px-4 py-3.5 font-mono text-[9px] font-bold uppercase tracking-[0.25em] text-white/65 transition hover:border-white/25 hover:bg-white/[0.09] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Keep registration
                </button>

                <button
                  type="button"
                  onClick={confirmCancel}
                  disabled={cancelLoading === cancelTarget.eventId}
                  className="rounded-xl border border-rose-300/30 bg-rose-300/[0.10] px-4 py-3.5 font-mono text-[9px] font-bold uppercase tracking-[0.25em] text-rose-200 transition hover:border-rose-300/50 hover:bg-rose-300/[0.16] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {cancelLoading === cancelTarget.eventId
                    ? 'Cancelling...'
                    : 'Cancel registration'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

/* ═══════════════════════════════════════════════════════════════
   EMPTY STATE
════════════════════════════════════════════════════════════════ */

function EmptyState() {
  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-white/[0.10] bg-white/[0.035] px-7 py-20 text-center shadow-[0_30px_100px_rgba(0,0,0,0.18)] backdrop-blur-xl sm:px-10">
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent"
      />

      <div
        aria-hidden
        className="absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300/[0.05] blur-3xl"
      />

      <div
        aria-hidden
        className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-cyan-300/15 bg-cyan-300/[0.04]"
      >
        <div className="absolute inset-2 rounded-full border border-dashed border-white/[0.10]" />

        <span className="text-2xl text-cyan-300/80">✦</span>
      </div>

      <div className="relative mx-auto mt-8 max-w-lg">
        <p className="font-mono text-[9px] font-bold uppercase tracking-[0.42em] text-white/35">
          No reservations detected
        </p>

        <h3 className="mt-6">
          <span
            className="block text-3xl font-black leading-[1.05] tracking-[-0.045em] text-white sm:text-4xl"
            style={display}
          >
            No tickets yet.
          </span>

          <span
            className="mt-2 block text-3xl font-bold italic leading-[1.05] tracking-[-0.035em] text-white/35 sm:text-4xl"
            style={display}
          >
            Something is waiting.
          </span>
        </h3>

        <p className="mx-auto mt-6 max-w-md text-sm leading-7 text-white/50">
          You haven&apos;t reserved an event yet. Explore what&apos;s
          happening and find something worth showing up for.
        </p>

        <div className="mt-8 flex justify-center">
          <Link
            href="/dashboard"
            className="group inline-flex items-center gap-3 rounded-full border border-cyan-300/25 bg-cyan-300/[0.09] px-6 py-3 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-cyan-100 transition duration-500 hover:border-cyan-300/45 hover:bg-cyan-300/[0.14]"
          >
            Explore events

            <span className="transition-transform duration-500 group-hover:translate-x-1">
              →
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}