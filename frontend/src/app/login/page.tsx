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
  email: email.trim(),
  password,
});

if (!validation.success) {
  setError(
    validation.error.issues[0]?.message ||
      'Please enter a valid email and password.',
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

  const user = response.data.user;
  const organizations = response.data.organizations ?? [];

  /*
   * Platform-level role.
   * SUPER_ADMIN is the only elevated platform role.
   */
  if (user.role === 'SUPER_ADMIN') {
    router.replace('/admin');
    return;
  }

  /*
   * Organization roles are separate from User.role.
   *
   * A user can have:
   * - PARTICIPANT at platform level
   * - OWNER inside an organization
   * - ADMIN inside an organization
   * - ORGANIZER inside an organization
   */
  const canManageOrganization = organizations.some(
    (organization) =>
      organization.role === 'OWNER' ||
      organization.role === 'ADMIN' ||
      organization.role === 'ORGANIZER',
  );

  if (canManageOrganization) {
    router.replace('/organizer');
    return;
  }

  /*
   * Staff and normal participants use
   * the participant dashboard.
   */
  router.replace('/dashboard');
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

return ( <main className="min-h-screen bg-[#07090f] text-white"> <div className="grid min-h-screen lg:grid-cols-2">
{/* ============================================================
LEFT — SAAS PRODUCT BRANDING
============================================================ */}

    <section className="relative hidden overflow-hidden lg:flex">
      <div className="absolute inset-0 bg-[#07090f]" />

      <div className="absolute -left-32 -top-32 h-128 w-lg rounded-full bg-cyan-400/8 blur-3xl" />

      <div className="absolute -bottom-40 -right-40 h-136 w-136 rounded-full bg-violet-500/8 blur-3xl" />

      <div
        className="absolute inset-0 opacity-[.035]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,.7) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.7) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />

      <div className="relative z-10 flex w-full flex-col justify-between p-10 xl:p-14">
        {/* Logo */}

        <Link
          href="/"
          className="flex w-fit items-center gap-3"
          style={display}
        >
          <span className="grid h-10 w-10 place-items-center rounded-xl border border-cyan-300/20 bg-cyan-300/8 text-lg font-black text-cyan-200">
            X
          </span>

          <span className="text-2xl font-black tracking-tighter">
            Event<span className="text-cyan-300">X</span>
          </span>
        </Link>

        {/* Main message */}

        <div className="max-w-xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/8 bg-white/3.5 px-3 py-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_10px_rgba(110,231,183,.8)]" />

            <span className="font-mono text-[10px] font-semibold uppercase tracking-[.2em] text-white/45">
              Event experience platform
            </span>
          </div>

          <h1
            className="text-5xl font-black leading-[.95] tracking-[-.065em] xl:text-6xl"
            style={display}
          >
            Everything you need
            <br />
            <span className="bg-[linear-gradient(100deg,#67e8f9,#8b5cf6,#f472b6)] bg-clip-text text-transparent">
              to run great events.
            </span>
          </h1>

          <p className="mt-7 max-w-lg text-base leading-7 text-white/45">
            EventX brings event discovery, registration, QR
            check-in, attendance, feedback, and certificates
            together in one platform.
          </p>

          {/* Feature list */}

          <div className="mt-10 grid max-w-lg grid-cols-2 gap-3">
            {[
              ['01', 'Event discovery'],
              ['02', 'Online registration'],
              ['03', 'QR check-in'],
              ['04', 'Attendance tracking'],
              ['05', 'Participant feedback'],
              ['06', 'Digital certificates'],
            ].map(([number, label]) => (
              <div
                key={number}
                className="flex items-center gap-3 rounded-xl border border-white/7 bg-white/2.5 px-4 py-3"
              >
                <span className="font-mono text-[9px] text-cyan-300/50">
                  {number}
                </span>

                <span className="text-xs font-medium text-white/55">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom */}

        <div className="flex items-center gap-3 text-xs text-white/25">
          <span>© 2026 EventX</span>

          <span className="h-1 w-1 rounded-full bg-white/20" />

          <span>Built for people who show up.</span>
        </div>
      </div>
    </section>

    {/* ============================================================
        RIGHT — LOGIN
    ============================================================ */}

    <section className="relative flex min-h-screen items-center justify-center px-5 py-10 sm:px-8">
      {/* Mobile background */}

      <div className="pointer-events-none absolute inset-0 overflow-hidden lg:hidden">
        <div className="absolute -right-32 -top-32 h-80 w-80 rounded-full bg-cyan-400/7 blur-3xl" />

        <div className="absolute -bottom-32 -left-32 h-80 w-80 rounded-full bg-violet-500/7 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-105">
        {/* Mobile logo */}

        <div className="mb-10 flex items-center justify-between lg:hidden">
          <Link
            href="/"
            className="flex items-center gap-2.5"
            style={display}
          >
            <span className="grid h-9 w-9 place-items-center rounded-lg border border-cyan-300/20 bg-cyan-300/8 text-sm font-black text-cyan-200">
              X
            </span>

            <span className="text-xl font-black tracking-[-.04em]">
              Event<span className="text-cyan-300">X</span>
            </span>
          </Link>

          <span className="font-mono text-[9px] uppercase tracking-[.2em] text-white/25">
            Secure login
          </span>
        </div>

        {/* Login heading */}

        <div className="mb-8">
          <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[.22em] text-cyan-300/60">
            Welcome back
          </p>

          <h2
            className="text-4xl font-black tracking-[-.055em] sm:text-[2.8rem]"
            style={display}
          >
            Sign in to EventX
          </h2>

          <p className="mt-3 text-sm leading-6 text-white/40">
            Access your events, registrations, attendance,
            and certificates.
          </p>
        </div>

        {/* Login card */}

        <div className="rounded-2xl border border-white/9 bg-white/2.5 p-6 shadow-[0_30px_100px_-35px_rgba(0,0,0,.9)] backdrop-blur-xl sm:p-8">
          {/* Error */}

          {error && (
            <div
              role="alert"
              className="mb-6 rounded-xl border border-rose-300/20 bg-rose-300/7 px-4 py-3 text-sm leading-5 text-rose-100/85"
            >
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-5"
          >
            {/* Email */}

            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-white/70"
              >
                Email address
              </label>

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
                placeholder="you@example.com"
                autoComplete="email"
                inputMode="email"
                spellCheck={false}
                disabled={loading}
                className="h-12 w-full rounded-xl border border-white/11 bg-black/18 px-4 text-sm text-white outline-none placeholder:text-white/20 transition focus:border-cyan-300/40 focus:bg-black/25 focus:ring-4 focus:ring-cyan-300/6 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>

            {/* Password */}

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="text-sm font-medium text-white/70"
                >
                  Password
                </label>
              </div>

              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);

                    if (error) {
                      setError('');
                    }
                  }}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  disabled={loading}
                  className="h-12 w-full rounded-xl border border-white/11 bg-black/18 px-4 pr-12 text-sm text-white outline-none placeholder:text-white/20 transition focus:border-cyan-300/40 focus:bg-black/25 focus:ring-4 focus:ring-cyan-300/6 disabled:cursor-not-allowed disabled:opacity-60"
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
                  className="absolute right-0 top-0 flex h-12 w-12 items-center justify-center text-white/25 transition hover:text-white/65 disabled:pointer-events-none"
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

            {/* Submit */}

            <button
              type="submit"
              disabled={loading}
              className="group relative mt-2 h-12 w-full overflow-hidden rounded-xl bg-white px-4 text-sm font-bold text-[#080a10] transition duration-300 hover:-translate-y-0.5 hover:bg-cyan-50 hover:shadow-[0_12px_40px_-15px_rgba(103,232,249,.8)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#07090f] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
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
                    Sign in

                    <span className="transition-transform duration-300 group-hover:translate-x-1">
                      →
                    </span>
                  </>
                )}
              </span>
            </button>
          </form>

          {/* Register */}

          <div className="mt-7 border-t border-white/7 pt-6 text-center">
            <p className="text-sm text-white/35">
              Don't have an EventX account?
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

        {/* Trust indicator */}

        <div className="mt-6 flex items-center justify-center gap-2 text-[10px] text-white/20">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-300/70" />

          <span className="font-mono uppercase tracking-[.18em]">
            Secure EventX authentication
          </span>
        </div>

        {/* Back */}

        <div className="mt-8 text-center">
          <Link
            href="/"
            className="text-xs text-white/25 transition hover:text-white/55"
          >
            ← Back to EventX
          </Link>
        </div>
      </div>
    </section>
  </div>
</main>

);
}
