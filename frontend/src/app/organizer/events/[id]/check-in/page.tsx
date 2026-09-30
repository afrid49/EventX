'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';

interface Participant {
  id: number;
  name: string;
  email: string;
  avatar?: string | null;
}

interface EventInfo {
  id: number;
  title: string;
  startDate: string;
  endDate: string;
}

interface CheckInRegistration {
  id: number;
  status: 'REGISTERED' | 'ATTENDED' | 'CANCELLED';
  registeredAt: string;
  participant: Participant;
  event: EventInfo;
}

interface CheckInResponse {
  message: string;
  alreadyAttended: boolean;
  registration: CheckInRegistration;
}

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

  @keyframes scanPulse {
    0%, 100% { opacity: .35; }
    50%      { opacity: .85; }
  }

  @keyframes scanLine {
    0%   { transform: translateY(-40%); opacity: 0; }
    20%  { opacity: 1; }
    80%  { opacity: 1; }
    100% { transform: translateY(420%); opacity: 0; }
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

  .fade-up   { animation: fadeUp .8s cubic-bezier(.2,.7,.2,1) both; }
  .fade-up-1 { animation: fadeUp .8s cubic-bezier(.2,.7,.2,1) .08s both; }
  .fade-up-2 { animation: fadeUp .8s cubic-bezier(.2,.7,.2,1) .16s both; }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: .001ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: .001ms !important;
    }
  }

  /* html5-qrcode overrides for premium look */
  #qr-reader {
    width: 100% !important;
    border: none !important;
  }
  #qr-reader video {
    width: 100% !important;
    height: auto !important;
    display: block !important;
    border-radius: 0 !important;
  }
  #qr-reader__scan_region {
    background: transparent !important;
  }
  #qr-reader__scan_region img {
    display: none !important;
  }
  #qr-reader__dashboard {
    display: none !important;
  }
  #qr-reader__header_message {
    display: none !important;
  }
  #qr-reader__status_span {
    display: none !important;
  }
  #qr-reader__filescan_input {
    display: none !important;
  }
  #qr-reader canvas {
    display: none !important;
  }
  #qr-shaded-region {
    border-width: 0 !important;
  }
  #qr-reader img[alt="Info icon"] {
    display: none !important;
  }
