'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import axios from 'axios';

import api from '@/lib/api';
import { useAuth } from '@/providers/auth-provider';
import { getApiErrorMessage } from '@/lib/auth';

import type { Certificate } from '@/types/certificate';

/* -------------------------------------------------------------------------- */
/*                              Constants & helpers                           */
/* -------------------------------------------------------------------------- */

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: '-0.03em',
} as const;

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

/* -------------------------------------------------------------------------- */
/*                                   Page                                     */
/* -------------------------------------------------------------------------- */

export default function CertificatesPage() {
  const { user } = useAuth();

  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloadError, setDownloadError] = useState('');

  const loadCertificates = useCallback(async (signal?: AbortSignal) => {
    try {
      setLoading(true);
      setError('');

      const { data } = await api.get<Certificate[]>('/certificates/my', {
        signal,
      });

      if (!signal?.aborted) setCertificates(data ?? []);
    } catch (err) {
      if (signal?.aborted || axios.isCancel(err)) return;

      console.error('Failed to load certificates:', err);
      setError(
        getApiErrorMessage(
          err,
          'Unable to load your certificates right now. Please try again.',
        ),
      );
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadCertificates(controller.signal);
    return () => controller.abort();
  }, [loadCertificates]);

  const downloadCertificate = useCallback(async (certificateId: number) => {
    setDownloadError('');

    try {
      const { data } = await api.get<Blob>(
        `/certificates/${certificateId}/pdf`,
        { responseType: 'blob' },
      );

      const blob = new Blob([data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = url;
      link.download = `eventx-certificate-${certificateId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      console.error('Failed to download certificate:', err);
      setDownloadError('Failed to download certificate. Please try again.');
    }
  }, []);

  if (!user) return null;

  return (
    <div className="eventx">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[36rem] bg-[radial-gradient(ellipse_at_20%_0%,rgba(99,102,241,.08),transparent_55%),radial-gradient(ellipse_at_85%_10%,rgba(6,182,212,.08),transparent_50%)]"
      />

      <div className="relative z-10">
        <header className="mb-8">
          <p className="inline-flex items-center gap-2 rounded-full border border-indigo-500/20 bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
            Achievements
          </p>

          <h1
            className="mt-5 text-3xl leading-tight tracking-[-.04em] text-slate-900 sm:text-4xl"
            style={display}
          >
            My certificates
          </h1>

          <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
            Every event you saw through to the end, with proof to show for it.
          </p>
        </header>

        {downloadError && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm leading-6 text-rose-700"
          >
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-rose-600 text-[11px] font-bold text-white">
              !
            </span>
            <span className="flex-1">{downloadError}</span>
            <button
              type="button"
              onClick={() => setDownloadError('')}
              aria-label="Dismiss error"
              className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-rose-500 transition hover:bg-rose-100"
            >
              ✕
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-[22rem] animate-pulse rounded-2xl border border-slate-200 bg-slate-100"
              />
            ))}
          </div>
        ) : error ? (
          <ErrorState
            message={error}
            onRetry={() => void loadCertificates()}
          />
        ) : certificates.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2
                  className="text-xl tracking-[-.02em] text-slate-900"
                  style={display}
                >
                  Earned certificates
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Ready to view or download.
                </p>
              </div>

              <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                {certificates.length}{' '}
                {certificates.length === 1 ? 'certificate' : 'certificates'}
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {certificates.map((certificate) => (
                <CertificateCard
                  key={certificate.id}
                  certificate={certificate}
                  onDownload={downloadCertificate}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                             Certificate card                               */
/* -------------------------------------------------------------------------- */

function CertificateCard({
  certificate,
  onDownload,
}: {
  certificate: Certificate;
  onDownload: (id: number) => void;
}) {
  const eventTitle = certificate.event?.title ?? 'EventX Event';
  const location = certificate.event?.location ?? 'Location TBA';
  const issuedDate = certificate.issuedAt
    ? formatDate(certificate.issuedAt)
    : '—';

  return (
    <article className="group flex h-full min-h-[22rem] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md">
      <div className="h-1.5 bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-400" />

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Certificate of participation
            </p>

            <h3
              className="mt-2 line-clamp-2 text-base leading-tight tracking-[-.01em] text-slate-900"
              style={display}
            >
              {eventTitle}
            </h3>
          </div>

          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-amber-50 text-lg ring-1 ring-amber-200">
            <span aria-hidden>🏆</span>
          </div>
        </div>

        <dl className="mt-5 space-y-3 border-t border-dashed border-slate-200 pt-4">
          <DetailRow
            label="Certificate no."
            value={certificate.certificateNo}
            valueClass="text-indigo-700"
          />
          <DetailRow label="Issued" value={issuedDate} />
          <DetailRow label="Location" value={location} truncate />
        </dl>

        <div className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          <span className="text-[10px] font-medium text-emerald-700">
            Verified achievement
          </span>
        </div>

        <div className="mt-auto grid grid-cols-2 gap-2 pt-5">
          <Link
            href={`/dashboard/certificates/${certificate.id}`}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 active:translate-y-px"
          >
            View
          </Link>

          <button
            type="button"
            onClick={() => onDownload(certificate.id)}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-500 active:translate-y-px"
          >
            Download PDF
          </button>
        </div>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 Detail row                                 */
/* -------------------------------------------------------------------------- */

function DetailRow({
  label,
  value,
  valueClass = 'text-slate-900',
  truncate = false,
}: {
  label: string;
  value: string;
  valueClass?: string;
  truncate?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="shrink-0 text-xs font-medium text-slate-500">{label}</dt>
      <dd
        className={`max-w-[65%] text-right text-xs font-medium ${
          truncate ? 'truncate' : ''
        } ${valueClass}`}
        title={truncate ? value : undefined}
      >
        {value}
      </dd>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 Empty state                                */
/* -------------------------------------------------------------------------- */

function EmptyState() {
  return (
    <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center sm:px-10">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-amber-50 text-2xl">
        🏆
      </div>

      <h2
        className="mt-5 text-xl tracking-[-.02em] text-slate-900"
        style={display}
      >
        Nothing issued yet
      </h2>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
        Certificates will appear here once an organizer issues one for an event
        you attended.
      </p>

      <Link
        href="/dashboard/my-events"
        className="group mt-7 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 active:translate-y-px"
      >
        View my registrations
        <span
          aria-hidden
          className="transition-transform duration-200 group-hover:translate-x-0.5"
        >
          →
        </span>
      </Link>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 Error state                                */
/* -------------------------------------------------------------------------- */

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-3xl border border-rose-200 bg-rose-50 px-6 py-16 text-center sm:px-10"
    >
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-rose-100 text-xl font-bold text-rose-600">
        !
      </div>

      <h2
        className="mt-5 text-xl tracking-[-.02em] text-slate-900"
        style={display}
      >
        Something went wrong
      </h2>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
        {message}
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 active:translate-y-px"
      >
        Try again
      </button>
    </div>
  );
}