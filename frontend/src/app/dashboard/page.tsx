'use client';

import { useEffect, useState, MouseEvent as ReactMouseEvent } from 'react';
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

/* ────────────────────────────────────────────────────────────────
   TYPOGRAPHY — matches the login page
   ──────────────────────────────────────────────────────────────── */

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
};

/* ────────────────────────────────────────────────────────────────
   GLOBAL ANIMATIONS
   ──────────────────────────────────────────────────────────────── */

const globalCss = `
  @keyframes driftOne {
    0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
    50% { transform: translate3d(7%, -5%, 0) scale(1.08); }
  }

  @keyframes driftTwo {
    0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
    50% { transform: translate3d(-6%, 5%, 0) scale(1.12); }
  }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @keyframes shimmer {
    0% { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }

  @keyframes scanline {
    0% { transform: translateY(-140%); }
    100% { transform: translateY(420%); }
  }

  @keyframes pulseSoft {
    0%, 100% { opacity: .35; transform: scale(.9); }
    50% { opacity: .8; transform: scale(1.15); }
  }

  @keyframes pingSoft {
    0% { transform: scale(1); opacity: .8; }
    100% { transform: scale(2.8); opacity: 0; }
  }

  @keyframes orbit {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  /* ============================================================
     ROTATING BORDER GLOW — same mechanic as the login card
     A single point of light travels around the card border,
     completes the loop, and ends exactly where it started.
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

  .event-card {
    position: relative;
    isolation: isolate;
  }

  /* Mouse-follow spotlight — soft hover accent inside the card */
  .event-card::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 1.5rem;
    pointer-events: none;
    opacity: 0;
    transition: opacity .45s ease;
    background:
      radial-gradient(
        500px circle at var(--mx, 50%) var(--my, 50%),
        rgba(34, 211, 238, .14),
        transparent 45%
      );
    z-index: 2;
  }

  .event-card:hover::before {
    opacity: 1;
  }

  .glass {
    background: rgba(255,255,255,.025);
    border: 1px solid rgba(255,255,255,.075);
    backdrop-filter: blur(22px);
    -webkit-backdrop-filter: blur(22px);
  }

  .glass-hover {
    transition:
      border-color .45s ease,
      background .45s ease,
      transform .45s ease,
      box-shadow .45s ease;
  }

  .glass-hover:hover {
    background: rgba(255,255,255,.045);
    border-color: rgba(34,211,238,.18);
    transform: translateY(-4px);
    box-shadow:
      0 20px 70px rgba(0,0,0,.35),
      0 0 50px rgba(34,211,238,.05);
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

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const currentUser = getUser();

    if (!currentUser) {
      router.push('/login');
      return;
    }

    setUser(currentUser);

    async function loadEvents() {
      try {
        const response = await api.get<Event[]>('/events');

        setEvents(
          response.data.filter(
            (event) => event.status === 'PUBLISHED',
          ),
        );
      } catch (error) {
        console.error('Failed to load events:', error);
      } finally {
        setLoading(false);
      }
    }

    loadEvents();
  }, [router]);

  function handleLogout() {
  logout();
  router.replace('/login');
}

  /* ─────────────────────────────────────────────────────────────
     LOADING
     ───────────────────────────────────────────────────────────── */

  if (!user) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#03040B] text-white">
        <style dangerouslySetInnerHTML={{ __html: globalCss }} />

        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 h-[35rem] w-[35rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400/[0.08] blur-[120px]"
        />

        <div className="relative flex flex-col items-center gap-7">
          <div className="relative h-16 w-16">
            <span className="absolute inset-0 rounded-full border border-white/[0.08]" />

            <span
              className="absolute inset-0 rounded-full border-t border-cyan-300"
              style={{ animation: 'spin 1s linear infinite' }}
            />

            <span
              className="absolute inset-3 rounded-full border border-violet-400/30"
              style={{ animation: 'pulseSoft 2s ease-in-out infinite' }}
            />
          </div>

          <div className="text-center">
            <p className="font-mono text-[10px] uppercase tracking-[0.42em] text-white/35">
              EventX
            </p>

            <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.3em] text-white/20">
              Initializing dashboard
            </p>
          </div>
        </div>
      </main>
    );
  }

  /* ─────────────────────────────────────────────────────────────
     MAIN
     ───────────────────────────────────────────────────────────── */

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#03040B] text-white antialiased">
      <style dangerouslySetInnerHTML={{ __html: globalCss }} />

      {/* AMBIENT BACKGROUND */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div
          className="absolute -left-[20rem] -top-[18rem] h-[55rem] w-[55rem] rounded-full bg-cyan-400/[0.07] blur-[120px]"
          style={{ animation: 'driftOne 28s ease-in-out infinite' }}
        />

        <div
          className="absolute -right-[20rem] top-[12rem] h-[50rem] w-[50rem] rounded-full bg-violet-500/[0.08] blur-[130px]"
          style={{ animation: 'driftTwo 32s ease-in-out infinite' }}
        />

        <div
          className="absolute bottom-[-24rem] left-[35%] h-[45rem] w-[45rem] rounded-full bg-fuchsia-500/[0.045] blur-[130px]"
          style={{ animation: 'driftOne 36s ease-in-out infinite reverse' }}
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

      {/* NAVIGATION — logo matches login page */}
      <header className="relative z-50 mx-auto max-w-[110rem] px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8">
        <nav className="glass flex items-center justify-between rounded-2xl px-4 py-3 sm:px-6">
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

            <span className="text-xl font-black tracking-[-.04em]">
              Event<span className="text-cyan-300">X</span>
            </span>

            <span className="ml-1 hidden rounded-full border border-cyan-300/15 bg-cyan-300/[0.05] px-2.5 py-1 font-mono text-[8px] uppercase tracking-[0.3em] text-cyan-200/60 sm:block">
              Dashboard
            </span>
          </Link>

          <div className="flex items-center gap-3 sm:gap-5">
            <div className="hidden items-center gap-3 md:flex">
              <span className="relative flex h-2 w-2">
                <span
                  className="absolute inset-0 rounded-full bg-cyan-300"
                  style={{
                    animation:
                      'pingSoft 2.4s cubic-bezier(0,0,.2,1) infinite',
                  }}
                />

                <span className="relative h-2 w-2 rounded-full bg-cyan-300" />
              </span>

              <span className="font-mono text-[9px] uppercase tracking-[0.3em] text-white/40">
                {user.name}
              </span>
            </div>

            <span className="hidden h-5 w-px bg-white/[0.08] md:block" />

            <button
              onClick={handleLogout}
              className="group rounded-lg px-2 py-2 font-mono text-[9px] font-medium uppercase tracking-[0.3em] text-white/45 transition hover:bg-white/[0.04] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
            >
              Sign out
              <span className="ml-2 inline-block transition-transform duration-300 group-hover:translate-x-1">
                ↗
              </span>
            </button>
          </div>
        </nav>
      </header>

      {/* HERO */}
      <section className="relative z-10 mx-auto max-w-[110rem] px-5 pb-16 pt-16 sm:px-8 sm:pt-20 lg:pb-20 lg:pt-24">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-8">
            <div className="fade-up">
              <div className="inline-flex items-center gap-3 rounded-full border border-cyan-300/10 bg-cyan-300/[0.025] px-4 py-2 backdrop-blur-md">
                <span className="relative flex h-1.5 w-1.5">
                  <span
                    className="absolute inset-0 rounded-full bg-cyan-300"
                    style={{
                      animation:
                        'pingSoft 2.4s cubic-bezier(0,0,.2,1) infinite',
                    }}
                  />

                  <span className="relative h-1.5 w-1.5 rounded-full bg-cyan-300" />
                </span>

                <span className="font-mono text-[9px] font-bold uppercase tracking-[0.36em] text-cyan-100/50">
                  Personal event space · Live
                </span>
              </div>
            </div>

            <h1 className="mt-8 fade-up-1">
              <span
                className="block font-black leading-[1.02] tracking-[-0.05em] text-white"
                style={{
                  ...display,
                  fontSize: 'clamp(2.5rem, 5.5vw, 4.5rem)',
                }}
              >
                Discover.
              </span>

              <span
                className="mt-2 block font-bold italic leading-[1.05] tracking-[-0.04em] text-white/35"
                style={{
                  ...display,
                  fontSize: 'clamp(1.5rem, 3vw, 2.5rem)',
                }}
              >
                experience more.
              </span>
            </h1>

            <p className="mt-7 max-w-2xl text-base leading-8 text-white/50">
              Welcome back,{' '}
              <span className="text-white/85">{user.name}</span>.
              <br className="hidden sm:block" />
              {' '}Find your next experience, reserve your place, and keep
              every event in one space.
            </p>

            <div className="mt-8 flex flex-wrap gap-3 fade-up-2">
              <Link
                href="/dashboard/my-events"
                className="group inline-flex items-center gap-3 rounded-full border border-cyan-300/20 bg-cyan-300/[0.08] px-5 py-3 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-cyan-100 transition hover:border-cyan-300/40 hover:bg-cyan-300/[0.13]"
              >
                My registrations

                <span className="transition-transform duration-300 group-hover:translate-x-1">
                  →
                </span>
              </Link>

              <Link
                href="/dashboard/certificates"
                className="group inline-flex items-center gap-3 rounded-full border border-white/[0.10] bg-white/[0.04] px-5 py-3 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-white/60 transition hover:border-violet-300/30 hover:bg-violet-300/[0.06] hover:text-white"
              >
                Certificates

                <span className="transition-transform duration-300 group-hover:translate-x-1">
                  →
                </span>
              </Link>
            </div>
          </div>

          {/* Right stats */}
          <div className="fade-up-3 lg:col-span-4 lg:pt-6">
            <div className="glass glass-hover relative overflow-hidden rounded-3xl">
              <div
                aria-hidden
                className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/70 to-transparent"
              />

              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 h-24 bg-gradient-to-b from-transparent via-cyan-300/[0.04] to-transparent"
                style={{ animation: 'scanline 9s linear infinite' }}
              />

              <div className="relative p-6 sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[9px] font-bold uppercase tracking-[0.36em] text-white/30">
                    Event network
                  </span>

                  <span className="rounded-full border border-cyan-300/10 px-2.5 py-1 font-mono text-[8px] uppercase tracking-[0.25em] text-cyan-200/60">
                    Online
                  </span>
                </div>

                <div className="mt-6 flex items-end gap-3">
                  <span
                    className="text-[3.75rem] font-black leading-none tracking-[-0.05em] text-white"
                    style={display}
                  >
                    {loading
                      ? '—'
                      : String(events.length).padStart(2, '0')}
                  </span>

                  <span className="pb-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-white/30">
                    Live
                    <br />
                    events
                  </span>
                </div>

                <div className="mt-4 h-px w-16 bg-gradient-to-r from-cyan-300 to-violet-400" />

                <p className="mt-5 text-sm leading-7 text-white/50">
                  Published events currently available across the EventX
                  network.
                </p>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                    <p className="font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-white/35">
                      Month
                    </p>

                    <p
                      className="mt-1.5 text-base font-black text-white"
                      style={display}
                    >
                      {new Date().toLocaleDateString('en-US', {
                        month: 'long',
                      })}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                    <p className="font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-white/35">
                      Year
                    </p>

                    <p
                      className="mt-1.5 text-base font-black text-white"
                      style={display}
                    >
                      {new Date().getFullYear()}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* EVENT SECTION */}
      <section className="relative z-10 border-t border-white/[0.06]">
        <div className="mx-auto max-w-[110rem] px-5 py-16 sm:px-8 sm:py-20 lg:py-24">
          <div className="mb-12 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.4em] text-cyan-300/60">
                [ 01 ] — Explore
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
                What&apos;s happening{' '}
                <span className="font-bold italic text-white/45">
                  next.
                </span>
              </h2>
            </div>

            <div className="sm:text-right">
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-white/35">
                Current date
              </p>

              <p className="mt-2 font-mono text-sm text-white/70">
                {new Date().toLocaleDateString('en-US', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </p>
            </div>
          </div>

          {loading ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : events.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {events.map((event, i) => (
                <EventCard
                  key={event.id}
                  event={event}
                  index={i + 1}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* BOTTOM CTA */}
      <section className="relative z-10 mx-auto max-w-[110rem] px-5 pb-16 sm:px-8 sm:pb-24">
        <div className="relative overflow-hidden rounded-[2rem] border border-white/[0.10] bg-gradient-to-br from-white/[0.05] via-white/[0.02] to-transparent p-8 sm:p-12 lg:p-14">
          <div
            aria-hidden
            className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan-400/[0.07] blur-[90px]"
          />

          <div
            aria-hidden
            className="absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-violet-500/[0.06] blur-[90px]"
          />

          <div className="relative flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <div>
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.4em] text-cyan-300/50">
                Your next experience
              </p>

              <h3
                className="mt-4 max-w-2xl text-2xl font-black leading-[1.1] tracking-[-0.04em] text-white sm:text-3xl lg:text-4xl"
                style={display}
              >
                Don&apos;t just watch{' '}
                <span className="font-bold italic text-white/45">
                  from the sidelines.
                </span>
              </h3>
            </div>

            <Link
              href="/"
              className="group inline-flex shrink-0 items-center gap-4 rounded-full border border-white/10 bg-white/[0.04] px-6 py-4 font-mono text-[9px] font-bold uppercase tracking-[0.32em] text-white/65 transition hover:border-cyan-300/30 hover:bg-cyan-300/[0.06] hover:text-white"
            >
              Explore EventX

              <span className="transition-transform duration-300 group-hover:translate-x-1">
                →
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="relative z-10 border-t border-white/[0.06]">
        <div className="mx-auto flex max-w-[110rem] flex-col items-center justify-between gap-4 px-5 py-10 sm:flex-row sm:px-8">
          <p className="font-mono text-[8px] font-bold uppercase tracking-[0.35em] text-white/20">
            © 2026 EventX
          </p>

          <div className="flex items-center gap-4">
            <span className="h-px w-8 bg-gradient-to-r from-transparent to-cyan-300/30" />

            <p className="font-mono text-[8px] font-bold uppercase tracking-[0.35em] text-white/20">
              Built for people who show up
            </p>

            <span className="h-px w-8 bg-gradient-to-r from-cyan-300/30 to-transparent" />
          </div>
        </div>
      </footer>
    </main>
  );
}

/* ═══════════════════════════════════════════════════════════════
   EVENT CARD — with slow rotating border glow
   ═══════════════════════════════════════════════════════════════ */

function EventCard({
  event,
  index,
}: {
  event: Event;
  index: number;
}) {
  const date = new Date(event.startDate);

  const day = date.getDate().toString().padStart(2, '0');

  const month = date
    .toLocaleDateString('en-US', { month: 'short' })
    .toUpperCase();

  const year = date.getFullYear();

  function handleMove(e: ReactMouseEvent<HTMLElement>) {
    const el = e.currentTarget;

    const rect = el.getBoundingClientRect();

    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  }

  return (
    <article
      onMouseMove={handleMove}
      className="event-card group relative rounded-3xl"
    >
      {/* Rotating glow halo — soft blurred aura behind the card */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-[3px] rounded-[1.65rem] opacity-40 blur-xl transition-opacity duration-700 group-hover:opacity-90"
        style={{
          background:
            'conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.9) 334deg, #ffffff 357deg, transparent 360deg)',
          animation: 'borderGlow 11s linear infinite',
        }}
      />

      {/* Card surface */}
      <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#131A33]/85 shadow-[0_20px_60px_-20px_rgba(0,0,0,.7)] backdrop-blur-2xl">
        {/* Rotating border light — one glowing point circling the border */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-20 rounded-3xl p-px"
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

        {/* Top line */}
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent"
        />

        {/* Image */}
        <Link
          href={`/events/${event.id}`}
          className="relative z-10 block aspect-[4/3] overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-inset"
        >
          {event.image ? (
            <>
              <img
                src={event.image}
                alt={event.title}
                className="h-full w-full object-cover brightness-110 saturate-[1.05] transition duration-[1200ms] ease-out group-hover:scale-[1.06] group-hover:brightness-115"
              />

              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0d1224]/70 via-transparent to-transparent" />

              <div className="pointer-events-none absolute inset-0 bg-cyan-400/[0.01] mix-blend-screen transition duration-500 group-hover:bg-cyan-400/[0.06]" />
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
                Event<span className="text-cyan-300/70">X</span>
              </span>
            </div>
          )}

          {/* Date badge */}
          <div className="absolute left-5 top-5">
            <div className="rounded-xl border border-white/25 bg-black/35 px-3 py-2.5 shadow-[0_8px_24px_rgba(0,0,0,.35)] backdrop-blur-xl">
              <div className="flex items-baseline gap-2">
                <span
                  className="text-xl font-black leading-none text-white drop-shadow-[0_2px_6px_rgba(0,0,0,.6)]"
                  style={display}
                >
                  {day}
                </span>

                <span className="font-mono text-[8px] font-bold uppercase tracking-[0.25em] text-white/85 drop-shadow-[0_1px_3px_rgba(0,0,0,.6)]">
                  {month}
                </span>
              </div>

              <span className="mt-1 block font-mono text-[7px] font-bold uppercase tracking-[0.2em] text-white/65 drop-shadow-[0_1px_3px_rgba(0,0,0,.6)]">
                {year}
              </span>
            </div>
          </div>

          {/* Time */}
          <span className="absolute bottom-5 left-5 inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/35 px-3 py-1.5 font-mono text-[8px] font-bold uppercase tracking-[0.24em] text-white/95 shadow-[0_8px_24px_rgba(0,0,0,.35)] backdrop-blur-xl">
            <span className="h-1 w-1 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(34,211,238,.9)]" />

            {date.toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>

          {/* Arrow */}
          <span className="absolute bottom-5 right-5 flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white/85 shadow-[0_8px_24px_rgba(0,0,0,.35)] backdrop-blur-xl transition duration-500 group-hover:translate-x-1 group-hover:border-cyan-300/60 group-hover:bg-cyan-300/25 group-hover:text-white">
            →
          </span>
        </Link>

        {/* Content */}
        <div className="relative z-10 p-6">
          <div className="flex items-start justify-between gap-4">
            <span className="font-mono text-[8px] font-bold uppercase tracking-[0.35em] text-white/40">
              Event {String(index).padStart(2, '0')}
            </span>

            <span className="flex items-center gap-2 font-mono text-[8px] font-bold uppercase tracking-[0.25em] text-emerald-300/80">
              <span className="h-1 w-1 rounded-full bg-emerald-300" />
              Open
            </span>
          </div>

          <h3
            className="mt-4 text-xl font-black leading-[1.1] tracking-[-0.04em] text-white transition duration-300 group-hover:text-cyan-100"
            style={display}
          >
            {event.title}
          </h3>

          <p className="line-clamp-2 mt-3 text-sm leading-6 text-white/60">
            {event.description}
          </p>

          <div className="mt-5 flex items-center gap-2 font-mono text-[8px] font-bold uppercase tracking-[0.25em] text-white/50">
            <span className="h-1 w-1 rounded-full bg-violet-300/80" />

            <span className="truncate">
              {event.location || 'Location TBA'}
            </span>
          </div>

          <div className="mt-5 h-px bg-white/[0.10] transition duration-500 group-hover:bg-gradient-to-r group-hover:from-cyan-300/40 group-hover:via-violet-300/25 group-hover:to-transparent" />

          <Link
            href={`/events/${event.id}`}
            className="group/btn mt-4 flex items-center justify-between rounded-xl border border-transparent px-2 py-2 transition hover:border-white/[0.10] hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
          >
            <span className="font-mono text-[8px] font-bold uppercase tracking-[0.32em] text-white/55 transition group-hover/btn:text-cyan-200">
              Explore event
            </span>

            <span className="text-sm text-white/40 transition duration-300 group-hover/btn:translate-x-1 group-hover/btn:text-cyan-200">
              →
            </span>
          </Link>
        </div>
      </div>
    </article>
  );
}

/* ═══════════════════════════════════════════════════════════════
   SKELETON — matches the rotating border glow
   ═══════════════════════════════════════════════════════════════ */

function SkeletonCard() {
  const shimmerStyle = {
    backgroundImage:
      'linear-gradient(90deg, rgba(255,255,255,.04) 0%, rgba(255,255,255,.09) 50%, rgba(255,255,255,.04) 100%)',
    backgroundSize: '200% 100%',
    animation: 'shimmer 2.2s ease-in-out infinite',
  } as const;

  return (
    <div className="relative rounded-3xl">
      {/* Static soft glow halo */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-[2px] rounded-[1.6rem] opacity-25 blur-xl"
        style={{
          background:
            'conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.9) 334deg, #ffffff 357deg, transparent 360deg)',
          animation: 'borderGlow 11s linear infinite',
        }}
      />

      <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#131A33]/85 backdrop-blur-2xl">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-20 rounded-3xl p-px"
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

        <div className="aspect-[4/3]" style={shimmerStyle} />

        <div className="p-6">
          <div className="flex justify-between">
            <div className="h-2 w-16 rounded-full" style={shimmerStyle} />
            <div className="h-2 w-10 rounded-full" style={shimmerStyle} />
          </div>

          <div className="mt-6 h-6 w-4/5 rounded-lg" style={shimmerStyle} />
          <div className="mt-4 h-3 w-full rounded-full" style={shimmerStyle} />
          <div className="mt-2 h-3 w-2/3 rounded-full" style={shimmerStyle} />
          <div className="mt-7 h-px w-full" style={shimmerStyle} />
          <div className="mt-5 h-8 w-full rounded-xl" style={shimmerStyle} />
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   EMPTY STATE
   ═══════════════════════════════════════════════════════════════ */

function EmptyState() {
  return (
    <div className="glass relative overflow-hidden rounded-[2rem] px-6 py-20 text-center sm:px-10">
      <div
        aria-hidden
        className="absolute left-1/2 top-0 h-40 w-96 -translate-x-1/2 rounded-full bg-cyan-400/[0.08] blur-[80px]"
      />

      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/50 to-transparent"
      />

      <div className="relative mx-auto max-w-xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.12] bg-white/[0.05]">
          <span className="h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_18px_rgba(34,211,238,.7)]" />
        </div>

        <p className="mt-6 font-mono text-[9px] font-bold uppercase tracking-[0.42em] text-cyan-300/60">
          Event network quiet
        </p>

        <h3 className="mt-5">
          <span
            className="block text-3xl font-black leading-[1.05] tracking-[-0.045em] text-white sm:text-4xl"
            style={display}
          >
            Nothing scheduled.
          </span>

          <span
            className="mt-2 block text-3xl font-bold italic leading-[1.05] tracking-[-0.035em] text-white/35 sm:text-4xl"
            style={display}
          >
            For now.
          </span>
        </h3>

        <p className="mx-auto mt-6 max-w-md text-sm leading-7 text-white/50">
          New events will appear here as they are published. You can also
          revisit your previous registrations from your dashboard.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/dashboard/my-events"
            className="group inline-flex items-center gap-3 rounded-full border border-cyan-300/25 bg-cyan-300/[0.09] px-5 py-3 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-cyan-100 transition hover:border-cyan-300/45 hover:bg-cyan-300/[0.14]"
          >
            My registrations

            <span className="transition-transform duration-300 group-hover:translate-x-1">
              →
            </span>
          </Link>

          <Link
            href="/"
            className="group inline-flex items-center gap-3 rounded-full border border-white/[0.10] bg-white/[0.04] px-5 py-3 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-white/50 transition hover:border-white/20 hover:text-white/85"
          >
            Back home

            <span className="transition-transform duration-300 group-hover:translate-x-1">
              →
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}