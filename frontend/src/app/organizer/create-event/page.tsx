'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';

/* ────────────────────────────────────────────────────────────────
   TYPOGRAPHY — matches login / dashboard
   ──────────────────────────────────────────────────────────────── */

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
};

const globalCss = `
  @keyframes drift {
    0%   { transform: translate3d(0,0,0) scale(1); }
    50%  { transform: translate3d(4%,-3%,0) scale(1.06); }
    100% { transform: translate3d(0,0,0) scale(1); }
  }

  @keyframes driftReverse {
    0%   { transform: translate3d(0,0,0) scale(1); }
    50%  { transform: translate3d(-4%,3%,0) scale(1.06); }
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

  @keyframes orbit {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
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
    to   { --glow-angle: 360deg; }
  }

  .fade-up   { animation: fadeUp .9s cubic-bezier(.2,.7,.2,1) both; }
  .fade-up-1 { animation: fadeUp .9s cubic-bezier(.2,.7,.2,1) .1s both; }
  .fade-up-2 { animation: fadeUp .9s cubic-bezier(.2,.7,.2,1) .2s both; }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: .001ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: .001ms !important;
    }
  }
`;

export default function CreateEventPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    title: '',
    description: '',
    location: '',
    image: '',
    startDate: '',
    endDate: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    setError('');
    setSuccess('');

    if (new Date(form.endDate) <= new Date(form.startDate)) {
      setError('End date must be after the start date.');
      return;
    }

    try {
      setLoading(true);

      await api.post('/events', {
        title: form.title,
        description: form.description,
        location: form.location || undefined,
        image: form.image || undefined,
        startDate: new Date(form.startDate).toISOString(),
        endDate: new Date(form.endDate).toISOString(),
      });

      setSuccess('Event created successfully!');

      setTimeout(() => {
        router.push('/organizer');
      }, 800);
    } catch (err: any) {
      console.error(err);

      setError(
        err?.response?.data?.message || 'Failed to create the event.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#03040B] text-white antialiased">
      <style dangerouslySetInnerHTML={{ __html: globalCss }} />

      {/* ═══════════════════════════════════════════════════════════
          Ambient background
      ═══════════════════════════════════════════════════════════ */}

      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div
          className="absolute left-[-14rem] top-[-16rem] h-[42rem] w-[42rem] rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.09),transparent_68%)] blur-3xl"
          style={{ animation: 'drift 30s ease-in-out infinite' }}
        />

        <div
          className="absolute right-[-15rem] top-[14rem] h-[44rem] w-[44rem] rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.09),transparent_68%)] blur-3xl"
          style={{ animation: 'driftReverse 34s ease-in-out infinite' }}
        />

        <div
          className="absolute bottom-[-18rem] left-[35%] h-[36rem] w-[36rem] rounded-full bg-[radial-gradient(circle,rgba(236,72,153,0.055),transparent_70%)] blur-3xl"
          style={{ animation: 'drift 38s ease-in-out infinite' }}
        />

        <div
          className="absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.025) 1px, transparent 1px)',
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
          Nav — logo matches login / dashboard
      ═══════════════════════════════════════════════════════════ */}

      <header className="relative z-50 mx-auto max-w-[110rem] px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8">
        <nav className="flex items-center justify-between rounded-2xl border border-white/[0.075] bg-white/[0.025] px-4 py-3 shadow-[0_20px_80px_-40px_rgba(0,0,0,0.8)] backdrop-blur-2xl sm:px-6">
          <Link
            href="/"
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

            <span className="ml-1 hidden rounded-full border border-cyan-300/15 bg-cyan-300/[0.05] px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-cyan-200/60 sm:block">
              New event
            </span>
          </Link>

          <Link
            href="/organizer"
            className="group inline-flex items-center gap-2 rounded-full border border-white/[0.10] bg-white/[0.04] px-4 py-2.5 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-white/55 transition-all duration-300 hover:border-cyan-300/30 hover:bg-cyan-300/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
          >
            <span
              aria-hidden
              className="inline-block transition-transform duration-500 group-hover:-translate-x-0.5"
            >
              ←
            </span>
            Workspace
          </Link>
        </nav>
      </header>

      {/* ═══════════════════════════════════════════════════════════
          Hero
      ═══════════════════════════════════════════════════════════ */}

      <section className="relative z-10 mx-auto max-w-[110rem] px-5 pb-14 pt-14 text-white sm:px-8 sm:pt-18 lg:pb-16 lg:pt-20">
        <div className="fade-up">
          <div className="inline-flex items-center gap-3 rounded-full border border-cyan-300/20 bg-cyan-300/[0.05] px-4 py-2 backdrop-blur-md">
            <span className="relative flex h-1.5 w-1.5">
              <span
                className="absolute inline-flex h-full w-full rounded-full bg-cyan-300"
                style={{
                  animation: 'pingSoft 2.4s cubic-bezier(0,0,0.2,1) infinite',
                }}
              />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.9)]" />
            </span>

            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.36em] text-cyan-200/80">
              Draft · Unsaved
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
              Draft a new event.
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-8 text-white/50">
            Set the scene, pick a date, and publish when it&apos;s ready.
            You can edit everything from the workspace later.
          </p>

          {/* Numbered steps preview */}
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/40">
            <span className="flex items-center gap-2">
              <span className="h-1 w-1 rounded-full bg-cyan-300 shadow-[0_0_6px_rgba(103,232,249,0.9)]" />
              01 · Identity
            </span>

            <span className="flex items-center gap-2">
              <span className="h-1 w-1 rounded-full bg-violet-300 shadow-[0_0_6px_rgba(167,139,250,0.9)]" />
              02 · Time &amp; place
            </span>

            <span className="flex items-center gap-2">
              <span className="h-1 w-1 rounded-full bg-pink-300 shadow-[0_0_6px_rgba(249,168,212,0.9)]" />
              03 · Publish
            </span>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          FORM
      ═══════════════════════════════════════════════════════════ */}

      <section className="relative z-10 border-t border-white/[0.06]">
        <div className="mx-auto max-w-[110rem] px-5 pb-24 pt-12 sm:px-8 sm:pb-28 sm:pt-16">
          <div className="mx-auto max-w-3xl">
            {/* Alerts */}
            {error && (
              <div
                role="alert"
                className="mb-8 flex items-start gap-3 rounded-2xl border border-rose-300/25 bg-rose-300/[0.08] px-5 py-4 text-sm text-rose-200 fade-up-1"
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

            {success && (
              <div
                role="status"
                className="mb-8 flex items-start gap-3 rounded-2xl border border-emerald-300/25 bg-emerald-300/[0.08] px-5 py-4 text-sm text-emerald-200 fade-up-1"
              >
                <span
                  aria-hidden
                  className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-300/15 text-[10px] font-bold text-emerald-200"
                >
                  ✓
                </span>
                <span>{success}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="fade-up-1" noValidate>
              {/* ═══════════════════════════════════════════════
                  SECTION 01 — Identity
              ═══════════════════════════════════════════════ */}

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

                <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-[#131A33]/85 shadow-[0_35px_100px_-60px_rgba(0,0,0,0.9)] backdrop-blur-2xl">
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
                    className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(103,232,249,0.7),transparent)]"
                  />

                  <div
                    aria-hidden
                    className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan-400/[0.06] blur-3xl"
                  />

                  <div className="relative px-6 py-9 sm:px-10 sm:py-10">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.4em] text-cyan-300/70">
                      [ 01 ] — Identity
                    </p>

                    <h2
                      className="mt-4 font-black text-white"
                      style={{
                        ...display,
                        fontSize: 'clamp(1.5rem, 3vw, 2.25rem)',
                        letterSpacing: '-0.045em',
                        lineHeight: 1.05,
                      }}
                    >
                      What are you{' '}
                      <span className="font-bold italic text-white/45">
                        putting on?
                      </span>
                    </h2>

                    {/* Title */}
                    <div className="mt-9">
                      <div className="mb-2 flex items-baseline justify-between">
                        <label
                          htmlFor="title"
                          className="block font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/55"
                        >
                          Title · required
                        </label>
                        <span
                          aria-hidden
                          className="font-mono text-[9px] font-bold uppercase tracking-[0.28em] text-white/30"
                        >
                          01
                        </span>
                      </div>

                      <input
                        id="title"
                        name="title"
                        type="text"
                        required
                        minLength={3}
                        value={form.title}
                        onChange={handleChange}
                        placeholder="e.g. AI & Future Science Expo 2026"
                        className="w-full rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-3 text-sm text-white outline-none transition-all duration-300 placeholder:text-white/30 hover:border-white/[0.20] focus:border-cyan-300/40 focus:bg-white/[0.06] focus:ring-4 focus:ring-cyan-300/[0.06]"
                      />
                    </div>

                    {/* Description */}
                    <div className="mt-7">
                      <div className="mb-2 flex items-baseline justify-between">
                        <label
                          htmlFor="description"
                          className="block font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/55"
                        >
                          Description · required
                        </label>
                        <span
                          aria-hidden
                          className="font-mono text-[9px] font-bold uppercase tracking-[0.28em] text-white/30"
                        >
                          02
                        </span>
                      </div>

                      <textarea
                        id="description"
                        name="description"
                        required
                        minLength={10}
                        rows={5}
                        value={form.description}
                        onChange={handleChange}
                        placeholder="Describe your event — what happens, who it's for, what to expect."
                        className="w-full resize-none rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-3 text-sm leading-6 text-white outline-none transition-all duration-300 placeholder:text-white/30 hover:border-white/[0.20] focus:border-cyan-300/40 focus:bg-white/[0.06] focus:ring-4 focus:ring-cyan-300/[0.06]"
                      />

                      <div className="mt-2 flex justify-end">
                        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-white/40">
                          {form.description.length} chars
                        </p>
                      </div>
                    </div>

                    {/* Image URL */}
                    <div className="mt-7">
                      <div className="mb-2 flex items-baseline justify-between">
                        <label
                          htmlFor="image"
                          className="block font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/55"
                        >
                          Cover image · optional
                        </label>
                        <span
                          aria-hidden
                          className="font-mono text-[9px] font-bold uppercase tracking-[0.28em] text-white/30"
                        >
                          03
                        </span>
                      </div>

                      <input
                        id="image"
                        name="image"
                        type="url"
                        value={form.image}
                        onChange={handleChange}
                        placeholder="https://example.com/event-image.jpg"
                        className="w-full rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-3 text-sm text-white outline-none transition-all duration-300 placeholder:text-white/30 hover:border-white/[0.20] focus:border-cyan-300/40 focus:bg-white/[0.06] focus:ring-4 focus:ring-cyan-300/[0.06]"
                      />

                      <p className="mt-2 text-xs leading-relaxed text-white/45">
                        Enter a publicly accessible image URL. This appears
                        on the event card and detail page.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* ═══════════════════════════════════════════════
                  SECTION 02 — Time & place
              ═══════════════════════════════════════════════ */}

              <div className="relative mt-6">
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

                <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-[#131A33]/85 shadow-[0_35px_100px_-60px_rgba(0,0,0,0.9)] backdrop-blur-2xl">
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
                    className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(139,92,246,0.7),transparent)]"
                  />

                  <div
                    aria-hidden
                    className="absolute -left-24 bottom-[-6rem] h-72 w-72 rounded-full bg-violet-500/[0.06] blur-3xl"
                  />

                  <div className="relative px-6 py-9 sm:px-10 sm:py-10">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.4em] text-violet-300/70">
                      [ 02 ] — Time &amp; place
                    </p>

                    <h2
                      className="mt-4 font-black text-white"
                      style={{
                        ...display,
                        fontSize: 'clamp(1.5rem, 3vw, 2.25rem)',
                        letterSpacing: '-0.045em',
                        lineHeight: 1.05,
                      }}
                    >
                      When and where
                    </h2>

                    {/* Location */}
                    <div className="mt-9">
                      <div className="mb-2 flex items-baseline justify-between">
                        <label
                          htmlFor="location"
                          className="block font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/55"
                        >
                          Location
                        </label>
                        <span
                          aria-hidden
                          className="font-mono text-[9px] font-bold uppercase tracking-[0.28em] text-white/30"
                        >
                          04
                        </span>
                      </div>

                      <input
                        id="location"
                        name="location"
                        type="text"
                        value={form.location}
                        onChange={handleChange}
                        placeholder="e.g. AIUB Auditorium, Dhaka"
                        className="w-full rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-3 text-sm text-white outline-none transition-all duration-300 placeholder:text-white/30 hover:border-white/[0.20] focus:border-cyan-300/40 focus:bg-white/[0.06] focus:ring-4 focus:ring-cyan-300/[0.06]"
                      />
                    </div>

                    {/* Date range */}
                    <div className="mt-7 grid gap-6 sm:grid-cols-2">
                      <div>
                        <div className="mb-2 flex items-baseline justify-between">
                          <label
                            htmlFor="startDate"
                            className="block font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/55"
                          >
                            Starts · required
                          </label>
                          <span
                            aria-hidden
                            className="font-mono text-[9px] font-bold uppercase tracking-[0.28em] text-white/30"
                          >
                            05
                          </span>
                        </div>

                        <input
                          id="startDate"
                          name="startDate"
                          type="datetime-local"
                          required
                          value={form.startDate}
                          onChange={handleChange}
                          className="w-full rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-3 text-sm text-white outline-none transition-all duration-300 hover:border-white/[0.20] focus:border-cyan-300/40 focus:bg-white/[0.06] focus:ring-4 focus:ring-cyan-300/[0.06] [color-scheme:dark]"
                        />
                      </div>

                      <div>
                        <div className="mb-2 flex items-baseline justify-between">
                          <label
                            htmlFor="endDate"
                            className="block font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/55"
                          >
                            Ends · required
                          </label>
                          <span
                            aria-hidden
                            className="font-mono text-[9px] font-bold uppercase tracking-[0.28em] text-white/30"
                          >
                            06
                          </span>
                        </div>

                        <input
                          id="endDate"
                          name="endDate"
                          type="datetime-local"
                          required
                          value={form.endDate}
                          onChange={handleChange}
                          className="w-full rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-3 text-sm text-white outline-none transition-all duration-300 hover:border-white/[0.20] focus:border-cyan-300/40 focus:bg-white/[0.06] focus:ring-4 focus:ring-cyan-300/[0.06] [color-scheme:dark]"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* ═══════════════════════════════════════════════
                  SECTION 03 — Publish note
              ═══════════════════════════════════════════════ */}

              <div className="relative mt-6 overflow-hidden rounded-3xl border border-cyan-300/25 bg-cyan-300/[0.06] px-6 py-6 sm:px-8">
                <div
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent"
                />

                <div className="flex items-start gap-4">
                  <span
                    aria-hidden
                    className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cyan-300/15 text-[11px] font-bold text-cyan-200"
                  >
                    ◈
                  </span>

                  <div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-cyan-200">
                      Heads up
                    </p>

                    <p className="mt-2 text-sm leading-relaxed text-white/60">
                      New events are saved as{' '}
                      <span className="font-medium text-white/90">
                        drafts
                      </span>
                      . You can review and publish from the workspace once
                      you&apos;re happy with it.
                    </p>
                  </div>
                </div>
              </div>

              {/* ═══════════════════════════════════════════════
                  Submit
              ═══════════════════════════════════════════════ */}

              <div className="mt-10 flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-end">
                <button
                  type="button"
                  onClick={() => router.push('/organizer')}
                  disabled={loading}
                  className="group inline-flex items-center justify-center gap-2 rounded-full border border-white/[0.10] bg-white/[0.03] px-5 py-3 font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white/60 transition-all duration-300 hover:border-white/[0.20] hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span
                    aria-hidden
                    className="inline-block transition-transform duration-500 group-hover:-translate-x-1"
                  >
                    ←
                  </span>
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={loading}
                  className="group relative flex w-full items-center justify-center gap-3 overflow-hidden rounded-full border border-cyan-300/30 bg-gradient-to-r from-cyan-300/15 via-violet-400/15 to-pink-400/15 px-6 py-3.5 font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white shadow-[0_0_45px_-12px_rgba(34,211,238,0.8)] transition-all duration-300 hover:-translate-y-0.5 hover:border-cyan-300/50 hover:from-cyan-300/25 hover:via-violet-400/25 hover:to-pink-400/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 sm:w-auto"
                >
                  {loading ? (
                    <>
                      <span
                        aria-hidden
                        className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/25 border-t-cyan-300"
                      />
                      Creating event
                    </>
                  ) : (
                    <>
                      Create event
                      <span
                        aria-hidden
                        className="transition-transform duration-500 group-hover:translate-x-1"
                      >
                        →
                      </span>
                    </>
                  )}

                  {!loading && (
                    <span
                      aria-hidden
                      className="absolute inset-y-0 left-[-40%] w-[35%] -skew-x-12 bg-gradient-to-r from-transparent via-white/[0.14] to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    />
                  )}
                </button>
              </div>

              {/* Subtext */}
              <p className="mt-8 text-center font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white/40">
                Drafts are private · Only you can see them
              </p>
            </form>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          Footer
      ═══════════════════════════════════════════════════════════ */}

      <footer className="relative z-10 border-t border-white/[0.06]">
        <div className="mx-auto max-w-[110rem] px-5 py-10 sm:px-8">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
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
            </Link>

            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white/30">
              Draft · Not yet published
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}