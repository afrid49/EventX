
'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import api from '@/lib/api';
import type { LoginResponse } from '@/types/auth';

import {
  getDefaultRoute,
  saveAuth,
  saveOrganizations,
  setActiveOrganization,
} from '@/lib/auth';

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: '-0.03em',
};

const inputClass =
  'h-12 w-full rounded-xl border border-slate-300 bg-white pl-10 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400';

const labelClass = 'block text-sm font-medium text-slate-700';

const eyeBtnClass =
  'absolute right-0 top-0 grid h-12 w-12 place-items-center text-slate-400 transition hover:text-slate-700 disabled:pointer-events-none disabled:opacity-50';

function Arrow() {
  return (
    <span
      aria-hidden
      className="transition-transform duration-200 group-hover:translate-x-0.5"
    >
      →
    </span>
  );
}

function getResponseMessage(error: unknown): string | undefined {
  if (
    typeof error !== 'object' ||
    error === null ||
    !('response' in error)
  ) {
    return undefined;
  }

  const response = (
    error as {
      response?: {
        data?: {
          message?: string | string[];
        };
      };
    }
  ).response;

  const message = response?.data?.message;

  if (Array.isArray(message)) {
    return message.join(', ');
  }

  return typeof message === 'string' ? message : undefined;
}

