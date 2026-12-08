
'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';

import api from '@/lib/api';
import { getApiErrorMessage } from '@/lib/auth';

import StatCard from '@/components/ui/StatCard';

import type {
  EventRegistration,
  RegistrationStatus,
  RegistrationStats,
} from '@/types/registration';

import type {
  EventCertificate,
  GenerateCertificateResponse,
} from '@/types/certificate';

interface RegistrationRow extends EventRegistration {
  attendedAt?: string | null;
}

interface EventInfo {
  id: number;
  title: string;
  location?: string | null;
  startDate?: string;
  endDate?: string;
  status?: string;
}

type LoadErrors = {
  event: string;
  registrations: string;
  stats: string;
  certificates: string;
};

const EMPTY_ERRORS: LoadErrors = {
  event: '',
  registrations: '',
  stats: '',
  certificates: '',
};

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: '-0.03em',
};

const statusStyle: Record<
  RegistrationStatus,
  { label: string; classes: string; dot: string }
> = {
  REGISTERED: {
    label: 'Registered',
    classes: 'border-cyan-200 bg-cyan-50 text-cyan-700',
    dot: 'bg-cyan-500',
  },
  ATTENDED: {
    label: 'Attended',
    classes: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    dot: 'bg-emerald-500',
  },
  CANCELLED: {
    label: 'Cancelled',
    classes: 'border-rose-200 bg-rose-50 text-rose-700',
    dot: 'bg-rose-500',
  },
};

