'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';

import api from '@/lib/api';
import { useAuth } from '@/providers/auth-provider';

import type { Certificate } from '@/types/certificate';

/* -------------------------------------------------------------------------- */
/*                              Constants & styles                            */
/* -------------------------------------------------------------------------- */

const display = {
  fontFamily:
    'var(--font-geist-sans), Inter, ui-sans-serif, system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: '-0.03em',
} as const;

const CONIC_BORDER =
  'conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.95) 334deg, #ffffff 357deg, transparent 360deg)';

const pageCss = `
  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(18px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  @keyframes pulseGlow {
    0%, 100% { opacity: .35; transform: scale(1); }
    50%      { opacity: .9;  transform: scale(1.5); }
  }

  @keyframes shimmer {
    0%   { transform: translateX(-130%); }
    100% { transform: translateX(130%); }
  }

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

const formatDate = (date?: string | null) =>
  date
    ? new Date(date).toLocaleDateString('en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : 'N/A';

const downloadPdf = async (certificateId: number) => {
  const { data } = await api.get<Blob>(`/certificates/${certificateId}/pdf`, {
    responseType: 'blob',
  });

  const blob = new Blob([data], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = `eventx-certificate-${certificateId}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/* -------------------------------------------------------------------------- */
/*                                   Page                                     */
/* -------------------------------------------------------------------------- */

