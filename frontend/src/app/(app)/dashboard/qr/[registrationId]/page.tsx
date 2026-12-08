'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import { QRCodeCanvas } from 'qrcode.react';

import api from '@/lib/api';
import { useAuth } from '@/providers/auth-provider';
import { getApiErrorMessage } from '@/lib/auth';

/* -------------------------------------------------------------------------- */
/*                                    Types                                   */
/* -------------------------------------------------------------------------- */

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

/* -------------------------------------------------------------------------- */
/*                                   Helpers                                  */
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

const formatTime = (date: string) =>
  new Date(date).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });

const statusConfig = {
  ATTENDED: {
    label: 'Checked in',
    note: 'Your attendance has been recorded successfully.',
    mark: '✓',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  },
  CANCELLED: {
    label: 'Registration cancelled',
    note: 'This ticket is no longer valid for entry.',
    mark: '×',
    className: 'border-rose-200 bg-rose-50 text-rose-700',
  },
  REGISTERED: {
    label: 'Registration confirmed',
    note: 'Present this QR code at the entrance to check in.',
    mark: '✓',
    className: 'border-cyan-200 bg-cyan-50 text-cyan-700',
  },
} as const;

/* -------------------------------------------------------------------------- */
/*                                   Page                                     */
/* -------------------------------------------------------------------------- */

