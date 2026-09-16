'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

import api from '@/lib/api';
import { getUser } from '@/lib/auth';

interface Certificate {
  id: number;
  certificateNo: string;
  issuedAt: string;
  pdfUrl: string | null;
  event: {
    id: number;
    title: string;
    startDate: string;
    endDate: string;
    location: string | null;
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
    0% { transform: translate3d(0, 0, 0) scale(1); }
    50% { transform: translate3d(4%, -3%, 0) scale(1.08); }
    100% { transform: translate3d(0, 0, 0) scale(1); }
  }

  @keyframes driftReverse {
    0% { transform: translate3d(0, 0, 0) scale(1); }
    50% { transform: translate3d(-5%, 4%, 0) scale(1.06); }
    100% { transform: translate3d(0, 0, 0) scale(1); }
  }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(22px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @keyframes pulseGlow {
    0%, 100% { opacity: 0.35; transform: scale(0.96); }
    50% { opacity: 0.7; transform: scale(1.04); }
  }

  @keyframes shimmer {
    0% { transform: translateX(-120%); }
    100% { transform: translateX(120%); }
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
    animation: fadeUp 0.85s cubic-bezier(.2,.7,.2,1) .2s both;
  }

  .fade-up-3 {
    animation: fadeUp 0.85s cubic-bezier(.2,.7,.2,1) .3s both;
  }

  .certificate-card {
    position: relative;
    isolation: isolate;
    transition: transform 500ms cubic-bezier(.2,.7,.2,1);
  }

  .certificate-card:hover {
    transform: translateY(-6px);
  }

  .line-clamp-2 {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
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

export default function CertificatesPage() {
  const router = useRouter();

  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const currentUser = getUser();

    if (!currentUser) {
      router.push('/login');
      return;
    }

    async function loadCertificates() {
      try {
        const response = await api.get<Certificate[]>(
          '/certificates/my',
        );

        setCertificates(response.data);
      } catch (error) {
        console.error('Failed to load certificates:', error);
      } finally {
        setLoading(false);
      }
    }

    loadCertificates();
  }, [router]);

  async function downloadCertificate(certificateId: number) {
    try {
      const response = await api.get(
        `/certificates/${certificateId}/pdf`,
        {
          responseType: 'blob',
        },
      );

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
              Loading certificates…
            </p>
          </div>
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
              Certificates
            </span>
          </Link>

          <Link
            href="/dashboard"
            className="group inline-flex items-center gap-2 rounded-full border border-white/[0.10] bg-white/[0.04] px-4 py-2.5 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-white/55 transition-all duration-300 hover:border-cyan-300/30 hover:bg-cyan-300/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
          >
            <span className="transition-transform duration-300 group-hover:-translate-x-0.5">
              ←
            </span>
            Dashboard
          </Link>
        </nav>
      </header>

      {/* ═══════════════════════════════════════════════════════════
          HERO
      ═══════════════════════════════════════════════════════════ */}

      <section className="relative z-10 mx-auto max-w-[110rem] px-5 pb-12 pt-12 sm:px-8 sm:pb-14 sm:pt-16">
        <div className="fade-up max-w-3xl">

          <h1
            className="font-black text-white"
            style={{
              ...display,
              fontSize: 'clamp(2.25rem, 5vw, 4.25rem)',
              lineHeight: 1.02,
              letterSpacing: '-0.05em',
            }}
          >
            My{' '}
            <span className="bg-gradient-to-r from-cyan-200 via-violet-300 to-pink-300 bg-clip-text font-bold italic text-transparent">
              certificates.
            </span>
          </h1>

          <p className="mt-6 max-w-2xl text-sm leading-7 text-white/50 sm:text-base">
            Every event you saw through to the end, with proof to show
            for it.
          </p>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          CERTIFICATES
      ═══════════════════════════════════════════════════════════ */}

      <section className="relative z-10 border-t border-white/[0.06]">
        <div className="mx-auto max-w-[110rem] px-5 py-12 sm:px-8 sm:py-16">
          {certificates.length === 0 ? (
            <EmptyState />
          ) : (
            <div>
              {/* Section heading */}
              <div className="mb-10 flex flex-wrap items-end justify-between gap-5 fade-up-1">
                <div className="flex items-center gap-3">
                  <span className="h-px w-8 bg-cyan-300/60" />

                  <h2
                    className="font-black text-white"
                    style={{
                      ...display,
                      fontSize: 'clamp(1.5rem, 2.5vw, 2rem)',
                      letterSpacing: '-0.04em',
                      lineHeight: 1.05,
                    }}
                  >
                    Earned certificates
                  </h2>
                </div>

                <div className="rounded-full border border-white/[0.10] bg-white/[0.04] px-4 py-2 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-white/45">
                  {certificates.length}{' '}
                  {certificates.length === 1
                    ? 'certificate'
                    : 'certificates'}
                </div>
              </div>

              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {certificates.map((certificate, index) => (
                  <CertificateCard
                    key={certificate.id}
                    certificate={certificate}
                    index={index}
                    onDownload={downloadCertificate}
                  />
                ))}
              </div>
            </div>
          )}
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

/* ═══════════════════════════════════════════════════════════════
   CERTIFICATE CARD — with rotating border glow
   ═══════════════════════════════════════════════════════════════ */

function CertificateCard({
  certificate,
  index,
  onDownload,
}: {
  certificate: Certificate;
  index: number;
  onDownload: (id: number) => void;
}) {
  return (
    <article className="certificate-card group relative rounded-[1.75rem] fade-up-2">
      {/* Rotating glow halo — blurred aura behind the card */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-[3px] rounded-[1.9rem] opacity-40 blur-xl transition-opacity duration-700 group-hover:opacity-90"
        style={{
          background:
            'conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.9) 334deg, #ffffff 357deg, transparent 360deg)',
          animation: 'borderGlow 11s linear infinite',
        }}
      />

      {/* Card surface */}
      <div className="relative flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-white/15 bg-[#131A33]/85 shadow-[0_20px_60px_-20px_rgba(0,0,0,.7)] backdrop-blur-2xl">
        {/* Rotating border light */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-30 rounded-[1.75rem] p-px"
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
          className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/70 to-transparent"
        />

        <div className="relative z-10 flex flex-1 flex-col p-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-white/40">
                Certificate of participation
              </p>

              <h3
                className="mt-2 line-clamp-2 text-lg font-black leading-tight tracking-[-0.035em] text-white transition duration-300 group-hover:text-cyan-100"
                style={display}
              >
                {certificate.event.title}
              </h3>
            </div>

            {/* Seal */}
            <div className="relative shrink-0">
              <div
                className="flex h-12 w-12 items-center justify-center rounded-full text-lg text-white shadow-[0_8px_24px_-8px_rgba(242,169,59,0.6)]"
                style={{
                  background:
                    'radial-gradient(circle at 35% 30%, #F2A93B, #C9821F 70%)',
                }}
                aria-hidden
              >
                🏆
              </div>

              <span
                aria-hidden
                className="absolute inset-0 rounded-full border border-amber-300/30"
                style={{ animation: 'pulseGlow 2.5s ease-in-out infinite' }}
              />
            </div>
          </div>

          {/* Details */}
          <div className="mt-6 space-y-3 border-t border-dashed border-white/[0.10] pt-5 text-sm">
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.24em] text-white/40">
                Certificate no.
              </span>
              <span className="truncate font-mono text-[10px] font-bold tracking-[0.06em] text-cyan-200">
                {certificate.certificateNo}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.24em] text-white/40">
                Issued
              </span>
              <span className="font-mono text-[10px] font-bold tracking-[0.04em] text-white/85">
                {new Date(certificate.issuedAt).toLocaleDateString(
                  'en-US',
                  {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  },
                )}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.24em] text-white/40">
                Location
              </span>
              <span className="max-w-[60%] truncate text-right font-mono text-[10px] font-bold tracking-[0.04em] text-white/85">
                {certificate.event.location || 'Location TBA'}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-auto pt-6 grid grid-cols-2 gap-3">
            <Link
              href={`/dashboard/certificates/${certificate.id}`}
              className="group/btn inline-flex items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-3 font-mono text-[9px] font-bold uppercase tracking-[0.28em] text-white/75 transition duration-300 hover:border-cyan-300/40 hover:bg-cyan-300/[0.08] hover:text-cyan-200"
            >
              View
            </Link>

            <button
              onClick={() => onDownload(certificate.id)}
              className="group/btn relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl border border-cyan-300/30 bg-gradient-to-r from-cyan-300/15 via-violet-400/15 to-pink-400/15 px-4 py-3 font-mono text-[9px] font-bold uppercase tracking-[0.28em] text-white transition duration-300 hover:border-cyan-300/50 hover:from-cyan-300/25 hover:via-violet-400/25 hover:to-pink-400/25"
            >
              Download PDF

              <span
                aria-hidden
                className="absolute inset-y-0 left-[-40%] w-[35%] -skew-x-12 bg-gradient-to-r from-transparent via-white/[0.14] to-transparent opacity-0 transition-opacity duration-300 group-hover/btn:opacity-100"
              />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

/* ═══════════════════════════════════════════════════════════════
   EMPTY STATE
   ═══════════════════════════════════════════════════════════════ */

function EmptyState() {
  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-white/[0.10] bg-white/[0.035] px-7 py-20 text-center shadow-[0_30px_100px_rgba(0,0,0,0.18)] backdrop-blur-xl fade-up sm:px-10">
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent"
      />

      <div
        aria-hidden
        className="absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300/[0.05] blur-3xl"
      />

      {/* Icon */}
      <div
        aria-hidden
        className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-amber-300/20 bg-amber-300/[0.06]"
      >
        <div className="absolute inset-2 rounded-full border border-dashed border-white/[0.10]" />

        <span className="text-2xl">🏆</span>
      </div>

      <div className="relative mx-auto mt-8 max-w-lg">
        <p className="font-mono text-[9px] font-bold uppercase tracking-[0.42em] text-white/35">
          No certificates yet
        </p>

        <h2 className="mt-6">
          <span
            className="block text-3xl font-black leading-[1.05] tracking-[-0.045em] text-white sm:text-4xl"
            style={display}
          >
            Nothing issued.
          </span>

          <span
            className="mt-2 block text-3xl font-bold italic leading-[1.05] tracking-[-0.035em] text-white/35 sm:text-4xl"
            style={display}
          >
            Yet.
          </span>
        </h2>

        <p className="mx-auto mt-6 max-w-md text-sm leading-7 text-white/50">
          Certificates will appear here once an organizer issues one
          for an event you attended.
        </p>

        <div className="mt-8 flex justify-center">
          <Link
            href="/dashboard/my-events"
            className="group inline-flex items-center gap-3 rounded-full border border-cyan-300/25 bg-cyan-300/[0.09] px-6 py-3 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-cyan-100 transition duration-500 hover:border-cyan-300/45 hover:bg-cyan-300/[0.14]"
          >
            View my registrations

            <span className="transition-transform duration-500 group-hover:translate-x-1">
              →
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}