'use client';

import { useCallback, useEffect, useState } from 'react';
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

const display = {
fontFamily:
'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
};

const globalCss = `
@keyframes drift {
0% {
transform: translate3d(0,0,0) scale(1);
}
50% {
transform: translate3d(4%,-3%,0) scale(1.08);
}
100% {
transform: translate3d(0,0,0) scale(1);
}
}

@keyframes driftReverse {
0% {
transform: translate3d(0,0,0) scale(1);
}
50% {
transform: translate3d(-4%,3%,0) scale(1.06);
}
100% {
transform: translate3d(0,0,0) scale(1);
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

@keyframes pingSoft {
0% {
transform: scale(1);
opacity: .75;
}
100% {
transform: scale(2.6);
opacity: 0;
}
}

@keyframes growBar {
from {
width: 0;
}
}

@keyframes orbit {
from {
transform: rotate(0deg);
}
to {
transform: rotate(360deg);
}
}

@property --glow-angle {
syntax: '<angle>';
initial-value: 0deg;
inherits: false;
}

@keyframes borderGlow {
from {
--glow-angle: 0deg;
}
to {
--glow-angle: 360deg;
}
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

.bar-grow {
animation: growBar 1.2s cubic-bezier(.2,.7,.2,1) both;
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

export default function OrganizerFeedbackPage() {
const params = useParams();
const router = useRouter();

const eventId = Number(params.id);

const [stats, setStats] = useState<FeedbackStats | null>(null);
const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
const [loading, setLoading] = useState(true);
const [error, setError] = useState('');

const loadFeedback = useCallback(async () => {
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

}, [eventId]);

useEffect(() => {
const user = getUser();

if (!user) {
  router.replace('/login');
  return;
}

if (!eventId || Number.isNaN(eventId)) {
  setError('Invalid event ID.');
  setLoading(false);
  return;
}

loadFeedback();

}, [eventId, router, loadFeedback]);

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
(feedback) =>
feedback.comment && feedback.comment.trim().length > 0,
).length;

if (loading) {
return ( <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#03040B] text-white">
<style dangerouslySetInnerHTML={{ __html: globalCss }} />

    <div
      aria-hidden
      className="pointer-events-none absolute left-1/2 top-1/2 h-[32rem] w-[32rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400/[0.06] blur-3xl"
    />

    <div className="relative flex flex-col items-center gap-6">
      <div className="relative h-14 w-14">
        <span className="absolute inset-0 rounded-full border border-white/[0.08]" />

        <span className="absolute inset-0 animate-spin rounded-full border border-transparent border-t-cyan-300 border-r-violet-500" />

        <span className="absolute inset-5 rounded-full bg-cyan-300 shadow-[0_0_20px_rgba(103,232,249,0.8)]" />
      </div>

      <div className="text-center">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.42em] text-cyan-300/70">
          EventX
        </p>

        <p className="mt-2 text-sm text-white/40">
          Loading feedback
        </p>
      </div>
    </div>
  </main>
);

}

return ( <main className="relative min-h-screen overflow-x-hidden bg-[#03040B] text-white antialiased">
<style dangerouslySetInnerHTML={{ __html: globalCss }} />

  {/* Background */}
  <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
    <div
      className="absolute -left-[14rem] -top-[16rem] h-[42rem] w-[42rem] rounded-full bg-cyan-400/[0.055] blur-3xl"
      style={{
        animation: 'drift 26s ease-in-out infinite',
      }}
    />

    <div
      className="absolute -right-[15rem] top-[16rem] h-[44rem] w-[44rem] rounded-full bg-violet-500/[0.055] blur-3xl"
      style={{
        animation: 'driftReverse 30s ease-in-out infinite',
      }}
    />

    <div
      className="absolute bottom-[-18rem] left-[25%] h-[38rem] w-[38rem] rounded-full bg-pink-500/[0.035] blur-3xl"
      style={{
        animation: 'drift 34s ease-in-out infinite',
      }}
    />

    <div
      className="absolute inset-0 opacity-[0.045]"
      style={{
        backgroundImage:
          'linear-gradient(rgba(255,255,255,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.16) 1px, transparent 1px)',
        backgroundSize: '72px 72px',
        maskImage:
          'linear-gradient(to bottom, black 0%, black 65%, transparent 100%)',
        WebkitMaskImage:
          'linear-gradient(to bottom, black 0%, black 65%, transparent 100%)',
      }}
    />

    <div
      className="absolute inset-0 opacity-[0.018] mix-blend-screen"
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.7'/%3E%3C/svg%3E\")",
      }}
    />
  </div>

  {/* Navigation */}
  <header className="relative z-50 mx-auto max-w-[110rem] px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8">
    <nav className="flex items-center justify-between rounded-2xl border border-white/[0.075] bg-white/[0.025] px-4 py-3 shadow-[0_20px_80px_-40px_rgba(0,0,0,0.8)] backdrop-blur-2xl sm:px-6">
      <Link
        href="/organizer"
        className="group flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-4 focus-visible:ring-offset-[#03040B]"
        style={display}
      >
        <span className="relative grid h-9 w-9 place-items-center overflow-hidden rounded-xl border border-cyan-300/25 bg-cyan-300/10 shadow-[0_0_25px_rgba(34,211,238,.15)]">
          <span
            className="absolute inset-0 bg-[conic-gradient(from_0deg,transparent,#67e8f9,transparent_35%)] opacity-60"
            style={{
              animation: 'orbit 5s linear infinite',
            }}
          />

          <span className="relative text-sm font-black text-cyan-200">
            X
          </span>
        </span>

        <span className="text-xl font-black tracking-[-.04em] text-white">
          Event<span className="text-cyan-300">X</span>
        </span>

        <span className="ml-1 hidden rounded-full border border-cyan-300/15 bg-cyan-300/[0.05] px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-cyan-200/60 sm:block">
          Feedback
        </span>
      </Link>

      <div className="flex items-center gap-4 sm:gap-6">
        <Link
          href={`/organizer/events/${eventId}/registrations`}
          className="group hidden items-center gap-2 rounded-full border border-white/[0.10] bg-white/[0.04] px-4 py-2.5 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-white/55 transition-all duration-300 hover:border-cyan-300/30 hover:bg-cyan-300/[0.06] hover:text-white sm:inline-flex"
        >
          Registrations
          <span className="inline-block transition-transform duration-500 group-hover:translate-x-0.5">
            ↗
          </span>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="group inline-flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[0.32em] text-white/45 transition hover:text-white"
        >
          Sign out
          <span className="inline-block transition-transform duration-500 group-hover:translate-x-0.5">
            ↗
          </span>
        </button>
      </div>
    </nav>
  </header>

  {/* Hero */}
  <section className="relative z-10 mx-auto max-w-[110rem] px-5 pb-12 pt-12 sm:px-8 sm:pt-16 lg:pb-16 lg:pt-20">
    <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
      <div className="lg:col-span-7 fade-up">
        <div className="inline-flex items-center gap-3 rounded-full border border-cyan-300/20 bg-cyan-300/[0.05] px-4 py-2 backdrop-blur-md">
          <span className="relative flex h-1.5 w-1.5">
            <span
              className="absolute inline-flex h-full w-full rounded-full bg-cyan-300"
              style={{
                animation:
                  'pingSoft 2.4s cubic-bezier(0,0,0.2,1) infinite',
              }}
            />

            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.9)]" />
          </span>

          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.36em] text-cyan-200/80">
            After the fact
          </span>
        </div>

        <h1 className="mt-8">
          <span
            className="block font-black leading-[.98] tracking-[-0.05em] text-white"
            style={{
              ...display,
              fontSize: 'clamp(2.25rem, 5vw, 4.25rem)',
            }}
          >
            What they
          </span>

          <span
            className="mt-2 block font-bold italic leading-[1.05] tracking-[-0.04em] text-white/40"
            style={{
              ...display,
              fontSize: 'clamp(1.5rem, 3vw, 2.5rem)',
            }}
          >
            really thought.
          </span>
        </h1>

        {stats?.eventTitle && (
          <p className="mt-6 flex items-center gap-3 font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/50">
            <span className="h-1 w-1 rounded-full bg-cyan-300 shadow-[0_0_6px_rgba(103,232,249,0.9)]" />
            {stats.eventTitle}
          </p>
        )}

        <p className="mt-5 max-w-xl text-sm leading-7 text-white/50 sm:text-base">
          Read what attendees actually said — unfiltered, in their own
          words. Every rating tells you something.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
          <Link
            href={`/organizer/events/${eventId}/registrations`}
            className="group inline-flex items-center gap-3 rounded-full border border-white/[0.10] bg-white/[0.04] px-5 py-3 font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white/60 transition-all duration-300 hover:border-cyan-300/30 hover:bg-cyan-300/[0.06] hover:text-white"
          >
            <span className="inline-block transition-transform duration-500 group-hover:-translate-x-1">
              ←
            </span>
            Back to registrations
          </Link>
        </div>
      </div>

      {/* Average rating */}
      <div className="lg:col-span-5 fade-up-2">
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
                mask:
                  'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
                WebkitMaskComposite: 'xor',
                maskComposite: 'exclude',
                animation: 'borderGlow 11s linear infinite',
              }}
            />

            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent" />

            <div className="relative p-7 sm:p-9">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.36em] text-white/40">
                  Average rating
                </span>

                <span className="relative flex h-1.5 w-1.5">
                  <span
                    className="absolute inline-flex h-full w-full rounded-full bg-cyan-300"
                    style={{
                      animation:
                        'pingSoft 2.4s cubic-bezier(0,0,0.2,1) infinite',
                    }}
                  />

                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.9)]" />
                </span>
              </div>

              <div className="mt-7 flex items-baseline gap-3">
                <span
                  className="text-[4.5rem] font-black tabular-nums leading-none tracking-[-0.05em] text-white"
                  style={display}
                >
                  {stats ? stats.averageRating.toFixed(1) : '—'}
                </span>

                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white/40">
                  / 5.0
                </span>
              </div>

              <div className="mt-5 flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <span
                    key={star}
                    aria-hidden
                    className={
                      'text-2xl leading-none transition ' +
                      (stats &&
                      star <= Math.round(stats.averageRating)
                        ? 'text-cyan-300 drop-shadow-[0_0_10px_rgba(103,232,249,0.5)]'
                        : 'text-white/[0.12]')
                    }
                  >
                    ★
                  </span>
                ))}
              </div>

              <div className="mt-4 h-px w-12 bg-gradient-to-r from-cyan-300 to-violet-400" />

              <p className="mt-5 text-sm leading-6 text-white/55">
                {stats && stats.totalResponses > 0
                  ? `Based on ${stats.totalResponses} ${
                      stats.totalResponses === 1
                        ? 'response'
                        : 'responses'
                    } from attendees.`
                  : 'No ratings submitted yet.'}
              </p>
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

  {/* Main content */}
  <section className="relative z-10 border-t border-white/[0.06]">
    <div className="mx-auto max-w-[110rem] px-5 pb-24 pt-14 sm:px-8 sm:pt-16">
      {error && (
        <div
          role="alert"
          className="mb-10 flex items-start gap-3 rounded-2xl border border-rose-300/25 bg-rose-300/[0.08] px-5 py-4 text-sm text-rose-200 fade-up-1"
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

      {stats && (
        <>
          {/* Stats */}
          <div className="mb-14 grid gap-3 sm:grid-cols-3 fade-up-1">
            <MiniStat
              index="01"
              label="Total responses"
              value={String(stats.totalResponses).padStart(2, '0')}
              accent="cyan"
            />

            <MiniStat
              index="02"
              label="5-star ratings"
              value={String(
                stats.ratingDistribution[5],
              ).padStart(2, '0')}
              note={`${getPercentage(stats.ratingDistribution[5])}% of all`}
              accent="violet"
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
              accent="pink"
            />
          </div>

          <div className="grid gap-14 lg:grid-cols-12 lg:gap-16">
            {/* Distribution */}
            <div className="lg:col-span-7 fade-up-2">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.4em] text-cyan-300/60">
                [ 01 ] — Distribution
              </p>

              <h2
                className="mt-4 font-black text-white"
                style={{
                  ...display,
                  fontSize: 'clamp(1.75rem, 3.5vw, 2.75rem)',
                  letterSpacing: '-0.045em',
                  lineHeight: 1.05,
                }}
              >
                How the room{' '}
                <span className="font-bold italic text-white/45">
                  actually felt.
                </span>
              </h2>

              <div className="mt-10 space-y-6 rounded-2xl border border-white/[0.10] bg-white/[0.035] p-6 backdrop-blur-xl sm:p-8">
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
                            className="w-6 text-lg font-black tabular-nums text-white"
                            style={display}
                          >
                            {rating}
                          </span>

                          <span
                            aria-hidden
                            className="text-sm text-cyan-300"
                          >
                            ★
                          </span>
                        </div>

                        <div className="flex items-baseline gap-4">
                          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-white/45">
                            {count}{' '}
                            {count === 1
                              ? 'response'
                              : 'responses'}
                          </span>

                          <span className="w-10 text-right font-mono text-[10px] font-bold tabular-nums tracking-[0.12em] text-white/85">
                            {percentage}%
                          </span>
                        </div>
                      </div>

                      <div className="relative h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className="bar-grow h-full rounded-full"
                          style={{
                            width: `${percentage}%`,
                            background:
                              'linear-gradient(90deg, #22D3EE, #8B5CF6)',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}

                {stats.totalResponses === 0 && (
                  <p className="mt-8 text-center text-sm leading-relaxed text-white/50">
                    No ratings yet — participants will appear here as
                    they submit.
                  </p>
                )}
              </div>
            </div>

            {/* Summary */}
            <div className="lg:col-span-5 fade-up-2">
              <div className="lg:sticky lg:top-28">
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

                  <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-[#131A33]/85 p-7 shadow-[0_30px_100px_-50px_rgba(34,211,238,0.35)] backdrop-blur-2xl sm:p-8">
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-0 z-30 rounded-[2rem] p-px"
                      style={{
                        background:
                          'conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.95) 334deg, #ffffff 357deg, transparent 360deg)',
                        WebkitMask:
                          'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
                        mask:
                          'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
                        WebkitMaskComposite: 'xor',
                        maskComposite: 'exclude',
                        animation: 'borderGlow 11s linear infinite',
                      }}
                    />

                    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent" />

                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.4em] text-cyan-300/60">
                      [ 02 ] — Summary
                    </p>

                    <h3
                      className="mt-4 font-black text-white"
                      style={{
                        ...display,
                        fontSize:
                          'clamp(1.375rem, 2.8vw, 1.75rem)',
                        letterSpacing: '-0.04em',
                        lineHeight: 1.05,
                      }}
                    >
                      Satisfaction{' '}
                      <span className="font-bold italic text-white/45">
                        at a glance.
                      </span>
                    </h3>

                    <div className="mt-7 h-px bg-white/[0.10]" />

                    <div className="mt-7">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white/45">
                        Positive (4–5 stars)
                      </p>

                      <div className="mt-3 flex items-baseline gap-2">
                        <span
                          className="text-6xl font-black tabular-nums leading-none tracking-[-0.05em] text-cyan-200"
                          style={display}
                        >
                          {getPercentage(
                            stats.ratingDistribution[4] +
                              stats.ratingDistribution[5],
                          )}
                        </span>

                        <span
                          className="text-lg font-black text-cyan-200"
                          style={display}
                        >
                          %
                        </span>
                      </div>

                      <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className="bar-grow h-full rounded-full bg-gradient-to-r from-cyan-300 to-violet-400"
                          style={{
                            width: `${getPercentage(
                              stats.ratingDistribution[4] +
                                stats.ratingDistribution[5],
                            )}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="mt-7 h-px bg-white/[0.10]" />

                    <div className="mt-7">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white/45">
                        Critical (1–2 stars)
                      </p>

                      <div className="mt-3 flex items-baseline gap-2">
                        <span
                          className="text-4xl font-black tabular-nums leading-none tracking-[-0.05em] text-white/85"
                          style={display}
                        >
                          {getPercentage(
                            stats.ratingDistribution[1] +
                              stats.ratingDistribution[2],
                          )}
                        </span>

                        <span
                          className="text-base font-black text-white/40"
                          style={display}
                        >
                          %
                        </span>
                      </div>

                      <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className="bar-grow h-full rounded-full bg-white/40"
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
                </div>

                <p className="mt-6 text-center font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white/40">
                  Stats are live · Refresh to update
                </p>
              </div>
            </div>
          </div>

          {/* Comments */}
          <div className="mt-20">
            <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
              <div className="fade-up">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.4em] text-cyan-300/60">
                  [ 03 ] — In their words
                </p>

                <h2
                  className="mt-4 font-black text-white"
                  style={{
                    ...display,
                    fontSize:
                      'clamp(1.75rem, 3.5vw, 2.75rem)',
                    letterSpacing: '-0.045em',
                    lineHeight: 1.05,
                  }}
                >
                  What they said,{' '}
                  <span className="font-bold italic text-white/45">
                    unfiltered.
                  </span>
                </h2>
              </div>

              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white/40">
                {String(feedbacks.length).padStart(2, '0')}{' '}
                {feedbacks.length === 1
                  ? 'response'
                  : 'responses'}
              </p>
            </div>

            {feedbacks.length === 0 ? (
              <EmptyComments />
            ) : (
              <div className="space-y-4">
                {feedbacks.map((feedback, index) => {
                  const hasComment =
                    feedback.comment &&
                    feedback.comment.trim().length > 0;

                  return (
                    <article
                      key={feedback.id}
                      className="group relative"
                      style={{
                        animation: `fadeUp .45s ease-out ${
                          index * 45
                        }ms both`,
                      }}
                    >
                      <div
                        aria-hidden
                        className="pointer-events-none absolute -inset-[2px] rounded-[1.9rem] opacity-25 blur-lg transition-opacity duration-700 group-hover:opacity-80"
                        style={{
                          background:
                            'conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.9) 334deg, #ffffff 357deg, transparent 360deg)',
                          animation:
                            'borderGlow 11s linear infinite',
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
                            mask:
                              'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
                            WebkitMaskComposite: 'xor',
                            maskComposite: 'exclude',
                            animation:
                              'borderGlow 11s linear infinite',
                          }}
                        />

                        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent" />

                        <div className="relative grid gap-6 lg:grid-cols-12 lg:gap-8">
                          <div className="lg:col-span-3">
                            <div className="flex items-baseline gap-3">
                              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-cyan-300/70">
                                {String(index + 1).padStart(
                                  2,
                                  '0',
                                )}
                              </span>

                              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/40">
                                {formatDate(
                                  feedback.createdAt,
                                )}
                              </span>
                            </div>

                            <div className="mt-5 flex items-center gap-4">
                              {feedback.user.avatar ? (
                                <img
                                  src={feedback.user.avatar}
                                  alt={feedback.user.name}
                                  className="h-12 w-12 rounded-full border border-white/15 object-cover"
                                />
                              ) : (
                                <div
                                  className="flex h-12 w-12 items-center justify-center rounded-full border border-cyan-300/30 bg-cyan-300/[0.10] text-lg font-black text-cyan-200"
                                  style={display}
                                >
                                  {feedback.user.name
                                    .charAt(0)
                                    .toUpperCase()}
                                </div>
                              )}

                              <div className="min-w-0">
                                <p
                                  className="truncate text-base font-black tracking-[-0.035em] text-white"
                                  style={display}
                                >
                                  {feedback.user.name}
                                </p>

                                <p className="mt-0.5 truncate font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">
                                  {feedback.user.email}
                                </p>
                              </div>
                            </div>

                            <div className="mt-5 flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map(
                                (star) => (
                                  <span
                                    key={star}
                                    aria-hidden
                                    className={
                                      'text-base leading-none ' +
                                      (star <= feedback.rating
                                        ? 'text-cyan-300 drop-shadow-[0_0_6px_rgba(103,232,249,0.6)]'
                                        : 'text-white/[0.12]')
                                    }
                                  >
                                    ★
                                  </span>
                                ),
                              )}

                              <span className="ml-2 font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-white/45">
                                {feedback.rating}.0
                              </span>
                            </div>
                          </div>

                          <div className="lg:col-span-9">
                            {hasComment ? (
                              <blockquote className="relative">
                                <span
                                  aria-hidden
                                  className="pointer-events-none absolute -left-1 -top-3 select-none text-5xl leading-none text-cyan-300/25"
                                  style={display}
                                >
                                  &ldquo;
                                </span>

                                <p
                                  className="pl-6 text-base leading-7 text-white/85 sm:text-lg sm:leading-8"
                                  style={display}
                                >
                                  {feedback.comment}
                                </p>
                              </blockquote>
                            ) : (
                              <p className="text-sm italic text-white/40">
                                No written comment — rating
                                only.
                              </p>
                            )}

                            <p className="mt-5 flex items-center gap-3 font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/40">
                              <span className="h-1 w-1 rounded-full bg-cyan-300/70" />
                              Submitted at{' '}
                              {formatTime(
                                feedback.createdAt,
                              )}
                            </p>
                          </div>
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
  </section>

  {/* Footer */}
  <footer className="relative z-10 border-t border-white/[0.06]">
    <div className="mx-auto max-w-[110rem] px-5 py-10 sm:px-8">
      <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
        <Link
          href="/organizer"
          className="group flex items-center gap-2"
          style={display}
        >
          <span className="relative grid h-8 w-8 place-items-center overflow-hidden rounded-lg border border-cyan-300/25 bg-cyan-300/10">
            <span
              className="absolute inset-0 bg-[conic-gradient(from_0deg,transparent,#67e8f9,transparent_35%)] opacity-60"
              style={{
                animation: 'orbit 5s linear infinite',
              }}
            />

            <span className="relative text-xs font-black text-cyan-200">
              X
            </span>
          </span>

          <span className="text-lg font-black tracking-[-0.04em] text-white">
            Event<span className="text-cyan-300">X</span>
          </span>

          <span className="ml-1 font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-white/35">
            Organizer workspace
          </span>
        </Link>

        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white/30">
          Feedback · {stats?.totalResponses ?? 0} responses
        </p>
      </div>
    </div>
  </footer>
</main>
);
}

function MiniStat({
index,
label,
value,
note,
accent,
}: {
index: string;
label: string;
value: string;
note?: string;
accent: 'cyan' | 'violet' | 'pink';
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
};

const colors = accentMap[accent];

return ( <div className="group relative overflow-hidden rounded-2xl border border-white/[0.10] bg-white/[0.04] p-5 backdrop-blur-xl transition duration-500 hover:border-white/[0.18] hover:bg-white/[0.06] sm:p-6">
<div
aria-hidden
className={`absolute -right-10 -top-10 h-32 w-32 rounded-full blur-[70px] ${
          accent === 'cyan'
            ? 'bg-cyan-400/[0.12]'
            : accent === 'violet'
              ? 'bg-violet-500/[0.12]'
              : 'bg-pink-500/[0.12]'
        }`}
/>

  <div className="relative flex items-baseline justify-between">
    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white/45">
      {label}
    </p>

    <div className="flex items-center gap-2">
      <span
        className={`h-1.5 w-1.5 rounded-full ${colors.dot} ${colors.glow}`}
      />

      <span className="font-mono text-[9px] font-bold uppercase tracking-[0.28em] text-white/35">
        {index}
      </span>
    </div>
  </div>

  <p
    className={`mt-5 text-4xl font-black tabular-nums leading-none tracking-[-0.045em] sm:text-5xl ${colors.text}`}
    style={display}
  >
    {value}
  </p>

  {note && (
    <p className="mt-3 font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-white/45">
      {note}
    </p>
  )}
</div>
);
}

function EmptyComments() {
return ( <div className="relative overflow-hidden rounded-[2rem] border border-white/[0.10] bg-white/[0.035] px-8 py-20 text-center backdrop-blur-xl"> <div
     aria-hidden
     className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent"
   />
  <div
    aria-hidden
    className="absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.12),transparent_65%)] blur-3xl"
  />

  <div className="relative mx-auto max-w-lg">
    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.42em] text-white/40">
      — Silence —
    </p>

    <h3 className="mt-8">
      <span
        className="block text-3xl font-black leading-[1.05] tracking-[-0.045em] text-white sm:text-4xl"
        style={display}
      >
        Nobody has
      </span>

      <span
        className="mt-2 block text-3xl font-bold italic leading-[1.05] tracking-[-0.035em] text-white/35 sm:text-4xl"
        style={display}
      >
        said a word.
      </span>
    </h3>

    <p className="mx-auto mt-7 max-w-sm text-sm leading-7 text-white/50">
      Feedback appears here as participants submit their thoughts
      after the event. Sit tight.
    </p>
  </div>
</div>

);
}
