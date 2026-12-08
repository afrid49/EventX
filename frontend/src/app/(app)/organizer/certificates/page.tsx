
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import axios from 'axios';

import api from '@/lib/api';
import { useAuth } from '@/providers/auth-provider';
import { getApiErrorMessage } from '@/lib/auth';

import StatCard from '@/components/ui/StatCard';

import type { Event } from '@/types/event';
import type { EventCertificate } from '@/types/certificate';

interface EventOption {
  id: number;
  title: string;
  startDate: string;
  status: string;
  _count?: {
    registrations: number;
  };
}

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: '-0.03em',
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

function getInitials(name?: string | null, email?: string): string {
  if (name?.trim()) {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase();
  }

  return email?.slice(0, 2).toUpperCase() ?? 'U';
}

export default function OrganizerCertificatesPage() {
  const { user, activeOrganization } = useAuth();

  const orgId = activeOrganization?.id ?? null;

  const [events, setEvents] = useState<EventOption[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(
    null,
  );
  const [certificates, setCertificates] = useState<EventCertificate[]>([]);

  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingCertificates, setLoadingCertificates] = useState(false);

  const [eventError, setEventError] = useState('');
  const [certificateError, setCertificateError] = useState('');
  const [downloadError, setDownloadError] = useState('');

  const [search, setSearch] = useState('');
  const [eventRetryKey, setEventRetryKey] = useState(0);
  const [certificateRetryKey, setCertificateRetryKey] = useState(0);
  const [downloadingIds, setDownloadingIds] = useState<number[]>([]);

  const loadEvents = useCallback(
    async (signal: AbortSignal) => {
      if (!orgId) {
        setEvents([]);
        setSelectedEventId(null);
        setCertificates([]);
        setLoadingEvents(false);
        setLoadingCertificates(false);
        setEventError('');
        setCertificateError('');
        return;
      }

      setLoadingEvents(true);
      setEventError('');

      try {
        const response = await api.get<Event[]>('/events/my', { signal });

        if (signal.aborted) return;

        const orgEvents = (response.data ?? [])
          .filter((event) => event.organizationId === orgId)
          .map<EventOption>((event) => ({
            id: event.id,
            title: event.title,
            startDate: event.startDate,
            status: event.status,
            _count: event._count,
          }));

        setEvents(orgEvents);

        setSelectedEventId((current) =>
          orgEvents.some((event) => event.id === current)
            ? current
            : (orgEvents[0]?.id ?? null),
        );
      } catch (err) {
        if (signal.aborted || axios.isCancel(err)) return;

        setEvents([]);
        setSelectedEventId(null);
        setCertificates([]);
        setEventError(
          getApiErrorMessage(err, 'Failed to load events.'),
        );
      } finally {
        if (!signal.aborted) {
          setLoadingEvents(false);
        }
      }
    },
    [orgId],
  );

  useEffect(() => {
    const controller = new AbortController();

    void loadEvents(controller.signal);

    return () => controller.abort();
  }, [loadEvents, eventRetryKey]);

  useEffect(() => {
    setCertificates([]);
    setCertificateError('');
    setDownloadError('');
    setSearch('');

    if (!selectedEventId || !orgId) {
      setLoadingCertificates(false);
      return;
    }

    const controller = new AbortController();

    const loadCertificates = async () => {
      setLoadingCertificates(true);
      setCertificateError('');

      try {
        const response = await api.get<EventCertificate[]>(
          `/certificates/events/${selectedEventId}`,
          { signal: controller.signal },
        );

        if (!controller.signal.aborted) {
          setCertificates(response.data ?? []);
        }
      } catch (err) {
        if (controller.signal.aborted || axios.isCancel(err)) return;

        setCertificates([]);
        setCertificateError(
          getApiErrorMessage(
            err,
            'Failed to load certificates for this event.',
          ),
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoadingCertificates(false);
        }
      }
    };

    void loadCertificates();

    return () => controller.abort();
  }, [selectedEventId, orgId, certificateRetryKey]);

  const selectedEvent = useMemo(
    () => events.find((event) => event.id === selectedEventId) ?? null,
    [events, selectedEventId],
  );

  const filteredCertificates = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return certificates;

    return certificates.filter((certificate) => {
      const name = certificate.user?.name?.toLowerCase() ?? '';
      const email = certificate.user?.email?.toLowerCase() ?? '';
      const number = certificate.certificateNo.toLowerCase();

      return (
        name.includes(query) ||
        email.includes(query) ||
        number.includes(query)
      );
    });
  }, [certificates, search]);

  const downloadCertificate = useCallback(
    async (certificateId: number) => {
      if (downloadingIds.includes(certificateId)) return;

      setDownloadingIds((current) => [...current, certificateId]);
      setDownloadError('');

      let objectUrl: string | null = null;

      try {
        const response = await api.get<Blob>(
          `/certificates/${certificateId}/pdf`,
          { responseType: 'blob' },
        );

        const blob = new Blob([response.data], {
          type: 'application/pdf',
        });

        objectUrl = window.URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = `eventx-certificate-${certificateId}.pdf`;

        document.body.appendChild(link);
        link.click();
        link.remove();
      } catch (err) {
        console.error('Certificate download failed:', err);
        setDownloadError(
          getApiErrorMessage(
            err,
            'Failed to download the certificate. Please try again.',
          ),
        );
      } finally {
        if (objectUrl) {
          window.setTimeout(() => {
            window.URL.revokeObjectURL(objectUrl!);
          }, 1000);
        }

        setDownloadingIds((current) =>
          current.filter((id) => id !== certificateId),
        );
      }
    },
    [downloadingIds],
  );

  if (!user) return null;

  if (!activeOrganization) {
    return (
      <EmptyScreen
        icon="◈"
        title="No organization selected"
        description="Choose an organization from the switcher in the topbar to manage its certificates."
      />
    );
  }

  if (loadingEvents) {
    return <LoadingScreen message="Loading events..." />;
  }

  return (
    <div className="eventx">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[36rem] bg-[radial-gradient(ellipse_at_20%_0%,rgba(99,102,241,.08),transparent_55%),radial-gradient(ellipse_at_85%_10%,rgba(6,182,212,.08),transparent_50%)]"
      />

      <div className="relative z-10">
        <section className="mb-8">
          <h1
            className="text-3xl leading-tight tracking-[-.04em] text-slate-900 sm:text-4xl"
            style={display}
          >
            Certificates
          </h1>

          <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
            Manage issued certificates for your events. Search and
            download certificates or visit registrations to issue new ones.
          </p>
        </section>

        {eventError && (
          <ErrorMessage
            message={eventError}
            onRetry={() => setEventRetryKey((current) => current + 1)}
          />
        )}

        {downloadError && (
          <DismissibleError
            message={downloadError}
            onDismiss={() => setDownloadError('')}
          />
        )}

        {!eventError && events.length === 0 && (
          <EmptyCard
            icon="◌"
            title="No events yet"
            description="Create an event first. Once attendees register and attend, you can issue certificates."
            action={{
              label: 'Create event',
              href: '/organizer/events/create',
            }}
          />
        )}

        {events.length > 0 && (
          <>
            <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <label
                htmlFor="event-select"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Select event
              </label>

              <select
                id="event-select"
                value={selectedEventId ?? ''}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  setSelectedEventId(Number.isFinite(value) ? value : null);
                }}
                className="h-11 w-full max-w-xl cursor-pointer rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 outline-none transition hover:border-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
              >
                {events.map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.title} · {formatDate(event.startDate)}
                  </option>
                ))}
              </select>
            </section>

            {selectedEvent && (
              <>
                <section
                  aria-label="Certificate statistics"
                  className="mb-6 grid gap-3 sm:grid-cols-3"
                >
                  <StatCard
                    label="Issued certificates"
                    value={loadingCertificates ? '—' : certificates.length}
                    accent="violet"
                  />

                  <StatCard
                    label="Registrations"
                    value={selectedEvent._count?.registrations ?? 0}
                    accent="cyan"
                  />

                  <StatCard
                    label="Status"
                    value={selectedEvent.status}
                    accent="neutral"
                  />
                </section>

                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-100 p-5 sm:p-6">
                    <div>
                      <h2
                        className="text-xl tracking-[-.02em] text-slate-900"
                        style={display}
                      >
                        Issued certificates
                      </h2>

                      <p className="mt-1 text-sm text-slate-600">
                        {selectedEvent.title}
                      </p>
                    </div>

                    <div className="flex w-full gap-2 sm:w-auto">
                      <div className="relative flex-1 sm:w-72">
                        <span
                          aria-hidden
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        >
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <circle cx="7" cy="7" r="5" />
                            <path d="M11 11L14 14" />
                          </svg>
                        </span>

                        <input
                          type="search"
                          value={search}
                          onChange={(event) => setSearch(event.target.value)}
                          placeholder="Search by name, email, number..."
                          aria-label="Search certificates"
                          className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
                        />
                      </div>

                      <Link
                        href={`/organizer/events/${selectedEvent.id}/registrations`}
                        className="inline-flex h-10 shrink-0 items-center rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-500 active:translate-y-px"
                      >
                        Issue new
                      </Link>
                    </div>
                  </div>

                  {certificateError ? (
                    <div className="p-6">
                      <ErrorMessage
                        message={certificateError}
                        onRetry={() =>
                          setCertificateRetryKey((current) => current + 1)
                        }
                      />
                    </div>
                  ) : loadingCertificates ? (
                    <div
                      role="status"
                      aria-live="polite"
                      className="py-16 text-center"
                    >
                      <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
                      <p className="mt-3 text-sm text-slate-600">
                        Loading certificates...
                      </p>
                    </div>
                  ) : filteredCertificates.length === 0 ? (
                    <div className="px-6 py-16 text-center">
                      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-xl font-bold text-indigo-600">
                        ◌
                      </div>

                      <h3
                        className="mt-5 text-xl tracking-[-.02em] text-slate-900"
                        style={display}
                      >
                        {certificates.length === 0
                          ? 'No certificates issued yet'
                          : 'No results match your search'}
                      </h3>

                      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-600">
                        {certificates.length === 0
                          ? 'Issue certificates from the registrations page after attendees have been marked as attended.'
                          : 'Try a different search term or clear your current search.'}
                      </p>

                      {certificates.length === 0 ? (
                        <Link
                          href={`/organizer/events/${selectedEvent.id}/registrations`}
                          className="group mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 active:translate-y-px"
                        >
                          Go to registrations
                          <span
                            aria-hidden
                            className="transition-transform duration-200 group-hover:translate-x-0.5"
                          >
                            →
                          </span>
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSearch('')}
                          className="mt-6 inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                          Clear search
                        </button>
                      )}
                    </div>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {filteredCertificates.map((certificate) => (
                        <li key={certificate.id}>
                          <CertificateRow
                            certificate={certificate}
                            isDownloading={downloadingIds.includes(certificate.id)}
                            onDownload={() =>
                              void downloadCertificate(certificate.id)
                            }
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function LoadingScreen({ message }: { message: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="eventx flex min-h-[50vh] items-center justify-center"
    >
      <div className="flex flex-col items-center gap-5">
        <div className="relative h-12 w-12">
          <span className="absolute inset-0 rounded-full border-2 border-slate-200" />
          <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-indigo-600 border-r-cyan-400" />
          <span className="absolute inset-4 rounded-full bg-indigo-600" />
        </div>

        <p className="text-sm font-medium text-slate-600">{message}</p>
      </div>
    </div>
  );
}

function EmptyScreen({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div className="eventx">
      <div className="mx-auto max-w-md py-24 text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-xl font-bold text-indigo-600">
          {icon}
        </div>

        <h2
          className="mt-5 text-xl tracking-[-.02em] text-slate-900"
          style={display}
        >
          {title}
        </h2>

        <p className="mt-2 text-sm text-slate-600">{description}</p>
      </div>
    </div>
  );
}

function EmptyCard({
  icon,
  title,
  description,
  action,
}: {
  icon: string;
  title: string;
  description: string;
  action: {
    label: string;
    href: string;
  };
}) {
  return (
    <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-xl font-bold text-indigo-600">
        {icon}
      </div>

      <h2
        className="mt-5 text-xl tracking-[-.02em] text-slate-900"
        style={display}
      >
        {title}
      </h2>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
        {description}
      </p>

      <Link
        href={action.href}
        className="group mt-7 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 active:translate-y-px"
      >
        {action.label}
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

function ErrorMessage({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm leading-6 text-rose-700"
    >
      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-rose-600 text-[11px] font-bold text-white">
        !
      </span>

      <span className="min-w-0 flex-1">{message}</span>

      <button
        type="button"
        onClick={onRetry}
        className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
      >
        Retry
      </button>
    </div>
  );
}

function DismissibleError({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss: () => void;
}) {
  return (
    <div
      role="alert"
      className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm leading-6 text-rose-700"
    >
      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-rose-600 text-[11px] font-bold text-white">
        !
      </span>

      <span className="flex-1">{message}</span>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss error"
        className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-rose-500 transition hover:bg-rose-100"
      >
        ✕
      </button>
    </div>
  );
}

function CertificateRow({
  certificate,
  isDownloading,
  onDownload,
}: {
  certificate: EventCertificate;
  isDownloading: boolean;
  onDownload: () => void;
}) {
  const initials = getInitials(
    certificate.user?.name,
    certificate.user?.email,
  );

  return (
    <div className="flex flex-col gap-4 p-5 transition hover:bg-slate-50/60 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-sm font-bold text-indigo-700">
          {initials}
        </div>

        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-slate-900">
            {certificate.user?.name ?? 'Participant'}
          </p>

          <p className="mt-0.5 truncate text-xs text-slate-500">
            {certificate.user?.email ?? ''}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
        <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
          {certificate.certificateNo}
        </span>

        <button
          type="button"
          onClick={onDownload}
          disabled={isDownloading}
          className="inline-flex h-9 items-center justify-center rounded-lg bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-500 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isDownloading ? 'Downloading...' : 'Download'}
        </button>
      </div>
    </div>
  );
}
