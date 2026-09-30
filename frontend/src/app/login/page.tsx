'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';

import {
  LoginResponse,
  Organization,
  getDefaultRoute,
  saveAuth,
  saveOrganizations,
  setActiveOrganization,
} from '@/lib/auth';

interface LoginForm {
  email: string;
  password: string;
}

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
};

const globalCss = `
  @keyframes aurora {
    0%,100% { transform: translate3d(0,0,0) scale(1); }
    35%     { transform: translate3d(7%,-5%,0) scale(1.12); }
    70%     { transform: translate3d(-5%,6%,0) scale(.94); }
  }

  @keyframes orbit {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
  }

  @keyframes pulseGlow {
    0%, 100% { opacity: .35; transform: scale(1); }
    50%      { opacity: .9;  transform: scale(1.5); }
  }

  @keyframes shimmerSweep {
    0%   { transform: translateX(-130%); }
    100% { transform: translateX(130%); }
  }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(14px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .fade-up {
    animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) both;
  }

  .fade-up-1 {
    animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) .08s both;
  }

  .fade-up-2 {
    animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) .16s both;
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: .001ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: .001ms !important;
    }
  }
`;

function Arrow() {
  return (
    <span
      aria-hidden
      className="transition-transform duration-300 group-hover:translate-x-1"
    >
      ↗
    </span>
  );
}

