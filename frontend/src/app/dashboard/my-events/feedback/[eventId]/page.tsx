'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';

/* ────────────────────────────────────────────────────────────────
   TYPES
   ──────────────────────────────────────────────────────────────── */

interface FeedbackResponse {
  submitted: boolean;
  feedback: {
    id: number;
    rating: number;
    comment?: string | null;
    createdAt: string;
    eventId: number;
    event: {
      id: number;
      title: string;
    };
  } | null;
}

/* ────────────────────────────────────────────────────────────────
   TYPOGRAPHY — matches login / dashboard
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
    50% { transform: translate3d(4%, -3%, 0) scale(1.08); }
    100% { transform: translate3d(0, 0, 0) scale(1); }
  }

  @keyframes driftReverse {
    0% { transform: translate3d(0, 0, 0) scale(1); }
    50% { transform: translate3d(-5%, 4%, 0) scale(1.06); }
    100% { transform: translate3d(0, 0, 0) scale(1); }
  }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(22px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @keyframes pulseGlow {
    0%, 100% { opacity: 0.35; transform: scale(0.96); }
    50% { opacity: 0.7; transform: scale(1.04); }
  }

  @keyframes starPop {
    0% { transform: scale(0.7); opacity: 0.5; }
    60% { transform: scale(1.18); }
    100% { transform: scale(1); opacity: 1; }
  }

  @keyframes scan {
    0% { transform: translateY(-100%); opacity: 0; }
    15% { opacity: 0.8; }
    85% { opacity: 0.8; }
    100% { transform: translateY(400%); opacity: 0; }
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  @keyframes shimmer {
    0% { transform: translateX(-120%); }
    100% { transform: translateX(120%); }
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

  .feedback-fade-up {
    animation: fadeUp 0.85s cubic-bezier(.2,.7,.2,1) both;
  }

  .feedback-fade-up-1 {
    animation: fadeUp 0.85s cubic-bezier(.2,.7,.2,1) .1s both;
  }

  .feedback-fade-up-2 {
    animation: fadeUp 0.85s cubic-bezier(.2,.7,.2,1) .2s both;
  }

  .feedback-fade-up-3 {
    animation: fadeUp 0.85s cubic-bezier(.2,.7,.2,1) .3s both;
  }

  .feedback-star-pop {
    animation: starPop .35s cubic-bezier(.2,.7,.2,1);
  }

  .feedback-scan {
    animation: scan 4s linear infinite;
  }

  .feedback-shimmer {
    animation: shimmer 1.8s ease-in-out infinite;
  }

  .feedback-spin {
    animation: spin .8s linear infinite;
  }

  .line-clamp-3 {
    display: -webkit-box;
    -webkit-line-clamp: 3;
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
   ICONS
   ──────────────────────────────────────────────────────────────── */

function ArrowRight() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M4 10h11" />
      <path d="m10.5 5.5 4.5 4.5-4.5 4.5" />
    </svg>
  );
}

function ArrowLeft() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M16 10H5" />
      <path d="m9.5 5.5-4.5 4.5 4.5 4.5" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="m4 10 4 4 8-8" />
    </svg>
  );
}

function SparkIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
    >
      <path d="M12 2.5 14 9l6.5 2-6.5 2-2 6.5-2-6.5-6.5-2 6.5-2L12 2.5Z" />
    </svg>
  );
}

/* ────────────────────────────────────────────────────────────────
   PAGE
   ──────────────────────────────────────────────────────────────── */

