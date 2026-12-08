
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import axios from 'axios';

import api from '@/lib/api';
import { useAuth } from '@/providers/auth-provider';
import { getApiErrorMessage } from '@/lib/auth';

import StatCard from '@/components/ui/StatCard';

import type { Event } from '@/types/event';
import type { RegistrationStats } from '@/types/registration';

interface EventSummary {
  id: number;
  title: string;
  startDate: string;
  endDate: string;
  status: string;
  location: string | null;
}

type StatsMap = Record<number, RegistrationStats | null>;
type LoadingMap = Record<number, boolean>;
type ErrorMap = Record<number, string>;

const STATS_CONCURRENCY = 4;

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: '-0.03em',
};

const STATUS_STYLES: Record<
  string,
  { label: string; classes: string; dot: string }
> = {
  DRAFT: {
    label: 'Draft',
    classes: 'border-violet-200 bg-violet-50 text-violet-700',
    dot: 'bg-violet-500',
  },
  PUBLISHED: {
    label: 'Published',
    classes: 'border-cyan-200 bg-cyan-50 text-cyan-700',
    dot: 'bg-cyan-500',
  },
  ONGOING: {
    label: 'Live',
    classes: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    dot: 'bg-emerald-500',
  },
  COMPLETED: {
    label: 'Completed',
    classes: 'border-slate-200 bg-slate-50 text-slate-600',
    dot: 'bg-slate-400',
  },
  CANCELLED: {
    label: 'Cancelled',
    classes: 'border-rose-200 bg-rose-50 text-rose-700',
    dot: 'bg-rose-500',
  },
};

function formatTime(value?: string | null): string {
  if (!value) return '--:--';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '--:--';
  }

  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function getEventDateParts(value?: string | null) {
  if (!value) {
    return { month: '—', day: '--' };
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return { month: '—', day: '--' };
  }

  return {
    month: new Intl.DateTimeFormat('en-US', {
      month: 'short',
    }).format(date),
    day: String(date.getDate()),
  };
}