export default function CheckInQRPage() {
  const { user } = useAuth();
  const params = useParams();
  const registrationId = Number(params.registrationId);

  const [registration, setRegistration] = useState<Registration | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!Number.isInteger(registrationId) || registrationId <= 0) {
      setError('Invalid registration ID.');
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const load = async () => {
      try {
        setLoading(true);
        setError('');

        const { data } = await api.get<Registration[]>('/registrations/my', {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        const found = data.find((item) => item.id === registrationId);

        if (!found) {
          setError('Registration not found.');
          return;
        }

        setRegistration(found);
      } catch (err) {
        if (controller.signal.aborted || axios.isCancel(err)) return;

        setError(
          getApiErrorMessage(
            err,
            'Unable to load your registration. Please try again.',
          ),
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void load();
    return () => controller.abort();
  }, [registrationId]);

  if (!user) return null;

  /* Loading ---------------------------------------------------------------- */

  if (loading) {
    return (
      <div className="eventx flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-5">
          <div className="relative h-12 w-12">
            <span className="absolute inset-0 rounded-full border-2 border-slate-200" />
            <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-indigo-600 border-r-cyan-400" />
            <span className="absolute inset-4 rounded-full bg-indigo-600" />
          </div>
          <p className="text-sm font-medium text-slate-600">
            Loading your pass…
          </p>
        </div>
      </div>
    );
  }

  /* Error ------------------------------------------------------------------ */

  if (error || !registration) {
    return (
      <div className="eventx">
        <div className="mx-auto w-full max-w-md py-24 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-rose-50 text-xl font-bold text-rose-600">
            !
          </div>

          <h1
            className="mt-5 text-2xl tracking-[-.02em] text-slate-900"
            style={display}
          >
            Unable to load your ticket
          </h1>

          <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-600">
            {error || 'Registration not found.'}
          </p>

          <BackLink variant="primary" className="mt-8" />
        </div>
      </div>
    );
  }

  /* Ready ------------------------------------------------------------------ */

  const status = statusConfig[registration.status];
  const isCancelled = registration.status === 'CANCELLED';
  const isAttended = registration.status === 'ATTENDED';
  const isActive = !isCancelled && !isAttended;

  const year = new Date().getFullYear();
  const serial = `EVX-${year}-${String(registration.id).padStart(4, '0')}`;

  const eventDate = formatDate(registration.event.startDate);
  const eventTime = formatTime(registration.event.startDate);
  const registeredDate = formatDate(registration.registeredAt);

  const footerMessage = isCancelled
    ? 'This registration has been cancelled.'
    : isAttended
      ? 'Attendance verified — enjoy the event.'
      : 'Keep this screen open at the venue.';

  return (
    <div className="eventx">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[36rem] bg-[radial-gradient(ellipse_at_20%_0%,rgba(99,102,241,.08),transparent_55%),radial-gradient(ellipse_at_85%_10%,rgba(6,182,212,.08),transparent_50%)]"
      />

      <div className="relative z-10 mx-auto max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <BackLink />

          <h1
            className="mt-4 text-3xl leading-tight tracking-[-.04em] text-slate-900 sm:text-4xl"
            style={display}
          >
            Your event pass
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            Show this QR code at the entrance to check in.
          </p>
        </div>

        {/* Ticket */}
        <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg shadow-indigo-900/5">
          {/* Header */}
          <div className="border-b border-slate-100 p-6 sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500">
                  Event access
                </p>
                <h2
                  className="mt-1.5 max-w-xl text-xl leading-tight tracking-[-.02em] text-slate-900 sm:text-2xl"
                  style={display}
                >
                  {registration.event.title}
                </h2>
              </div>

              <div className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-xs font-medium text-slate-500">Ticket</p>
                <p className="mt-1 text-sm font-semibold tracking-wide text-indigo-700">
                  {serial}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
              <MetaDot>{eventDate}</MetaDot>
              <MetaDot>{eventTime}</MetaDot>
              {registration.event.location && (
                <MetaDot>{registration.event.location}</MetaDot>
              )}
            </div>
          </div>

          {/* Body */}
          <div className="grid md:grid-cols-[1fr_0.82fr]">
            {/* QR side */}
            <div className="relative flex flex-col items-center justify-center border-b border-slate-100 px-6 py-9 sm:px-8 md:border-b-0 md:border-r">
              <div className="relative">
                <div
                  className={`relative rounded-2xl border border-slate-200 bg-white p-5 shadow-xl ${
                    isActive ? 'qr-active' : ''
                  } ${isCancelled ? 'opacity-40 grayscale' : ''}`}
                >
                  <QRCodeCanvas
                    value={registration.checkInToken}
                    size={220}
                    level="H"
                    includeMargin
                  />

                  {isActive && (
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-5 overflow-hidden rounded-lg"
                    >
                      <div className="scan-line absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-cyan-400/30 to-transparent" />
                    </div>
                  )}
                </div>

                <CornerBracket position="tl" />
                <CornerBracket position="tr" />
                <CornerBracket position="bl" />
                <CornerBracket position="br" />
              </div>

              <p className="mt-7 text-sm font-medium text-slate-700">
                Scan at entrance
              </p>
              <p className="mt-1 max-w-xs text-center text-xs leading-5 text-slate-500">
                Hold your screen steady while the organizer scans your
                registration.
              </p>
            </div>

            {/* Info side */}
            <div className="flex flex-col px-6 py-8 sm:px-8">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Access status
              </p>

              <div
                className={`mt-3 flex items-start gap-3 rounded-xl border p-4 ${status.className}`}
              >
                <span
                  aria-hidden
                  className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/80 text-xs font-bold"
                >
                  {status.mark}
                </span>

                <div>
                  <p className="text-sm font-semibold">{status.label}</p>
                  <p className="mt-1 text-xs leading-5 opacity-80">
                    {status.note}
                  </p>
                </div>
              </div>

              <div className="my-6 h-px bg-slate-100" />

              <dl className="space-y-4">
                <InfoRow
                  label="Registration ID"
                  value={`#${String(registration.id).padStart(6, '0')}`}
                />
                <InfoRow label="Registered" value={registeredDate} />
              </dl>
            </div>
          </div>

          {/* Footer */}
          <div className="border-t border-slate-100 px-6 py-4 sm:px-8">
            <div className="flex flex-col items-center justify-between gap-2 text-xs text-slate-500 sm:flex-row">
              <span>EventX Digital Pass</span>
              <span
                className={
                  isCancelled
                    ? 'font-medium text-rose-600'
                    : 'font-medium text-emerald-600'
                }
              >
                {isCancelled ? 'Void' : 'Valid access'}
              </span>
            </div>
          </div>
        </article>

        <p className="mt-6 text-center text-sm leading-6 text-slate-600">
          {footerMessage}
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Small components                             */
/* -------------------------------------------------------------------------- */

function BackLink({
  variant = 'ghost',
  className = '',
}: {
  variant?: 'ghost' | 'primary';
  className?: string;
}) {
  const base =
    'group inline-flex items-center gap-2 text-sm font-medium transition';
  const styles =
    variant === 'primary'
      ? 'rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 active:translate-y-px'
      : 'text-slate-600 hover:text-slate-900';

  return (
    <Link href="/dashboard/my-events" className={`${base} ${styles} ${className}`}>
      <span
        aria-hidden
        className="transition-transform duration-200 group-hover:-translate-x-0.5"
      >
        ←
      </span>
      Back to my events
    </Link>
  );
}

function MetaDot({ children }: { children: ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
      {children}
    </span>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm font-semibold text-slate-900">{value}</dd>
    </div>
  );
}

function CornerBracket({
  position,
}: {
  position: 'tl' | 'tr' | 'bl' | 'br';
}) {
  const positions = {
    tl: { classes: '-left-2 -top-2 border-l-2 border-t-2 border-indigo-500' },
    tr: { classes: '-right-2 -top-2 border-r-2 border-t-2 border-indigo-500' },
    bl: {
      classes: '-bottom-2 -left-2 border-b-2 border-l-2 border-cyan-500',
    },
    br: {
      classes: '-bottom-2 -right-2 border-b-2 border-r-2 border-cyan-500',
    },
  };

  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute h-6 w-6 ${positions[position].classes}`}
    />
  );
}