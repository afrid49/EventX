
'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import { Eye, EyeOff, ArrowRight, Check } from 'lucide-react';

import api from '@/lib/api';
import type { RegisterResponse } from '@/types/auth';
import { registerSchema } from '@/lib/auth';

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: '-0.03em',
};

const inputClass =
  'h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400';

const labelClass = 'mb-2 block text-sm font-medium text-slate-700';

const eyeBtnClass =
  'absolute right-0 top-0 grid h-12 w-12 place-items-center text-slate-400 transition hover:text-slate-700 disabled:pointer-events-none disabled:opacity-50';

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const getErrorMessage = (error: unknown) => {
    if (axios.isAxiosError(error)) {
      const responseMessage = error.response?.data?.message;

      if (Array.isArray(responseMessage)) {
        return responseMessage.join(', ');
      }

      if (typeof responseMessage === 'string') {
        return responseMessage;
      }

      return 'Something went wrong. Please try again.';
    }

    if (error instanceof Error) {
      return error.message;
    }

    return 'Something went wrong. Please try again.';
  };

  const clearError = () => {
    if (error) setError('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError('');

    const validation = registerSchema.safeParse({
      name,
      email,
      password,
    });

    if (!validation.success) {
      setError(
        validation.error.issues[0]?.message ??
          'Please check your information.',
      );
      return;
    }

    if (!confirmPassword) {
      setError('Please confirm your password.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const response = await api.post<RegisterResponse>(
        '/auth/register',
        {
          name: name.trim(),
          email: email.trim(),
          password,
        },
      );

      const data = response.data;

      if (
        !data ||
        data.requiresEmailVerification !== true ||
        !data.user ||
        typeof data.user.email !== 'string'
      ) {
        throw new Error('Invalid registration response.');
      }

      router.replace(
        `/verify-email?sent=true&email=${encodeURIComponent(data.user.email)}`,
      );
    } catch (error) {
      console.error('Registration error:', error);
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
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
              <h1
                className="text-3xl leading-[1.1] tracking-[-.04em] text-slate-900 sm:text-4xl"
                style={display}
              >
                Create your{' '}
                <span className="bg-gradient-to-r from-indigo-600 to-cyan-500 bg-clip-text text-transparent">
                  account
                </span>
              </h1>

              <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-600">
                Join EventX and discover, manage, and participate in events
                through one connected platform.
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
                  One place for every event.
                </h2>

                <p className="mt-4 max-w-sm text-sm leading-6 text-slate-600">
                  Create experiences, manage organizations, and stay
                  connected with your community.
                </p>

                <div className="mt-10 space-y-3">
                  {[
                    'Discover and register for events',
                    'Create and manage organizations',
                    'Track attendance and certificates',
                  ].map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
                    >
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
                        <Check className="h-4 w-4" />
                      </span>
                      <p className="text-sm font-medium text-slate-800">
                        {item}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-6 sm:p-10">
                <form
                  onSubmit={handleSubmit}
                  aria-busy={loading}
                  className="space-y-5"
                >
                  <div>
                    <label htmlFor="name" className={labelClass}>
                      Full name
                    </label>
                    <input
                      id="name"
                      type="text"
                      value={name}
                      onChange={(event) => {
                        setName(event.target.value);
                        clearError();
                      }}
                      placeholder="Your full name"
                      autoComplete="name"
                      disabled={loading}
                      required
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="email" className={labelClass}>
                      Email address
                    </label>
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        clearError();
                      }}
                      placeholder="you@example.com"
                      autoComplete="email"
                      inputMode="email"
                      spellCheck={false}
                      disabled={loading}
                      required
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="password" className={labelClass}>
                      Password
                    </label>

                    <div className="relative">
                      <input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(event) => {
                          setPassword(event.target.value);
                          clearError();
                        }}
                        placeholder="••••••••"
                        autoComplete="new-password"
                        disabled={loading}
                        required
                        className={`${inputClass} pr-12`}
                      />

                      <button
                        type="button"
                        onClick={() => setShowPassword((value) => !value)}
                        disabled={loading}
                        aria-label={
                          showPassword ? 'Hide password' : 'Show password'
                        }
                        className={eyeBtnClass}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    <p className="mt-1.5 text-xs text-slate-500">
                      Use at least 8 characters.
                    </p>
                  </div>

                  <div>
                    <label htmlFor="confirmPassword" className={labelClass}>
                      Confirm password
                    </label>

                    <div className="relative">
                      <input
                        id="confirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(event) => {
                          setConfirmPassword(event.target.value);
                          clearError();
                        }}
                        placeholder="••••••••"
                        autoComplete="new-password"
                        disabled={loading}
                        required
                        className={`${inputClass} pr-12`}
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword((value) => !value)
                        }
                        disabled={loading}
                        aria-label={
                          showConfirmPassword
                            ? 'Hide password'
                            : 'Show password'
                        }
                        className={eyeBtnClass}
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-5 text-rose-700"
                    >
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-rose-600 text-[11px] font-bold text-white">
                        !
                      </span>
                      <span>{error}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-[15px] font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <span
                          aria-hidden
                          className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                        />
                        Creating account...
                      </>
                    ) : (
                      <>
                        Create account
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </>
                    )}
                  </button>

                  <p className="text-center text-xs leading-5 text-slate-600">
                    By creating an account, you agree to our{' '}
                    <Link
                      href="/terms"
                      className="font-medium text-indigo-600 hover:text-indigo-500"
                    >
                      Terms
                    </Link>{' '}
                    and{' '}
                    <Link
                      href="/privacy"
                      className="font-medium text-indigo-600 hover:text-indigo-500"
                    >
                      Privacy Policy
                    </Link>
                    .
                  </p>

                  <div className="border-t border-slate-100 pt-5 text-center">
                    <p className="text-sm text-slate-600">
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => router.push('/login')}
                        className="font-semibold text-indigo-600 transition hover:text-indigo-500"
                      >
                        Sign in
                      </button>
                    </p>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
