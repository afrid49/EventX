'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';

import api from '@/lib/api';
import { getUser, logout } from '@/lib/auth';

interface FeedbackStats {
  eventId: number;
  eventTitle: string;
  totalResponses: number;
  averageRating: number;
  ratingDistribution: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
}

interface Feedback {
  id: number;
  rating: number;
  comment: string | null;
  createdAt: string;
  user: {
    id: number;
    name: string;
    email: string;
    avatar: string | null;
  };
}

/* ────────────────────────────────────────────────────────────────
   FONTS — Instrument Serif (display) + Geist Mono (labels)
   ──────────────────────────────────────────────────────────────── */
const display = {
  fontFamily:
    '"Instrument Serif", "Playfair Display", Georgia, "Times New Roman", serif',
};
const mono = {
  fontFamily:
    'var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, monospace',
};

const globalCss = `
  @keyframes drift {
    0%   { transform: translate3d(0,0,0) scale(1); }
    50%  { transform: translate3d(4%,-3%,0) scale(1.08); }
    100% { transform: translate3d(0,0,0) scale(1); }
  }
  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(18px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes pingSoft {
    0%   { transform: scale(1); opacity: .75; }
    100% { transform: scale(2.6); opacity: 0; }
  }
  @keyframes growBar {
    from { width: 0; }
  }
  .fade-up   { animation: fadeUp .9s cubic-bezier(.2,.7,.2,1) both; }
  .fade-up-1 { animation: fadeUp .9s cubic-bezier(.2,.7,.2,1) .1s both; }
  .fade-up-2 { animation: fadeUp .9s cubic-bezier(.2,.7,.2,1) .2s both; }
  .bar-grow  { animation: growBar 1.2s cubic-bezier(.2,.7,.2,1) both; }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: .001ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: .001ms !important;
    }
  }
`;