export default function LoginPage() {
  const router = useRouter();

  const [form, setForm] = useState<LoginForm>({
    email: '',
    password: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (
    field: keyof LoginForm,
    value: string,
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    if (error) setError('');
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setError('');

    const email = form.email.trim().toLowerCase();
    const password = form.password;

    if (!email || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setLoading(true);

    try {
      const loginResponse = await api.post<LoginResponse>(
        '/auth/login',
        { email, password },
      );

      const { accessToken, user } = loginResponse.data;

      saveAuth(accessToken, user);

      const organizationResponse =
        await api.get<Organization[]>('/organizations/my');

      const organizations = organizationResponse.data;

      saveOrganizations(organizations);

      if (organizations.length > 0) {
        setActiveOrganization(organizations[0].id);
      }

      const destination = getDefaultRoute(user, organizations);

      router.replace(destination);
    } catch (err: unknown) {
      console.error('Login error:', err);

      if (
        typeof err === 'object' &&
        err !== null &&
        'response' in err
      ) {
        const axiosError = err as {
          response?: {
            data?: {
              message?: string | string[];
            };
          };
        };

        const message = axiosError.response?.data?.message;

        if (Array.isArray(message)) {
          setError(message.join(', '));
        } else if (message) {
          setError(message);
        } else {
          setError(
            'Login failed. Please check your credentials.',
          );
        }
      } else {
        setError('Unable to connect to the EventX server.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#03040B] text-white antialiased selection:bg-cyan-300/30 selection:text-white">
      <style dangerouslySetInnerHTML={{ __html: globalCss }} />

      {/* ============================================================
          GLOBAL BACKGROUND — same as landing
      ============================================================ */}

      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-10%,rgba(82,42,180,.32),transparent_38%),radial-gradient(circle_at_8%_30%,rgba(0,221,255,.12),transparent_25%),radial-gradient(circle_at_92%_45%,rgba(255,90,156,.11),transparent_25%)]" />

        <div
          className="absolute -left-64 -top-64 h-[46rem] w-[46rem] rounded-full bg-[radial-gradient(circle,rgba(124,58,237,.25),transparent_64%)] blur-3xl"
          style={{ animation: 'aurora 20s ease-in-out infinite' }}
        />

        <div
          className="absolute -right-72 top-[18%] h-[44rem] w-[44rem] rounded-full bg-[radial-gradient(circle,rgba(6,182,212,.18),transparent_64%)] blur-3xl"
          style={{
            animation: 'aurora 25s ease-in-out infinite reverse',
          }}
        />

        <div className="absolute inset-0 opacity-[.11] [background-image:linear-gradient(rgba(255,255,255,.12)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_at_top,#000_10%,transparent_72%)]" />

        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_0%,rgba(3,4,11,.2)_45%,#03040B_100%)]" />

        <div className="absolute inset-0 opacity-[.025] [background-image:repeating-linear-gradient(0deg,#fff_0_1px,transparent_1px_5px)]" />
      </div>

      {/* ============================================================
          HEADER — same as landing
      ============================================================ */}

      <header className="sticky top-0 z-50 px-4 pt-4 sm:px-8">
        <nav className="mx-auto flex max-w-7xl items-center justify-between rounded-2xl border border-white/10 bg-[#070914]/75 px-4 py-3 shadow-[0_20px_70px_-30px_rgba(0,0,0,.9)] backdrop-blur-2xl sm:px-6">
          <Link
            href="/"
            className="group flex items-center gap-2"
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
          </Link>

          <Link
            href="/"
            className="group inline-flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[.3em] text-white/45 transition hover:text-white"
          >
            <span className="transition-transform duration-300 group-hover:-translate-x-1">
              ←
            </span>
            Back to home
          </Link>
        </nav>
      </header>

      {/* ============================================================
          LOGIN AREA
      ============================================================ */}

      <section className="relative z-10 mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-20">
        <div className="grid items-center gap-16 lg:grid-cols-[1fr_460px]">
          {/* ======================================
              LEFT — BRANDING
          ====================================== */}

          <div className="hidden lg:block">
            <div className="fade-up inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/[.06] px-3 py-1.5 backdrop-blur-md">
              <span className="relative flex h-1.5 w-1.5">
                <span
                  aria-hidden
                  className="absolute inset-0 rounded-full bg-cyan-300"
                  style={{
                    animation: 'pulseGlow 2s ease-in-out infinite',
                  }}
                />
                <span className="relative h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(103,232,249,.9)]" />
              </span>

              <span className="font-mono text-[9px] font-bold uppercase tracking-[.32em] text-cyan-200/80">
                Secure workspace access
              </span>
            </div>

            <h1
              className="fade-up-1 mt-7 max-w-xl"
              style={display}
            >
              <span className="block text-5xl font-black leading-[1] tracking-[-.05em] text-white xl:text-6xl">
                Welcome back to
              </span>

              <span className="mt-2 block bg-[linear-gradient(100deg,#67e8f9_0%,#8b5cf6_48%,#f472b6_100%)] bg-clip-text text-5xl font-black italic leading-[1] tracking-[-.04em] text-transparent xl:text-6xl">
                EventX.
              </span>
            </h1>

            <p className="fade-up-2 mt-7 max-w-lg text-base leading-8 text-white/50">
              Access your events, organizations, registrations,
              attendance, feedback, certificates, and participant
              journey from one connected workspace.
            </p>

            <div className="fade-up-2 mt-10 grid max-w-lg grid-cols-3 gap-3">
              {[
                ['01', 'Events'],
                ['02', 'Attendance'],
                ['03', 'Certificates'],
              ].map(([number, label]) => (
                <div
                  key={number}
                  className="group rounded-2xl border border-white/[.08] bg-white/[.025] p-4 backdrop-blur-xl transition duration-500 hover:-translate-y-1 hover:border-cyan-300/25 hover:bg-white/[.045]"
                >
                  <p className="font-mono text-[9px] font-bold tracking-[.28em] text-cyan-300/70">
                    {number}
                  </p>

                  <p className="mt-3 font-mono text-[10px] font-bold uppercase tracking-[.22em] text-white/55">
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* ======================================
              RIGHT — LOGIN CARD
          ====================================== */}

          <div className="w-full">
            {/* Gradient border wrapper */}
            <div className="relative rounded-[2rem] bg-[linear-gradient(135deg,rgba(255,255,255,.35),rgba(255,255,255,.04)_28%,rgba(103,232,249,.25)_58%,rgba(139,92,246,.4))] p-px shadow-[0_40px_100px_-30px_rgba(0,0,0,.95)]">
              <div className="relative overflow-hidden rounded-[2rem] bg-[#070914]/95 p-6 backdrop-blur-2xl sm:p-8">
                {/* Scanlines */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 opacity-[.04] [background-image:repeating-linear-gradient(0deg,#fff_0_1px,transparent_1px_4px)]"
                />

                {/* Top glow */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(ellipse_at_top,rgba(103,232,249,.18),transparent_70%)]"
                />

                {/* Card heading */}
                <div className="relative mb-8">
                  <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl border border-cyan-300/25 bg-cyan-300/[.08]">
                    <span className="text-lg text-cyan-200">→</span>
                  </div>

                  <p className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[.24em] text-cyan-300/60">
                    Welcome back
                  </p>

                  <h2
                    className="text-3xl font-black tracking-[-.04em] text-white"
                    style={display}
                  >
                    Sign in to{" "}
                    <span className="bg-[linear-gradient(100deg,#67e8f9,#8b5cf6,#f472b6)] bg-clip-text text-transparent">
                      EventX
                    </span>
                  </h2>

                  <p className="mt-3 text-sm leading-6 text-white/40">
                    Enter your credentials to access your EventX
                    workspace.
                  </p>
                </div>

                {/* Error */}
                {error && (
                  <div
                    role="alert"
                    className="relative mb-5 flex items-start gap-3 rounded-xl border border-rose-300/25 bg-rose-300/[.08] px-4 py-3 text-sm leading-5 text-rose-100/85"
                  >
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-rose-300/30 bg-rose-300/15 text-[10px] font-bold text-rose-200">
                      !
                    </span>
                    <span>{error}</span>
                  </div>
                )}

                {/* Form */}
                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="relative space-y-5"
                >
                  {/* Email */}
                  <div>
                    <label
                      htmlFor="email"
                      className="mb-2 block font-mono text-[10px] font-bold uppercase tracking-[.22em] text-white/40"
                    >
                      Email
                    </label>

                    <input
                      id="email"
                      name="email"
                      type="email"
                      value={form.email}
                      onChange={(event) =>
                        handleChange('email', event.target.value)
                      }
                      placeholder="you@example.com"
                      autoComplete="email"
                      inputMode="email"
                      spellCheck={false}
                      disabled={loading}
                      className="h-12 w-full rounded-xl border border-white/[.09] bg-black/[.18] px-4 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-cyan-300/40 focus:bg-black/[.25] focus:ring-4 focus:ring-cyan-300/[.06] disabled:cursor-not-allowed disabled:opacity-60"
                    />
                  </div>

                  {/* Password */}
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <label
                        htmlFor="password"
                        className="font-mono text-[10px] font-bold uppercase tracking-[.22em] text-white/40"
                      >
                        Password
                      </label>

                      <span className="font-mono text-[9px] font-bold uppercase tracking-[.2em] text-white/25">
                        Secure authentication
                      </span>
                    </div>

                    <div className="relative">
                      <input
                        id="password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        value={form.password}
                        onChange={(event) =>
                          handleChange(
                            'password',
                            event.target.value,
                          )
                        }
                        placeholder="Enter your password"
                        autoComplete="current-password"
                        disabled={loading}
                        className="h-12 w-full rounded-xl border border-white/[.09] bg-black/[.18] px-4 pr-12 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-cyan-300/40 focus:bg-black/[.25] focus:ring-4 focus:ring-cyan-300/[.06] disabled:cursor-not-allowed disabled:opacity-60"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowPassword((value) => !value)
                        }
                        disabled={loading}
                        aria-label={
                          showPassword
                            ? 'Hide password'
                            : 'Show password'
                        }
                        className="absolute right-0 top-0 grid h-12 w-12 place-items-center text-white/25 transition hover:text-cyan-200/70 disabled:pointer-events-none"
                      >
                        {showPassword ? (
                          <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden
                          >
                            <path d="M3 3l18 18" />
                            <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                            <path d="M9.9 4.3A10.7 10.7 0 0 1 12 4c7 0 11 8 11 8a19.2 19.2 0 0 1-3.1 4.2" />
                            <path d="M6.2 6.2C3.1 8.1 1 12 1 12s4 8 11 8a10.9 10.9 0 0 0 3.4-.5" />
                          </svg>
                        ) : (
                          <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden
                          >
                            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Submit — gradient with shimmer */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="group relative mt-2 h-12 w-full overflow-hidden rounded-xl border border-cyan-200/40 bg-gradient-to-r from-cyan-300 via-cyan-400 to-violet-400 px-4 font-mono text-[10px] font-bold uppercase tracking-[.28em] text-[#031016] shadow-[0_0_45px_-12px_rgba(34,211,238,.8)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_0_60px_-8px_rgba(139,92,246,.9)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#03040B] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                  >
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      {loading ? (
                        <>
                          <span
                            aria-hidden
                            className="h-4 w-4 animate-spin rounded-full border-2 border-black/20 border-t-black"
                          />
                          Signing in...
                        </>
                      ) : (
                        <>
                          Sign in to EventX
                          <span className="transition-transform duration-300 group-hover:translate-x-1">
                            →
                          </span>
                        </>
                      )}
                    </span>

                    {!loading && (
                      <span
                        aria-hidden
                        className="absolute inset-y-0 left-0 w-1/2 -translate-x-[130%] skew-x-[-20deg] bg-white/60 blur-md group-hover:animate-[shimmerSweep_.7s_ease-out]"
                      />
                    )}
                  </button>
                </form>

                {/* Register */}
                <div className="relative mt-7 border-t border-white/[.08] pt-6 text-center">
                  <p className="text-sm text-white/35">
                    Don&apos;t have an EventX account?
                  </p>

                  <Link
                    href="/register"
                    className="group mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-300 transition hover:text-cyan-200"
                  >
                    Create an account
                    <span className="transition-transform duration-300 group-hover:translate-x-1">
                      ↗
                    </span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Security indicator */}
            <div className="mt-6 flex items-center justify-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300/70 shadow-[0_0_10px_rgba(110,231,183,.6)]" />

              <span className="font-mono text-[9px] font-bold uppercase tracking-[.28em] text-white/25">
                Secure EventX authentication
              </span>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}