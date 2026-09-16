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
   FONTS — Instrument Serif (display) + Geist Mono (labels)
   ──────────────────────────────────────────────────────────────── */
const display = {
  fontFamily:
    '"Instrument Serif", "Playfair Display", Georgia, "Times New Roman", serif',
};
const mono = {
  fontFamily:
    'var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, monospace',
};

const globalCss = `
  @keyframes drift {
    0%   { transform: translate3d(0,0,0) scale(1); }
    50%  { transform: translate3d(4%,-3%,0) scale(1.06); }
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
        {
          token,
        },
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
    <main className="relative min-h-screen overflow-x-hidden bg-[#09090B] antialiased">
      {/* ── Font loading ─────────────────────────────────────────── */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link
        rel="preconnect"
        href="https://fonts.gstatic.com"
        crossOrigin="anonymous"
      />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap"
      />

      <style dangerouslySetInnerHTML={{ __html: globalCss }} />

      {/* ═══════════════════════════════════════════════════════════
          Ambient background
          ═══════════════════════════════════════════════════════════ */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[900px] overflow-hidden"
      >
        <div
          className="absolute left-1/2 top-[-22rem] h-[52rem] w-[52rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(212,168,83,0.10),transparent_65%)] blur-3xl"
          style={{ animation: 'drift 32s ease-in-out infinite' }}
        />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.022) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.022) 1px, transparent 1px)',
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
          Nav
          ═══════════════════════════════════════════════════════════ */}
      <header className="relative z-50 mx-auto max-w-[110rem] px-5 pt-6 sm:px-8 sm:pt-8">
        <nav className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-white/[0.015] px-4 py-3 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-4">
            <Link
              href="/organizer"
              className="text-lg tracking-tight text-[#FAFAFA] transition hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]/70 focus-visible:ring-offset-4 focus-visible:ring-offset-[#09090B]"
              style={display}
            >
              Event<span className="text-[#D4A853]">X</span>
            </Link>

            <span
              aria-hidden
              className="hidden h-4 w-px bg-white/[0.08] sm:block"
            />

            <span
              className="hidden text-[10px] uppercase tracking-[0.32em] text-[#71717A] sm:inline"
              style={mono}
            >
              Check-in station
            </span>
          </div>

          <Link
            href={`/organizer/events/${eventId}/registrations`}
            className="group inline-flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.32em] text-[#A1A1AA] transition hover:text-[#FAFAFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]/70 focus-visible:ring-offset-4 focus-visible:ring-offset-[#09090B]"
            style={mono}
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
      <section className="relative z-10 mx-auto max-w-[110rem] px-5 pb-10 pt-14 text-[#FAFAFA] sm:px-8 sm:pt-20">
        <div className="mx-auto max-w-3xl text-center fade-up">
          <div className="inline-flex items-center gap-3 rounded-full border border-white/[0.08] bg-white/[0.02] px-4 py-2 backdrop-blur-md">
            <span className="relative flex h-1.5 w-1.5">
              <span
                className="absolute inline-flex h-full w-full rounded-full bg-[#D4A853]"
                style={{
                  animation:
                    'pingSoft 2.4s cubic-bezier(0,0,0.2,1) infinite',
                }}
              />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#D4A853]" />
            </span>
            <span
              className="text-[10px] uppercase tracking-[0.36em] text-[#A1A1AA]"
              style={mono}
            >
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

          <h1 className="mt-8">
            <span
              className="block leading-[0.96] tracking-[-0.02em] text-[#FAFAFA]"
              style={{
                ...display,
                fontSize: 'clamp(2.25rem, 5.5vw, 4.5rem)',
              }}
            >
              {result ? (
                isAlready ? (
                  <>
                    Already
                    <br />
                    on the list.
                  </>
                ) : (
                  <>
                    You&apos;re
                    <br />
                    in.
                  </>
                )
              ) : (
                <>
                  Point the lens
                  <br />
                  at their pass.
                </>
              )}
            </span>
          </h1>

          {!result && (
            <p className="mx-auto mt-6 max-w-lg text-base leading-relaxed text-[#A1A1AA]">
              Center the participant&apos;s EventX QR code inside the
              frame. Attendance is recorded the moment it scans.
            </p>
          )}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          Main — scanner or result
          ═══════════════════════════════════════════════════════════ */}
      <section className="relative z-10 mx-auto max-w-3xl px-5 pb-24 sm:px-8 sm:pb-32">
        {/* ── Error banner ─────────────────────────────────────── */}
        {error && (
          <div
            role="alert"
            className="mb-8 flex items-start gap-3 rounded-xl border border-[#9A3E2A]/25 bg-[#9A3E2A]/[0.06] px-5 py-4 text-sm text-[#FFB4A3] fade-up-1"
          >
            <span
              aria-hidden
              className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#9A3E2A]/25 text-[10px] font-bold text-[#FFB4A3]"
            >
              !
            </span>
            <span>{error}</span>
          </div>
        )}

        {/* ── Camera error ─────────────────────────────────────── */}
        {cameraError && !result && (
          <div
            role="alert"
            className="mb-8 overflow-hidden rounded-3xl border border-[#8B6914]/25 bg-[#8B6914]/[0.06] fade-up-1"
          >
            <div className="px-6 py-6 sm:px-8 sm:py-8">
              <p
                className="text-[10px] uppercase tracking-[0.32em] text-[#D4A853]"
                style={mono}
              >
                Camera unavailable
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[#FAFAFA]">
                {cameraError}
              </p>
              <p className="mt-3 text-xs leading-relaxed text-[#A1A1AA]">
                Check that your browser has camera permission and
                that you&apos;re serving over HTTPS.
              </p>

              <button
                type="button"
                onClick={scanAnother}
                className="group mt-6 inline-flex items-center gap-2 border-b border-transparent pb-1 text-[10px] font-medium uppercase tracking-[0.32em] text-[#D4A853] transition-all duration-500 hover:border-[#D4A853] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]/70 focus-visible:ring-offset-4 focus-visible:ring-offset-[#09090B]"
                style={mono}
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
        )}

        {/* ═══════════════════════════════════════════════════════
            SCANNER VIEW
            ═══════════════════════════════════════════════════════ */}
        {!result && (
          <div className="fade-up-1">
            {/* Viewfinder frame */}
            <div className="relative">
              {/* Outer glow */}
              <div
                aria-hidden
                className="absolute -inset-6 rounded-[2.5rem] bg-[radial-gradient(ellipse,rgba(212,168,83,0.15),transparent_65%)] blur-2xl"
                style={{ animation: 'scanPulse 3.5s ease-in-out infinite' }}
              />

              {/* Camera housing */}
              <div className="relative overflow-hidden rounded-[2rem] border border-white/[0.08] bg-[#0A0A0A] shadow-[0_40px_100px_-25px_rgba(0,0,0,0.9)]">
                {/* Top strip — controls */}
                <div className="relative flex items-center justify-between border-b border-white/[0.06] px-5 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="relative flex h-2 w-2"
                      aria-hidden
                    >
                      <span
                        className={
                          'absolute inline-flex h-full w-full rounded-full ' +
                          (scanning
                            ? 'bg-[#3F7355]'
                            : cameraError
                              ? 'bg-[#9A3E2A]'
                              : 'bg-[#71717A]')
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
                            ? 'bg-[#3F7355]'
                            : cameraError
                              ? 'bg-[#9A3E2A]'
                              : 'bg-[#71717A]')
                        }
                      />
                    </span>
                    <span
                      className="text-[10px] uppercase tracking-[0.28em] text-[#A1A1AA]"
                      style={mono}
                    >
                      {scanning
                        ? 'Live'
                        : cameraError
                          ? 'Offline'
                          : scannerReady
                            ? 'Ready'
                            : 'Starting'}
                    </span>
                  </div>

                  <span
                    className="text-[10px] uppercase tracking-[0.28em] text-[#52525B]"
                    style={mono}
                  >
                    EVX · QR · 01
                  </span>
                </div>

                {/* Camera viewport with corner brackets */}
                <div className="relative">
                  {/* Viewfinder corners — brass */}
                  <span
                    aria-hidden
                    className="pointer-events-none absolute left-5 top-5 z-20 h-6 w-6 border-l-2 border-t-2 border-[#D4A853]/70"
                  />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute right-5 top-5 z-20 h-6 w-6 border-r-2 border-t-2 border-[#D4A853]/70"
                  />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute bottom-5 left-5 z-20 h-6 w-6 border-b-2 border-l-2 border-[#D4A853]/70"
                  />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute bottom-5 right-5 z-20 h-6 w-6 border-b-2 border-r-2 border-[#D4A853]/70"
                  />

                  {/* Center guide — subtle crosshair */}
                  <span
                    aria-hidden
                    className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-8 w-px -translate-x-1/2 -translate-y-1/2 bg-[#D4A853]/30"
                  />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-px w-8 -translate-x-1/2 -translate-y-1/2 bg-[#D4A853]/30"
                  />

                  {/* Scanline sweep */}
                  {scanning && (
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
                    >
                      <div
                        className="absolute inset-x-0 h-24 bg-[linear-gradient(180deg,transparent,rgba(212,168,83,0.28),transparent)]"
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
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(0,0,0,0.55)_100%)]"
                  />
                </div>

                {/* Bottom strip — status */}
                <div className="relative flex items-center justify-between border-t border-white/[0.06] px-5 py-3.5">
                  <span
                    className="text-[10px] uppercase tracking-[0.28em] text-[#52525B]"
                    style={mono}
                  >
                    {scannerReady ? 'Camera ready' : 'Starting camera…'}
                  </span>

                  {scanning && (
                    <span
                      className="flex items-center gap-2 text-[10px] uppercase tracking-[0.28em] text-[#D4A853]"
                      style={mono}
                    >
                      <span
                        aria-hidden
                        className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[#D4A853]"
                      />
                      Scanning
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Instruction caption */}
            <p
              className="mx-auto mt-8 max-w-md text-center text-[10px] uppercase tracking-[0.32em] text-[#52525B]"
              style={mono}
            >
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
            <div className="mb-8 flex justify-center">
              <div
                className={
                  'inline-flex items-center gap-3 rounded-full border px-4 py-2 backdrop-blur-md ' +
                  (isAlready
                    ? 'border-[#8B6914]/40 bg-[#8B6914]/[0.1]'
                    : 'border-[#3F7355]/40 bg-[#3F7355]/[0.1]')
                }
              >
                <span
                  className={
                    'flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ' +
                    (isAlready
                      ? 'bg-[#8B6914]/25 text-[#D4A853]'
                      : 'bg-[#3F7355]/25 text-[#7FE5A8]')
                  }
                  aria-hidden
                >
                  {isAlready ? '◈' : '✓'}
                </span>
                <span
                  className={
                    'text-[10px] uppercase tracking-[0.32em] ' +
                    (isAlready ? 'text-[#D4A853]' : 'text-[#7FE5A8]')
                  }
                  style={mono}
                >
                  {isAlready
                    ? 'Duplicate scan'
                    : 'Successfully checked in'}
                </span>
              </div>
            </div>

            {/* Participant card */}
            <div className="relative overflow-hidden rounded-[2rem] border border-white/[0.06] bg-white/[0.015] backdrop-blur-xl">
              {/* Top gold hairline */}
              <div
                aria-hidden
                className={
                  'absolute inset-x-0 top-0 h-px ' +
                  (isAlready
                    ? 'bg-[linear-gradient(90deg,transparent,rgba(212,168,83,0.7),transparent)]'
                    : 'bg-[linear-gradient(90deg,transparent,rgba(63,115,85,0.7),transparent)]')
                }
              />

              {/* Warm glow behind avatar */}
              <div
                aria-hidden
                className={
                  'absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full blur-3xl ' +
                  (isAlready
                    ? 'bg-[radial-gradient(circle,rgba(212,168,83,0.22),transparent_65%)]'
                    : 'bg-[radial-gradient(circle,rgba(63,115,85,0.28),transparent_65%)]')
                }
              />

              <div className="relative px-6 py-10 sm:px-10 sm:py-12">
                {/* Avatar */}
                <div className="flex flex-col items-center text-center">
                  {result.registration.participant.avatar ? (
                    <img
                      src={result.registration.participant.avatar}
                      alt={result.registration.participant.name}
                      className="h-20 w-20 rounded-full border border-white/10 object-cover"
                    />
                  ) : (
                    <div
                      className={
                        'flex h-20 w-20 items-center justify-center rounded-full border text-2xl ' +
                        (isAlready
                          ? 'border-[#D4A853]/30 bg-[#8B6914]/15 text-[#D4A853]'
                          : 'border-[#3F7355]/30 bg-[#3F7355]/15 text-[#7FE5A8]')
                      }
                      style={display}
                    >
                      {result.registration.participant.name
                        .charAt(0)
                        .toUpperCase()}
                    </div>
                  )}

                  <h2
                    className="mt-6 text-2xl leading-snug tracking-[-0.015em] text-[#FAFAFA]"
                    style={display}
                  >
                    {result.registration.participant.name}
                  </h2>

                  <p
                    className="mt-2 text-[11px] uppercase tracking-[0.24em] text-[#71717A]"
                    style={mono}
                  >
                    {result.registration.participant.email}
                  </p>
                </div>

                {/* Divider */}
                <div className="mt-8 h-px bg-white/[0.08]" />

                {/* Event info */}
                <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-6">
                  <div className="col-span-2">
                    <dt
                      className="text-[10px] uppercase tracking-[0.28em] text-[#71717A]"
                      style={mono}
                    >
                      Event
                    </dt>
                    <dd
                      className="mt-2 text-base leading-snug text-[#FAFAFA]"
                      style={display}
                    >
                      {result.registration.event.title}
                    </dd>
                  </div>

                  <div>
                    <dt
                      className="text-[10px] uppercase tracking-[0.28em] text-[#71717A]"
                      style={mono}
                    >
                      Status
                    </dt>
                    <dd className="mt-2">
                      <span
                        className={
                          'inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.2em] ' +
                          (result.registration.status === 'ATTENDED'
                            ? 'border-[#3F7355]/40 bg-[#3F7355]/15 text-[#7FE5A8]'
                            : 'border-[#8B6914]/40 bg-[#8B6914]/15 text-[#D4A853]')
                        }
                        style={mono}
                      >
                        <span
                          className={
                            'h-1 w-1 rounded-full ' +
                            (result.registration.status === 'ATTENDED'
                              ? 'bg-[#7FE5A8]'
                              : 'bg-[#D4A853]')
                          }
                        />
                        {result.registration.status}
                      </span>
                    </dd>
                  </div>

                  <div>
                    <dt
                      className="text-[10px] uppercase tracking-[0.28em] text-[#71717A]"
                      style={mono}
                    >
                      Registered
                    </dt>
                    <dd
                      className="mt-2 text-xs text-[#FAFAFA]"
                      style={mono}
                    >
                      {formatDate(result.registration.registeredAt)}
                    </dd>
                  </div>
                </dl>

                {/* Message */}
                <p className="mt-8 border-t border-white/[0.08] pt-6 text-center text-sm leading-relaxed text-[#A1A1AA]">
                  {result.message}
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={scanAnother}
                className="group relative flex items-center justify-center gap-3 overflow-hidden rounded-full bg-[linear-gradient(120deg,#D4A853,#A8801F_60%,#8B6914)] px-7 py-3.5 text-[11px] font-medium uppercase tracking-[0.32em] text-[#0A0A0A] shadow-[0_0_40px_-10px_rgba(212,168,83,0.9)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_0_55px_-8px_rgba(212,168,83,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B]"
                style={mono}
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
                  className="absolute inset-0 -translate-x-full bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.5),transparent)] transition-transform duration-1000 group-hover:translate-x-full"
                />
              </button>

              <Link
                href={`/organizer/events/${eventId}/registrations`}
                className="group inline-flex items-center justify-center gap-3 rounded-full border border-white/15 bg-white/[0.02] px-7 py-3.5 text-[11px] font-medium uppercase tracking-[0.32em] text-[#FAFAFA] backdrop-blur-md transition duration-300 hover:-translate-y-0.5 hover:border-white/30 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]/70 focus-visible:ring-offset-4 focus-visible:ring-offset-[#09090B]"
                style={mono}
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
      <footer className="relative z-10 mx-auto max-w-[110rem] border-t border-white/[0.06] px-5 py-8 sm:px-8">
        <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
          <p
            className="text-[10px] uppercase tracking-[0.32em] text-[#52525B]"
            style={mono}
          >
            © 2026 EventX · Check-in station
          </p>
          <p
            className="text-[10px] uppercase tracking-[0.32em] text-[#52525B]"
            style={mono}
          >
            {scanning
              ? 'Scanning · Live'
              : result
                ? isAlready
                  ? 'Duplicate detected'
                  : 'Checked in'
                : 'Waiting'}
          </p>
        </div>
      </footer>
    </main>
  );
}