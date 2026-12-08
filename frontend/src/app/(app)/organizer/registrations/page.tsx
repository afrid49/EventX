'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import axios from 'axios';

import api from '@/lib/api';
import { useAuth } from '@/providers/auth-provider';
import { getApiErrorMessage } from '@/lib/auth';
import StatCard from '@/components/ui/StatCard';

import type { Event } from '@/types/event';
import type {
  EventRegistration,
  RegistrationStatus,
} from '@/types/registration';

interface EventSummary {
  id: number;
  title: string;
  startDate: string;
  status: string;
  _count?: { registrations: number };
}

interface RegistrationRow extends EventRegistration {
  eventTitle: string;
  eventId: number;
}

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: '-0.03em',
};

const STATUS_STYLES: Record<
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

function getInitials(name?: string | null, email?: string): string {
  if (name) {
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase();
  }

  return email?.slice(0, 2).toUpperCase() ?? 'U';
}

export default function OrganizerRegistrationsPage() {
  const { user, activeOrganization } = useAuth();
  const orgId = activeOrganization?.id ?? null;

  const [events, setEvents] = useState<EventSummary[]>([]);
  const [rows, setRows] = useState<RegistrationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedEventId, setSelectedEventId] = useState<number | 'ALL'>(
    'ALL',
  );
  const [statusFilter, setStatusFilter] = useState<
    RegistrationStatus | 'ALL'
  >('ALL');
  const [search, setSearch] = useState('');

  const load = useCallback(
    async (signal: AbortSignal) => {
      if (!orgId) {
        setEvents([]);
        setRows([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError('');

        const eventsRes = await api.get<Event[]>('/events/my', {
          signal,
        });

        if (signal.aborted) return;

        const orgEvents = (eventsRes.data ?? [])
          .filter((event) => event.organizationId === orgId)
          .map<EventSummary>((event) => ({
            id: event.id,
            title: event.title,
            startDate: event.startDate,
            status: event.status,
            _count: event._count,
          }));

        setEvents(orgEvents);

        if (orgEvents.length === 0) {
          setRows([]);
          return;
        }

        const registrationsResults = await Promise.allSettled(
          orgEvents.map((event) =>
            api
              .get<EventRegistration[]>(
                `/registrations/events/${event.id}`,
                { signal },
              )
              .then((response) => ({
                eventId: event.id,
                eventTitle: event.title,
                registrations: response.data ?? [],
              })),
          ),
        );

        if (signal.aborted) return;

        const combined: RegistrationRow[] = [];

        for (const result of registrationsResults) {
          if (result.status !== 'fulfilled') continue;

          const { eventId, eventTitle, registrations } = result.value;

          for (const registration of registrations) {
            combined.push({
              ...registration,
              eventId,
              eventTitle,
            });
          }
        }

        combined.sort(
          (a, b) =>
            new Date(b.registeredAt).getTime() -
            new Date(a.registeredAt).getTime(),
        );

        setRows(combined);
      } catch (err) {
        if (signal.aborted || axios.isCancel(err)) return;

        setError(
          getApiErrorMessage(err, 'Failed to load registrations.'),
        );
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    },
    [orgId],
  );

  useEffect(() => {
    const controller = new AbortController();

    void load(controller.signal);

    return () => {
      controller.abort();
    };
  }, [load]);

  const stats = useMemo(() => {
    let registered = 0;
    let attended = 0;
    let cancelled = 0;

    for (const row of rows) {
      if (row.status === 'REGISTERED') registered++;
      else if (row.status === 'ATTENDED') attended++;
      else if (row.status === 'CANCELLED') cancelled++;
    }

    return {
      total: rows.length,
      registered,
      attended,
      cancelled,
    };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();

    return rows.filter((row) => {
      if (
        selectedEventId !== 'ALL' &&
        row.eventId !== selectedEventId
      ) {
        return false;
      }

      if (statusFilter !== 'ALL' && row.status !== statusFilter) {
        return false;
      }

      if (!query) return true;

      const name = row.user?.name?.toLowerCase() ?? '';
      const email = row.user?.email?.toLowerCase() ?? '';
      const title = row.eventTitle.toLowerCase();

      return (
        name.includes(query) ||
        email.includes(query) ||
        title.includes(query)
      );
    });
  }, [rows, selectedEventId, statusFilter, search]);

  const clearFilters = () => {
    setSelectedEventId('ALL');
    setStatusFilter('ALL');
    setSearch('');
  };

  if (!user) return null;

  if (!activeOrganization) {
    return (
      <div className="eventx">
        <div className="mx-auto max-w-md py-24 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-xl font-bold text-indigo-600">
            ◈
          </div>

          <h2
            className="mt-5 text-xl tracking-[-.02em] text-slate-900"
            style={display}
          >
            No organization selected
          </h2>

          <p className="mt-2 text-sm text-slate-600">
            Pick an organization from the switcher in the topbar.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="eventx flex min-h-[50vh] items-center justify-center">
        <div className="flex flex-col items-center gap-5">
          <div className="relative h-12 w-12">
            <span className="absolute inset-0 rounded-full border-2 border-slate-200" />
            <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-indigo-600 border-r-cyan-400" />
            <span className="absolute inset-4 rounded-full bg-indigo-600" />
          </div>

          <p className="text-sm font-medium text-slate-600">
            Loading registrations...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="eventx">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-144 bg-[radial-gradient(ellipse_at_20%_0%,rgba(99,102,241,.08),transparent_55%),radial-gradient(ellipse_at_85%_10%,rgba(6,182,212,.08),transparent_50%)]"
      />

      <div className="relative z-10">
        <section className="mb-8">
          <h1
            className="text-3xl leading-tight tracking-[-.04em] text-slate-900 sm:text-4xl"
            style={display}
          >
            Registrations
          </h1>

          <p className="mt-3 max-w-xl text-base leading-7 text-slate-600">
            Every participant who has registered for any of your events.
          </p>
        </section>

        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm leading-6 text-rose-700"
          >
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-rose-600 text-[11px] font-bold text-white">
              !
            </span>

            <span className="flex-1">{error}</span>

            <button
              type="button"
              onClick={() => setError('')}
              aria-label="Dismiss error"
              className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-rose-500 transition hover:bg-rose-100"
            >
              ✕
            </button>
          </div>
        )}

        {events.length === 0 && (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-xl font-bold text-indigo-600">
              ◌
            </div>

            <h2
              className="mt-5 text-xl tracking-[-.02em] text-slate-900"
              style={display}
            >
              No events yet
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
              Registrations will show up here once you publish an event
              and participants start signing up.
            </p>

            <Link
              href="/organizer/events/create"
              className="group mt-8 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 active:translate-y-px"
            >
              Create event
              <span
                aria-hidden
                className="transition-transform duration-200 group-hover:translate-x-0.5"
              >
                →
              </span>
            </Link>
          </div>
        )}

        {events.length > 0 && (
          <>
            <section
              aria-label="Registration statistics"
              className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
            >
              <StatCard
                label="Total"
                value={stats.total}
                accent="violet"
                pad
              />
              <StatCard
                label="Registered"
                value={stats.registered}
                accent="cyan"
                pad
              />
              <StatCard
                label="Attended"
                value={stats.attended}
                accent="emerald"
                pad
              />
              <StatCard
                label="Cancelled"
                value={stats.cancelled}
                accent="rose"
                pad
              />
            </section>

            <section className="mb-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <select
                  value={selectedEventId}
                  onChange={(event) => {
                    const value = event.target.value;
                    setSelectedEventId(
                      value === 'ALL' ? 'ALL' : Number(value),
                    );
                  }}
                  aria-label="Filter by event"
                  className="h-10 cursor-pointer rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 outline-none transition hover:border-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
                >
                  <option value="ALL">All events</option>
                  {events.map((event) => (
                    <option key={event.id} value={event.id}>
                      {event.title}
                    </option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(
                      event.target.value as RegistrationStatus | 'ALL',
                    )
                  }
                  aria-label="Filter by status"
                  className="h-10 cursor-pointer rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 outline-none transition hover:border-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
                >
                  <option value="ALL">All statuses</option>
                  <option value="REGISTERED">Registered</option>
                  <option value="ATTENDED">Attended</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>

                <div className="relative min-w-55 flex-1 sm:max-w-sm">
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
                    placeholder="Search by name, email, or event…"
                    aria-label="Search registrations"
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
                  />
                </div>

                {(search ||
                  statusFilter !== 'ALL' ||
                  selectedEventId !== 'ALL') && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="h-10 shrink-0 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    Clear
                  </button>
                )}
              </div>
            </section>

            {filteredRows.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                <p
                  className="text-lg tracking-[-.02em] text-slate-900"
                  style={display}
                >
                  {stats.total === 0
                    ? 'No registrations yet'
                    : 'Nothing matches your filters'}
                </p>

                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-600">
                  {stats.total === 0
                    ? 'Registrations will appear here as participants sign up.'
                    : 'Try a different event, status, or search term.'}
                </p>

                {stats.total > 0 && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-5 inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-190">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50">
                        {[
                          'Participant',
                          'Event',
                          'Registered',
                          'Status',
                        ].map((heading) => (
                          <th
                            key={heading}
                            className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500"
                          >
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {filteredRows.map((row) => (
                        <RegistrationTableRow key={row.id} row={row} />
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="divide-y divide-slate-100 md:hidden">
                  {filteredRows.map((row) => (
                    <RegistrationMobileRow key={row.id} row={row} />
                  ))}
                </div>

                <div className="flex flex-col gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
                  <span>
                    Showing{' '}
                    <span className="font-semibold text-slate-700">
                      {filteredRows.length}
                    </span>{' '}
                    of{' '}
                    <span className="font-semibold text-slate-700">
                      {rows.length}
                    </span>
                  </span>
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function StatusChip({ status }: { status: RegistrationStatus }) {
  const style = STATUS_STYLES[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${style.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
}

function RegistrationTableRow({ row }: { row: RegistrationRow }) {
  const initials = getInitials(row.user?.name, row.user?.email);

  return (
    <tr className="border-b border-slate-100 transition last:border-b-0 hover:bg-slate-50/60">
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-indigo-50 text-xs font-bold text-indigo-700">
            {row.user?.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={row.user.avatar}
                alt={row.user.name ?? 'Participant avatar'}
                className="h-full w-full object-cover"
              />
            ) : (
              initials
            )}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-slate-900">
              {row.user?.name ?? 'Unnamed participant'}
            </p>
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {row.user?.email ?? ''}
            </p>
          </div>
        </div>
      </td>

      <td className="px-6 py-4">
        <Link
          href={`/organizer/events/${row.eventId}`}
          className="text-sm font-medium text-indigo-600 transition hover:text-indigo-500"
        >
          {row.eventTitle}
        </Link>
      </td>

      <td className="px-6 py-4 text-sm text-slate-700">
        {formatDate(row.registeredAt)}
      </td>

      <td className="px-6 py-4">
        <StatusChip status={row.status} />
      </td>
    </tr>
  );
}

function RegistrationMobileRow({ row }: { row: RegistrationRow }) {
  const initials = getInitials(row.user?.name, row.user?.email);

  return (
    <div className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-indigo-50 text-xs font-bold text-indigo-700">
            {row.user?.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={row.user.avatar}
                alt={row.user.name ?? 'Participant avatar'}
                className="h-full w-full object-cover"
              />
            ) : (
              initials
            )}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-slate-900">
              {row.user?.name ?? 'Unnamed participant'}
            </p>
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {row.user?.email ?? ''}
            </p>
          </div>
        </div>

        <StatusChip status={row.status} />
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <div>
          <dt className="text-slate-500">Registered</dt>
          <dd className="mt-0.5 text-slate-900">
            {formatDate(row.registeredAt)}
          </dd>
        </div>

        <div>
          <dt className="text-slate-500">Event</dt>
          <dd className="mt-0.5 truncate">
            <Link
              href={`/organizer/events/${row.eventId}`}
              className="text-indigo-600 transition hover:text-indigo-500"
            >
              {row.eventTitle}
            </Link>
          </dd>
        </div>
      </dl>
    </div>
  );
}