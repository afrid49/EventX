'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';

import api from '@/lib/api';
import { getUser } from '@/lib/auth';

interface Event {
  id: number;
  title: string;
  description: string;
  location: string | null;
  image: string | null;
  startDate: string;
  endDate: string;
  status: string;
  organizerId: number;
}

interface Registration {
  id: number;
  status: 'REGISTERED' | 'ATTENDED' | 'CANCELLED';
  registeredAt: string;
  userId: number;
  eventId: number;
}

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
};

const globalCss = `
  @keyframes drift {
    0%   { transform: translate3d(0,0,0) scale(1); }
    50%  { transform: translate3d(4%,-3%,0) scale(1.08); }
    100% { transform: translate3d(0,0,0) scale(1); }
  }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(18px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @keyframes pingSoft {
    0% { transform: scale(1); opacity: .75; }
    100% { transform: scale(2.6); opacity: 0; }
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
    animation: fadeUp .9s cubic-bezier(.2,.7,.2,1) both;
  }

  .fade-up-1 {
    animation: fadeUp .9s cubic-bezier(.2,.7,.2,1) .1s both;
  }

  .fade-up-2 {
    animation: fadeUp .9s cubic-bezier(.2,.7,.2,1) .2s both;
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: .001ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: .001ms !important;
    }
  }
`;