export default function OrganizerAttendancePage() {
  const { user, activeOrganization } = useAuth();

  const orgId = activeOrganization?.id ?? null;

  const [events, setEvents] = useState<EventSummary[]>([]);
  const [statsMap, setStatsMap] = useState<StatsMap>({});
  const [statsLoading, setStatsLoading] = useState<LoadingMap>({});
  const [statsErrors, setStatsErrors] = useState<ErrorMap>({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const loadEvents = useCallback(
    async (signal: AbortSignal) => {
      if (!orgId) {
        setEvents([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError('');

        const response = await api.get<Event[]>('/events/my', {
          signal,
        });

        if (signal.aborted) return;

        const organizationEvents = (response.data ?? [])
          .filter((event) => event.organizationId === orgId)
          .map<EventSummary>((event) => ({
            id: event.id,
            title: event.title,
            startDate: event.startDate,
            endDate: event.endDate,
            status: event.status,
            location: event.location,
          }));

        setEvents(organizationEvents);
      } catch (err) {
        if (signal.aborted || axios.isCancel(err)) return;

        setEvents([]);
        setError(
          getApiErrorMessage(err, 'Failed to load attendance events.'),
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

    void loadEvents(controller.signal);

    return () => controller.abort();
  }, [loadEvents, reloadKey]);

  useEffect(() => {
    const controller = new AbortController();

    if (events.length === 0) {
      setStatsMap({});
      setStatsLoading({});
      setStatsErrors({});
      return () => controller.abort();
    }

    const initialLoading: LoadingMap = {};
    const initialStats: StatsMap = {};

    for (const event of events) {
      initialLoading[event.id] = true;
      initialStats[event.id] = null;
    }

    setStatsMap(initialStats);
    setStatsLoading(initialLoading);
    setStatsErrors({});

    const loadAllStats = async () => {
      const results: StatsMap = {};
      const errors: ErrorMap = {};

      let nextIndex = 0;

      const worker = async () => {
        while (!controller.signal.aborted) {
          const index = nextIndex++;

          if (index >= events.length) return;

          const event = events[index];

          try {
            const response = await api.get<RegistrationStats>(
              `/registrations/events/${event.id}/stats`,
              { signal: controller.signal },
            );

            if (controller.signal.aborted) return;

            results[event.id] = response.data;
          } catch (err) {
            if (controller.signal.aborted || axios.isCancel(err)) {
              return;
            }

            errors[event.id] = getApiErrorMessage(
              err,
              'Could not load statistics.',
            );
          }
        }
      };

      await Promise.all(
        Array.from(
          {
            length: Math.min(STATS_CONCURRENCY, events.length),
          },
          () => worker(),
        ),
      );

      if (controller.signal.aborted) return;

      const completedLoading: LoadingMap = {};

      for (const event of events) {
        completedLoading[event.id] = false;
      }

      setStatsMap(results);
      setStatsErrors(errors);
      setStatsLoading(completedLoading);
    };

    void loadAllStats();

    return () => controller.abort();
  }, [events]);

  const aggregate = useMemo(() => {
    let totalRegistrations = 0;
    let totalAttended = 0;
    let totalRegistered = 0;

    for (const event of events) {
      const stats = statsMap[event.id];

      if (!stats) continue;

      totalRegistrations += stats.totalRegistrations;
      totalAttended += stats.attended;
      totalRegistered += stats.registered;
    }

    const attendanceRate =
      totalRegistrations > 0
        ? Math.round((totalAttended / totalRegistrations) * 100)
        : 0;

    return {
      totalRegistrations,
      totalAttended,
      totalRegistered,
      attendanceRate,
    };
  }, [events, statsMap]);

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return events;

    return events.filter(
      (event) =>
        event.title.toLowerCase().includes(query) ||
        event.location?.toLowerCase().includes(query),
    );
  }, [events, search]);

  const failedStatsCount = Object.keys(statsErrors).length;

  const retryEvents = () => {
    setReloadKey((current) => current + 1);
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
            Select an organization from the switcher to view its attendance.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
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

          <p className="text-sm font-medium text-slate-600">
            Loading attendance...
          </p>
        </div>
      </div>
    );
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
            Attendance
          </h1>

          <p className="mt-3 max-w-xl text-base leading-7 text-slate-600">
            Track check-ins and attendance rates across every event in
            this organization.
          </p>
        </section>

        {error && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm leading-6 text-rose-700"
          >
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-rose-600 text-[11px] font-bold text-white">
              !
            </span>

            <span className="min-w-0 flex-1">{error}</span>

            <button
              type="button"
              onClick={retryEvents}
              className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
            >
              Retry
            </button>
          </div>
        )}

        {!error && events.length === 0 && (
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
              Create an event and start checking in attendees to see
              attendance data here.
            </p>

            <Link
              href="/organizer/events/create"
              className="group mt-7 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 active:translate-y-px"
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
              aria-label="Attendance statistics"
              className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
            >
              <StatCard
                label="Total registrations"
                value={aggregate.totalRegistrations}
                accent="neutral"
              />

              <StatCard
                label="Checked in"
                value={aggregate.totalAttended}
                accent="emerald"
              />

              <StatCard
                label="Not yet attended"
                value={aggregate.totalRegistered}
                accent="cyan"
              />

              <StatCard
                label="Attendance rate"
                value={`${aggregate.attendanceRate}%`}
                accent="violet"
              />
            </section>

            {failedStatsCount > 0 && (
              <div
                role="status"
                className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
              >
                Statistics could not be loaded for {failedStatsCount}{' '}
                {failedStatsCount === 1 ? 'event' : 'events'}. Summary totals
                include only successfully loaded statistics.
              </div>
            )}

            <section className="mb-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="relative max-w-sm">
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
                    aria-hidden="true"
                  >
                    <circle cx="7" cy="7" r="5" />
                    <path d="M11 11L14 14" />
                  </svg>
                </span>

                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search events..."
                  aria-label="Search events"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
                />
              </div>
            </section>

            {filteredEvents.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                <p
                  className="text-lg tracking-[-.02em] text-slate-900"
                  style={display}
                >
                  No events match your search
                </p>

                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-600">
                  Try a different search term.
                </p>

                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="mt-5 inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Clear search
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredEvents.map((event) => (
                  <AttendanceRow
                    key={event.id}
                    event={event}
                    stats={statsMap[event.id] ?? null}
                    loading={Boolean(statsLoading[event.id])}
                    statsError={statsErrors[event.id] ?? ''}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function AttendanceRow({
  event,
  stats,
  loading,
  statsError,
}: {
  event: EventSummary;
  stats: RegistrationStats | null;
  loading: boolean;
  statsError: string;
}) {
  const attended = stats?.attended ?? 0;
  const total = stats?.totalRegistrations ?? 0;
  const rate = total > 0 ? Math.round((attended / total) * 100) : 0;

  const { month, day } = getEventDateParts(event.startDate);

  const status = STATUS_STYLES[event.status] ?? {
    label: event.status,
    classes: 'border-slate-200 bg-slate-50 text-slate-600',
    dot: 'bg-slate-400',
  };

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-indigo-200 hover:shadow-md">
      <div className="flex flex-col gap-5 p-5 lg:flex-row lg:items-center">
        <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50">
          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
            {month}
          </span>

          <span
            className="text-lg leading-none text-indigo-900"
            style={display}
          >
            {day}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3
              className="truncate text-sm tracking-[-.01em] text-slate-900"
              style={display}
            >
              {event.title}
            </h3>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium ${status.classes}`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${status.dot}`}
              />
              {status.label}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
            <span>
              {formatTime(event.startDate)} – {formatTime(event.endDate)}
            </span>

            {event.location && (
              <>
                <span aria-hidden className="text-slate-300">
                  •
                </span>
                <span className="truncate">{event.location}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          {loading ? (
            <p
              role="status"
              className="text-xs text-slate-500"
            >
              Loading statistics...
            </p>
          ) : statsError ? (
            <p
              role="status"
              className="max-w-40 text-xs text-rose-600"
              title={statsError}
            >
              Statistics unavailable
            </p>
          ) : (
            <>
              <Metric
                label="Registered"
                value={stats?.registered ?? 0}
                tone="cyan"
              />

              <Metric
                label="Attended"
                value={attended}
                tone="emerald"
              />

              <Metric
                label="Rate"
                value={`${rate}%`}
                tone="indigo"
              />
            </>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          <Link
            href={`/organizer/events/${event.id}/check-in`}
            className="inline-flex h-9 items-center rounded-lg bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-500 active:translate-y-px"
          >
            Scanner
          </Link>

          <Link
            href={`/organizer/events/${event.id}/registrations`}
            className="inline-flex h-9 items-center rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 active:translate-y-px"
          >
            Details
          </Link>
        </div>
      </div>

      {!loading && !statsError && total > 0 && (
        <div className="mx-5 mb-4 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div
            role="progressbar"
            aria-label={`Attendance rate for ${event.title}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={rate}
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-500"
            style={{ width: `${rate}%` }}
          />
        </div>
      )}
    </article>
  );
}

function Metric({
  label,
  value,
  tone,
}: {
  label: string;
  value: number | string;
  tone: 'cyan' | 'emerald' | 'indigo';
}) {
  const tones = {
    cyan: 'text-cyan-600',
    emerald: 'text-emerald-600',
    indigo: 'text-indigo-600',
  };

  return (
    <div className="text-center">
      <p
        className={`text-lg leading-none tracking-[-.02em] ${tones[tone]}`}
        style={display}
      >
        {typeof value === 'number'
          ? String(value).padStart(2, '0')
          : value}
      </p>

      <p className="mt-1 text-[10px] font-medium uppercase tracking-wider text-slate-500">
        {label}
      </p>
    </div>
  );
}