export default function LoginPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    email: '',
    password: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);

  const [error, setError] = useState('');
  const [verificationRequired, setVerificationRequired] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [resendError, setResendError] = useState('');

  const handleChange = (field: 'email' | 'password', value: string) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setError('');
    setVerificationRequired(false);
    setResendMessage('');
    setResendError('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError('');
    setVerificationRequired(false);
    setResendMessage('');
    setResendError('');

    const email = form.email.trim().toLowerCase();
    const password = form.password;

    if (!email || !password) {
      setError('Please enter your email and password.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);

    try {
      const response = await api.post<LoginResponse>('/auth/login', {
        email,
        password,
      });

      const { user, organizations = [] } = response.data;

      saveAuth(response.data);
      saveOrganizations(organizations);

      if (user.role !== 'SUPER_ADMIN' && organizations.length > 0) {
        setActiveOrganization(organizations[0].id);
      }

      const destination = getDefaultRoute(user, organizations);

      router.replace(destination);
    } catch (err: unknown) {
      console.error('Login error:', err);

      const status =
        typeof err === 'object' &&
        err !== null &&
        'response' in err
          ? (
              err as {
                response?: { status?: number };
              }
            ).response?.status
          : undefined;

      const message = getResponseMessage(err);

      if (
        status === 403 &&
        message?.toLowerCase().includes('verify your email')
      ) {
        setError(
          'Your email address has not been verified. Please verify your email before signing in.',
        );
        setVerificationRequired(true);
      } else if (status === 401) {
        setError('Invalid email or password.');
      } else if (message) {
        setError(message);
      } else {
        setError(
          'Unable to connect to the EventX server. Please try again.',
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    const email = form.email.trim().toLowerCase();

    if (!email) {
      setResendError('Please enter your email address first.');
      return;
    }

    setResendLoading(true);
    setResendMessage('');
    setResendError('');

    try {
      await api.post('/auth/resend-verification', {
        email,
      });

      setResendMessage(
        'If this account exists and still needs verification, a new verification email has been requested. Please check your inbox and spam folder.',
      );
    } catch (err: unknown) {
      console.error('Resend verification error:', err);

      const message = getResponseMessage(err);

      setResendError(
        message ||
          'Unable to request a verification email right now. Please try again later.',
      );
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <main className="eventx relative min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 antialiased selection:bg-indigo-200">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[36rem] bg-[radial-gradient(ellipse_at_20%_0%,rgba(99,102,241,.14),transparent_55%),radial-gradient(ellipse_at_85%_10%,rgba(6,182,212,.14),transparent_50%)]"
      />

      <header className="sticky top-0 z-50 border-b border-indigo-900/60 bg-indigo-950">
        <div className="relative mx-auto flex h-16 max-w-7xl items-center justify-between px-6 sm:px-8">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <div className="absolute -top-16 left-1/4 h-32 w-64 bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,.35),transparent_70%)]" />
          </div>

          <Link
            href="/"
            className="relative group flex items-center gap-2"
            style={display}
          >
            <span className="relative grid h-9 w-9 place-items-center overflow-hidden rounded-xl border border-cyan-300/30 bg-cyan-400/10 shadow-[0_0_25px_rgba(34,211,238,.25)]">
              <span className="absolute inset-0 bg-[conic-gradient(from_0deg,transparent,#22d3ee,transparent_35%)] opacity-70 motion-safe:animate-[orbit_5s_linear_infinite]" />
              <span className="relative text-sm font-black text-cyan-300">
                X
              </span>
            </span>

            <span className="text-xl font-black tracking-[-.04em] text-white">
              Event<span className="text-cyan-300">X</span>
            </span>
          </Link>

          <div className="relative flex items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="px-3 py-2 text-sm font-medium text-indigo-200 transition hover:text-white"
            >
              Sign in
            </Link>

            <Link
              href="/register"
              className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-indigo-950 shadow-sm transition hover:bg-cyan-50 active:translate-y-px"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      <div className="relative z-10 flex items-center justify-center px-6 py-12 sm:py-16">
        <div className="w-full max-w-5xl">
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-indigo-900/10">
            <div className="h-1.5 bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-400" />

            <div className="border-b border-slate-100 px-6 py-8 text-center sm:px-10 sm:py-10">
              <p className="mb-2 text-sm font-medium text-indigo-600">
                Welcome back
              </p>

              <h1
                className="text-3xl leading-[1.1] tracking-[-.04em] text-slate-900 sm:text-4xl"
                style={display}
              >
                Sign in to{' '}
                <span className="bg-gradient-to-r from-indigo-600 to-cyan-500 bg-clip-text text-transparent">
                  EventX
                </span>
              </h1>

              <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-600">
                Access your events, registrations, attendance, and
                certificates.
              </p>
            </div>

            <div className="grid md:grid-cols-[0.85fr_1.15fr]">
              <div className="hidden border-r border-slate-100 bg-gradient-to-br from-indigo-50 via-white to-cyan-50 p-10 md:block">
                <p className="mb-3 text-sm font-medium text-indigo-600">
                  EventX platform
                </p>

                <h2
                  className="max-w-sm text-3xl leading-[1.1] tracking-[-.04em] text-slate-900"
                  style={display}
                >
                  Discover. Register. Attend.
                </h2>

                <p className="mt-4 max-w-sm text-sm leading-6 text-slate-600">
                  EventX brings event discovery, registration, QR check-in,
                  attendance tracking, feedback, and digital certificates
                  together.
                </p>

                <div className="mt-10 space-y-3">
                  {[
                    'Discover and register for events',
                    'Track attendance in real time',
                    'Collect feedback and certificates',
                  ].map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
                    >
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
                        ✓
                      </span>

                      <p className="text-sm font-medium text-slate-800">
                        {item}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-6 sm:p-10">
                {error && (
                  <div
                    role="alert"
                    className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-5 text-rose-700"
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-rose-600 text-[11px] font-bold text-white">
                        !
                      </span>

                      <span>{error}</span>
                    </div>

                    {verificationRequired && (
                      <div className="mt-4 border-t border-rose-200 pt-4">
                        <p className="mb-3 text-sm text-rose-700">
                          Didn't receive your verification email?
                        </p>

                        <button
                          type="button"
                          onClick={handleResendVerification}
                          disabled={resendLoading || loading}
                          className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {resendLoading ? (
                            <>
                              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                              Requesting email...
                            </>
                          ) : (
                            'Resend Verification Email'
                          )}
                        </button>

                        {resendMessage && (
                          <p
                            role="status"
                            className="mt-3 text-sm leading-5 text-emerald-700"
                          >
                            {resendMessage}
                          </p>
                        )}

                        {resendError && (
                          <p
                            role="alert"
                            className="mt-3 text-sm leading-5 text-rose-700"
                          >
                            {resendError}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <form
                  onSubmit={handleSubmit}
                  noValidate
                  aria-busy={loading}
                  className="space-y-5"
                >
                  <div>
                    <label htmlFor="email" className={`mb-2 ${labelClass}`}>
                      Email address
                    </label>

                    <div className="relative">
                      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden
                        >
                          <rect
                            x="2"
                            y="3.5"
                            width="12"
                            height="9"
                            rx="1.5"
                          />
                          <path d="M2.5 4.5L8 8.5L13.5 4.5" />
                        </svg>
                      </span>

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
                        disabled={loading || resendLoading}
                        required
                        className={`${inputClass} pr-4`}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <label htmlFor="password" className={labelClass}>
                        Password
                      </label>

                      <Link
                        href="/forgot-password"
                        className="text-sm font-medium text-indigo-600 transition hover:text-indigo-500"
                      >
                        Forgot password?
                      </Link>
                    </div>

                    <div className="relative">
                      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden
                        >
                          <rect
                            x="3.5"
                            y="7"
                            width="9"
                            height="6"
                            rx="1.5"
                          />
                          <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
                        </svg>
                      </span>

                      <input
                        id="password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        value={form.password}
                        onChange={(event) =>
                          handleChange('password', event.target.value)
                        }
                        placeholder="Enter your password"
                        autoComplete="current-password"
                        disabled={loading || resendLoading}
                        required
                        className={`${inputClass} pr-12`}
                      />

                      <button
                        type="button"
                        onClick={() => setShowPassword((value) => !value)}
                        disabled={loading || resendLoading}
                        aria-label={
                          showPassword ? 'Hide password' : 'Show password'
                        }
                        className={eyeBtnClass}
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

                  <button
                    type="submit"
                    disabled={loading || resendLoading}
                    className="group mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-[15px] font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <span
                          aria-hidden
                          className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                        />
                        Signing in...
                      </>
                    ) : (
                      <>
                        Sign in <Arrow />
                      </>
                    )}
                  </button>
                </form>

                <div className="mt-7 border-t border-slate-100 pt-6 text-center">
                  <p className="text-sm text-slate-600">
                    Don&apos;t have an EventX account?
                  </p>

                  <Link
                    href="/register"
                    className="group mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 transition hover:text-indigo-500"
                  >
                    Create an account <Arrow />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-center gap-2 text-sm text-slate-600">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Secure EventX authentication
          </div>

          <div className="mt-3 text-center">
            <Link
              href="/"
              className="text-sm text-slate-600 transition hover:text-slate-900"
            >
              ← Back to EventX
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