export default function FeedbackPage() {
  const params = useParams();
  const router = useRouter();

  const eventId = Number(params.eventId);

  const [eventTitle, setEventTitle] = useState('');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!eventId) return;

    const loadFeedback = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await api.get<FeedbackResponse>(
          `/feedback/events/${eventId}/my`,
        );

        setSubmitted(response.data.submitted);

        if (response.data.feedback) {
          setEventTitle(response.data.feedback.event.title);
          setRating(response.data.feedback.rating);
          setComment(response.data.feedback.comment ?? '');
        } else {
          const eventResponse = await api.get<{
            id: number;
            title: string;
          }>(`/events/${eventId}`);

          setEventTitle(eventResponse.data.title);
        }
      } catch (err) {
        console.error(err);
        setError('Unable to load feedback information.');
      } finally {
        setLoading(false);
      }
    };

    loadFeedback();
  }, [eventId]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (rating < 1 || rating > 5) {
      setError('Please select a rating from 1 to 5.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      setSuccess('');

      await api.post(`/feedback/events/${eventId}`, {
        rating,
        comment: comment.trim() || undefined,
      });

      setSubmitted(true);
      setSuccess('Feedback submitted successfully!');
    } catch (err: any) {
      console.error(err);

      if (err.response?.status === 409) {
        setSubmitted(true);
        setError('You have already submitted feedback for this event.');
      } else {
        setError(
          err.response?.data?.message || 'Failed to submit feedback.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const ratingLabels = [
    'We can do better',
    'It could be better',
    'It was good',
    'Great experience',
    'Absolutely loved it',
  ];

  /* ──────────────────────────────────────────────────────────────
     LOADING
     ────────────────────────────────────────────────────────────── */

  if (loading) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#03040B] text-white">
        <style dangerouslySetInnerHTML={{ __html: globalCss }} />

        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 h-[32rem] w-[32rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400/[0.06] blur-3xl"
        />

        <div className="relative flex flex-col items-center gap-6">
          <div className="relative h-16 w-16">
            <span className="absolute inset-0 rounded-full border border-white/[0.08]" />

            <span className="absolute inset-0 rounded-full border border-transparent border-t-cyan-300 border-r-violet-500 feedback-spin" />

            <span
              className="absolute inset-2 rounded-full border border-transparent border-r-violet-400 feedback-spin"
              style={{
                animationDirection: 'reverse',
                animationDuration: '1.4s',
              }}
            />

            <span className="absolute inset-5 rounded-full bg-cyan-300 shadow-[0_0_20px_rgba(103,232,249,0.8)]" />
          </div>

          <div className="text-center">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.42em] text-cyan-300/70">
              EventX
            </p>
            <p className="mt-2 font-mono text-[10px] font-bold uppercase tracking-[0.34em] text-white/30">
              Loading feedback
            </p>
          </div>
        </div>
      </main>
    );
  }

  /* ──────────────────────────────────────────────────────────────
     MAIN
     ────────────────────────────────────────────────────────────── */

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#03040B] text-white antialiased">
      <style dangerouslySetInnerHTML={{ __html: globalCss }} />

      {/* ═══════════════════════════════════════════════════════════
          BACKGROUND SYSTEM
      ═══════════════════════════════════════════════════════════ */}

      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="absolute left-[-14rem] top-[-16rem] h-[42rem] w-[42rem] rounded-full bg-cyan-400/[0.055] blur-3xl"
          style={{ animation: 'drift 26s ease-in-out infinite' }}
        />

        <div
          className="absolute right-[-15rem] top-[16rem] h-[44rem] w-[44rem] rounded-full bg-violet-500/[0.055] blur-3xl"
          style={{ animation: 'driftReverse 30s ease-in-out infinite' }}
        />

        <div
          className="absolute bottom-[-18rem] left-[25%] h-[38rem] w-[38rem] rounded-full bg-pink-500/[0.035] blur-3xl"
          style={{ animation: 'drift 34s ease-in-out infinite' }}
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

      {/* ═══════════════════════════════════════════════════════════
          NAVIGATION — logo matches login / dashboard
      ═══════════════════════════════════════════════════════════ */}

      <header className="relative z-50 mx-auto max-w-[110rem] px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8">
        <nav className="flex items-center justify-between rounded-2xl border border-white/[0.075] bg-white/[0.025] px-4 py-3 shadow-[0_20px_80px_-40px_rgba(0,0,0,0.8)] backdrop-blur-2xl sm:px-6">
          <Link
            href="/dashboard"
            className="group flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-4 focus-visible:ring-offset-[#03040B]"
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

            <span className="ml-1 hidden rounded-full border border-cyan-300/20 bg-cyan-300/[0.06] px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.24em] text-cyan-300/80 sm:inline-block">
              Feedback
            </span>
          </Link>

          <button
            type="button"
            onClick={() => router.back()}
            className="group inline-flex items-center gap-2 rounded-full border border-white/[0.10] bg-white/[0.04] px-4 py-2.5 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-white/55 transition-all duration-300 hover:border-cyan-300/30 hover:bg-cyan-300/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
          >
            <span className="transition-transform duration-300 group-hover:-translate-x-1">
              <ArrowLeft />
            </span>
            Back
          </button>
        </nav>
      </header>

      {/* ═══════════════════════════════════════════════════════════
          HERO
      ═══════════════════════════════════════════════════════════ */}

      <section className="relative z-10 mx-auto max-w-[110rem] px-5 pb-12 pt-12 sm:px-8 sm:pb-14 sm:pt-16">
        <div className="grid items-end gap-8 lg:grid-cols-[1fr_360px]">
          <div className="feedback-fade-up">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/[0.05] px-3 py-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.32em] text-cyan-300/80">
              <span className="relative flex h-2 w-2">
                <span className="absolute inset-0 rounded-full bg-cyan-300/40" />
                <span className="absolute inset-0 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.8)]" />
              </span>
              Post-event feedback
            </div>

            {/* Hero heading toned down */}
            <h1
              className="max-w-4xl font-black text-white"
              style={{
                ...display,
                fontSize: 'clamp(2.25rem, 5vw, 4.25rem)',
                lineHeight: 1.02,
                letterSpacing: '-0.05em',
              }}
            >
              Tell us how it felt.
            </h1>

            <p className="mt-7 max-w-2xl text-sm leading-7 text-white/50 sm:text-base">
              Your experience helps organizers understand what worked,
              what mattered, and what could make the next event even better.
            </p>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          MAIN CONTENT
      ═══════════════════════════════════════════════════════════ */}

      <section className="relative z-10 border-t border-white/[0.06]">
        <div className="mx-auto max-w-[110rem] px-5 py-12 sm:px-8 sm:py-16">
          <div className="mx-auto max-w-4xl">
            {/* ───────────────────────────────────────────────────
                SUBMITTED STATE
                ─────────────────────────────────────────────────── */}

            {submitted ? (
              <div className="feedback-fade-up-1 relative">
                {/* Rotating glow halo */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute -inset-[3px] rounded-[2.15rem] opacity-50 blur-xl"
                  style={{
                    background:
                      'conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.9) 334deg, #ffffff 357deg, transparent 360deg)',
                    animation: 'borderGlow 11s linear infinite',
                  }}
                />

                <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-[#131A33]/85 p-7 shadow-[0_40px_120px_-60px_rgba(0,0,0,0.9)] backdrop-blur-2xl sm:p-12">
                  {/* Rotating border light */}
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

                  <div
                    aria-hidden
                    className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/70 to-transparent"
                  />

                  <div
                    aria-hidden
                    className="pointer-events-none absolute left-1/2 top-[-8rem] h-72 w-72 -translate-x-1/2 rounded-full bg-cyan-300/[0.07] blur-3xl"
                  />

                  <div
                    aria-hidden
                    className="feedback-scan pointer-events-none absolute left-0 right-0 top-0 h-20 bg-gradient-to-b from-transparent via-cyan-300/[0.045] to-transparent"
                  />

                  <div className="relative mx-auto max-w-2xl text-center">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-cyan-300/25 bg-cyan-300/[0.10] text-cyan-200 shadow-[0_0_45px_-15px_rgba(103,232,249,0.8)]">
                      <CheckIcon />
                    </div>

                    <p className="mt-8 font-mono text-[9px] font-bold uppercase tracking-[0.42em] text-cyan-300/70">
                      Feedback received
                    </p>

                    <h2
                      className="mt-5 font-black text-white"
                      style={{
                        ...display,
                        fontSize: 'clamp(1.75rem, 3.5vw, 2.75rem)',
                        lineHeight: 1.05,
                        letterSpacing: '-0.045em',
                      }}
                    >
                      Thank you for
                      <br />
                      <span className="bg-gradient-to-r from-cyan-200 via-white to-violet-300 bg-clip-text font-bold italic text-transparent">
                        showing up.
                      </span>
                    </h2>

                    <p className="mx-auto mt-7 max-w-lg text-sm leading-7 text-white/50">
                      Your feedback has been recorded and is now available
                      to the event organizer. Every response helps shape
                      better experiences.
                    </p>

                    {/* Rating recap */}
                    {rating > 0 && (
                      <div className="mt-10">
                        <div className="flex justify-center gap-2">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <span
                              key={star}
                              aria-hidden
                              className={
                                'text-2xl transition sm:text-3xl ' +
                                (star <= rating
                                  ? 'text-cyan-300 drop-shadow-[0_0_12px_rgba(103,232,249,0.5)]'
                                  : 'text-white/[0.10]')
                              }
                            >
                              ★
                            </span>
                          ))}
                        </div>

                        <p className="mt-4 font-mono text-[9px] font-bold uppercase tracking-[0.34em] text-white/40">
                          {rating} / 5 · {ratingLabels[rating - 1]}
                        </p>
                      </div>
                    )}

                    {success && (
                      <div
                        role="status"
                        className="mx-auto mt-9 flex max-w-lg items-start gap-3 rounded-2xl border border-cyan-300/25 bg-cyan-300/[0.08] px-4 py-3 text-left text-sm text-cyan-100/90"
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-300/15 text-cyan-200">
                          <CheckIcon />
                        </span>

                        <span>{success}</span>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => router.push('/dashboard/my-events')}
                      className="group mt-10 inline-flex items-center gap-3 rounded-full border border-white/[0.10] bg-white/[0.04] px-5 py-3 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-white/60 transition-all duration-300 hover:border-cyan-300/30 hover:bg-cyan-300/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
                    >
                      Back to my events
                      <span className="transition-transform duration-300 group-hover:translate-x-1">
                        <ArrowRight />
                      </span>
                    </button>
                  </div>

                  {/* Decorative corner */}
                  <div
                    aria-hidden
                    className="absolute bottom-5 right-5 hidden h-16 w-16 opacity-40 sm:block"
                  >
                    <div className="absolute bottom-0 right-0 h-px w-16 bg-gradient-to-l from-cyan-300 to-transparent" />
                    <div className="absolute bottom-0 right-0 h-16 w-px bg-gradient-to-t from-cyan-300 to-transparent" />
                  </div>
                </div>
              </div>
            ) : (
              /* ─────────────────────────────────────────────────
                 FORM STATE
                 ───────────────────────────────────────────────── */

              <form
                onSubmit={handleSubmit}
                className="feedback-fade-up-1"
                noValidate
              >
                {/* ───────────────────────────────────────────────
                    RATING CARD
                   ─────────────────────────────────────────────── */}

                <div className="relative">
                  {/* Rotating glow halo */}
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -inset-[3px] rounded-[2.15rem] opacity-50 blur-xl"
                    style={{
                      background:
                        'conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.9) 334deg, #ffffff 357deg, transparent 360deg)',
                      animation: 'borderGlow 11s linear infinite',
                    }}
                  />

                  <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-[#131A33]/85 p-6 shadow-[0_35px_100px_-60px_rgba(0,0,0,0.9)] backdrop-blur-2xl sm:p-10">
                    {/* Rotating border light */}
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

                    <div
                      aria-hidden
                      className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent"
                    />

                    <div
                      aria-hidden
                      className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-violet-500/[0.06] blur-3xl"
                    />

                    <div className="relative">
                      <div className="flex items-center justify-between gap-4">
                        <p className="font-mono text-[9px] font-bold uppercase tracking-[0.38em] text-cyan-300/70">
                          [ 01 ] — The rating
                        </p>

                        <span className="font-mono text-[9px] font-bold uppercase tracking-[0.25em] text-white/30">
                          Required
                        </span>
                      </div>

                      <h2
                        className="mt-6 font-black text-white"
                        style={{
                          ...display,
                          fontSize: 'clamp(1.75rem, 3.5vw, 2.75rem)',
                          lineHeight: 1.05,
                          letterSpacing: '-0.045em',
                        }}
                      >
                        How was
                        <br />
                        <span className="bg-gradient-to-r from-white via-white/85 to-white/50 bg-clip-text font-bold italic text-transparent">
                          your experience?
                        </span>
                      </h2>

                      <p className="mt-5 max-w-xl text-sm leading-6 text-white/50">
                        Give us a quick signal about the event. It only takes
                        a second.
                      </p>

                      {/* Stars */}
                      <div className="mt-10">
                        <div
                          className="flex justify-center gap-2 sm:justify-start sm:gap-3"
                          role="radiogroup"
                          aria-label="Rating"
                        >
                          {[1, 2, 3, 4, 5].map((star) => {
                            const active = star <= rating;

                            return (
                              <button
                                key={star}
                                type="button"
                                role="radio"
                                aria-checked={star === rating}
                                aria-label={`Rate ${star} out of 5`}
                                onClick={() => {
                                  setRating(star);
                                  setError('');
                                }}
                                className={
                                  'group/star relative flex h-16 w-16 items-center justify-center rounded-2xl border transition-all duration-300 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60 sm:h-20 sm:w-20 ' +
                                  (active
                                    ? 'border-cyan-300/40 bg-cyan-300/[0.12] shadow-[0_15px_45px_-20px_rgba(103,232,249,0.85)]'
                                    : 'border-white/[0.12] bg-white/[0.035] hover:border-white/[0.22] hover:bg-white/[0.06]')
                                }
                              >
                                <span
                                  aria-hidden
                                  className={
                                    'text-3xl leading-none transition-all duration-300 sm:text-4xl ' +
                                    (active
                                      ? 'text-cyan-300 drop-shadow-[0_0_14px_rgba(103,232,249,0.65)] ' +
                                        (star === rating
                                          ? 'feedback-star-pop'
                                          : '')
                                      : 'text-white/[0.15] group-hover/star:text-white/30')
                                  }
                                >
                                  ★
                                </span>

                                {active && (
                                  <span
                                    aria-hidden
                                    className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(103,232,249,0.9)]"
                                  />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        <div className="mt-8 border-t border-white/[0.10] pt-6">
                          <p className="font-mono text-[9px] font-bold uppercase tracking-[0.38em] text-white/35">
                            {rating === 0
                              ? 'Select a rating'
                              : `${rating} of 5`}
                          </p>

                          <p
                            className={
                              'mt-3 text-2xl font-black italic tracking-[-0.03em] transition-all duration-500 ' +
                              (rating === 0
                                ? 'text-white/30'
                                : 'bg-gradient-to-r from-cyan-200 to-violet-300 bg-clip-text text-transparent')
                            }
                            style={display}
                          >
                            {rating === 0
                              ? 'Your rating helps us improve.'
                              : ratingLabels[rating - 1]}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ───────────────────────────────────────────────
                    COMMENT CARD
                   ─────────────────────────────────────────────── */}

                <div className="feedback-fade-up-2 relative mt-6">
                  {/* Rotating glow halo */}
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -inset-[3px] rounded-[2.15rem] opacity-50 blur-xl"
                    style={{
                      background:
                        'conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.9) 334deg, #ffffff 357deg, transparent 360deg)',
                      animation: 'borderGlow 11s linear infinite',
                    }}
                  />

                  <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-[#131A33]/85 p-6 shadow-[0_35px_100px_-60px_rgba(0,0,0,0.9)] backdrop-blur-2xl sm:p-10">
                    {/* Rotating border light */}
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

                    <div
                      aria-hidden
                      className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/50 to-transparent"
                    />

                    <div
                      aria-hidden
                      className="absolute -left-24 bottom-[-10rem] h-72 w-72 rounded-full bg-pink-500/[0.045] blur-3xl"
                    />

                    <div className="relative">
                      <div className="flex items-center justify-between gap-4">
                        <p className="font-mono text-[9px] font-bold uppercase tracking-[0.38em] text-violet-300/70">
                          [ 02 ] — In your words
                        </p>

                        <span className="rounded-full border border-white/[0.10] bg-white/[0.04] px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.24em] text-white/40">
                          Optional
                        </span>
                      </div>

                      <h2
                        className="mt-6 font-black text-white"
                        style={{
                          ...display,
                          fontSize: 'clamp(1.75rem, 3.5vw, 2.5rem)',
                          lineHeight: 1.05,
                          letterSpacing: '-0.045em',
                        }}
                      >
                        Anything
                        <br />
                        <span className="font-bold italic text-white/40">
                          to add?
                        </span>
                      </h2>

                      <div className="mt-8">
                        <label
                          htmlFor="comment"
                          className="mb-3 block font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-white/40"
                        >
                          Your comment
                        </label>

                        <textarea
                          id="comment"
                          value={comment}
                          onChange={(e) => setComment(e.target.value)}
                          maxLength={1000}
                          rows={7}
                          placeholder="What did you enjoy? What could be improved?"
                          className="w-full resize-none rounded-2xl border border-white/[0.12] bg-white/[0.04] px-5 py-4 text-sm leading-7 text-white outline-none transition-all duration-300 placeholder:text-white/30 hover:border-white/[0.20] focus:border-cyan-300/40 focus:bg-white/[0.06] focus:ring-4 focus:ring-cyan-300/[0.06]"
                        />

                        <div className="mt-3 flex items-center justify-between">
                          <p className="font-mono text-[8px] font-bold uppercase tracking-[0.22em] text-white/30">
                            Be honest. Be constructive.
                          </p>

                          <p className="font-mono text-[9px] font-bold uppercase tracking-[0.24em] text-white/35">
                            {comment.length} / 1000
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ───────────────────────────────────────────────
                    ERRORS / SUCCESS
                   ─────────────────────────────────────────────── */}

                {error && (
                  <div
                    role="alert"
                    className="mt-6 flex items-start gap-3 rounded-2xl border border-rose-300/25 bg-rose-300/[0.08] px-5 py-4 text-sm text-rose-100/85"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-rose-300/30 bg-rose-300/[0.12] text-[10px] font-bold text-rose-200">
                      !
                    </span>

                    <span>{error}</span>
                  </div>
                )}

                {success && (
                  <div
                    role="status"
                    className="mt-6 flex items-start gap-3 rounded-2xl border border-cyan-300/25 bg-cyan-300/[0.08] px-5 py-4 text-sm text-cyan-100/85"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-300/[0.15] text-cyan-200">
                      <CheckIcon />
                    </span>

                    <span>{success}</span>
                  </div>
                )}

                {/* ───────────────────────────────────────────────
                    SUBMIT
                   ─────────────────────────────────────────────── */}

                <div className="feedback-fade-up-3 mt-7">
                  <button
                    type="submit"
                    disabled={submitting || rating === 0}
                    className="group relative flex w-full items-center justify-center gap-3 overflow-hidden rounded-2xl border border-cyan-300/30 bg-gradient-to-r from-cyan-300/15 via-violet-400/15 to-pink-400/15 px-6 py-5 font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white shadow-[0_20px_70px_-30px_rgba(103,232,249,0.45)] transition-all duration-300 hover:-translate-y-0.5 hover:border-cyan-300/50 hover:from-cyan-300/25 hover:via-violet-400/25 hover:to-pink-400/25 hover:shadow-[0_25px_80px_-30px_rgba(103,232,249,0.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
                  >
                    {submitting ? (
                      <>
                        <span
                          aria-hidden
                          className="h-4 w-4 rounded-full border-2 border-white/20 border-t-cyan-300 feedback-spin"
                        />
                        Submitting feedback
                      </>
                    ) : rating === 0 ? (
                      'Select a rating first'
                    ) : (
                      <>
                        Submit feedback

                        <span className="transition-transform duration-300 group-hover:translate-x-1">
                          <ArrowRight />
                        </span>
                      </>
                    )}

                    {!submitting && rating > 0 && (
                      <span
                        aria-hidden
                        className="absolute inset-y-0 left-[-40%] w-[35%] -skew-x-12 bg-gradient-to-r from-transparent via-white/[0.14] to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-hover:feedback-shimmer"
                      />
                    )}
                  </button>

                  <div className="mt-5 flex items-center justify-center gap-2">
                    <span className="h-px w-8 bg-white/[0.10]" />

                    <p className="text-center font-mono text-[8px] font-bold uppercase tracking-[0.28em] text-white/35">
                      Your feedback stays between you and the organizer
                    </p>

                    <span className="h-px w-8 bg-white/[0.10]" />
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          FOOTER
      ═══════════════════════════════════════════════════════════ */}

      <footer className="relative z-10 border-t border-white/[0.06]">
        <div className="mx-auto max-w-[110rem] px-5 py-10 sm:px-8">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <p className="font-mono text-[9px] font-bold uppercase tracking-[0.32em] text-white/30">
              © 2026 EventX
            </p>

            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-gradient-to-r from-transparent to-cyan-300/30" />

              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.32em] text-white/30">
                Made for people who show up
              </p>

              <span className="h-px w-8 bg-gradient-to-l from-transparent to-violet-300/30" />
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}