export default function EventDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const eventId = Number(params.id);

  const [event, setEvent] = useState<Event | null>(null);
  const [registration, setRegistration] =
    useState<Registration | null>(null);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  useEffect(() => {
    async function loadEvent() {
      try {
        setLoading(true);
        setError('');

        const response = await api.get<Event>(`/events/${eventId}`);

        setEvent(response.data);
      } catch (error) {
        console.error(error);

        if (axios.isAxiosError(error)) {
          const message = error.response?.data?.message;

          setError(
            Array.isArray(message)
              ? message.join(', ')
              : message || 'Failed to load event.',
          );
        } else {
          setError('Failed to load event.');
        }
      } finally {
        setLoading(false);
      }
    }

    if (eventId) {
      loadEvent();
    }
  }, [eventId]);

  useEffect(() => {
    async function checkRegistration() {
      const user = getUser();

      if (!user || user.role !== 'PARTICIPANT') {
        setRegistration(null);
        return;
      }

      try {
        const response = await api.get<Registration[]>(
          '/registrations/my',
        );

        const currentRegistration =
          response.data.find((item) => item.eventId === eventId) ??
          null;

        setRegistration(currentRegistration);
      } catch (error) {
        console.error('Could not check registration:', error);

        setRegistration(null);
      }
    }

    if (eventId) {
      checkRegistration();
    }
  }, [eventId]);

  async function handleRegister() {
    const user = getUser();

    if (!user) {
      router.push('/login');
      return;
    }

    if (user.role !== 'PARTICIPANT') {
      setError('Only participants can register for events.');
      return;
    }

    try {
      setActionLoading(true);
      setError('');
      setActionMessage('');

      const response = await api.post<Registration>(
        `/registrations/events/${eventId}`,
      );

      setRegistration(response.data);

      setActionMessage(
        'You have successfully registered for this event!',
      );
    } catch (error) {
      console.error(error);

      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message;

        setError(
          Array.isArray(message)
            ? message.join(', ')
            : message || 'Registration failed. Please try again.',
        );
      } else {
        setError('Registration failed. Please try again.');
      }
    } finally {
      setActionLoading(false);
    }
  }

  async function handleCancel() {
    if (!registration) return;

    if (registration.status !== 'REGISTERED') {
      return;
    }

    try {
      setActionLoading(true);
      setError('');
      setActionMessage('');

      await api.delete(`/registrations/events/${eventId}`);

      setRegistration({
        ...registration,
        status: 'CANCELLED',
      });

      setActionMessage('Your registration has been cancelled.');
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
      setActionLoading(false);
    }
  }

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

  if (loading) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#03040B] text-white">
        <style dangerouslySetInnerHTML={{ __html: globalCss }} />

        <div className="relative flex flex-col items-center gap-6">
          <div className="relative h-14 w-14">
            <span className="absolute inset-0 rounded-full border border-white/[0.06]" />

            <span className="absolute inset-0 animate-spin rounded-full border-t border-cyan-300" />

            <span className="absolute inset-3 rounded-full border border-violet-400/30" />
          </div>

          <p className="font-mono text-[10px] uppercase tracking-[0.42em] text-white/35">
            Loading event
          </p>
        </div>
      </main>
    );
  }

  if (error && !event) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#03040B] px-5 text-white">
        <style dangerouslySetInnerHTML={{ __html: globalCss }} />

        <div className="relative w-full max-w-md text-center fade-up">
          <p className="font-mono text-[10px] uppercase tracking-[0.42em] text-white/40">
            — 404 —
          </p>

          <h1
            className="mt-6 font-black text-white"
            style={{
              ...display,
              fontSize: 'clamp(2rem, 5vw, 3rem)',
              letterSpacing: '-0.05em',
              lineHeight: 1.02,
            }}
          >
            Event not
            <br />
            <span className="font-bold italic text-white/35">
              found.
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-sm text-sm leading-relaxed text-white/50">
            {error}
          </p>

          <Link
            href="/dashboard"
            className="group mt-10 inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] px-5 py-3 font-mono text-[10px] uppercase tracking-[0.32em] text-white/60 transition hover:border-cyan-300/30 hover:bg-cyan-300/[0.06] hover:text-white"
          >
            <span
              aria-hidden
              className="inline-block transition-transform duration-500 group-hover:-translate-x-1"
            >
              ←
            </span>
            Back to dashboard
          </Link>
        </div>
      </main>
    );
  }

  if (!event) {
    return null;
  }

  const user = getUser();
  const isParticipant = user?.role === 'PARTICIPANT';

  const isRegistered = registration?.status === 'REGISTERED';
  const isAttended = registration?.status === 'ATTENDED';
  const isCancelled = registration?.status === 'CANCELLED';

  const startDate = new Date(event.startDate);

  const day = startDate.getDate().toString().padStart(2, '0');

  const month = startDate
    .toLocaleDateString('en-US', { month: 'short' })
    .toUpperCase();

  const year = startDate.getFullYear();

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#03040B] text-white antialiased">
      <style dangerouslySetInnerHTML={{ __html: globalCss }} />

      {/* Ambient background */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div
          className="absolute -left-[20rem] -top-[18rem] h-[55rem] w-[55rem] rounded-full bg-cyan-400/[0.07] blur-[120px]"
          style={{ animation: 'drift 28s ease-in-out infinite' }}
        />

        <div
          className="absolute -right-[20rem] top-[12rem] h-[50rem] w-[50rem] rounded-full bg-violet-500/[0.08] blur-[130px]"
          style={{ animation: 'drift 32s ease-in-out infinite reverse' }}
        />

        <div
          className="absolute bottom-[-24rem] left-[35%] h-[45rem] w-[45rem] rounded-full bg-fuchsia-500/[0.045] blur-[130px]"
          style={{ animation: 'drift 36s ease-in-out infinite' }}
        />

        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,.7) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,.7) 1px, transparent 1px)',
            backgroundSize: '80px 80px',
            maskImage:
              'radial-gradient(ellipse 90% 75% at 50% 0%, #000 15%, transparent 85%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 90% 75% at 50% 0%, #000 15%, transparent 85%)',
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

      {/* Nav — logo matches login / dashboard */}
      <header className="relative z-50 mx-auto max-w-[110rem] px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8">
        <nav className="flex items-center justify-between rounded-2xl border border-white/[0.075] bg-white/[0.025] px-4 py-3 backdrop-blur-2xl sm:px-6">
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

            <span className="ml-1 hidden rounded-full border border-cyan-300/15 bg-cyan-300/[0.05] px-2.5 py-1 font-mono text-[8px] uppercase tracking-[0.3em] text-cyan-200/60 sm:block">
              Event
            </span>
          </Link>

          <Link
            href="/dashboard"
            className="group inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.035] px-4 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.28em] text-white/55 transition hover:border-cyan-300/30 hover:bg-cyan-300/[0.06] hover:text-white"
          >
            <span
              aria-hidden
              className="inline-block transition-transform duration-500 group-hover:-translate-x-0.5"
            >
              ←
            </span>
            Dashboard
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto max-w-[110rem] px-5 pb-16 pt-12 sm:px-8 sm:pt-16 lg:pb-20">
        <div className="fade-up">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-3 rounded-full border border-cyan-300/15 bg-cyan-300/[0.05] px-4 py-2 backdrop-blur-md">
              <span className="relative flex h-1.5 w-1.5">
                <span
                  className="absolute inline-flex h-full w-full rounded-full bg-cyan-300"
                  style={{
                    animation:
                      'pingSoft 2.4s cubic-bezier(0,0,0.2,1) infinite',
                  }}
                />

                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-300" />
              </span>

              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.36em] text-cyan-100/70">
                {event.status}
              </span>
            </div>

            <span className="font-mono text-[10px] uppercase tracking-[0.32em] text-white/40">
              № EVX-{year}-{String(event.id).padStart(3, '0')}
            </span>
          </div>

          <h1
            className="mt-8 max-w-5xl font-black text-white"
            style={{
              ...display,
              fontSize: 'clamp(2rem, 5vw, 4rem)',
              letterSpacing: '-0.05em',
              lineHeight: 1.02,
            }}
          >
            {event.title}
          </h1>

          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 font-mono text-[11px] font-bold uppercase tracking-[0.28em] text-white/55">
            <span className="flex items-center gap-2">
              <span className="h-1 w-1 rounded-full bg-cyan-300" />
              {formatDate(event.startDate)}
            </span>

            <span className="hidden h-3 w-px bg-white/10 sm:block" />

            <span className="flex items-center gap-2">
              <span className="h-1 w-1 rounded-full bg-cyan-300" />
              {formatTime(event.startDate)} – {formatTime(event.endDate)}
            </span>

            <span className="hidden h-3 w-px bg-white/10 sm:block" />

            <span className="flex items-center gap-2">
              <span className="h-1 w-1 rounded-full bg-cyan-300" />
              {event.location || 'Location TBA'}
            </span>
          </div>
        </div>

        {/* Hero image */}
        <div className="mt-12 fade-up-1">
          <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#131A33]/85 shadow-[0_20px_60px_-20px_rgba(0,0,0,.7)] backdrop-blur-2xl">
            <div className="relative aspect-[21/9] overflow-hidden">
              {event.image ? (
                <>
                  <img
                    src={event.image}
                    alt={event.title}
                    className="h-full w-full object-cover brightness-110 saturate-[1.05]"
                  />

                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0d1224]/70 via-transparent to-transparent" />
                </>
              ) : (
                <div className="relative flex h-full items-center justify-center bg-gradient-to-br from-cyan-400/[0.16] via-violet-500/[0.16] to-fuchsia-500/[0.16]">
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
                    className="relative text-6xl font-black italic tracking-[-0.05em] text-white/25 sm:text-8xl"
                    style={display}
                  >
                    Event<span className="text-cyan-300/70">X</span>
                  </span>
                </div>
              )}

              <div className="absolute bottom-5 left-5 flex items-baseline gap-3 rounded-2xl border border-white/25 bg-black/35 px-4 py-3 shadow-[0_8px_24px_rgba(0,0,0,.35)] backdrop-blur-xl">
                <span
                  className="text-3xl font-black leading-none text-white drop-shadow-[0_2px_6px_rgba(0,0,0,.6)]"
                  style={display}
                >
                  {day}
                </span>

                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/85 drop-shadow-[0_1px_3px_rgba(0,0,0,.6)]">
                  {month} · {year}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="relative z-10 border-t border-white/[0.06]">
        <div className="mx-auto max-w-[110rem] px-5 py-16 sm:px-8 sm:py-20 lg:py-24">
          {/* Flash messages */}
          {error && (
            <div
              role="alert"
              className="mb-8 flex items-start gap-3 rounded-xl border border-rose-300/25 bg-rose-300/[0.06] px-5 py-4 text-sm text-rose-200"
            >
              <span
                aria-hidden
                className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-rose-300/15 text-[10px] font-bold text-rose-200"
              >
                !
              </span>

              <span>{error}</span>
            </div>
          )}

          {actionMessage && (
            <div
              role="status"
              className="mb-8 flex items-start gap-3 rounded-xl border border-emerald-300/25 bg-emerald-300/[0.06] px-5 py-4 text-sm text-emerald-200"
            >
              <span
                aria-hidden
                className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-300/15 text-[10px] font-bold text-emerald-200"
              >
                ✓
              </span>

              <span>{actionMessage}</span>
            </div>
          )}

          <div className="grid gap-14 lg:grid-cols-12 lg:gap-16">
            {/* Left */}
            <div className="lg:col-span-7 fade-up-1">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.4em] text-cyan-300/60">
                [ 01 ] — About this event
              </p>

              <h2
                className="mt-5 font-black text-white"
                style={{
                  ...display,
                  fontSize: 'clamp(1.75rem, 3.6vw, 2.75rem)',
                  letterSpacing: '-0.045em',
                  lineHeight: 1.05,
                }}
              >
                What to{' '}
                <span className="font-bold italic text-white/45">
                  expect.
                </span>
              </h2>

              <p className="mt-8 whitespace-pre-line text-base leading-relaxed text-white/60 sm:text-lg">
                {event.description}
              </p>

              <dl className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-white/[0.10] bg-white/[0.06] sm:grid-cols-3">
                <div className="bg-[#0d1224] p-6">
                  <dt className="font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white/40">
                    Date
                  </dt>

                  <dd
                    className="mt-3 text-base font-black leading-snug text-white"
                    style={display}
                  >
                    {formatDate(event.startDate)}
                  </dd>
                </div>

                <div className="bg-[#0d1224] p-6">
                  <dt className="font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white/40">
                    Time
                  </dt>

                  <dd
                    className="mt-3 text-base font-black leading-snug text-white"
                    style={display}
                  >
                    {formatTime(event.startDate)}
                    <br />
                    <span className="text-sm font-normal text-white/50">
                      until {formatTime(event.endDate)}
                    </span>
                  </dd>
                </div>

                <div className="bg-[#0d1224] p-6">
                  <dt className="font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white/40">
                    Location
                  </dt>

                  <dd
                    className="mt-3 text-base font-black leading-snug text-white"
                    style={display}
                  >
                    {event.location || 'To be announced'}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Right */}
            <aside className="lg:col-span-5 fade-up-2">
              <div className="lg:sticky lg:top-28">
                <div className="relative">
                  {/* Rotating glow halo */}
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -inset-[3px] rounded-[2.05rem] opacity-60 blur-2xl"
                    style={{
                      background:
                        'conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.9) 334deg, #ffffff 357deg, transparent 360deg)',
                      animation: 'borderGlow 11s linear infinite',
                    }}
                  />

                  <div className="relative overflow-hidden rounded-[2rem] border border-white/20 bg-[#131A33]/90 p-8 shadow-[0_20px_60px_-20px_rgba(0,0,0,.7)] backdrop-blur-2xl sm:p-10">
                    {/* Rotating border light */}
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-0 rounded-[2rem] p-px"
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

                    <div
                      aria-hidden
                      className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent"
                    />

                    <p className="relative font-mono text-[10px] font-bold uppercase tracking-[0.4em] text-cyan-300/60">
                      [ 02 ] — Registration
                    </p>

                    {/* ATTENDED STATE */}
                    {isParticipant && isAttended ? (
                      <>
                        <h3
                          className="relative mt-4 font-black text-white"
                          style={{
                            ...display,
                            fontSize: 'clamp(1.5rem, 3vw, 2rem)',
                            letterSpacing: '-0.04em',
                            lineHeight: 1.05,
                          }}
                        >
                          You&apos;ve
                          <br />
                          <span className="font-bold italic text-emerald-300">
                            been here.
                          </span>
                        </h3>

                        <div className="relative mt-8 overflow-hidden rounded-2xl border border-emerald-300/25 bg-emerald-300/[0.08]">
                          <div className="flex items-start gap-4 p-5">
                            <span
                              aria-hidden
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-300/15 text-emerald-200"
                            >
                              ✓
                            </span>

                            <div>
                              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.3em] text-emerald-200">
                                Attendance confirmed
                              </p>

                              <p className="mt-2 text-sm leading-relaxed text-emerald-100/80">
                                You checked in to this event
                                successfully. Your registration
                                can no longer be cancelled.
                              </p>
                            </div>
                          </div>

                          <div className="border-t border-emerald-300/20 px-5 py-3">
                            <p className="font-mono text-[9px] font-bold uppercase tracking-[0.25em] text-emerald-200/70">
                              Status · Attended
                            </p>
                          </div>
                        </div>

                        <div className="relative mt-8 space-y-3">
                          <Link
                            href="/dashboard/my-events"
                            className="group flex w-full items-center justify-between rounded-xl border border-cyan-300/30 bg-gradient-to-r from-cyan-300/15 via-violet-400/15 to-pink-400/15 px-5 py-3.5 font-mono text-[11px] font-bold uppercase tracking-[0.28em] text-white transition hover:border-cyan-300/50 hover:from-cyan-300/25 hover:via-violet-400/25 hover:to-pink-400/25"
                          >
                            <span>View my ticket</span>

                            <span
                              aria-hidden
                              className="transition-transform duration-500 group-hover:translate-x-1"
                            >
                              →
                            </span>
                          </Link>

                          <Link
                            href="/dashboard/my-events"
                            className="flex w-full items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] px-5 py-3.5 font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/70 transition hover:border-emerald-300/30 hover:bg-emerald-300/[0.06] hover:text-emerald-200"
                          >
                            View attendance
                          </Link>
                        </div>
                      </>
                    ) : isParticipant && isRegistered ? (
                      /* REGISTERED STATE */
                      <>
                        <h3
                          className="relative mt-4 font-black text-white"
                          style={{
                            ...display,
                            fontSize: 'clamp(1.5rem, 3vw, 2rem)',
                            letterSpacing: '-0.04em',
                            lineHeight: 1.05,
                          }}
                        >
                          You&apos;re
                          <br />
                          <span className="font-bold italic text-cyan-300">
                            on the list.
                          </span>
                        </h3>

                        <div className="relative mt-8 flex items-start gap-3 rounded-xl border border-emerald-300/25 bg-emerald-300/[0.08] px-4 py-4">
                          <span
                            aria-hidden
                            className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-300/15 text-[11px] font-bold text-emerald-200"
                          >
                            ✓
                          </span>

                          <div>
                            <p className="text-sm font-medium text-emerald-100">
                              Confirmed
                            </p>

                            <p className="mt-1 text-xs leading-relaxed text-emerald-100/70">
                              Your check-in code is ready in My
                              Registrations.
                            </p>
                          </div>
                        </div>

                        <div className="relative mt-8 space-y-3">
                          <Link
                            href="/dashboard/my-events"
                            className="group flex w-full items-center justify-between rounded-xl border border-cyan-300/30 bg-gradient-to-r from-cyan-300/15 via-violet-400/15 to-pink-400/15 px-5 py-3.5 font-mono text-[11px] font-bold uppercase tracking-[0.28em] text-white transition hover:border-cyan-300/50 hover:from-cyan-300/25 hover:via-violet-400/25 hover:to-pink-400/25"
                          >
                            <span>View my ticket</span>

                            <span
                              aria-hidden
                              className="transition-transform duration-500 group-hover:translate-x-1"
                            >
                              →
                            </span>
                          </Link>

                          <button
                            type="button"
                            onClick={handleCancel}
                            disabled={actionLoading}
                            className="group flex w-full items-center justify-between rounded-xl border border-rose-300/25 bg-rose-300/[0.06] px-5 py-3.5 font-mono text-[11px] font-bold uppercase tracking-[0.28em] text-rose-200 transition hover:border-rose-300/40 hover:bg-rose-300/[0.10] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {actionLoading ? (
                              <>
                                <span>Cancelling</span>

                                <span
                                  aria-hidden
                                  className="h-3 w-3 animate-spin rounded-full border border-rose-300/30 border-t-rose-300"
                                />
                              </>
                            ) : (
                              <>
                                <span>Cancel registration</span>

                                <span
                                  aria-hidden
                                  className="text-base leading-none"
                                >
                                  ×
                                </span>
                              </>
                            )}
                          </button>
                        </div>
                      </>
                    ) : (
                      /* NOT REGISTERED STATE */
                      <>
                        <h3
                          className="relative mt-4 font-black text-white"
                          style={{
                            ...display,
                            fontSize: 'clamp(1.5rem, 3vw, 2rem)',
                            letterSpacing: '-0.04em',
                            lineHeight: 1.05,
                          }}
                        >
                          Reserve
                          <br />
                          <span className="font-bold italic text-white/45">
                            your seat.
                          </span>
                        </h3>

                        {isCancelled ? (
                          <div className="relative mt-8 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-4">
                            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/50">
                              Registration cancelled
                            </p>

                            <p className="mt-2 text-sm leading-relaxed text-white/60">
                              Your previous registration was
                              cancelled. You can register again if
                              registration is still available.
                            </p>
                          </div>
                        ) : null}

                        {isParticipant ? (
                          <>
                            <p className="relative mt-6 text-sm leading-relaxed text-white/60">
                              {event.status === 'PUBLISHED'
                                ? 'Reserve your place at this event. No card required — just a tap.'
                                : 'Registration is not currently available for this event.'}
                            </p>

                            <button
                              type="button"
                              onClick={handleRegister}
                              disabled={
                                actionLoading ||
                                event.status !== 'PUBLISHED'
                              }
                              className="group relative mt-8 flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl border border-cyan-300/30 bg-gradient-to-r from-cyan-300/15 via-violet-400/15 to-pink-400/15 px-5 py-4 font-mono text-[11px] font-bold uppercase tracking-[0.32em] text-white transition duration-300 hover:border-cyan-300/50 hover:from-cyan-300/25 hover:via-violet-400/25 hover:to-pink-400/25 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {actionLoading ? (
                                <>
                                  <span
                                    aria-hidden
                                    className="h-3 w-3 animate-spin rounded-full border-2 border-white/25 border-t-cyan-300"
                                  />

                                  Registering
                                </>
                              ) : event.status === 'PUBLISHED' ? (
                                <>
                                  Register for event

                                  <span
                                    aria-hidden
                                    className="transition-transform duration-500 group-hover:translate-x-1"
                                  >
                                    →
                                  </span>
                                </>
                              ) : (
                                'Registration unavailable'
                              )}
                            </button>

                            <p className="relative mt-4 text-center font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/40">
                              Free · No card required
                            </p>
                          </>
                        ) : user ? (
                          <div className="relative mt-8 rounded-xl border border-violet-300/25 bg-violet-300/[0.06] px-4 py-4">
                            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-violet-200">
                              Restricted
                            </p>

                            <p className="mt-2 text-sm leading-relaxed text-white/60">
                              Only participant accounts can register
                              for events. Sign in with a participant
                              account or continue with your organizer
                              tools.
                            </p>

                            <Link
                              href="/organizer"
                              className="group mt-5 inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-cyan-200 transition hover:text-white"
                            >
                              Go to organizer
                              <span
                                aria-hidden
                                className="transition-transform duration-500 group-hover:translate-x-1"
                              >
                                →
                              </span>
                            </Link>
                          </div>
                        ) : (
                          <>
                            <p className="relative mt-6 text-sm leading-relaxed text-white/60">
                              Sign in as a participant to register
                              for this event. Takes a minute — no
                              card required.
                            </p>

                            <Link
                              href="/login"
                              className="group relative mt-8 flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl border border-cyan-300/30 bg-gradient-to-r from-cyan-300/15 via-violet-400/15 to-pink-400/15 px-5 py-4 font-mono text-[11px] font-bold uppercase tracking-[0.32em] text-white transition hover:border-cyan-300/50 hover:from-cyan-300/25 hover:via-violet-400/25 hover:to-pink-400/25"
                            >
                              Sign in to register

                              <span
                                aria-hidden
                                className="transition-transform duration-500 group-hover:translate-x-1"
                              >
                                →
                              </span>
                            </Link>

                            <p className="relative mt-4 text-center font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/40">
                              New here?{' '}
                              <Link
                                href="/register"
                                className="text-cyan-200 underline-offset-4 hover:underline"
                              >
                                Create an account
                              </Link>
                            </p>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>

                <p className="mt-6 text-center font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white/35">
                  EVX-{year}-{String(event.id).padStart(3, '0')}
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/[0.06]">
        <div className="mx-auto max-w-[110rem] px-5 py-10 sm:px-8">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white/25">
              © 2026 EventX
            </p>

            <div className="flex items-center gap-4">
              <span className="h-px w-8 bg-gradient-to-r from-transparent to-cyan-300/30" />

              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white/25">
                Made for people who show up
              </p>

              <span className="h-px w-8 bg-gradient-to-r from-cyan-300/30 to-transparent" />
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}