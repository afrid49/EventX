'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import axios from 'axios';

import api from '@/lib/api';
import { useAuth } from '@/providers/auth-provider';
import { getApiErrorMessage } from '@/lib/auth';

import type { Registration } from '@/types/registration';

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

export default function QrPassesPage() {
  const { user } = useAuth();

  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPasses = useCallback(async (signal?: AbortSignal) => {
    try {
      setLoading(true);
      setError('');

      const { data } = await api.get<Registration[]>('/registrations/my', {
        signal,
      });

      if (!signal?.aborted) setRegistrations(data ?? []);
    } catch (err) {
      if (signal?.aborted || axios.isCancel(err)) return;

      setError(
        getApiErrorMessage(
          err,
          'Unable to load your event passes. Please try again.',
        ),
      );
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadPasses(controller.signal);
    return () => controller.abort();
  }, [loadPasses]);

  const activeRegistrations = useMemo(
    () => registrations.filter((r) => r.status !== 'CANCELLED'),
    [registrations],
  );

  const cancelledRegistrations = useMemo(
    () => registrations.filter((r) => r.status === 'CANCELLED'),
    [registrations],
  );

  const attendedCount = useMemo(
    () => registrations.filter((r) => r.status === 'ATTENDED').length,
    [registrations],
  );

  const year = new Date().getFullYear();

  if (!user) return null;

  const hasPasses = !loading && !error && registrations.length > 0;

  return (
    <div className="eventx">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[36rem] bg-[radial-gradient(ellipse_at_20%_0%,rgba(99,102,241,.08),transparent_55%),radial-gradient(ellipse_at_85%_10%,rgba(6,182,212,.08),transparent_50%)]"
      />

      <div className="relative z-10">
        {/* Header */}
        <section className="mb-8">
          <p className="inline-flex items-center gap-2 rounded-full border border-indigo-500/20 bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
            Digital passes
          </p>

          <h1
            className="mt-5 text-3xl leading-tight tracking-[-.04em] text-slate-900 sm:text-4xl"
            style={display}
          >
            Your event passes
          </h1>

          <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
            Every registration gets its own secure QR pass. Open a pass when
            you arrive and let the organizer scan it to verify your attendance.
          </p>
        </section>

        {/* Stats */}
        {hasPasses && (
          <section
            aria-label="Pass statistics"
            className="mb-6 grid gap-3 sm:grid-cols-3"
          >
            <StatTile label="Total" value={registrations.length} tone="indigo" />
            <StatTile label="Active" value={activeRegistrations.length} tone="cyan" />
            <StatTile label="Attended" value={attendedCount} tone="emerald" />
          </section>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex min-h-[20rem] items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col items-center gap-5">
              <div className="relative h-12 w-12">
                <span className="absolute inset-0 rounded-full border-2 border-slate-200" />
                <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-indigo-600 border-r-cyan-400" />
                <span className="absolute inset-4 rounded-full bg-indigo-600" />
              </div>
              <p className="text-sm font-medium text-slate-600">
                Loading digital passes…
              </p>
            </div>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center"
          >
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-rose-100 text-xl font-bold text-rose-600">
              !
            </div>

            <h2
              className="mt-5 text-xl tracking-[-.02em] text-slate-900"
              style={display}
            >
              Couldn&apos;t load your passes
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
              {error}
            </p>

            <button
              type="button"
              onClick={() => void loadPasses()}
              className="group mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 active:translate-y-px"
            >
              Try again
              <span
                aria-hidden
                className="transition-transform duration-200 group-hover:translate-x-0.5"
              >
                →
              </span>
            </button>
          </div>
        )}

        {/* Empty */}
        {!loading && !error && registrations.length === 0 && (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center sm:p-16">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-indigo-50">
              <div className="h-8 w-8 rounded-md border-2 border-dashed border-indigo-300" />
            </div>

            <h2
              className="mt-5 text-xl tracking-[-.02em] text-slate-900"
              style={display}
            >
              No passes yet
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
              Register for an event and your unique digital access pass will
              appear here automatically.
            </p>

            <Link
              href="/dashboard/events"
              className="group mt-7 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 active:translate-y-px"
            >
              Browse events
              <span
                aria-hidden
                className="transition-transform duration-200 group-hover:translate-x-0.5"
              >
                →
              </span>
            </Link>
          </div>
        )}

        {/* Active passes */}
        {hasPasses && activeRegistrations.length > 0 && (
          <section className="mb-10">
            <div className="mb-5 flex items-end justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2
                  className="text-xl tracking-[-.02em] text-slate-900"
                  style={display}
                >
                  Active passes
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Ready for entry at the venue.
                </p>
              </div>

              <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                {activeRegistrations.length}
              </span>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              {activeRegistrations.map((registration) => (
                <PassCard
                  key={registration.id}
                  registration={registration}
                  year={year}
                />
              ))}
            </div>
          </section>
        )}

        {/* Cancelled */}
        {hasPasses && cancelledRegistrations.length > 0 && (
          <section className="mb-10">
            <div className="mb-5 border-b border-slate-200 pb-4">
              <h2
                className="text-xl tracking-[-.02em] text-slate-700"
                style={display}
              >
                Cancelled registrations
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                These passes can no longer be used for entry.
              </p>
            </div>

            <div className="space-y-2">
              {cancelledRegistrations.map((registration) => (
                <div
                  key={registration.id}
                  className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-700">
                      {registration.event?.title ?? 'Event'}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Registered {formatDate(registration.registeredAt)}
                    </p>
                  </div>

                  <span className="inline-flex w-fit items-center gap-1.5 self-start rounded-full border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 sm:self-center">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                    Cancelled
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Bottom nav */}
        {!loading && (
          <div className="flex flex-col items-center justify-center gap-3 border-t border-slate-200 pt-8 sm:flex-row">
            <Link
              href="/dashboard/my-events"
              className="group inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 active:translate-y-px"
            >
              <span
                aria-hidden
                className="transition-transform duration-200 group-hover:-translate-x-0.5"
              >
                ←
              </span>
              My events
            </Link>

            <Link
              href="/dashboard/events"
              className="group inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 active:translate-y-px"
            >
              Browse more events
              <span
                aria-hidden
                className="transition-transform duration-200 group-hover:translate-x-0.5"
              >
                →
              </span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Stat tile                                 */
/* -------------------------------------------------------------------------- */

function StatTile({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: 'indigo' | 'cyan' | 'emerald';
}) {
  const tones = {
    indigo: 'text-indigo-600',
    cyan: 'text-cyan-600',
    emerald: 'text-emerald-600',
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p
        className={`mt-2 text-3xl leading-none tracking-[-.03em] ${tones[tone]}`}
        style={display}
      >
        {String(value).padStart(2, '0')}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Pass card                                 */
/* -------------------------------------------------------------------------- */

function PassCard({
  registration,
  year,
}: {
  registration: Registration;
  year: number;
}) {
  const isAttended = registration.status === 'ATTENDED';
  const source = registration.event?.startDate ?? registration.registeredAt;

  const eventDate = formatDate(source);
  const eventTime = formatTime(source);

  const serial = `EVX-${year}-${String(registration.id).padStart(4, '0')}`;

  return (
    <article className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:border-indigo-200 hover:shadow-md">
      <div
        className={`h-1.5 ${
          isAttended
            ? 'bg-gradient-to-r from-emerald-500 via-emerald-400 to-cyan-400'
            : 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-400'
        }`}
      />

      <div className="border-b border-slate-100 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">Event pass</p>
            <h3
              className="mt-1.5 line-clamp-2 text-lg leading-tight tracking-[-.02em] text-slate-900"
              style={display}
            >
              {registration.event?.title ?? 'Event'}
            </h3>
          </div>

          <span
            className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium ${
              isAttended
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-cyan-200 bg-cyan-50 text-cyan-700'
            }`}
          >
            {isAttended ? 'Attended' : 'Confirmed'}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-600">
          <MetaDot>{eventDate}</MetaDot>
          <MetaDot>{eventTime}</MetaDot>
          {registration.event?.location && (
            <MetaDot>
              <span className="max-w-[15rem] truncate">
                {registration.event.location}
              </span>
            </MetaDot>
          )}
        </div>
      </div>

      <div className="grid grid-cols-[auto_1fr] items-center gap-5 p-5 sm:p-6">
        <div className="relative grid h-20 w-20 shrink-0 place-items-center rounded-xl border border-slate-200 bg-slate-50">
          <div className="grid grid-cols-5 grid-rows-5 gap-1 opacity-80">
            {Array.from({ length: 25 }).map((_, qrIndex) => (
              <span
                key={qrIndex}
                className={`rounded-[1px] ${
                  (qrIndex * 7 + registration.id) % 3 === 0
                    ? 'bg-indigo-600'
                    : (qrIndex * 5 + registration.id) % 4 === 0
                      ? 'bg-indigo-400'
                      : 'bg-slate-300'
                }`}
              />
            ))}
          </div>

          <span className="absolute -left-1 -top-1 h-3 w-3 border-l-2 border-t-2 border-indigo-500" />
          <span className="absolute -right-1 -top-1 h-3 w-3 border-r-2 border-t-2 border-indigo-500" />
          <span className="absolute -bottom-1 -left-1 h-3 w-3 border-b-2 border-l-2 border-cyan-500" />
          <span className="absolute -bottom-1 -right-1 h-3 w-3 border-b-2 border-r-2 border-cyan-500" />
        </div>

        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">Pass number</p>
          <p className="mt-1 truncate text-sm font-semibold tracking-wide text-indigo-700">
            {serial}
          </p>
          <p className="mt-1.5 text-xs leading-5 text-slate-600">
            {isAttended
              ? 'Attendance verified. Your pass remains available.'
              : 'Your unique QR pass is ready for check-in.'}
          </p>
        </div>
      </div>

      <div className="border-t border-slate-100 p-4 sm:px-6 sm:py-4">
        <Link
          href={`/dashboard/qr/${registration.id}`}
          className="group/button flex w-full items-center justify-between rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-500 active:translate-y-px"
        >
          <span>Open digital pass</span>
          <span
            aria-hidden
            className="transition-transform duration-200 group-hover/button:translate-x-0.5"
          >
            →
          </span>
        </Link>
      </div>
    </article>
  );
}

function MetaDot({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
      {children}
    </span>
  );
}