function formatDate(value?: string | null): string {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

function formatDateTime(value?: string | null): string {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function getInitials(
  name?: string | null,
  email?: string | null,
): string {
  if (name?.trim()) {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join('')
      .toUpperCase();
  }

  return email?.slice(0, 2).toUpperCase() || 'U';
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isCancel(error)) return fallback;

  return getApiErrorMessage(error, fallback);
}

export default function ManageRegistrationsPage() {
  const params = useParams<{ eventId: string }>();
  const eventId = Number(params.eventId);

  const validEventId =
    Number.isSafeInteger(eventId) && eventId > 0;

  const activeRequestRef = useRef<AbortController | null>(null);
  const hasLoadedRef = useRef(false);

  const [event, setEvent] = useState<EventInfo | null>(null);
  const [registrations, setRegistrations] = useState<RegistrationRow[]>([]);
  const [stats, setStats] = useState<RegistrationStats | null>(null);
  const [certificates, setCertificates] = useState<EventCertificate[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [generatingIds, setGeneratingIds] = useState<Set<number>>(
    () => new Set(),
  );

  const [search, setSearch] = useState('');
  const [filter, setFilter] =
    useState<RegistrationStatus | 'ALL'>('ALL');

  const [errors, setErrors] = useState<LoadErrors>(EMPTY_ERRORS);
  const [actionError, setActionError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  const loadData = useCallback(
    async (signal: AbortSignal) => {
      if (!validEventId) {
        setErrors({
          ...EMPTY_ERRORS,
          event: 'The event ID is invalid.',
        });
        setLoading(false);
        setRefreshing(false);
        hasLoadedRef.current = true;
        return;
      }

      setErrors(EMPTY_ERRORS);

      const requests = await Promise.allSettled([
        api.get<EventInfo>(`/events/${eventId}`, { signal }),
        api.get<EventRegistration[]>(
          `/registrations/events/${eventId}`,
          { signal },
        ),
        api.get<RegistrationStats>(
          `/registrations/events/${eventId}/stats`,
          { signal },
        ),
        api.get<EventCertificate[]>(
          `/certificates/events/${eventId}`,
          { signal },
        ),
      ]);

      if (signal.aborted) return;

      const nextErrors: LoadErrors = { ...EMPTY_ERRORS };

      const [eventResult, registrationsResult, statsResult, certificatesResult] =
        requests;

      if (eventResult.status === 'fulfilled') {
        setEvent(eventResult.value.data);
      } else {
        nextErrors.event = getErrorMessage(
          eventResult.reason,
          'Unable to load event details.',
        );
      }

      if (registrationsResult.status === 'fulfilled') {
        setRegistrations(
          Array.isArray(registrationsResult.value.data)
            ? (registrationsResult.value.data as RegistrationRow[])
            : [],
        );
      } else {
        nextErrors.registrations = getErrorMessage(
          registrationsResult.reason,
          'Unable to load registrations.',
        );
      }

      if (statsResult.status === 'fulfilled') {
        setStats(statsResult.value.data);
      } else {
        nextErrors.stats = getErrorMessage(
          statsResult.reason,
          'Unable to load registration statistics.',
        );
      }

      if (certificatesResult.status === 'fulfilled') {
        setCertificates(
          Array.isArray(certificatesResult.value.data)
            ? certificatesResult.value.data
            : [],
        );
      } else {
        nextErrors.certificates = getErrorMessage(
          certificatesResult.reason,
          'Unable to load certificates.',
        );
      }

      setErrors(nextErrors);
      setLoading(false);
      setRefreshing(false);
      hasLoadedRef.current = true;
    },
    [eventId, validEventId],
  );

  useEffect(() => {
    const controller = new AbortController();

    activeRequestRef.current = controller;

    void loadData(controller.signal);

    return () => {
      controller.abort();

      if (activeRequestRef.current === controller) {
        activeRequestRef.current = null;
      }
    };
  }, [loadData, retryKey]);

  const refresh = useCallback(() => {
    if (activeRequestRef.current) {
      activeRequestRef.current.abort();
    }

    setRefreshing(true);
    setRetryKey((current) => current + 1);
  }, []);

  const certificateMap = useMemo(() => {
    const map = new Map<number, EventCertificate>();

    certificates.forEach((certificate) => {
      map.set(certificate.userId, certificate);
    });

    return map;
  }, [certificates]);

  const filteredRegistrations = useMemo(() => {
    const query = search.trim().toLowerCase();

    return registrations.filter((registration) => {
      const name = registration.user?.name?.toLowerCase() ?? '';
      const email = registration.user?.email?.toLowerCase() ?? '';

      const matchesSearch =
        !query || name.includes(query) || email.includes(query);

      const matchesFilter =
        filter === 'ALL' || registration.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [registrations, search, filter]);

  const attendanceRate = useMemo(() => {
    if (!stats || stats.totalRegistrations <= 0) return 0;

    return Math.min(
      100,
      Math.round((stats.attended / stats.totalRegistrations) * 100),
    );
  }, [stats]);

  const generateCertificate = useCallback(
    async (registrationId: number) => {
      if (generatingIds.has(registrationId)) return;

      setGeneratingIds((current) => {
        const next = new Set(current);
        next.add(registrationId);
        return next;
      });

      setActionError('');

      try {
        const response =
          await api.post<GenerateCertificateResponse>(
            `/certificates/registrations/${registrationId}/generate`,
          );

        const generated = response.data.certificate;

        const certificate: EventCertificate = {
          id: generated.id,
          certificateNo: generated.certificateNo,
          issuedAt: generated.issuedAt,
          userId: generated.userId,
          eventId: generated.eventId,
          user: generated.user ?? {
            id: generated.userId,
            name: 'Participant',
            email: '',
          },
        };

        setCertificates((current) => {
          const existing = current.some(
            (item) => item.userId === certificate.userId,
          );

          if (existing) {
            return current.map((item) =>
              item.userId === certificate.userId
                ? certificate
                : item,
            );
          }

          return [...current, certificate];
        });
      } catch (error) {
        setActionError(
          getErrorMessage(
            error,
            'Could not generate the certificate. Please try again.',
          ),
        );
      } finally {
        setGeneratingIds((current) => {
          const next = new Set(current);
          next.delete(registrationId);
          return next;
        });
      }
    },
    [generatingIds],
  );

  const clearFilters = useCallback(() => {
    setSearch('');
    setFilter('ALL');
  }, []);

  if (!validEventId) {
    return (
      <PageMessage
        title="Invalid event"
        description="The event ID in this address is invalid."
        href="/organizer/events"
        actionLabel="View events"
      />
    );
  }

  if (loading) {
    return <LoadingScreen />;
  }

  const hasRegistrationError = Boolean(errors.registrations);
  const hasAnyError = Object.values(errors).some(Boolean);

  return (
    <div className="eventx relative min-h-full">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[36rem] bg-[radial-gradient(ellipse_at_20%_0%,rgba(99,102,241,.08),transparent_55%),radial-gradient(ellipse_at_85%_10%,rgba(6,182,212,.08),transparent_50%)]"
      />

      <div className="relative z-10">
        <header className="mb-8">
          <div className="mb-5 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <Link
              href="/organizer"
              className="transition hover:text-indigo-600"
            >
              Organizer
            </Link>

            <span aria-hidden>/</span>

            <Link
              href="/organizer/events"
              className="transition hover:text-indigo-600"
            >
              Events
            </Link>

            <span aria-hidden>/</span>

            <span className="font-medium text-slate-700">
              Registrations
            </span>
          </div>

          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                Event management
              </p>

              <h1
                className="mt-4 text-3xl leading-tight tracking-[-.04em] text-slate-900 sm:text-4xl"
                style={display}
              >
                Participants
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
                Manage registrations, track attendance, and issue
                certificates.
              </p>

              {event && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700">
                    {event.title}
                  </span>

                  {event.location && (
                    <span className="text-xs text-slate-500">
                      {event.location}
                    </span>
                  )}
                </div>
              )}

              {errors.event && (
                <p role="alert" className="mt-3 text-sm text-rose-600">
                  {errors.event}
                </p>
              )}
            </div>

            <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
              <Link
                href={`/organizer/events/${eventId}/check-in`}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-500 active:translate-y-px"
              >
                Scan QR
                <span aria-hidden>→</span>
              </Link>

              <button
                type="button"
                onClick={refresh}
                disabled={refreshing}
                className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {refreshing ? 'Refreshing…' : 'Refresh'}
              </button>
            </div>
          </div>
        </header>

        {hasAnyError && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-rose-800">
                  Some information could not be loaded
                </p>

                <ul className="mt-2 space-y-1 text-sm text-rose-700">
                  {Object.entries(errors)
                    .filter(([, message]) => Boolean(message))
                    .map(([key, message]) => (
                      <li key={key}>{message}</li>
                    ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={refresh}
                disabled={refreshing}
                className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {actionError && (
          <div
            role="alert"
            className="mb-6 flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            <p>{actionError}</p>

            <button
              type="button"
              onClick={() => setActionError('')}
              aria-label="Dismiss certificate error"
              className="shrink-0 rounded px-2 py-1 hover:bg-rose-100"
            >
              ✕
            </button>
          </div>
        )}

        <section
          aria-label="Registration statistics"
          className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <StatCard
            label="Total registrations"
            value={
              errors.stats
                ? '—'
                : stats?.totalRegistrations ?? registrations.length
            }
            accent="neutral"
          />

          <StatCard
            label="Registered"
            value={errors.stats ? '—' : stats?.registered ?? '—'}
            accent="cyan"
          />

          <StatCard
            label="Attended"
            value={errors.stats ? '—' : stats?.attended ?? '—'}
            accent="emerald"
          />

          <StatCard
            label="Attendance rate"
            value={errors.stats ? '—' : `${attendanceRate}%`}
            accent="violet"
          />
        </section>

        <section className="mb-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative sm:w-72">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <circle cx="7" cy="7" r="5" />
                  <path d="M11 11L14 14" />
                </svg>
              </span>

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search participants..."
                aria-label="Search participants"
                className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
              />
            </div>

            <select
              value={filter}
              onChange={(event) =>
                setFilter(
                  event.target.value as RegistrationStatus | 'ALL',
                )
              }
              aria-label="Filter by registration status"
              className="h-10 cursor-pointer rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 outline-none transition hover:border-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
            >
              <option value="ALL">All statuses</option>
              <option value="REGISTERED">Registered</option>
              <option value="ATTENDED">Attended</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {hasRegistrationError ? (
            <EmptyState
              title="Registrations unavailable"
              description="The participant list could not be loaded. Retry to fetch the latest registrations."
              actionLabel="Retry"
              onAction={refresh}
            />
          ) : filteredRegistrations.length === 0 ? (
            <EmptyState
              hasSearch={Boolean(search || filter !== 'ALL')}
              onClear={clearFilters}
              eventId={eventId}
            />
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[850px]">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50">
                      {[
                        'Participant',
                        'Registered',
                        'Status',
                        'Attendance',
                        'Certificate',
                      ].map((heading) => (
                        <th
                          key={heading}
                          className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 first:pl-6"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {filteredRegistrations.map((registration) => (
                      <RegistrationTableRow
                        key={registration.id}
                        registration={registration}
                        certificate={certificateMap.get(registration.userId)}
                        generating={generatingIds.has(registration.id)}
                        onGenerate={generateCertificate}
                      />
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-slate-100 md:hidden">
                {filteredRegistrations.map((registration) => (
                  <RegistrationMobileCard
                    key={registration.id}
                    registration={registration}
                    certificate={certificateMap.get(registration.userId)}
                    generating={generatingIds.has(registration.id)}
                    onGenerate={generateCertificate}
                  />
                ))}
              </div>
            </>
          )}

          <div className="flex flex-col gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p>
              Showing{' '}
              <span className="font-semibold text-slate-700">
                {filteredRegistrations.length}
              </span>{' '}
              of{' '}
              <span className="font-semibold text-slate-700">
                {registrations.length}
              </span>{' '}
              participants
            </p>

            <span>
              {refreshing ? 'Updating data…' : 'Last loaded data'}
            </span>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-cyan-50 p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                Event operations
              </p>

              <h2
                className="mt-2 text-xl tracking-[-.02em] text-slate-900 sm:text-2xl"
                style={display}
              >
                Ready for the next scan?
              </h2>

              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                Open the check-in scanner to verify attendee passes and
                update attendance.
              </p>
            </div>

            <Link
              href={`/organizer/events/${eventId}/check-in`}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-500"
            >
              Open scanner
              <span aria-hidden>→</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

function RegistrationTableRow({
  registration,
  certificate,
  generating,
  onGenerate,
}: {
  registration: RegistrationRow;
  certificate?: EventCertificate;
  generating: boolean;
  onGenerate: (registrationId: number) => void;
}) {
  const status = statusStyle[registration.status];

  return (
    <tr className="border-b border-slate-100 transition last:border-b-0 hover:bg-slate-50/60">
      <td className="px-6 py-4">
        <ParticipantIdentity registration={registration} />
      </td>

      <td className="px-5 py-4 text-sm text-slate-700">
        {formatDate(registration.registeredAt)}
      </td>

      <td className="px-5 py-4">
        <StatusBadge status={status} />
      </td>

      <td className="px-5 py-4">
        <AttendanceInfo attendedAt={registration.attendedAt} />
      </td>

      <td className="px-5 py-4">
        <CertificateAction
          registration={registration}
          certificate={certificate}
          generating={generating}
          onGenerate={onGenerate}
        />
      </td>
    </tr>
  );
}

function RegistrationMobileCard({
  registration,
  certificate,
  generating,
  onGenerate,
}: {
  registration: RegistrationRow;
  certificate?: EventCertificate;
  generating: boolean;
  onGenerate: (registrationId: number) => void;
}) {
  const status = statusStyle[registration.status];

  return (
    <article className="p-4">
      <div className="flex items-start justify-between gap-3">
        <ParticipantIdentity registration={registration} />

        <StatusBadge status={status} size="small" />
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
        <div>
          <dt className="text-slate-500">Registered</dt>
          <dd className="mt-1 text-slate-900">
            {formatDate(registration.registeredAt)}
          </dd>
        </div>

        <div>
          <dt className="text-slate-500">Attendance</dt>
          <dd className="mt-1 text-slate-900">
            {registration.attendedAt
              ? formatDateTime(registration.attendedAt)
              : 'Not attended'}
          </dd>
        </div>
      </dl>

      <div className="mt-4">
        <CertificateAction
          registration={registration}
          certificate={certificate}
          generating={generating}
          onGenerate={onGenerate}
          fullWidth
        />
      </div>
    </article>
  );
}

function ParticipantIdentity({
  registration,
}: {
  registration: RegistrationRow;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-xs font-bold text-indigo-700">
        {getInitials(
          registration.user?.name,
          registration.user?.email,
        )}
      </div>

      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-slate-900">
          {registration.user?.name || 'Unnamed participant'}
        </p>

        <p className="mt-0.5 truncate text-xs text-slate-500">
          {registration.user?.email || 'No email available'}
        </p>
      </div>
    </div>
  );
}

function AttendanceInfo({
  attendedAt,
}: {
  attendedAt?: string | null;
}) {
  if (!attendedAt) {
    return (
      <span className="text-xs text-slate-400">
        Not attended
      </span>
    );
  }

  return (
    <div>
      <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Checked in
      </p>

      <p className="mt-0.5 text-xs text-slate-500">
        {formatDateTime(attendedAt)}
      </p>
    </div>
  );
}

function CertificateAction({
  registration,
  certificate,
  generating,
  onGenerate,
  fullWidth = false,
}: {
  registration: RegistrationRow;
  certificate?: EventCertificate;
  generating: boolean;
  onGenerate: (registrationId: number) => void;
  fullWidth?: boolean;
}) {
  if (certificate) {
    return (
      <span className="inline-flex items-center justify-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
        ✓ Issued
      </span>
    );
  }

  if (registration.status !== 'ATTENDED') {
    return (
      <span className="text-xs text-slate-400">
        Awaiting attendance
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onGenerate(registration.id)}
      disabled={generating}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-50 ${
        fullWidth ? 'w-full' : ''
      }`}
    >
      {generating ? (
        <>
          <span
            aria-hidden
            className="h-3 w-3 animate-spin rounded-full border-2 border-violet-300 border-t-violet-700"
          />
          Generating…
        </>
      ) : (
        'Issue certificate'
      )}
    </button>
  );
}

function StatusBadge({
  status,
  size = 'default',
}: {
  status: { label: string; classes: string; dot: string };
  size?: 'default' | 'small';
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border font-medium ${status.classes} ${
        size === 'small'
          ? 'px-2 py-0.5 text-[10px]'
          : 'px-2.5 py-1 text-xs'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
      {status.label}
    </span>
  );
}


function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  hasSearch = false,
  onClear,
  eventId,
}: {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  hasSearch?: boolean;
  onClear?: () => void;
  eventId?: number;
}) {
  const heading =
    title ??
    (hasSearch ? 'No matching participants' : 'No registrations yet');

  const message =
    description ??
    (hasSearch
      ? 'Try changing your search or status filter.'
      : 'When people register for this event, their registrations will appear here.');

  return (
    <div className="px-6 py-16 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-xl font-bold text-indigo-600">
        ◇
      </div>

      <h3
        className="mt-5 text-xl tracking-[-.02em] text-slate-900"
        style={display}
      >
        {heading}
      </h3>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
        {message}
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        {actionLabel && onAction && (
          <button
            type="button"
            onClick={onAction}
            className="inline-flex h-10 items-center rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            {actionLabel}
          </button>
        )}

        {hasSearch && onClear && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Clear filters
          </button>
        )}

        {!actionLabel && eventId && (
          <Link
            href={`/organizer/events/${eventId}/check-in`}
            className="inline-flex h-10 items-center rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            Open scanner
          </Link>
        )}
      </div>
    </div>
  );
}


function LoadingScreen() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="eventx flex min-h-[60vh] items-center justify-center"
    >
      <div className="flex flex-col items-center gap-5">
        <div className="relative h-11 w-11">
          <span className="absolute inset-0 rounded-full border-2 border-slate-200" />
          <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-indigo-600 border-r-cyan-400" />
        </div>

        <p className="text-sm font-medium text-slate-600">
          Loading registrations...
        </p>
      </div>
    </div>
  );
}

function PageMessage({
  title,
  description,
  href,
  actionLabel,
}: {
  title: string;
  description: string;
  href: string;
  actionLabel: string;
}) {
  return (
    <div className="eventx flex min-h-[50vh] items-center justify-center px-5">
      <div className="max-w-md text-center">
        <h1
          className="text-2xl text-slate-900"
          style={display}
        >
          {title}
        </h1>

        <p className="mt-3 text-sm leading-6 text-slate-500">
          {description}
        </p>

        <Link
          href={href}
          className="mt-6 inline-flex h-10 items-center rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-500"
        >
          {actionLabel}
        </Link>
      </div>
    </div>
  );
}
