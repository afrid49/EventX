'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { QRCodeCanvas } from 'qrcode.react';
import api from '@/lib/api';

interface EventInfo {
  id: number;
  title: string;
  location?: string | null;
  startDate: string;
  endDate: string;
}

interface Registration {
  id: number;
  status: 'REGISTERED' | 'ATTENDED' | 'CANCELLED';
  registeredAt: string;
  checkInToken: string;
  event: EventInfo;
}

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
};

const globalCss = `
  @keyframes drift {
    0% { transform: translate3d(0, 0, 0) scale(1); }
    50% { transform: translate3d(5%, -4%, 0) scale(1.08); }
    100% { transform: translate3d(0, 0, 0) scale(1); }
  }

  @keyframes driftReverse {
    0% { transform: translate3d(0, 0, 0) scale(1); }
    50% { transform: translate3d(-5%, 4%, 0) scale(1.06); }
    100% { transform: translate3d(0, 0, 0) scale(1); }
  }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @keyframes pulseRing {
    0% { transform: scale(1); opacity: 0.7; }
    80%, 100% { transform: scale(2.5); opacity: 0; }
  }

  @keyframes scan {
    0% { transform: translateY(-120%); opacity: 0; }
    15% { opacity: 1; }
    85% { opacity: 1; }
    100% { transform: translateY(420%); opacity: 0; }
  }

  @keyframes qrGlow {
    0%, 100% {
      box-shadow:
        0 0 0 1px rgba(34, 211, 238, 0.10),
        0 0 30px rgba(34, 211, 238, 0.06);
    }
    50% {
      box-shadow:
        0 0 0 1px rgba(34, 211, 238, 0.28),
        0 0 45px rgba(34, 211, 238, 0.18);
    }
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

  .fade-up {
    animation: fadeUp 0.85s cubic-bezier(.2,.7,.2,1) both;
  }

  .fade-up-1 {
    animation: fadeUp 0.85s cubic-bezier(.2,.7,.2,1) .1s both;
  }

  .fade-up-2 {
    animation: fadeUp 0.85s cubic-bezier(.2,.7,.2,1) .18s both;
  }

  .fade-up-3 {
    animation: fadeUp 0.85s cubic-bezier(.2,.7,.2,1) .26s both;
  }

  .qr-glow {
    animation: qrGlow 3.5s ease-in-out infinite;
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

export default function CheckInQRPage() {
  const params = useParams();
  const router = useRouter();

  const registrationId = Number(params.registrationId);

  const [registration, setRegistration] = useState<Registration | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadRegistration = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await api.get<Registration[]>('/registrations/my');

        const foundRegistration = response.data.find(
          (item) => item.id === registrationId,
        );

        if (!foundRegistration) {
          setError('Registration not found.');
          return;
        }

        setRegistration(foundRegistration);
      } catch (err) {
        console.error(err);
        setError('Unable to load your registration. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    if (!Number.isNaN(registrationId)) {
      loadRegistration();
    } else {
      setError('Invalid registration ID.');
      setLoading(false);
    }
  }, [registrationId]);

  /* ──────────────────────────────────────────────────────────────
     Loading
     ────────────────────────────────────────────────────────────── */

  if (loading) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#03040B] text-white">
        <style dangerouslySetInnerHTML={{ __html: globalCss }} />

        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div
            className="absolute left-1/2 top-[-20rem] h-[48rem] w-[48rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.10),transparent_65%)] blur-3xl"
            style={{ animation: 'drift 24s ease-in-out infinite' }}
          />
        </div>

        <div className="relative flex flex-col items-center gap-6 fade-up">
          <div className="relative h-14 w-14">
            <span className="absolute inset-0 rounded-full border border-white/[0.07]" />

            <span className="absolute inset-0 animate-spin rounded-full border border-transparent border-t-cyan-300 border-r-violet-500" />

            <span className="absolute inset-2 rounded-full border border-violet-400/20" />

            <span className="absolute inset-5 rounded-full bg-cyan-300 shadow-[0_0_20px_rgba(103,232,249,0.8)]" />
          </div>

          <div className="text-center">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.42em] text-white/40">
              SECURE EVENT ACCESS
            </p>

            <p className="mt-2 text-sm text-white/50">
              Loading your check-in pass...
            </p>
          </div>
        </div>
      </main>
    );
  }

  /* ──────────────────────────────────────────────────────────────
     Error
     ────────────────────────────────────────────────────────────── */

  if (error || !registration) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#03040B] px-5 text-white">
        <style dangerouslySetInnerHTML={{ __html: globalCss }} />

        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute left-[-15rem] top-[-10rem] h-[35rem] w-[35rem] rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.09),transparent_65%)] blur-3xl" />

          <div className="absolute bottom-[-15rem] right-[-10rem] h-[35rem] w-[35rem] rounded-full bg-[radial-gradient(circle,rgba(236,72,153,0.07),transparent_65%)] blur-3xl" />
        </div>

        <div className="relative w-full max-w-md text-center fade-up">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-300/25 bg-rose-300/[0.08]">
            <span className="text-xl font-black text-rose-200">!</span>
          </div>

          <p className="mt-7 font-mono text-[10px] font-bold uppercase tracking-[0.42em] text-white/40">
            ACCESS ERROR
          </p>

          <h1
            className="mt-5 font-black text-white"
            style={{
              ...display,
              fontSize: 'clamp(2rem, 5vw, 3rem)',
              letterSpacing: '-0.05em',
              lineHeight: 1.02,
            }}
          >
            Unable to load
            <br />
            <span className="font-bold italic text-white/35">
              your ticket.
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-sm text-sm leading-relaxed text-white/55">
            {error || 'Registration not found.'}
          </p>

          <button
            onClick={() => router.push('/dashboard/my-events')}
            className="group mt-10 inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] px-5 py-3 font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/60 backdrop-blur-xl transition-all duration-300 hover:border-cyan-300/30 hover:bg-cyan-300/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
          >
            <span className="transition-transform duration-300 group-hover:-translate-x-1">
              ←
            </span>
            Back to my events
          </button>
        </div>
      </main>
    );
  }

  /* ──────────────────────────────────────────────────────────────
     Status
     ────────────────────────────────────────────────────────────── */

  const statusConfig = {
    ATTENDED: {
      label: 'Checked in',
      note: 'Your attendance has been recorded successfully.',
      mark: '✓',
      accent: '#34D399',
      bg: 'rgba(52,211,153,0.10)',
      border: 'rgba(52,211,153,0.30)',
    },

    CANCELLED: {
      label: 'Registration cancelled',
      note: 'This ticket is no longer valid for entry.',
      mark: '×',
      accent: '#FB7185',
      bg: 'rgba(251,113,133,0.10)',
      border: 'rgba(251,113,133,0.30)',
    },

    REGISTERED: {
      label: 'Registration confirmed',
      note: 'Present this QR code at the entrance to check in.',
      mark: '✓',
      accent: '#22D3EE',
      bg: 'rgba(34,211,238,0.10)',
      border: 'rgba(34,211,238,0.30)',
    },
  } as const;

  const status = statusConfig[registration.status];

  const year = new Date().getFullYear();
  const serial = `EVX-${year}-${String(registration.id).padStart(4, '0')}`;
  const isCancelled = registration.status === 'CANCELLED';
  const isAttended = registration.status === 'ATTENDED';

  const eventDate = new Date(registration.event.startDate).toLocaleDateString(
    'en-US',
    {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    },
  );

  const eventTime = new Date(registration.event.startDate).toLocaleTimeString(
    'en-US',
    {
      hour: '2-digit',
      minute: '2-digit',
    },
  );

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#03040B] text-white antialiased">
      <style dangerouslySetInnerHTML={{ __html: globalCss }} />

      {/* ═══════════════════════════════════════════════════════════
          BACKGROUND
      ═══════════════════════════════════════════════════════════ */}

      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div
          className="absolute left-[-15rem] top-[-15rem] h-[42rem] w-[42rem] rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.10),transparent_65%)] blur-3xl"
          style={{ animation: 'drift 28s ease-in-out infinite' }}
        />

        <div
          className="absolute bottom-[-18rem] right-[-12rem] h-[46rem] w-[46rem] rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.11),transparent_65%)] blur-3xl"
          style={{ animation: 'driftReverse 34s ease-in-out infinite' }}
        />

        <div className="absolute left-1/2 top-[35%] h-[25rem] w-[25rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(236,72,153,0.055),transparent_65%)] blur-3xl" />

        <div
          className="absolute inset-0 opacity-[0.045]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />

        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_20%,rgba(3,4,11,0.78)_100%)]" />

        <div
          className="absolute inset-0 opacity-[0.018] mix-blend-screen"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          }}
        />
      </div>

      {/* ═══════════════════════════════════════════════════════════
          NAV — logo matches login / dashboard
      ═══════════════════════════════════════════════════════════ */}

      <header className="relative z-50 mx-auto max-w-[110rem] px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8">
        <nav className="flex items-center justify-between rounded-2xl border border-white/[0.075] bg-white/[0.025] px-4 py-3 backdrop-blur-2xl sm:px-6">
          <Link
            href="/dashboard"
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

            <span className="text-xl font-black tracking-[-.04em] text-white">
              Event<span className="text-cyan-300">X</span>
            </span>

            <span className="ml-1 hidden rounded-full border border-cyan-300/15 bg-cyan-300/[0.04] px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.25em] text-cyan-200/60 sm:block">
              Pass
            </span>
          </Link>

          <div className="flex items-center gap-4">
            <div className="hidden items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[0.28em] text-white/40 sm:flex">
              <span className="relative flex h-1.5 w-1.5">
                <span
                  className="absolute inset-0 rounded-full bg-emerald-300"
                  style={{
                    animation:
                      'pulseRing 2s cubic-bezier(0,0,.2,1) infinite',
                  }}
                />
                <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.9)]" />
              </span>
              Secure pass
            </div>

            <Link
              href="/dashboard/my-events"
              className="group inline-flex items-center gap-2 rounded-full border border-white/[0.10] bg-white/[0.04] px-4 py-2.5 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-white/55 transition-all duration-300 hover:border-cyan-300/30 hover:bg-cyan-300/[0.06] hover:text-white"
            >
              <span className="transition-transform duration-300 group-hover:-translate-x-0.5">
                ←
              </span>
              My tickets
            </Link>
          </div>
        </nav>
      </header>

      {/* ═══════════════════════════════════════════════════════════
          CONTENT
      ═══════════════════════════════════════════════════════════ */}

      <section className="relative z-10 mx-auto flex min-h-[calc(100vh-8rem)] max-w-5xl items-center justify-center px-5 py-12 sm:px-8 sm:py-16">
        <div className="w-full">
          {/* Eyebrow */}
          <div className="mb-8 flex justify-center fade-up">
            <div className="inline-flex items-center gap-3 rounded-full border border-cyan-300/20 bg-cyan-300/[0.05] px-4 py-2 font-mono text-[9px] font-bold uppercase tracking-[0.36em] text-cyan-100/80 backdrop-blur-xl">
              <span className="relative flex h-1.5 w-1.5">
                <span
                  className="absolute inset-0 rounded-full bg-cyan-300"
                  style={{
                    animation:
                      'pulseRing 2.2s cubic-bezier(0,0,.2,1) infinite',
                  }}
                />
                <span className="relative h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(103,232,249,0.9)]" />
              </span>
              Digital check-in pass
            </div>
          </div>

          {/* Header */}
          <div className="mx-auto max-w-3xl text-center fade-up-1">
            <p className="font-mono text-[9px] font-bold uppercase tracking-[0.38em] text-cyan-300/60">
              EVENTX / ACCESS TOKEN
            </p>

            <h1
              className="mt-4 font-black text-white"
              style={{
                ...display,
                fontSize: 'clamp(2rem, 5vw, 3.75rem)',
                lineHeight: 1.02,
                letterSpacing: '-0.05em',
              }}
            >
              Your entrance is right here.
            </h1>
          </div>

          {/* ─────────────────────────────────────────────────────
              Ticket — with rotating border glow
          ───────────────────────────────────────────────────── */}

          <div className="relative mx-auto mt-12 max-w-3xl fade-up-2">
            {/* Outer glow */}
            <div
              aria-hidden
              className="absolute -inset-10 rounded-[3rem] bg-[radial-gradient(ellipse_at_center,rgba(34,211,238,0.08),rgba(139,92,246,0.06),transparent_68%)] blur-3xl"
            />

            {/* Rotating glow halo — blurred aura behind the card */}
            <div
              aria-hidden
              className="pointer-events-none absolute -inset-[3px] rounded-[2.15rem] opacity-50 blur-xl transition-opacity duration-700"
              style={{
                background:
                  'conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.9) 334deg, #ffffff 357deg, transparent 360deg)',
                animation: 'borderGlow 11s linear infinite',
              }}
            />

            <article className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-[#131A33]/85 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.75)] backdrop-blur-2xl">
              {/* Rotating border light — one glowing point circling the border */}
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

              {/* Top gradient line */}
              <div
                aria-hidden
                className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/70 to-transparent"
              />

              {/* Ticket header */}
              <div className="relative border-b border-white/[0.10] px-6 py-6 sm:px-9 sm:py-8">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[0.32em] text-white/45">
                      <span className="h-1 w-1 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.9)]" />
                      Event access
                    </div>

                    <h2
                      className="mt-3 max-w-xl text-xl font-black leading-tight tracking-[-0.04em] text-white sm:text-2xl"
                      style={display}
                    >
                      {registration.event.title}
                    </h2>
                  </div>

                  <div className="shrink-0 rounded-xl border border-white/[0.10] bg-white/[0.03] px-4 py-3 text-left sm:text-right font-mono">
                    <p className="text-[8px] font-bold uppercase tracking-[0.28em] text-white/40">
                      Ticket
                    </p>
                    <p className="mt-1 text-[11px] font-bold tracking-[0.12em] text-cyan-200">
                      {serial}
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 font-mono text-[9px] font-bold uppercase tracking-[0.22em] text-white/55">
                  <span className="flex items-center gap-2">
                    <span className="text-cyan-300">◈</span>
                    {eventDate}
                  </span>

                  <span className="flex items-center gap-2">
                    <span className="text-violet-300">◷</span>
                    {eventTime}
                  </span>

                  {registration.event.location && (
                    <span className="flex items-center gap-2">
                      <span className="text-pink-300">⌖</span>
                      {registration.event.location}
                    </span>
                  )}
                </div>
              </div>

              {/* Ticket body */}
              <div className="grid md:grid-cols-[1fr_0.82fr]">
                {/* QR side */}
                <div className="relative flex flex-col items-center justify-center border-b border-white/[0.10] px-6 py-9 sm:px-9 md:border-b-0 md:border-r">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.05),transparent_60%)]" />

                  <div className="relative">
                    <div
                      className={`relative rounded-[1.6rem] border border-white/[0.10] bg-white p-5 shadow-2xl ${
                        !isCancelled ? 'qr-glow' : ''
                      } ${isCancelled ? 'opacity-35 grayscale' : ''}`}
                    >
                      <QRCodeCanvas
                        value={registration.checkInToken}
                        size={220}
                        level="H"
                        includeMargin
                      />

                      {!isCancelled && !isAttended && (
                        <div
                          aria-hidden
                          className="pointer-events-none absolute inset-5 overflow-hidden rounded-lg"
                        >
                          <div
                            className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-cyan-400/25 to-transparent"
                            style={{
                              animation: 'scan 3.5s linear infinite',
                            }}
                          />
                        </div>
                      )}
                    </div>

                    <span className="pointer-events-none absolute -left-2 -top-2 h-6 w-6 border-l border-t border-cyan-300/70" />
                    <span className="pointer-events-none absolute -right-2 -top-2 h-6 w-6 border-r border-t border-cyan-300/70" />
                    <span className="pointer-events-none absolute -bottom-2 -left-2 h-6 w-6 border-b border-l border-violet-300/70" />
                    <span className="pointer-events-none absolute -bottom-2 -right-2 h-6 w-6 border-b border-r border-violet-300/70" />
                  </div>

                  <p className="relative mt-7 font-mono text-[9px] font-bold uppercase tracking-[0.32em] text-white/55">
                    Scan at entrance
                  </p>

                  <p className="relative mt-2 max-w-xs text-center text-xs leading-relaxed text-white/45">
                    Hold your screen steady while the organizer scans your
                    registration.
                  </p>
                </div>

                {/* Information side */}
                <div className="relative flex flex-col px-6 py-8 sm:px-9">
                  <div>
                    <p className="font-mono text-[9px] font-bold uppercase tracking-[0.34em] text-white/45">
                      Access status
                    </p>

                    <div
                      className="mt-4 flex items-start gap-3 rounded-2xl border px-4 py-4"
                      style={{
                        backgroundColor: status.bg,
                        borderColor: status.border,
                      }}
                    >
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold"
                        style={{
                          color: status.accent,
                          borderColor: `${status.accent}55`,
                          backgroundColor: `${status.accent}18`,
                        }}
                      >
                        {status.mark}
                      </span>

                      <div>
                        <p
                          className="text-sm font-bold"
                          style={{ color: status.accent }}
                        >
                          {status.label}
                        </p>

                        <p className="mt-1 text-xs leading-relaxed text-white/60">
                          {status.note}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="my-7 h-px bg-white/[0.10]" />

                  {/* Details */}
                  <div className="space-y-5">
                    <div>
                      <p className="font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-white/40">
                        Registration ID
                      </p>

                      <p className="mt-2 font-mono text-xs text-white/85">
                        #{String(registration.id).padStart(6, '0')}
                      </p>
                    </div>

                    <div>
                      <p className="font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-white/40">
                        Registered
                      </p>

                      <p className="mt-2 font-mono text-xs text-white/85">
                        {new Date(
                          registration.registeredAt,
                        ).toLocaleDateString('en-US', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Ticket footer */}
              <div className="border-t border-white/[0.10] px-6 py-4 sm:px-9">
                <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
                  <div className="flex items-center gap-3 font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-white/35">
                    <span className="h-px w-8 bg-white/[0.12]" />
                    EventX Digital Pass
                    <span className="h-px w-8 bg-white/[0.12]" />
                  </div>

                  <span className="font-mono text-[8px] font-bold uppercase tracking-[0.24em] text-white/35">
                    {isCancelled ? 'VOID' : 'VALID ACCESS'}
                  </span>
                </div>
              </div>
            </article>
          </div>


            <p className="mx-auto mt-6 max-w-xl text-sm leading-relaxed text-white/55">
              Present your unique QR code at the event entrance. The organizer
              will scan it to verify your registration and record your
              attendance.
            </p>
          {/* Bottom note */}
          <div className="mt-8 text-center fade-up-3">
            <p className="font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-white/40">
              {isCancelled
                ? 'This registration has been cancelled'
                : isAttended
                  ? 'Attendance verified — enjoy the event'
                  : 'Keep this screen open at the venue'}
            </p>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          FOOTER
      ═══════════════════════════════════════════════════════════ */}

      <footer className="relative z-10 mx-auto max-w-[110rem] border-t border-white/[0.06] px-5 py-7 sm:px-8">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-white/30">
            © {year} EventX
          </p>

          <button
            onClick={() => router.push('/dashboard/my-events')}
            className="group inline-flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-white/40 transition hover:text-cyan-200"
          >
            <span className="transition-transform duration-300 group-hover:-translate-x-1">
              ←
            </span>
            Back to my tickets
          </button>
        </div>
      </footer>
    </main>
  );
}