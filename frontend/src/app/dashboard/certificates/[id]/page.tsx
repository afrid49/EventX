'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

import api from '@/lib/api';
import { getUser } from '@/lib/auth';

interface Certificate {
  id: number;
  certificateNo: string;
  issuedAt: string;
  pdfUrl: string | null;

  user: {
    id: number;
    name: string;
    email: string;
  };

  event: {
    id: number;
    title: string;
    description: string;
    location: string | null;
    startDate: string;
    endDate: string;
  };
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
    0% { transform: translate3d(0,0,0) scale(1); }
    50% { transform: translate3d(4%,-3%,0) scale(1.06); }
    100% { transform: translate3d(0,0,0) scale(1); }
  }

  @keyframes driftReverse {
    0% { transform: translate3d(0,0,0) scale(1); }
    50% { transform: translate3d(-4%,3%,0) scale(1.06); }
    100% { transform: translate3d(0,0,0) scale(1); }
  }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(18px); }
    to   { opacity: 1; transform: translateY(0); }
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

export default function CertificateDetailsPage() {
  const router = useRouter();
  const params = useParams();

  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const certificateId = Number(params.id);

  useEffect(() => {
    const currentUser = getUser();

    if (!currentUser) {
      router.push('/login');
      return;
    }

    async function loadCertificate() {
      try {
        const response = await api.get<Certificate>(
          `/certificates/${certificateId}`,
        );

        setCertificate(response.data);
      } catch (error) {
        console.error('Failed to load certificate:', error);
      } finally {
        setLoading(false);
      }
    }

    if (!Number.isNaN(certificateId)) {
      loadCertificate();
    } else {
      setLoading(false);
    }
  }, [certificateId, router]);

  async function downloadCertificate() {
    try {
      setDownloading(true);

      const response = await api.get(`/certificates/${certificateId}/pdf`, {
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(response.data);

      const link = document.createElement('a');

      link.href = url;
      link.download = `certificate-${certificateId}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to download certificate:', error);

      alert('Failed to download certificate. Please try again.');
    } finally {
      setDownloading(false);
    }
  }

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

            <span className="absolute inset-0 animate-spin rounded-full border border-transparent border-t-cyan-300 border-r-violet-500" />

            <span className="absolute inset-3 rounded-full border border-white/[0.04]" />

            <span className="absolute inset-6 rounded-full bg-cyan-300 shadow-[0_0_25px_rgba(103,232,249,0.8)]" />
          </div>

          <div className="text-center">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.42em] text-cyan-300/70">
              EventX
            </p>

            <p className="mt-3 text-sm text-white/40">
              Loading certificate…
            </p>
          </div>
        </div>
      </main>
    );
  }

  /* ──────────────────────────────────────────────────────────────
     NOT FOUND
     ────────────────────────────────────────────────────────────── */

  if (!certificate) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#03040B] px-6 text-white">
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
            NOT FOUND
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
            Certificate not
            <br />
            <span className="font-bold italic text-white/35">
              found.
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-sm text-sm leading-relaxed text-white/55">
            This certificate may not exist or you may not have permission
            to view it.
          </p>

          <Link
            href="/dashboard/certificates"
            className="group mt-10 inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] px-5 py-3 font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/60 backdrop-blur-xl transition-all duration-300 hover:border-cyan-300/30 hover:bg-cyan-300/[0.06] hover:text-white"
          >
            <span className="transition-transform duration-300 group-hover:-translate-x-1">
              ←
            </span>
            Back to certificates
          </Link>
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
          BACKGROUND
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
              Certificate
            </span>
          </Link>

          <Link
            href="/dashboard/certificates"
            className="group inline-flex items-center gap-2 rounded-full border border-white/[0.10] bg-white/[0.04] px-4 py-2.5 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-white/55 transition-all duration-300 hover:border-cyan-300/30 hover:bg-cyan-300/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
          >
            <span className="transition-transform duration-300 group-hover:-translate-x-0.5">
              ←
            </span>
            My certificates
          </Link>
        </nav>
      </header>

      {/* ═══════════════════════════════════════════════════════════
          HERO
      ═══════════════════════════════════════════════════════════ */}

      <section className="relative z-10 mx-auto max-w-[110rem] px-5 pb-10 pt-10 sm:px-8 sm:pb-12 sm:pt-14">
        <div className="fade-up text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/[0.05] px-3 py-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.32em] text-cyan-300/80">
            <span className="relative flex h-2 w-2">
              <span className="absolute inset-0 rounded-full bg-cyan-300/40" />
              <span className="absolute inset-0 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.8)]" />
            </span>
            Certificate of participation
          </div>

          <h1
            className="mx-auto max-w-4xl font-black text-white"
            style={{
              ...display,
              fontSize: 'clamp(1.75rem, 3.5vw, 2.75rem)',
              lineHeight: 1.05,
              letterSpacing: '-0.045em',
            }}
          >
            A record of{' '}
            <span className="bg-gradient-to-r from-cyan-200 via-violet-300 to-pink-300 bg-clip-text font-bold italic text-transparent">
              showing up.
            </span>
          </h1>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          CERTIFICATE
      ═══════════════════════════════════════════════════════════ */}

      <section className="relative z-10 mx-auto max-w-5xl px-5 pb-20 sm:px-8">
        <div className="fade-up-1 relative">
          {/* Rotating glow halo — blurred aura behind the card */}
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-[3px] rounded-[2.25rem] opacity-60 blur-xl"
            style={{
              background:
                'conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.9) 334deg, #ffffff 357deg, transparent 360deg)',
              animation: 'borderGlow 11s linear infinite',
            }}
          />

          {/* Card surface */}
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

            <div
              aria-hidden
              className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/70 to-transparent"
            />

            {/* Inner certificate frame */}
            <div className="relative p-5 sm:p-8">
              <div className="relative overflow-hidden rounded-[1.5rem] border border-cyan-300/20 bg-[#0d1224]/60 px-5 py-12 sm:px-10 sm:py-16">
                {/* Inner glow */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute left-1/2 top-0 h-48 w-96 -translate-x-1/2 rounded-full bg-cyan-300/[0.06] blur-3xl"
                />

                <div
                  aria-hidden
                  className="pointer-events-none absolute -bottom-24 -right-24 h-56 w-56 rounded-full bg-violet-500/[0.08] blur-3xl"
                />

                {/* Corner flourishes */}
                {[
                  'left-3 top-3 border-l-2 border-t-2 rounded-tl-md',
                  'right-3 top-3 border-r-2 border-t-2 rounded-tr-md',
                  'left-3 bottom-3 border-l-2 border-b-2 rounded-bl-md',
                  'right-3 bottom-3 border-r-2 border-b-2 rounded-br-md',
                ].map((pos) => (
                  <span
                    key={pos}
                    aria-hidden
                    className={`pointer-events-none absolute h-6 w-6 border-cyan-300/60 ${pos}`}
                  />
                ))}

                {/* Content */}
                <div className="relative text-center">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.42em] text-cyan-300/70">
                    EventX
                  </p>

                  <h1
                    className="mt-6 font-black leading-tight text-white"
                    style={{
                      ...display,
                      fontSize: 'clamp(1.75rem, 4vw, 3rem)',
                      letterSpacing: '-0.045em',
                    }}
                  >
                    Certificate of Participation
                  </h1>

                  <div className="mx-auto mt-8 flex items-center justify-center gap-3">
                    <span className="h-px w-12 bg-gradient-to-r from-transparent to-cyan-300/60" />

                    <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(103,232,249,0.9)]" />

                    <span className="h-px w-12 bg-gradient-to-l from-transparent to-cyan-300/60" />
                  </div>

                  <p className="mx-auto mt-7 max-w-xl text-sm text-white/55">
                    This certificate is proudly presented to
                  </p>

                  {/* Participant name */}
                  <h2
                    className="mt-4 font-black"
                    style={{
                      ...display,
                      fontSize: 'clamp(1.75rem, 4vw, 2.75rem)',
                      letterSpacing: '-0.04em',
                    }}
                  >
                    <span className="bg-gradient-to-r from-cyan-200 via-white to-violet-200 bg-clip-text text-transparent">
                      {certificate.user?.name || 'Participant'}
                    </span>
                  </h2>

                  <p className="mx-auto mt-6 max-w-2xl text-sm text-white/55">
                    for successfully attending and participating in
                  </p>

                  {/* Event title */}
                  <h3
                    className="mx-auto mt-4 max-w-3xl font-black text-white"
                    style={{
                      ...display,
                      fontSize: 'clamp(1.25rem, 2.5vw, 1.75rem)',
                      letterSpacing: '-0.035em',
                      lineHeight: 1.15,
                    }}
                  >
                    {certificate.event?.title || 'Event'}
                  </h3>

                  {/* Event info */}
                  <div className="mx-auto mt-8 flex max-w-xl flex-col items-center gap-3 font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-white/50 sm:flex-row sm:justify-center sm:gap-6">
                    <span className="flex items-center gap-2">
                      <span className="h-1 w-1 rounded-full bg-cyan-300" />
                      {certificate.event?.startDate
                        ? new Date(certificate.event.startDate).toLocaleDateString(
                            'en-US',
                            {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            },
                          )
                        : 'N/A'}
                    </span>

                    <span className="hidden h-3 w-px bg-white/15 sm:block" />

                    <span className="flex items-center gap-2">
                      <span className="h-1 w-1 rounded-full bg-violet-300" />
                      {certificate.event?.location || 'Location TBA'}
                    </span>
                  </div>

                  {/* Signature / Seal / Issue date */}
                  <div className="mt-14 flex flex-col items-center justify-center gap-10 sm:flex-row sm:items-end sm:justify-between">
                    {/* Left — signature */}
                    <div className="text-center sm:text-left">
                      <div className="mx-auto mb-2 w-44 border-t border-white/20 sm:mx-0" />
                      <p className="text-sm font-bold text-white/90">
                        Event organizer
                      </p>
                      <p className="mt-1 font-mono text-[9px] font-bold uppercase tracking-[0.24em] text-white/40">
                        EventX Organizer
                      </p>
                    </div>

                    {/* Center — seal */}
                    <div
                      className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full text-[10px] font-black uppercase tracking-wide text-white shadow-[0_8px_30px_-8px_rgba(242,169,59,0.7)]"
                      style={{
                        background:
                          'radial-gradient(circle at 35% 30%, #F2A93B, #C9821F 70%)',
                      }}
                      aria-hidden
                    >
                      <span className="rotate-[-8deg]">EventX</span>

                      <span className="pointer-events-none absolute -inset-1 rounded-full border border-amber-300/25" />
                    </div>

                    {/* Right — issue date */}
                    <div className="text-center sm:text-right">
                      <div className="mx-auto mb-2 w-44 border-t border-white/20 sm:ml-auto sm:mr-0" />
                      <p className="text-sm font-bold text-white/90">
                        Issued date
                      </p>
                      <p className="mt-1 font-mono text-[9px] font-bold uppercase tracking-[0.24em] text-white/40">
                        {new Date(certificate.issuedAt).toLocaleDateString(
                          'en-US',
                          {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          },
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Certificate number */}
                  <div className="mt-12">
                    <p className="font-mono text-[9px] font-bold uppercase tracking-[0.32em] text-white/40">
                      Certificate number
                    </p>

                    <p className="mt-2 font-mono text-[12px] font-bold tracking-[0.08em] text-cyan-200">
                      {certificate.certificateNo}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════
            ACTIONS
        ═══════════════════════════════════════════════════════════ */}

        <div className="fade-up-2 mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            onClick={downloadCertificate}
            disabled={downloading}
            className="group relative inline-flex items-center justify-center gap-3 overflow-hidden rounded-full border border-cyan-300/30 bg-gradient-to-r from-cyan-300/15 via-violet-400/15 to-pink-400/15 px-6 py-3.5 font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white shadow-[0_0_45px_-12px_rgba(34,211,238,0.8)] transition-all duration-300 hover:-translate-y-0.5 hover:border-cyan-300/50 hover:from-cyan-300/25 hover:via-violet-400/25 hover:to-pink-400/25 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
          >
            {downloading ? (
              <>
                <span
                  aria-hidden
                  className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/25 border-t-cyan-300"
                />
                Preparing PDF…
              </>
            ) : (
              <>
                Download certificate PDF
                <span
                  aria-hidden
                  className="transition-transform duration-500 group-hover:translate-x-1"
                >
                  →
                </span>
              </>
            )}

            {!downloading && (
              <span
                aria-hidden
                className="absolute inset-y-0 left-[-40%] w-[35%] -skew-x-12 bg-gradient-to-r from-transparent via-white/[0.14] to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />
            )}
          </button>

          <Link
            href="/dashboard/certificates"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/[0.10] bg-white/[0.04] px-6 py-3.5 font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white/60 transition-all duration-300 hover:border-white/[0.20] hover:bg-white/[0.06] hover:text-white"
          >
            Back to my certificates
          </Link>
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