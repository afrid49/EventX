'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';

import api from '@/lib/api';
import {
  AuthResponse,
  loginSchema,
  saveAuth,
} from '@/lib/auth';

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
};

const globalCss = `
  html {
    scroll-behavior: smooth;
  }

  @keyframes aurora {
    0%, 100% {
      transform: translate3d(0, 0, 0) scale(1);
    }

    35% {
      transform: translate3d(7%, -5%, 0) scale(1.12);
    }

    70% {
      transform: translate3d(-5%, 6%, 0) scale(.94);
    }
  }

  @keyframes pulse {
    0%, 100% {
      transform: scale(1);
      opacity: .3;
    }

    50% {
      transform: scale(1.35);
      opacity: .7;
    }
  }

  @keyframes shimmer {
    0% {
      transform: translateX(-130%);
    }

    100% {
      transform: translateX(130%);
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

  @keyframes scan {
    0% {
      transform: translateY(-120%);
      opacity: 0;
    }

    12% {
      opacity: 1;
    }

    88% {
      opacity: 1;
    }

    100% {
      transform: translateY(520%);
      opacity: 0;
    }
  }

  /* ============================================================
     ROTATING BORDER GLOW
     A single point of light that travels around the card border,
     completes the loop, and ends exactly where it started.
  ============================================================ */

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

  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation-duration: .001ms !important;
      animation-iteration-count: 1 !important;
      scroll-behavior: auto !important;
      transition-duration: .001ms !important;
    }
  }
`;

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError('');

    const validation = loginSchema.safeParse({
      email,
      password,
    });

    if (!validation.success) {
      setError(
        validation.error.issues[0]?.message ||
          'Please enter valid login details.',
      );

      return;
    }

    setLoading(true);

    try {
      const response = await api.post<AuthResponse>(
        '/auth/login',
        validation.data,
      );

      saveAuth(response.data);

      const role = response.data.user.role;

      if (role === 'ADMIN') {
        router.push('/admin');
      } else if (role === 'ORGANIZER') {
        router.push('/organizer');
      } else {
        router.push('/dashboard');
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const backendMessage = error.response?.data?.message;

        setError(
          Array.isArray(backendMessage)
            ? backendMessage.join(', ')
            : backendMessage || 'Invalid email or password.',
        );
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#03040B] text-white antialiased selection:bg-cyan-300/30 selection:text-white">
      <style dangerouslySetInnerHTML={{ __html: globalCss }} />

      {/* ================================================================
          AMBIENT BACKGROUND
      ================================================================ */}

      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-10%,rgba(82,42,180,.28),transparent_38%),radial-gradient(circle_at_8%_40%,rgba(0,221,255,.10),transparent_26%),radial-gradient(circle_at_92%_50%,rgba(255,90,156,.09),transparent_26%)]" />

        <div
          className="absolute -left-64 -top-64 h-[46rem] w-[46rem] rounded-full bg-[radial-gradient(circle,rgba(124,58,237,.25),transparent_64%)] blur-3xl"
          style={{
            animation: 'aurora 20s ease-in-out infinite',
          }}
        />

        <div
          className="absolute -right-72 top-[18%] h-[44rem] w-[44rem] rounded-full bg-[radial-gradient(circle,rgba(6,182,212,.17),transparent_64%)] blur-3xl"
          style={{
            animation: 'aurora 25s ease-in-out infinite reverse',
          }}
        />

        <div
          className="absolute bottom-[-15rem] left-[35%] h-[36rem] w-[36rem] rounded-full bg-[radial-gradient(circle,rgba(236,72,153,.10),transparent_65%)] blur-3xl"
          style={{
            animation: 'aurora 30s ease-in-out infinite',
          }}
        />

        <div
          className="absolute inset-0 opacity-[.10]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.12) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
            maskImage:
              'radial-gradient(ellipse 100% 75% at 50% 0%, #000 10%, transparent 75%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 100% 75% at 50% 0%, #000 10%, transparent 75%)',
          }}
        />

        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_0%,rgba(3,4,11,.15)_45%,#03040B_100%)]" />

        <div className="absolute inset-0 opacity-[.018] [background-image:repeating-linear-gradient(0deg,#fff_0_1px,transparent_1px_5px)]" />
      </div>

      {/* ================================================================
          NAVIGATION
      ================================================================ */}

      <header className="relative z-50 px-4 pt-4 sm:px-8">
        <nav className="mx-auto flex max-w-7xl items-center justify-between rounded-2xl border border-white/10 bg-[#070914]/75 px-4 py-3 shadow-[0_20px_70px_-30px_rgba(0,0,0,.9)] backdrop-blur-2xl sm:px-6">
          <Link
            href="/"
            className="group flex items-center gap-2"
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

            <span className="text-xl font-black tracking-[-.04em]">
              Event<span className="text-cyan-300">X</span>
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="hidden text-sm text-white/40 sm:block">
              New to EventX?
            </span>

            <Link
              href="/register"
              className="group relative overflow-hidden rounded-full border border-cyan-200/30 bg-cyan-300 px-4 py-2 text-sm font-bold text-[#031016] shadow-[0_0_30px_-5px_rgba(34,211,238,.7)] transition hover:-translate-y-0.5 hover:shadow-[0_0_42px_-4px_rgba(34,211,238,.9)]"
            >
              <span className="relative z-10">
                Create account <span>↗</span>
              </span>

              <span className="absolute inset-y-0 left-0 w-1/2 -translate-x-[130%] skew-x-[-20deg] bg-white/60 blur-md group-hover:animate-[shimmer_.7s_ease-out]" />
            </Link>
          </div>
        </nav>
      </header>

      {/* ================================================================
          MAIN
      ================================================================ */}

      <div className="relative z-10 flex min-h-[calc(100vh-5.5rem)] items-center px-6 py-12 sm:px-8 lg:py-16">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-16 lg:grid-cols-[1fr_.8fr]">

          {/* ============================================================
              LEFT CONTENT
          ============================================================ */}

          <section className="hidden lg:block">
            <div className="max-w-xl">

              {/* Status */}

              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-200/15 bg-cyan-200/[.06] px-3 py-1.5 shadow-[inset_0_1px_rgba(255,255,255,.08)] backdrop-blur-xl">
                <span className="relative flex h-2 w-2">
                  <span
                    className="absolute inset-0 rounded-full bg-cyan-300"
                    style={{
                      animation: 'pulse 2s infinite',
                    }}
                  />

                  <span className="relative h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_12px_3px_rgba(103,232,249,.7)]" />
                </span>

                <span className="font-mono text-[10px] font-bold uppercase tracking-[.24em] text-cyan-100/70">
                  EventX / Event Management Platform
                </span>
              </div>

              {/* Heading */}

              <h1
                className="mt-7 text-6xl font-black leading-[.94] tracking-[-.065em] xl:text-6xl"
                style={display}
              >
                <span className="bg-[linear-gradient(180deg,#fff_0%,#dce7ff_55%,#8da8d9_100%)] bg-clip-text text-transparent">
                  Everything Around
                </span>
                <br />
                <span className="bg-[linear-gradient(100deg,#67e8f9_0%,#8b5cf6_48%,#f472b6_100%)] bg-clip-text text-transparent">
                  your events.
                </span>
              </h1>

              <p className="mt-7 max-w-lg text-base leading-7 text-white/45">
                Sign in to EventX to discover events, manage your
                registrations, access your QR check-in pass, submit
                feedback after attendance, and receive your digital
                certificates.
              </p>
            </div>
          </section>

          {/* ============================================================
              LOGIN CARD
          ============================================================ */}

          <section className="flex w-full justify-center">
            <div className="w-full max-w-md">
              <div className="relative">

                {/* Card glow */}

                <div
                  aria-hidden
                  className="absolute -inset-8 rounded-[3rem] bg-[radial-gradient(circle_at_50%_20%,rgba(103,232,249,.14),transparent_55%)] blur-3xl"
                />

                {/* ======================================================
                    TRAVELLING LIGHT HALO
                    Soft blurred aura of the same point of light,
                    sitting just behind the card so it bleeds around
                    the edges as it circles the border.
                ====================================================== */}

                <div
                  aria-hidden
                  className="pointer-events-none absolute -inset-[3px] rounded-[2.25rem] opacity-70 blur-2xl"
                  style={{
                    background:
                      'conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.9) 334deg, #ffffff 357deg, transparent 360deg)',
                    animation: 'borderGlow 4s linear infinite',
                  }}
                />

                {/* LIGHTER CARD SURFACE */}

                <div className="relative overflow-hidden rounded-[2rem] border border-white/20 bg-[#232B4A]/90 p-7 shadow-[0_40px_120px_-40px_rgba(0,0,0,.95)] backdrop-blur-2xl sm:p-9">

                  {/* ==================================================
                      ROTATING BORDER LIGHT
                      One glowing point that starts at a fixed spot,
                      travels the full border, and returns to the
                      exact same point — looping seamlessly.
                  ================================================== */}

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
                      animation: 'borderGlow 4s linear infinite',
                    }}
                  />

                  {/* Top gradient */}

                  <div
                    aria-hidden
                    className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(103,232,249,.7),rgba(139,92,246,.7),rgba(244,114,182,.5),transparent)]"
                  />

                  {/* Corner glow */}

                  <div
                    aria-hidden
                    className="absolute -right-28 -top-28 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(103,232,249,.18),transparent_68%)] blur-2xl"
                  />

                  <div className="relative">

                    {/* Mobile logo */}

                    <div className="mb-8 flex items-center justify-between lg:hidden">
                      <Link
                        href="/"
                        className="text-xl font-black tracking-[-.04em]"
                        style={display}
                      >
                        Event<span className="text-cyan-300">X</span>
                      </Link>

                      <span className="font-mono text-[8px] uppercase tracking-[.25em] text-white/40">
                        Secure access
                      </span>
                    </div>

                    {/* Heading */}

                    <div>
                      <p className="font-mono text-[9px] font-bold uppercase tracking-[.3em] text-cyan-200/70">
                        / sign in
                      </p>

                      <h2
                        className="mt-3 text-4xl font-black leading-none tracking-[-.05em]"
                        style={display}
                      >
                        <span className="bg-[linear-gradient(180deg,#fff,#dce7ff_60%,#9db2df)] bg-clip-text text-transparent">
                          Access EventX
                        </span>
                      </h2>

                      <p className="mt-3 text-sm leading-6 text-white/55">
                        Sign in to manage your events, registrations,
                        check-ins, feedback, and certificates.
                      </p>
                    </div>

                    {/* Error */}

                    {error && (
                      <div
                        role="alert"
                        className="mt-6 flex items-start gap-3 rounded-xl border border-rose-300/30 bg-rose-300/[.10] px-4 py-3 text-sm text-rose-100/90 backdrop-blur-md"
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-rose-300/30 bg-rose-300/15 text-[10px] font-bold text-rose-200">
                          !
                        </span>

                        <span className="leading-5">
                          {error}
                        </span>
                      </div>
                    )}

                    {/* Form */}

                    <form
                      onSubmit={handleSubmit}
                      noValidate
                      className="mt-7 space-y-5"
                    >
                      {/* Email */}

                      <div>
                        <label
                          htmlFor="email"
                          className="mb-2 block font-mono text-[9px] font-bold uppercase tracking-[.22em] text-white/55"
                        >
                          Email address
                        </label>

                        <div className="group relative">
                          <input
                            id="email"
                            name="email"
                            type="email"
                            value={email}
                            onChange={(event) => {
                              setEmail(event.target.value);

                              if (error) {
                                setError('');
                              }
                            }}
                            placeholder="Enter Your Email"
                            autoComplete="email"
                            inputMode="email"
                            spellCheck={false}
                            aria-invalid={Boolean(error)}
                            className="w-full rounded-xl border border-white/15 bg-white/[.08] px-4 py-3.5 text-sm text-white outline-none placeholder:text-white/30 transition duration-300 focus:border-cyan-300/50 focus:bg-white/[.10] focus:ring-2 focus:ring-cyan-300/15"
                          />

                          <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-white/30 transition group-focus-within:text-cyan-200/80">
                            <svg
                              width="17"
                              height="17"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.6"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden
                            >
                              <rect
                                x="3"
                                y="5"
                                width="18"
                                height="14"
                                rx="2"
                              />

                              <path d="m3 7 9 6 9-6" />
                            </svg>
                          </span>
                        </div>
                      </div>

                      {/* Password */}

                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <label
                            htmlFor="password"
                            className="block font-mono text-[9px] font-bold uppercase tracking-[.22em] text-white/55"
                          >
                            Password
                          </label>
                        </div>

                        <div className="group relative">
                          <input
                            id="password"
                            name="password"
                            type={
                              showPassword ? 'text' : 'password'
                            }
                            value={password}
                            onChange={(event) => {
                              setPassword(event.target.value);

                              if (error) {
                                setError('');
                              }
                            }}
                            placeholder="Enter your password"
                            autoComplete="current-password"
                            aria-invalid={Boolean(error)}
                            className="w-full rounded-xl border border-white/15 bg-white/[.06] px-4 py-3.5 pr-12 text-sm text-white outline-none placeholder:text-white/30 transition duration-300 focus:border-cyan-300/50 focus:bg-white/[.10] focus:ring-2 focus:ring-cyan-300/15"
                          />

                          <button
                            type="button"
                            onClick={() =>
                              setShowPassword((value) => !value)
                            }
                            aria-label={
                              showPassword
                                ? 'Hide password'
                                : 'Show password'
                            }
                            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-white/40 transition hover:text-white/80 focus-visible:outline-none"
                          >
                            {showPassword ? (
                              <svg
                                width="18"
                                height="18"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden
                              >
                                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />

                                <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />

                                <line
                                  x1="1"
                                  y1="1"
                                  x2="23"
                                  y2="23"
                                />
                              </svg>
                            ) : (
                              <svg
                                width="18"
                                height="18"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden
                              >
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />

                                <circle
                                  cx="12"
                                  cy="12"
                                  r="3"
                                />
                              </svg>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Submit */}

                      <button
                        type="submit"
                        disabled={loading}
                        className="group relative mt-2 w-full overflow-hidden rounded-xl bg-white px-4 py-3.5 text-sm font-bold text-[#05060b] shadow-[0_0_45px_-12px_rgba(103,232,249,.8)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_0_60px_-8px_rgba(103,232,249,.75)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#232B4A] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                      >
                        <span className="relative z-10 flex items-center justify-center gap-2">
                          {loading ? (
                            <>
                              <span
                                aria-hidden
                                className="h-4 w-4 animate-spin rounded-full border-2 border-black/20 border-t-black"
                              />

                              Signing you in…
                            </>
                          ) : (
                            <>
                              Enter EventX

                              <span className="transition-transform duration-300 group-hover:translate-x-1">
                                →
                              </span>
                            </>
                          )}
                        </span>

                        {!loading && (
                          <span
                            aria-hidden
                            className="absolute inset-y-0 left-0 w-1/3 -translate-x-[150%] skew-x-[-20deg] bg-cyan-200/70 blur-md transition-transform duration-700 group-hover:translate-x-[450%]"
                          />
                        )}
                      </button>
                    </form>

                    {/* Divider */}

                    <div className="mt-7 flex items-center gap-3">
                      <span className="h-px flex-1 bg-white/15" />

                      <span className="font-mono text-[8px] uppercase tracking-[.25em] text-white/35">
                        New to EventX?
                      </span>

                      <span className="h-px flex-1 bg-white/15" />
                    </div>

                    {/* Register */}

                    <Link
                      href="/register"
                      className="group mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[.05] px-4 py-3.5 text-sm font-semibold text-white/85 transition duration-300 hover:-translate-y-0.5 hover:border-cyan-200/30 hover:bg-cyan-200/[.08] hover:text-white"
                    >
                      Create your account

                      <span className="transition-transform duration-300 group-hover:translate-x-1">
                        ↗
                      </span>
                    </Link>

                    {/* Security indicator */}

                    <div className="mt-6 flex items-center justify-center gap-2">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inset-0 rounded-full bg-emerald-300 opacity-50" />

                        <span className="relative h-2 w-2 rounded-full bg-emerald-300" />
                      </span>

                      <span className="font-mono text-[8px] uppercase tracking-[.22em] text-white/35">
                        Secure authentication
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <p className="mt-6 text-center font-mono text-[8px] uppercase tracking-[.25em] text-white/20">
                © 2026 EventX · Built for people who show up.
              </p>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

/* ======================================================================
   FEATURE CARD
====================================================================== */

function FeatureCard({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-white/8 bg-white/[.025] p-4 transition duration-300 hover:-translate-y-1 hover:border-cyan-200/20 hover:bg-white/[.045]">
      <div className="absolute -right-8 -top-8 h-20 w-20 rounded-full bg-cyan-300/10 blur-2xl opacity-0 transition group-hover:opacity-100" />

      <div className="relative">
        <span className="font-mono text-[8px] tracking-[.25em] text-cyan-200/45">
          {number}
        </span>

        <p className="mt-3 text-sm font-bold tracking-tight text-white/90">
          {title}
        </p>

        <p className="mt-1 text-[10px] leading-4 text-white/30">
          {description}
        </p>
      </div>
    </div>
  );
}

/* ======================================================================
   EVENT WORKFLOW STEP
====================================================================== */

function WorkflowStep({
  number,
  label,
  active = false,
}: {
  number: string;
  label: string;
  active?: boolean;
}) {
  return (
    <div
      className={`rounded-lg border p-2.5 ${
        active
          ? 'border-cyan-300/20 bg-cyan-300/[.06]'
          : 'border-white/8 bg-white/[.025]'
      }`}
    >
      <p
        className={`font-mono text-[7px] tracking-[.2em] ${
          active ? 'text-cyan-200/70' : 'text-white/20'
        }`}
      >
        {number}
      </p>

      <p
        className={`mt-1.5 text-[9px] font-semibold leading-3 ${
          active ? 'text-cyan-100/80' : 'text-white/35'
        }`}
      >
        {label}
      </p>
    </div>
  );
}