`;

export default function CheckInPage() {
  const params = useParams();
  const router = useRouter();

  const eventId = Number(params.id);

  const scannerRef = useRef<any>(null);
  const scanningRef = useRef(false);
  const processingRef = useRef(false);

  const [scannerReady, setScannerReady] = useState(false);
  const [scanning, setScanning] = useState(false);

  const [result, setResult] = useState<CheckInResponse | null>(null);

  const [error, setError] = useState('');
  const [cameraError, setCameraError] = useState('');

  useEffect(() => {
    if (!eventId || Number.isNaN(eventId)) {
      setError('Invalid event ID.');
      return;
    }

    startScanner();

    return () => {
      stopScanner();
    };
  }, [eventId]);

  async function startScanner() {
    try {
      setError('');
      setCameraError('');
      setResult(null);

      if (scanningRef.current) {
        return;
      }

      const { Html5Qrcode } = await import('html5-qrcode');

      const scanner = new Html5Qrcode('qr-reader');

      scannerRef.current = scanner;
      scanningRef.current = true;
      processingRef.current = false;

      setScannerReady(true);
      setScanning(true);

      await scanner.start(
        {
          facingMode: 'environment',
        },
        {
          fps: 10,
          qrbox: {
            width: 250,
            height: 250,
          },
          aspectRatio: 1,
        },
        async (decodedText: string) => {
          if (processingRef.current) {
            return;
          }

          processingRef.current = true;

          await handleScan(decodedText);
        },
        () => {
          // Normal QR decode failures are ignored.
        },
      );
    } catch (err: any) {
      console.error('Scanner error:', err);

      scanningRef.current = false;
      setScanning(false);
      setScannerReady(false);

      setCameraError(
        err?.message ||
          'Unable to access the camera. Please allow camera permission and try again.',
      );
    }
  }

  async function stopScanner() {
    const scanner = scannerRef.current;

    if (!scanner) {
      return;
    }

    try {
      if (scanningRef.current) {
        await scanner.stop();
      }
    } catch (err) {
      console.error('Failed to stop scanner:', err);
    }

    try {
      await scanner.clear();
    } catch (err) {
      console.error('Failed to clear scanner:', err);
    }

    scannerRef.current = null;
    scanningRef.current = false;

    setScanning(false);
    setScannerReady(false);
  }

  async function handleScan(token: string) {
    try {
      setError('');
      setCameraError('');

      await stopScanner();

      const response = await api.post<CheckInResponse>(
        '/registrations/check-in',
        { token },
      );

      setResult(response.data);
    } catch (err: any) {
      console.error('Check-in error:', err);

      const message =
        err?.response?.data?.message ||
        'Failed to check in participant.';

      setError(message);

      processingRef.current = false;

      setTimeout(() => {
        startScanner();
      }, 1000);
    }
  }

  async function scanAnother() {
    processingRef.current = false;

    setResult(null);
    setError('');
    setCameraError('');

    await startScanner();
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }

  const isAlready = result?.alreadyAttended ?? false;

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#03040B] text-white antialiased">
      <style dangerouslySetInnerHTML={{ __html: globalCss }} />

      {/* ═══════════════════════════════════════════════════════════
          Ambient background — matches dashboard
      ═══════════════════════════════════════════════════════════ */}

      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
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
          Nav — logo matches login / dashboard
      ═══════════════════════════════════════════════════════════ */}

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
              Check-in
            </span>
          </Link>

          <Link
            href={`/organizer/events/${eventId}/registrations`}
            className="group inline-flex items-center gap-2 rounded-full border border-white/[0.10] bg-white/[0.04] px-4 py-2.5 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-white/55 transition-all duration-300 hover:border-cyan-300/30 hover:bg-cyan-300/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
          >
            <span
              aria-hidden
              className="inline-block transition-transform duration-500 group-hover:-translate-x-0.5"
            >
              ←
            </span>
            Registrations
          </Link>
        </nav>
      </header>

      {/* ═══════════════════════════════════════════════════════════
          Hero
      ═══════════════════════════════════════════════════════════ */}

      <section className="relative z-10 mx-auto max-w-[110rem] px-5 pb-10 pt-12 sm:px-8 sm:pt-16">
        <div className="mx-auto max-w-3xl text-center fade-up">
          <div className="inline-flex items-center gap-3 rounded-full border border-cyan-300/20 bg-cyan-300/[0.05] px-4 py-2 backdrop-blur-md">
            <span className="relative flex h-1.5 w-1.5">
              <span
                className={`absolute inline-flex h-full w-full rounded-full ${
                  result
                    ? isAlready
                      ? 'bg-amber-300'
                      : 'bg-emerald-300'
                    : scanning
                      ? 'bg-cyan-300'
                      : cameraError
                        ? 'bg-rose-300'
                        : 'bg-white/50'
                }`}
                style={{
                  animation:
                    'pingSoft 2.4s cubic-bezier(0,0,0.2,1) infinite',
                }}
              />

              <span
                className={`relative inline-flex h-1.5 w-1.5 rounded-full ${
                  result
                    ? isAlready
                      ? 'bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.9)]'
                      : 'bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.9)]'
                    : scanning
                      ? 'bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.9)]'
                      : cameraError
                        ? 'bg-rose-300 shadow-[0_0_8px_rgba(253,164,175,0.9)]'
                        : 'bg-white/50'
                }`}
              />
            </span>

            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.36em] text-cyan-100/70">
              {result
                ? isAlready
                  ? 'Already checked in'
                  : 'Check-in complete'
                : scanning
                  ? 'Scanner active'
                  : cameraError
                    ? 'Camera unavailable'
                    : 'Standby'}
            </span>
          </div>

          <h1 className="mt-7">
            <span
              className="block font-black leading-[.98] tracking-[-0.05em] text-white"
              style={{
                ...display,
                fontSize: 'clamp(1.75rem, 4vw, 3rem)',
              }}
            >
              {result ? (
                isAlready ? (
                  <>
                    Already{' '}
                    <span className="font-bold italic text-amber-200/70">
                      on the list.
                    </span>
                  </>
                ) : (
                  <>
                    You&apos;re{' '}
                    <span className="font-bold italic text-emerald-200/80">
                      in.
                    </span>
                  </>
                )
              ) : (
                <>
                  Point the lens{' '}
                  <span className="font-bold italic text-white/45">
                    at their pass.
                  </span>
                </>
              )}
            </span>
          </h1>

          {!result && (
            <p className="mx-auto mt-5 max-w-lg text-sm leading-7 text-white/50 sm:text-base">
              Center the participant&apos;s EventX QR code inside the frame.
              Attendance is recorded the moment it scans.
            </p>
          )}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          Main — scanner or result
      ═══════════════════════════════════════════════════════════ */}

      <section className="relative z-10 mx-auto max-w-3xl px-5 pb-20 sm:px-8 sm:pb-24">
        {/* Error banner */}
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

        {/* Camera error */}
        {cameraError && !result && (
          <div className="relative mb-8 fade-up-1">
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

            <div className="relative overflow-hidden rounded-[2rem] border border-amber-300/30 bg-amber-300/[0.06] backdrop-blur-2xl">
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

              <div className="relative px-6 py-6 sm:px-8 sm:py-7">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-amber-200">
                  Camera unavailable
                </p>

                <p className="mt-3 text-sm leading-relaxed text-white/80">
                  {cameraError}
                </p>

                <p className="mt-3 text-xs leading-relaxed text-white/50">
                  Check that your browser has camera permission and that
                  you&apos;re serving over HTTPS.
                </p>

                <button
                  type="button"
                  onClick={scanAnother}
                  className="group mt-6 inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-amber-300/[0.10] px-5 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-amber-100 transition hover:border-amber-300/50 hover:bg-amber-300/[0.16]"
                >
                  Try again
                  <span
                    aria-hidden
                    className="inline-block transition-transform duration-500 group-hover:translate-x-1"
                  >
                    →
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════
            SCANNER VIEW
        ═══════════════════════════════════════════════════════ */}

        {!result && (
          <div className="fade-up-1">
            <div className="relative">
              {/* Outer glow */}
              <div
                aria-hidden
                className="absolute -inset-6 rounded-[2.5rem] bg-[radial-gradient(ellipse,rgba(103,232,249,0.14),transparent_65%)] blur-2xl"
                style={{ animation: 'scanPulse 3.5s ease-in-out infinite' }}
              />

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

              {/* Camera housing */}
              <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-[#131A33]/90 shadow-[0_40px_100px_-25px_rgba(0,0,0,0.9)] backdrop-blur-2xl">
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

                {/* Top strip — controls */}
                <div className="relative flex items-center justify-between border-b border-white/[0.10] px-5 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className="relative flex h-2 w-2" aria-hidden>
                      <span
                        className={
                          'absolute inline-flex h-full w-full rounded-full ' +
                          (scanning
                            ? 'bg-emerald-300'
                            : cameraError
                              ? 'bg-rose-300'
                              : 'bg-white/50')
                        }
                        style={
                          scanning
                            ? {
                                animation:
                                  'pingSoft 2s cubic-bezier(0,0,0.2,1) infinite',
                              }
                            : undefined
                        }
                      />

                      <span
                        className={
                          'relative inline-flex h-2 w-2 rounded-full ' +
                          (scanning
                            ? 'bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.9)]'
                            : cameraError
                              ? 'bg-rose-300 shadow-[0_0_8px_rgba(253,164,175,0.9)]'
                              : 'bg-white/50')
                        }
                      />
                    </span>

                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/60">
                      {scanning
                        ? 'Live'
                        : cameraError
                          ? 'Offline'
                          : scannerReady
                            ? 'Ready'
                            : 'Starting'}
                    </span>
                  </div>

                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/35">
                    EVX · QR · 01
                  </span>
                </div>

                {/* Camera viewport with corner brackets */}
                <div className="relative">
                  {/* Viewfinder corners — cyan */}
                  <span
                    aria-hidden
                    className="pointer-events-none absolute left-5 top-5 z-20 h-6 w-6 border-l-2 border-t-2 border-cyan-300/80"
                  />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute right-5 top-5 z-20 h-6 w-6 border-r-2 border-t-2 border-cyan-300/80"
                  />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute bottom-5 left-5 z-20 h-6 w-6 border-b-2 border-l-2 border-violet-300/80"
                  />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute bottom-5 right-5 z-20 h-6 w-6 border-b-2 border-r-2 border-violet-300/80"
                  />

                  {/* Center guide — subtle crosshair */}
                  <span
                    aria-hidden
                    className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-8 w-px -translate-x-1/2 -translate-y-1/2 bg-cyan-300/40"
                  />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-px w-8 -translate-x-1/2 -translate-y-1/2 bg-cyan-300/40"
                  />

                  {/* Scanline sweep */}
                  {scanning && (
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
                    >
                      <div
                        className="absolute inset-x-0 h-24 bg-[linear-gradient(180deg,transparent,rgba(103,232,249,0.30),transparent)]"
                        style={{ animation: 'scanLine 3s linear infinite' }}
                      />
                    </div>
                  )}

                  {/* The actual scanner mount */}
                  <div className="relative aspect-square w-full bg-black">
                    <div id="qr-reader" className="h-full w-full" />
                  </div>

                  {/* Overlay gradient — soft vignette */}
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(3,4,11,0.65)_100%)]"
                  />
                </div>

                {/* Bottom strip — status */}
                <div className="relative flex items-center justify-between border-t border-white/[0.10] px-5 py-3.5">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/45">
                    {scannerReady ? 'Camera ready' : 'Starting camera…'}
                  </span>

                  {scanning && (
                    <span className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-cyan-200">
                      <span
                        aria-hidden
                        className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.9)]"
                      />
                      Scanning
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Instruction caption */}
            <p className="mx-auto mt-8 max-w-md text-center font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white/40">
              Position the code inside the frame · Auto-detects
            </p>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════
            RESULT VIEW
        ═══════════════════════════════════════════════════════ */}

        {result && (
          <div className="fade-up-1">
            {/* Status pill */}
            <div className="mb-6 flex justify-center">
              <div
                className={
                  'inline-flex items-center gap-3 rounded-full border px-4 py-2 backdrop-blur-md ' +
                  (isAlready
                    ? 'border-amber-300/40 bg-amber-300/[0.10]'
                    : 'border-emerald-300/40 bg-emerald-300/[0.10]')
                }
              >
                <span
                  className={
                    'flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ' +
                    (isAlready
                      ? 'bg-amber-300/20 text-amber-200'
                      : 'bg-emerald-300/20 text-emerald-200')
                  }
                  aria-hidden
                >
                  {isAlready ? '◈' : '✓'}
                </span>

                <span
                  className={
                    'font-mono text-[10px] font-bold uppercase tracking-[0.32em] ' +
                    (isAlready ? 'text-amber-200' : 'text-emerald-200')
                  }
                >
                  {isAlready
                    ? 'Duplicate scan'
                    : 'Successfully checked in'}
                </span>
              </div>
            </div>

            {/* Participant card with rotating glow */}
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

              <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-[#131A33]/90 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.75)] backdrop-blur-2xl">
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

                {/* Top accent */}
                <div
                  aria-hidden
                  className={
                    'absolute inset-x-0 top-0 h-px ' +
                    (isAlready
                      ? 'bg-[linear-gradient(90deg,transparent,rgba(252,211,77,0.7),transparent)]'
                      : 'bg-[linear-gradient(90deg,transparent,rgba(110,231,183,0.7),transparent)]')
                  }
                />

                {/* Warm glow behind avatar */}
                <div
                  aria-hidden
                  className={
                    'absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full blur-3xl ' +
                    (isAlready
                      ? 'bg-[radial-gradient(circle,rgba(252,211,77,0.20),transparent_65%)]'
                      : 'bg-[radial-gradient(circle,rgba(110,231,183,0.22),transparent_65%)]')
                  }
                />

                <div className="relative px-6 py-9 sm:px-10 sm:py-10">
                  {/* Avatar */}
                  <div className="flex flex-col items-center text-center">
                    {result.registration.participant.avatar ? (
                      <img
                        src={result.registration.participant.avatar}
                        alt={result.registration.participant.name}
                        className="h-20 w-20 rounded-full border border-white/20 object-cover"
                      />
                    ) : (
                      <div
                        className={
                          'flex h-20 w-20 items-center justify-center rounded-full border text-2xl font-black ' +
                          (isAlready
                            ? 'border-amber-300/40 bg-amber-300/[0.15] text-amber-200'
                            : 'border-emerald-300/40 bg-emerald-300/[0.15] text-emerald-200')
                        }
                        style={display}
                      >
                        {result.registration.participant.name
                          .charAt(0)
                          .toUpperCase()}
                      </div>
                    )}

                    <h2
                      className="mt-5 text-2xl font-black tracking-[-0.04em] text-white"
                      style={display}
                    >
                      {result.registration.participant.name}
                    </h2>

                    <p className="mt-2 font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-white/45">
                      {result.registration.participant.email}
                    </p>
                  </div>

                  {/* Divider */}
                  <div className="mt-7 h-px bg-white/[0.10]" />

                  {/* Event info */}
                  <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-6">
                    <div className="col-span-2">
                      <dt className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/40">
                        Event
                      </dt>
                      <dd
                        className="mt-2 text-base font-black leading-snug tracking-[-0.035em] text-white"
                        style={display}
                      >
                        {result.registration.event.title}
                      </dd>
                    </div>

                    <div>
                      <dt className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/40">
                        Status
                      </dt>
                      <dd className="mt-2">
                        <span
                          className={
                            'inline-flex items-center gap-2 rounded-full border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em] ' +
                            (result.registration.status === 'ATTENDED'
                              ? 'border-emerald-300/40 bg-emerald-300/[0.15] text-emerald-200'
                              : 'border-amber-300/40 bg-amber-300/[0.15] text-amber-200')
                          }
                        >
                          <span
                            className={
                              'h-1 w-1 rounded-full ' +
                              (result.registration.status === 'ATTENDED'
                                ? 'bg-emerald-300 shadow-[0_0_6px_rgba(110,231,183,0.9)]'
                                : 'bg-amber-300 shadow-[0_0_6px_rgba(252,211,77,0.9)]')
                            }
                          />
                          {result.registration.status}
                        </span>
                      </dd>
                    </div>

                    <div>
                      <dt className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/40">
                        Registered
                      </dt>
                      <dd className="mt-2 font-mono text-[11px] font-bold text-white/85">
                        {formatDate(result.registration.registeredAt)}
                      </dd>
                    </div>
                  </dl>

                  {/* Message */}
                  <p className="mt-7 border-t border-white/[0.10] pt-5 text-center text-sm leading-relaxed text-white/55">
                    {result.message}
                  </p>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={scanAnother}
                className="group relative inline-flex items-center justify-center gap-3 overflow-hidden rounded-full border border-cyan-300/30 bg-gradient-to-r from-cyan-300/15 via-violet-400/15 to-pink-400/15 px-7 py-3.5 font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white shadow-[0_0_45px_-12px_rgba(34,211,238,0.8)] transition duration-300 hover:-translate-y-0.5 hover:border-cyan-300/50 hover:from-cyan-300/25 hover:via-violet-400/25 hover:to-pink-400/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
              >
                <span className="relative z-10">Scan another</span>

                <span
                  aria-hidden
                  className="relative z-10 inline-block transition-transform duration-500 group-hover:translate-x-1"
                >
                  →
                </span>

                <span
                  aria-hidden
                  className="absolute inset-y-0 left-[-40%] w-[35%] -skew-x-12 bg-gradient-to-r from-transparent via-white/[0.14] to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                />
              </button>

              <Link
                href={`/organizer/events/${eventId}/registrations`}
                className="group inline-flex items-center justify-center gap-3 rounded-full border border-white/[0.10] bg-white/[0.04] px-7 py-3.5 font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white/65 backdrop-blur-md transition duration-300 hover:-translate-y-0.5 hover:border-white/[0.20] hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
              >
                View registrations

                <span
                  aria-hidden
                  className="inline-block transition-transform duration-500 group-hover:translate-x-1"
                >
                  →
                </span>
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* ═══════════════════════════════════════════════════════════
          Footer
      ═══════════════════════════════════════════════════════════ */}

      <footer className="relative z-10 border-t border-white/[0.06]">
        <div className="mx-auto max-w-[110rem] px-5 py-8 sm:px-8">
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <Link
              href="/organizer"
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

              <span className="ml-1 font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-white/35">
                Check-in station
              </span>
            </Link>

            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white/30">
              {scanning
                ? 'Scanning · Live'
                : result
                  ? isAlready
                    ? 'Duplicate detected'
                    : 'Checked in'
                  : 'Waiting'}
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}