export default function CertificateDetailsPage() {
  const { user } = useAuth();
  const params = useParams();

  const rawId = params.certificateId;
  const certificateId = Number(
    Array.isArray(rawId) ? rawId[0] : rawId,
  );

  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');

  useEffect(() => {
    if (!Number.isInteger(certificateId) || certificateId <= 0) {
      setError('Invalid certificate ID.');
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const load = async () => {
      try {
        setLoading(true);
        setError('');

        const { data } = await api.get<Certificate>(
          `/certificates/${certificateId}`,
          { signal: controller.signal },
        );

        if (!controller.signal.aborted) setCertificate(data);
      } catch (err) {
        if (controller.signal.aborted) return;

        console.error('Failed to load certificate:', err);
        setCertificate(null);
        setError(
          'This certificate could not be found or you do not have permission to view it.',
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void load();
    return () => controller.abort();
  }, [certificateId]);

  const handleDownload = useCallback(async () => {
    if (!Number.isInteger(certificateId)) return;

    try {
      setDownloading(true);
      setDownloadError('');
      await downloadPdf(certificateId);
    } catch (err) {
      console.error('Failed to download certificate:', err);
      setDownloadError('Failed to download certificate. Please try again.');
    } finally {
      setDownloading(false);
    }
  }, [certificateId]);

  if (!user) return null;

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: pageCss }} />

      {loading ? (
        <LoadingState />
      ) : !certificate ? (
        <NotFoundState message={error} />
      ) : (
        <CertificateView
          certificate={certificate}
          downloading={downloading}
          downloadError={downloadError}
          onDownload={handleDownload}
          onDismissDownloadError={() => setDownloadError('')}
        />
      )}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Loading state                               */
/* -------------------------------------------------------------------------- */

function LoadingState() {
  return (
    <div className="fade-up flex flex-col items-center justify-center py-32">
      <div className="relative h-14 w-14">
        <span className="absolute inset-0 rounded-full border border-white/[.08]" />
        <span className="absolute inset-0 animate-spin rounded-full border border-transparent border-t-cyan-300 border-r-violet-500" />
        <span className="absolute inset-2 rounded-full border border-violet-400/20" />
        <span className="absolute inset-5 rounded-full bg-cyan-300 shadow-[0_0_20px_rgba(103,232,249,.8)]" />
      </div>

      <p className="mt-7 font-mono text-[9px] font-bold uppercase tracking-[.45em] text-white/40">
        Loading certificate
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Not found state                              */
/* -------------------------------------------------------------------------- */

function NotFoundState({ message }: { message: string }) {
  return (
    <div className="fade-up mx-auto max-w-md py-24 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-300/30 bg-rose-300/[.12]">
        <span className="text-xl font-black text-rose-200">!</span>
      </div>

      <p className="mt-7 font-mono text-[10px] font-bold uppercase tracking-[.42em] text-rose-300/60">
        {message || 'NOT FOUND'}
      </p>

      <h1
        className="mt-5 text-3xl leading-[1.05] tracking-[-.05em] text-white sm:text-4xl"
        style={display}
      >
        Certificate not
        <br />
        <span className="italic text-white/35">found.</span>
      </h1>

      <p className="mx-auto mt-6 max-w-sm text-sm leading-7 text-white/50">
        This certificate may not exist or you may not have permission to view
        it.
      </p>

      <BackButton variant="primary" className="mt-10" />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Certificate view                              */
/* -------------------------------------------------------------------------- */

function CertificateView({
  certificate,
  downloading,
  downloadError,
  onDownload,
  onDismissDownloadError,
}: {
  certificate: Certificate;
  downloading: boolean;
  downloadError: string;
  onDownload: () => void;
  onDismissDownloadError: () => void;
}) {
  const participantName = certificate.user?.name || 'Participant';
  const eventTitle = certificate.event?.title || 'Event';
  const eventLocation = certificate.event?.location || 'Location TBA';
  const eventDate = formatDate(certificate.event?.startDate);
  const issuedDate = formatDate(certificate.issuedAt);

  return (
    <>
      {/* Hero */}
      <section className="fade-up pb-10 pt-4">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/[.06] px-3 py-1.5 backdrop-blur-md">
            <span className="relative flex h-1.5 w-1.5">
              <span
                className="absolute inset-0 rounded-full bg-cyan-300"
                style={{ animation: 'pulseGlow 2.2s ease-in-out infinite' }}
              />
              <span className="relative h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(103,232,249,.9)]" />
            </span>

            <span className="font-mono text-[9px] font-bold uppercase tracking-[.32em] text-cyan-200/80">
              Certificate of participation
            </span>
          </div>

          <h1 className="mt-7" style={display}>
            <span className="mx-auto block max-w-4xl text-3xl leading-[1.05] tracking-[-.05em] text-white sm:text-4xl lg:text-5xl">
              A record of{' '}
              <span className="bg-gradient-to-r from-cyan-200 via-violet-300 to-pink-300 bg-clip-text italic text-transparent">
                showing up.
              </span>
            </span>
          </h1>
        </div>
      </section>

      {/* Certificate */}
      <section className="fade-up-1 mx-auto max-w-5xl pb-20">
        <div className="relative">
          <GlowFrame />

          <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-[#131A33]/90 backdrop-blur-2xl">
            <ConicBorder />

            <div
              aria-hidden
              className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/70 to-transparent"
            />

            <div className="relative p-5 sm:p-8">
              <CertificateContent
                participantName={participantName}
                eventTitle={eventTitle}
                eventDate={eventDate}
                eventLocation={eventLocation}
                issuedDate={issuedDate}
                certificateNo={certificate.certificateNo}
              />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="fade-up-2 mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <DownloadButton
            downloading={downloading}
            onDownload={onDownload}
          />
          <BackButton variant="ghost" />
        </div>

        {downloadError && (
          <div
            role="alert"
            className="fade-up-2 mx-auto mt-4 flex max-w-md items-start gap-3 rounded-2xl border border-rose-300/30 bg-rose-400/[.08] px-4 py-3 text-sm text-rose-200"
          >
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-400/20 text-[10px] font-bold">
              !
            </span>
            <span className="flex-1">{downloadError}</span>
            <button
              type="button"
              onClick={onDismissDownloadError}
              aria-label="Dismiss error"
              className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-rose-200 transition hover:bg-rose-400/10"
            >
              ✕
            </button>
          </div>
        )}
      </section>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*                             Certificate content                            */
/* -------------------------------------------------------------------------- */

function CertificateContent({
  participantName,
  eventTitle,
  eventDate,
  eventLocation,
  issuedDate,
  certificateNo,
}: {
  participantName: string;
  eventTitle: string;
  eventDate: string;
  eventLocation: string;
  issuedDate: string;
  certificateNo: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-[1.5rem] border border-cyan-300/20 bg-[#0d1224]/60 px-5 py-12 sm:px-10 sm:py-16">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 h-48 w-96 -translate-x-1/2 rounded-full bg-cyan-300/[0.06] blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -right-24 h-56 w-56 rounded-full bg-violet-500/[0.08] blur-3xl"
      />

      <CornerBrackets />

      <div className="relative text-center">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.42em] text-cyan-300/70">
          EventX
        </p>

        <h1
          className="mt-6 text-3xl leading-tight tracking-[-.045em] text-white sm:text-4xl lg:text-5xl"
          style={display}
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

        <h2
          className="mt-4 text-3xl leading-tight tracking-[-.04em] sm:text-4xl"
          style={display}
        >
          <span className="bg-gradient-to-r from-cyan-200 via-white to-violet-200 bg-clip-text text-transparent">
            {participantName}
          </span>
        </h2>

        <p className="mx-auto mt-6 max-w-2xl text-sm text-white/55">
          for successfully attending and participating in
        </p>

        <h3
          className="mx-auto mt-4 max-w-3xl text-xl leading-[1.15] tracking-[-.035em] text-white sm:text-2xl"
          style={display}
        >
          {eventTitle}
        </h3>

        <div className="mx-auto mt-8 flex max-w-xl flex-col items-center gap-3 font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-white/50 sm:flex-row sm:justify-center sm:gap-6">
          <span className="flex items-center gap-2">
            <span className="h-1 w-1 rounded-full bg-cyan-300" />
            {eventDate}
          </span>

          <span className="hidden h-3 w-px bg-white/15 sm:block" />

          <span className="flex items-center gap-2">
            <span className="h-1 w-1 rounded-full bg-violet-300" />
            {eventLocation}
          </span>
        </div>

        <SignatureRow issuedDate={issuedDate} />

        <div className="mt-12">
          <p className="font-mono text-[9px] font-bold uppercase tracking-[0.32em] text-white/40">
            Certificate number
          </p>
          <p className="mt-2 font-mono text-[12px] font-bold tracking-[0.08em] text-cyan-200">
            {certificateNo}
          </p>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                             Small subcomponents                            */
/* -------------------------------------------------------------------------- */

function GlowFrame() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute -inset-[3px] rounded-[2.25rem] opacity-60 blur-xl"
      style={{ background: CONIC_BORDER, animation: 'borderGlow 11s linear infinite' }}
    />
  );
}

function ConicBorder() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-30 rounded-[2rem] p-px"
      style={{
        background: CONIC_BORDER,
        WebkitMask:
          'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
        mask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
        WebkitMaskComposite: 'xor',
        maskComposite: 'exclude',
        animation: 'borderGlow 11s linear infinite',
      }}
    />
  );
}

function CornerBrackets() {
  const positions = [
    'left-3 top-3 border-l-2 border-t-2 rounded-tl-md',
    'right-3 top-3 border-r-2 border-t-2 rounded-tr-md',
    'left-3 bottom-3 border-l-2 border-b-2 rounded-bl-md',
    'right-3 bottom-3 border-r-2 border-b-2 rounded-br-md',
  ];

  return (
    <>
      {positions.map((position) => (
        <span
          key={position}
          aria-hidden
          className={`pointer-events-none absolute h-6 w-6 border-cyan-300/60 ${position}`}
        />
      ))}
    </>
  );
}

function SignatureRow({ issuedDate }: { issuedDate: string }) {
  return (
    <div className="mt-14 flex flex-col items-center justify-center gap-10 sm:flex-row sm:items-end sm:justify-between">
      <SignatureBlock label="Event organizer" sub="EventX Organizer" />

      <div
        aria-hidden
        className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full text-[10px] font-black uppercase tracking-wide text-white"
        style={{
          background: 'radial-gradient(circle at 35% 30%, #F2A93B, #C9821F 70%)',
        }}
      >
        <span className="rotate-[-8deg]">EventX</span>
        <span className="pointer-events-none absolute -inset-1 rounded-full border border-amber-300/25" />
      </div>

      <SignatureBlock label="Issued date" sub={issuedDate} align="right" />
    </div>
  );
}

function SignatureBlock({
  label,
  sub,
  align = 'left',
}: {
  label: string;
  sub: string;
  align?: 'left' | 'right';
}) {
  const alignment =
    align === 'right'
      ? 'text-center sm:text-right'
      : 'text-center sm:text-left';
  const ruleAlignment =
    align === 'right' ? 'sm:ml-auto sm:mr-0' : 'sm:mx-0';

  return (
    <div className={alignment}>
      <div className={`mx-auto mb-2 w-44 border-t border-white/20 ${ruleAlignment}`} />
      <p className="text-sm font-bold text-white/90">{label}</p>
      <p className="mt-1 font-mono text-[9px] font-bold uppercase tracking-[0.24em] text-white/40">
        {sub}
      </p>
    </div>
  );
}

function DownloadButton({
  downloading,
  onDownload,
}: {
  downloading: boolean;
  onDownload: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onDownload}
      disabled={downloading}
      className="group relative inline-flex items-center justify-center gap-3 overflow-hidden rounded-full border border-cyan-200/40 bg-gradient-to-r from-cyan-300 via-cyan-400 to-violet-400 px-6 py-3.5 font-mono text-[10px] font-bold uppercase tracking-[.28em] text-[#031016] transition duration-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
      style={display}
    >
      {downloading ? (
        <>
          <span
            aria-hidden
            className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-black/25 border-t-black"
          />
          Preparing PDF…
        </>
      ) : (
        <>
          Download certificate PDF
          <span
            aria-hidden
            className="transition-transform duration-300 group-hover:translate-x-1"
          >
            →
          </span>
        </>
      )}

      {!downloading && (
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-1/2 -translate-x-[130%] skew-x-[-20deg] bg-white/60 blur-md group-hover:animate-[shimmer_.7s_ease-out]"
        />
      )}
    </button>
  );
}

function BackButton({
  variant = 'ghost',
  className = '',
}: {
  variant?: 'ghost' | 'primary';
  className?: string;
}) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 font-mono text-[10px] font-bold uppercase tracking-[.28em] transition duration-300';
  const styles =
    variant === 'primary'
      ? 'border border-cyan-200/40 bg-gradient-to-r from-cyan-300 via-cyan-400 to-violet-400 text-[#031016] hover:-translate-y-0.5 group'
      : 'border border-white/[0.10] bg-white/[0.04] text-white/60 backdrop-blur-md hover:border-white/[0.20] hover:bg-white/[0.06] hover:text-white';

  return (
    <Link href="/dashboard/certificates" className={`${base} ${styles} ${className}`}>
      <span
        aria-hidden
        className={variant === 'primary' ? 'transition-transform duration-300 group-hover:-translate-x-1' : ''}
      >
        ←
      </span>
      {variant === 'primary' ? 'Back to certificates' : 'Back to my certificates'}
    </Link>
  );
}