export default function OrganizerFeedbackPage() {
  const params = useParams();
  const router = useRouter();

  const eventId = Number(params.id);

  const [stats, setStats] = useState<FeedbackStats | null>(null);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const user = getUser();

    if (!user) {
      router.push('/login');
      return;
    }

    if (user.role !== 'ORGANIZER' && user.role !== 'ADMIN') {
      router.push('/dashboard');
      return;
    }

    if (!eventId) {
      setError('Invalid event ID.');
      setLoading(false);
      return;
    }

    loadFeedback();
  }, [eventId, router]);

  async function loadFeedback() {
    try {
      setLoading(true);
      setError('');

      const [statsResponse, feedbackResponse] = await Promise.all([
        api.get<FeedbackStats>(`/feedback/events/${eventId}/stats`),
        api.get<Feedback[]>(`/feedback/events/${eventId}`),
      ]);

      setStats(statsResponse.data);
      setFeedbacks(feedbackResponse.data);
    } catch (err) {
      console.error(err);

      if (axios.isAxiosError(err)) {
        const message = err.response?.data?.message;
        setError(
          Array.isArray(message)
            ? message.join(', ')
            : message || 'Failed to load feedback.',
        );
      } else {
        setError('Failed to load feedback.');
      }
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
  logout();
  router.replace('/login');
}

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

  function getPercentage(count: number) {
    if (!stats || stats.totalResponses === 0) {
      return 0;
    }
    return Math.round((count / stats.totalResponses) * 100);
  }

  const commentsCount = feedbacks.filter(
    (f) => f.comment && f.comment.trim().length > 0,
  ).length;

  /* ── Loading ───────────────────────────────────────────────────── */
  if (loading) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#09090B] text-[#FAFAFA]">
        <style dangerouslySetInnerHTML={{ __html: globalCss }} />
        <div className="relative flex flex-col items-center gap-6">
          <div className="relative h-14 w-14">
            <span className="absolute inset-0 rounded-full border border-white/[0.06]" />
            <span className="absolute inset-0 animate-spin rounded-full border-t border-[#D4A853]" />
          </div>
          <p
            className="text-[10px] uppercase tracking-[0.42em] text-[#52525B]"
            style={mono}
          >
            Loading feedback
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#09090B] antialiased">
      {/* ── Font loading ─────────────────────────────────────────── */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link
        rel="preconnect"
        href="https://fonts.gstatic.com"
        crossOrigin="anonymous"
      />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap"
      />

      <style dangerouslySetInnerHTML={{ __html: globalCss }} />

      {/* ═══════════════════════════════════════════════════════════
          Ambient background
          ═══════════════════════════════════════════════════════════ */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[1000px] overflow-hidden"
      >
        <div
          className="absolute left-1/2 top-[-22rem] h-[52rem] w-[52rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(212,168,83,0.10),transparent_65%)] blur-3xl"
          style={{ animation: 'drift 32s ease-in-out infinite' }}
        />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.022) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.022) 1px, transparent 1px)',
            backgroundSize: '88px 88px',
            maskImage:
              'radial-gradient(ellipse 100% 70% at 50% 0%, #000 25%, transparent 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 100% 70% at 50% 0%, #000 25%, transparent 100%)',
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

      {/* ═══════════════════════════════════════════════════════════
          Nav
          ═══════════════════════════════════════════════════════════ */}
      <header className="relative z-50 mx-auto max-w-[110rem] px-5 pt-6 sm:px-8 sm:pt-8">
        <nav className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-white/[0.015] px-4 py-3 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-4">
            <Link
              href="/organizer"
              className="text-lg tracking-tight text-[#FAFAFA] transition hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]/70 focus-visible:ring-offset-4 focus-visible:ring-offset-[#09090B]"
              style={display}
            >
              Event<span className="text-[#D4A853]">X</span>
            </Link>

            <span
              aria-hidden
              className="hidden h-4 w-px bg-white/[0.08] sm:block"
            />

            <span
              className="hidden text-[10px] uppercase tracking-[0.32em] text-[#71717A] sm:inline"
              style={mono}
            >
              Feedback
            </span>
          </div>

          <div className="flex items-center gap-4 sm:gap-6">
            <Link
              href={`/organizer/events/${eventId}/registrations`}
              className="group hidden items-center gap-2 text-[10px] font-medium uppercase tracking-[0.32em] text-[#A1A1AA] transition hover:text-[#FAFAFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]/70 focus-visible:ring-offset-4 focus-visible:ring-offset-[#09090B] sm:inline-flex"
              style={mono}
            >
              Registrations
              <span
                aria-hidden
                className="inline-block transition-transform duration-500 group-hover:translate-x-0.5"
              >
                ↗
              </span>
            </Link>

            <span
              aria-hidden
              className="hidden h-4 w-px bg-white/[0.08] sm:block"
            />

            <button
              type="button"
              onClick={handleLogout}
              className="group inline-flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.32em] text-[#A1A1AA] transition hover:text-[#FAFAFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]/70 focus-visible:ring-offset-4 focus-visible:ring-offset-[#09090B]"
              style={mono}
            >
              Sign out
              <span
                aria-hidden
                className="inline-block transition-transform duration-500 group-hover:translate-x-0.5"
              >
                ↗
              </span>
            </button>
          </div>
        </nav>
      </header>

      {/* ═══════════════════════════════════════════════════════════
          Hero — DARK
          ═══════════════════════════════════════════════════════════ */}
      <section className="relative z-10 mx-auto max-w-[110rem] px-5 pb-20 pt-16 text-[#FAFAFA] sm:px-8 sm:pt-20 lg:pb-24 lg:pt-24">
        <div className="grid gap-14 lg:grid-cols-12 lg:gap-16">
          {/* Left — headline */}
          <div className="lg:col-span-7 fade-up">
            <div className="inline-flex items-center gap-3 rounded-full border border-white/[0.08] bg-white/[0.02] px-4 py-2 backdrop-blur-md">
              <span className="relative flex h-1.5 w-1.5">
                <span
                  className="absolute inline-flex h-full w-full rounded-full bg-[#D4A853]"
                  style={{
                    animation:
                      'pingSoft 2.4s cubic-bezier(0,0,0.2,1) infinite',
                  }}
                />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#D4A853]" />
              </span>
              <span
                className="text-[10px] uppercase tracking-[0.36em] text-[#A1A1AA]"
                style={mono}
              >
                After the fact
              </span>
            </div>

            <h1 className="mt-10">
              <span
                className="block leading-[0.96] tracking-[-0.02em] text-[#FAFAFA]"
                style={{
                  ...display,
                  fontSize: 'clamp(2.5rem, 6vw, 5rem)',
                }}
              >
                What they
              </span>
              <span
                className="mt-3 block italic leading-[1.05] tracking-[-0.01em] text-[#71717A]"
                style={{
                  ...display,
                  fontSize: 'clamp(1.5rem, 3.4vw, 3rem)',
                }}
              >
                really thought.
              </span>
            </h1>

            {stats?.eventTitle && (
              <p
                className="mt-8 flex items-center gap-3 text-[11px] uppercase tracking-[0.28em] text-[#A1A1AA]"
                style={mono}
              >
                <span className="h-1 w-1 rounded-full bg-[#D4A853]" />
                {stats.eventTitle}
              </p>
            )}

            <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#A1A1AA]">
              Read what attendees actually said — unfiltered, in
              their own words. Every rating tells you something.
            </p>

            <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-3">
              <Link
                href={`/organizer/events/${eventId}/registrations`}
                className="group inline-flex items-center gap-3 border-b border-transparent pb-1 text-[10px] font-medium uppercase tracking-[0.32em] text-[#FAFAFA] transition-all duration-500 hover:border-[#D4A853] hover:text-[#D4A853] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]/70 focus-visible:ring-offset-4 focus-visible:ring-offset-[#09090B]"
                style={mono}
              >
                <span
                  aria-hidden
                  className="inline-block transition-transform duration-500 group-hover:-translate-x-1"
                >
                  ←
                </span>
                Back to registrations
              </Link>
            </div>
          </div>

          {/* Right — big average rating panel */}
          <div className="lg:col-span-5 fade-up-2">
            <div className="relative overflow-hidden rounded-3xl border border-white/[0.06] bg-white/[0.015] backdrop-blur-xl">
              <div
                aria-hidden
                className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(212,168,83,0.5),transparent)]"
              />

              <div className="relative p-8 sm:p-10">
                <div className="flex items-center justify-between">
                  <span
                    className="text-[10px] uppercase tracking-[0.36em] text-[#71717A]"
                    style={mono}
                  >
                    Average rating
                  </span>
                  <span className="relative flex h-1.5 w-1.5">
                    <span
                      className="absolute inline-flex h-full w-full rounded-full bg-[#D4A853]"
                      style={{
                        animation:
                          'pingSoft 2.4s cubic-bezier(0,0,0.2,1) infinite',
                      }}
                    />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#D4A853]" />
                  </span>
                </div>

                {/* Big number */}
                <div className="mt-8 flex items-baseline gap-3">
                  <span
                    className="text-8xl tabular-nums leading-none tracking-[-0.03em] text-[#FAFAFA]"
                    style={display}
                  >
                    {stats ? stats.averageRating.toFixed(1) : '—'}
                  </span>
                  <span
                    className="text-[10px] uppercase tracking-[0.32em] text-[#71717A]"
                    style={mono}
                  >
                    / 5.0
                  </span>
                </div>

                {/* Star row */}
                <div className="mt-6 flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <span
                      key={star}
                      aria-hidden
                      className={
                        'text-2xl leading-none transition ' +
                        (stats &&
                        star <= Math.round(stats.averageRating)
                          ? 'text-[#D4A853]'
                          : 'text-white/[0.12]')
                      }
                    >
                      ★
                    </span>
                  ))}
                </div>

                <div className="mt-3 h-px w-12 bg-[#D4A853]" />

                <p className="mt-6 text-sm leading-relaxed text-[#A1A1AA]">
                  {stats && stats.totalResponses > 0
                    ? `Based on ${stats.totalResponses} ${
                        stats.totalResponses === 1
                          ? 'response'
                          : 'responses'
                      } from attendees.`
                    : 'No ratings submitted yet.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          LIGHT HALF — stats + comments on cream
          ═══════════════════════════════════════════════════════════ */}
      <section className="relative z-10">
        <div className="h-px bg-[linear-gradient(90deg,transparent,rgba(212,168,83,0.7),transparent)]" />

        <div className="bg-[#F5F2EA] text-[#0A0A0A]">
          <div className="mx-auto max-w-[110rem] px-5 pb-28 pt-20 sm:px-8 sm:pb-32 sm:pt-24">
            {/* Error */}
            {error && (
              <div
                role="alert"
                className="mb-12 flex items-start gap-3 rounded-xl border border-[#9A3E2A]/25 bg-[#9A3E2A]/[0.06] px-5 py-4 text-sm text-[#7C2E1E]"
              >
                <span
                  aria-hidden
                  className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#9A3E2A]/15 text-[10px] font-bold text-[#9A3E2A]"
                >
                  !
                </span>
                <span>{error}</span>
              </div>
            )}

            {stats && (
              <>
                {/* ── Mini stat strip ────────────────────────────── */}
                <div className="mb-16 grid gap-px overflow-hidden rounded-2xl border border-black/[0.08] bg-black/[0.08] sm:grid-cols-3">
                  <MiniStat
                    index="01"
                    label="Total responses"
                    value={String(stats.totalResponses).padStart(2, '0')}
                  />
                  <MiniStat
                    index="02"
                    label="5-star ratings"
                    value={String(stats.ratingDistribution[5]).padStart(2, '0')}
                    note={`${getPercentage(stats.ratingDistribution[5])}% of all`}
                  />
                  <MiniStat
                    index="03"
                    label="Written comments"
                    value={String(commentsCount).padStart(2, '0')}
                    note={
                      stats.totalResponses > 0
                        ? `${getPercentage(commentsCount)}% of respondents`
                        : undefined
                    }
                  />
                </div>

                {/* ── Distribution + summary ─────────────────────── */}
                <div className="grid gap-14 lg:grid-cols-12 lg:gap-16">
                  {/* Distribution */}
                  <div className="lg:col-span-7">
                    <p
                      className="text-[10px] uppercase tracking-[0.4em] text-[#A1A1AA]"
                      style={mono}
                    >
                      [ 01 ] — Distribution
                    </p>

                    <h2
                      className="mt-5 text-[#0A0A0A]"
                      style={{
                        ...display,
                        fontSize: 'clamp(1.75rem, 3.6vw, 2.5rem)',
                        letterSpacing: '-0.02em',
                        lineHeight: 1.05,
                      }}
                    >
                      How the room
                      <br />
                      <span className="italic text-[#71717A]">
                        actually felt.
                      </span>
                    </h2>

                    <div className="mt-12 space-y-7">
                      {[5, 4, 3, 2, 1].map((rating) => {
                        const count =
                          stats.ratingDistribution[
                            rating as 1 | 2 | 3 | 4 | 5
                          ];
                        const percentage = getPercentage(count);

                        return (
                          <div key={rating}>
                            <div className="mb-3 flex items-baseline justify-between">
                              <div className="flex items-center gap-3">
                                <span
                                  className="w-6 text-lg tabular-nums text-[#0A0A0A]"
                                  style={display}
                                >
                                  {rating}
                                </span>
                                <span
                                  aria-hidden
                                  className="text-sm text-[#8B6914]"
                                >
                                  ★
                                </span>
                              </div>

                              <div
                                className="flex items-baseline gap-4"
                                style={mono}
                              >
                                <span className="text-[10px] uppercase tracking-[0.24em] text-[#A1A1AA]">
                                  {count}{' '}
                                  {count === 1 ? 'response' : 'responses'}
                                </span>
                                <span className="w-10 text-right text-[10px] tabular-nums tracking-[0.12em] text-[#0A0A0A]">
                                  {percentage}%
                                </span>
                              </div>
                            </div>

                            {/* Bar */}
                            <div className="relative h-2 w-full overflow-hidden rounded-full bg-black/[0.06]">
                              <div
                                className="bar-grow h-full rounded-full"
                                style={{
                                  width: `${percentage}%`,
                                  background:
                                    'linear-gradient(90deg, #A8801F, #D4A853)',
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {stats.totalResponses === 0 && (
                      <p className="mt-10 text-center text-sm leading-relaxed text-[#A1A1AA]">
                        No ratings yet — participants will appear
                        here as they submit.
                      </p>
                    )}
                  </div>

                  {/* Summary card */}
                  <div className="lg:col-span-5">
                    <div className="lg:sticky lg:top-28">
                      <div className="relative overflow-hidden rounded-3xl border border-black/[0.08] bg-white p-8">
                        <div
                          aria-hidden
                          className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(139,105,20,0.5),transparent)]"
                        />
                        <span
                          aria-hidden
                          className="pointer-events-none absolute right-6 top-6 h-3 w-3 border-r border-t border-[#8B6914]/40"
                        />

                        <p
                          className="text-[10px] uppercase tracking-[0.4em] text-[#A1A1AA]"
                          style={mono}
                        >
                          [ 02 ] — Summary
                        </p>

                        <h3
                          className="mt-4 text-[#0A0A0A]"
                          style={{
                            ...display,
                            fontSize: 'clamp(1.375rem, 2.8vw, 1.875rem)',
                            letterSpacing: '-0.02em',
                            lineHeight: 1.1,
                          }}
                        >
                          Satisfaction
                          <br />
                          <span className="italic text-[#71717A]">
                            at a glance.
                          </span>
                        </h3>

                        {/* Divider */}
                        <div className="mt-8 h-px bg-black/[0.08]" />

                        {/* Big percentage — positive */}
                        <div className="mt-8">
                          <p
                            className="text-[10px] uppercase tracking-[0.32em] text-[#A1A1AA]"
                            style={mono}
                          >
                            Positive (4–5 stars)
                          </p>

                          <div className="mt-3 flex items-baseline gap-2">
                            <span
                              className="text-6xl tabular-nums leading-none tracking-[-0.02em] text-[#8B6914]"
                              style={display}
                            >
                              {getPercentage(
                                stats.ratingDistribution[4] +
                                  stats.ratingDistribution[5],
                              )}
                            </span>
                            <span
                              className="text-lg text-[#8B6914]"
                              style={display}
                            >
                              %
                            </span>
                          </div>

                          <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-black/[0.06]">
                            <div
                              className="bar-grow h-full rounded-full bg-[#8B6914]"
                              style={{
                                width: `${getPercentage(
                                  stats.ratingDistribution[4] +
                                    stats.ratingDistribution[5],
                                )}%`,
                              }}
                            />
                          </div>
                        </div>

                        {/* Divider */}
                        <div className="mt-8 h-px bg-black/[0.08]" />

                        {/* Negative */}
                        <div className="mt-8">
                          <p
                            className="text-[10px] uppercase tracking-[0.32em] text-[#A1A1AA]"
                            style={mono}
                          >
                            Critical (1–2 stars)
                          </p>

                          <div className="mt-3 flex items-baseline gap-2">
                            <span
                              className="text-4xl tabular-nums leading-none tracking-[-0.02em] text-[#0A0A0A]"
                              style={display}
                            >
                              {getPercentage(
                                stats.ratingDistribution[1] +
                                  stats.ratingDistribution[2],
                              )}
                            </span>
                            <span
                              className="text-base text-[#71717A]"
                              style={display}
                            >
                              %
                            </span>
                          </div>

                          <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-black/[0.06]">
                            <div
                              className="bar-grow h-full rounded-full bg-[#0A0A0A]/60"
                              style={{
                                width: `${getPercentage(
                                  stats.ratingDistribution[1] +
                                    stats.ratingDistribution[2],
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      <p
                        className="mt-6 text-center text-[10px] uppercase tracking-[0.32em] text-[#A1A1AA]"
                        style={mono}
                      >
                        Stats are live · Refresh to update
                      </p>
                    </div>
                  </div>
                </div>

                {/* ── Comments ───────────────────────────────────── */}
                <div className="mt-24">
                  {/* Section header */}
                  <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
                    <div>
                      <p
                        className="text-[10px] uppercase tracking-[0.4em] text-[#A1A1AA]"
                        style={mono}
                      >
                        [ 03 ] — In their words
                      </p>
                      <h2
                        className="mt-4 text-[#0A0A0A]"
                        style={{
                          ...display,
                          fontSize: 'clamp(1.875rem, 4vw, 3rem)',
                          letterSpacing: '-0.02em',
                          lineHeight: 1.05,
                        }}
                      >
                        What they said,
                        <br />
                        <span className="italic text-[#71717A]">
                          unfiltered.
                        </span>
                      </h2>
                    </div>

                    <p
                      className="text-[10px] uppercase tracking-[0.32em] text-[#A1A1AA]"
                      style={mono}
                    >
                      {String(feedbacks.length).padStart(2, '0')}{' '}
                      {feedbacks.length === 1 ? 'response' : 'responses'}
                    </p>
                  </div>

                  {/* Comments list */}
                  {feedbacks.length === 0 ? (
                    <EmptyComments />
                  ) : (
                    <div className="border-t border-black/[0.1]">
                      {feedbacks.map((feedback, i) => {
                        const hasComment =
                          feedback.comment &&
                          feedback.comment.trim().length > 0;

                        return (
                          <article
                            key={feedback.id}
                            className="group border-b border-black/[0.08] py-10 transition-colors duration-500 hover:border-black/[0.15]"
                          >
                            <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
                              {/* Left — person + rating */}
                              <div className="lg:col-span-3">
                                <div className="flex items-baseline gap-3">
                                  <span
                                    className="text-[10px] uppercase tracking-[0.32em] text-[#A1A1AA] transition group-hover:text-[#8B6914]"
                                    style={mono}
                                  >
                                    {String(i + 1).padStart(2, '0')}
                                  </span>
                                  <span
                                    className="text-[10px] uppercase tracking-[0.28em] text-[#71717A]"
                                    style={mono}
                                  >
                                    {formatDate(feedback.createdAt)}
                                  </span>
                                </div>

                                <div className="mt-5 flex items-center gap-4">
                                  {feedback.user.avatar ? (
                                    <img
                                      src={feedback.user.avatar}
                                      alt={feedback.user.name}
                                      className="h-12 w-12 rounded-full border border-black/[0.08] object-cover"
                                    />
                                  ) : (
                                    <div
                                      className="flex h-12 w-12 items-center justify-center rounded-full border border-[#8B6914]/30 bg-[#8B6914]/[0.08] text-lg text-[#8B6914]"
                                      style={display}
                                    >
                                      {feedback.user.name
                                        .charAt(0)
                                        .toUpperCase()}
                                    </div>
                                  )}

                                  <div className="min-w-0">
                                    <p
                                      className="truncate text-base text-[#0A0A0A]"
                                      style={display}
                                    >
                                      {feedback.user.name}
                                    </p>
                                    <p
                                      className="mt-0.5 truncate text-[10px] uppercase tracking-[0.2em] text-[#A1A1AA]"
                                      style={mono}
                                    >
                                      {feedback.user.email}
                                    </p>
                                  </div>
                                </div>

                                {/* Stars */}
                                <div className="mt-5 flex items-center gap-1">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <span
                                      key={star}
                                      aria-hidden
                                      className={
                                        'text-base leading-none ' +
                                        (star <= feedback.rating
                                          ? 'text-[#8B6914]'
                                          : 'text-black/[0.12]')
                                      }
                                    >
                                      ★
                                    </span>
                                  ))}
                                  <span
                                    className="ml-2 text-[10px] uppercase tracking-[0.24em] text-[#A1A1AA]"
                                    style={mono}
                                  >
                                    {feedback.rating}.0
                                  </span>
                                </div>
                              </div>

                              {/* Right — comment */}
                              <div className="lg:col-span-9">
                                {hasComment ? (
                                  <blockquote className="relative">
                                    {/* Opening quote mark */}
                                    <span
                                      aria-hidden
                                      className="pointer-events-none absolute -left-2 -top-3 select-none text-5xl leading-none text-[#8B6914]/25"
                                      style={display}
                                    >
                                      &ldquo;
                                    </span>

                                    <p
                                      className="pl-6 text-lg leading-relaxed text-[#0A0A0A] sm:text-xl"
                                      style={display}
                                    >
                                      {feedback.comment}
                                    </p>
                                  </blockquote>
                                ) : (
                                  <p className="text-sm italic text-[#A1A1AA]">
                                    No written comment — rating only.
                                  </p>
                                )}

                                <p
                                  className="mt-6 flex items-center gap-3 text-[10px] uppercase tracking-[0.28em] text-[#A1A1AA]"
                                  style={mono}
                                >
                                  <span className="h-1 w-1 rounded-full bg-[#8B6914]/60" />
                                  Submitted at {formatTime(feedback.createdAt)}
                                </p>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          Footer — DARK
          ═══════════════════════════════════════════════════════════ */}
      <footer className="relative z-10 bg-[#09090B]">
        <div
          aria-hidden
          className="h-px bg-[linear-gradient(90deg,transparent,rgba(212,168,83,0.5),transparent)]"
        />

        <div className="mx-auto max-w-[110rem] px-5 py-10 sm:px-8">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <p
              className="text-[10px] uppercase tracking-[0.32em] text-[#52525B]"
              style={mono}
            >
              © 2026 EventX · Organizer workspace
            </p>
            <p
              className="text-[10px] uppercase tracking-[0.32em] text-[#52525B]"
              style={mono}
            >
              Feedback · {stats?.totalResponses ?? 0} responses
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Mini stat cell
   ═══════════════════════════════════════════════════════════════ */

function MiniStat({
  index,
  label,
  value,
  note,
}: {
  index: string;
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <div className="bg-[#F5F2EA] px-6 py-8 sm:px-8 sm:py-10">
      <div className="flex items-baseline justify-between">
        <p
          className="text-[10px] uppercase tracking-[0.32em] text-[#A1A1AA]"
          style={mono}
        >
          {label}
        </p>
        <span
          aria-hidden
          className="text-[9px] uppercase tracking-[0.28em] text-[#D4D4D8]"
          style={mono}
        >
          {index}
        </span>
      </div>

      <p
        className="mt-6 text-5xl tabular-nums leading-none tracking-[-0.02em] text-[#0A0A0A]"
        style={display}
      >
        {value}
      </p>

      {note && (
        <p
          className="mt-3 text-[10px] uppercase tracking-[0.24em] text-[#8B6914]"
          style={mono}
        >
          {note}
        </p>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Empty comments
   ═══════════════════════════════════════════════════════════════ */

function EmptyComments() {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-black/[0.08] bg-white px-8 py-24 text-center">
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(139,105,20,0.5),transparent)]"
      />
      <div
        aria-hidden
        className="absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(139,105,20,0.2),transparent_65%)] blur-3xl"
      />

      <div className="relative mx-auto max-w-lg">
        <p
          className="text-[10px] uppercase tracking-[0.42em] text-[#A1A1AA]"
          style={mono}
        >
          — Silence —
        </p>

        <h3 className="mt-8">
          <span
            className="block text-4xl leading-[1.05] tracking-[-0.02em] text-[#0A0A0A] sm:text-5xl"
            style={display}
          >
            Nobody has
          </span>
          <span
            className="mt-2 block text-4xl italic leading-[1.05] tracking-[-0.01em] text-[#71717A] sm:text-5xl"
            style={display}
          >
            said a word.
          </span>
        </h3>

        <p className="mx-auto mt-8 max-w-sm text-sm leading-relaxed text-[#52525B]">
          Feedback appears here as participants submit their
          thoughts after the event. Sit tight.
        </p>
      </div>
    </div>
  );
}