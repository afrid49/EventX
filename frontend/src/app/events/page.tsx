
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import axios from 'axios';

import api from '@/lib/api';
import { getApiErrorMessage } from '@/lib/auth';
import { useAuth } from '@/providers/auth-provider';

interface Event {
  id: number;
  title: string;
  description: string;
  location: string | null;
  image: string | null;
  startDate: string;
  endDate: string;
  status: string;
  visibility?: string;
  capacity: number | null;
  organization?: {
    id: number;
    name: string;
    slug: string;
    logo: string | null;
  };
  organizer?: {
    id: number;
    name: string;
  };
  _count?: {
    registrations: number;
  };
}

type FilterType = 'ALL' | 'UPCOMING' | 'ONGOING' | 'PAST';
type EventStatus = 'UPCOMING' | 'ONGOING' | 'PAST' | 'CANCELLED';

const PAGE_SIZE = 9;

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: '-0.04em',
};

function isValidDate(value: string | null | undefined): boolean {
  if (!value) return false;

  return !Number.isNaN(new Date(value).getTime());
}

function formatDate(value: string): string {
  if (!isValidDate(value)) return 'Date TBA';

  return new Date(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatTime(value: string): string {
  if (!isValidDate(value)) return '';

  return new Date(value).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getEventStatus(event: Event, now: number): EventStatus {
  if (event.status === 'CANCELLED') {
    return 'CANCELLED';
  }

  if (event.status === 'COMPLETED') {
    return 'PAST';
  }

  const start = isValidDate(event.startDate)
    ? new Date(event.startDate).getTime()
    : null;

  const end = isValidDate(event.endDate)
    ? new Date(event.endDate).getTime()
    : null;

  if (start === null) {
    return event.status === 'ONGOING' ? 'ONGOING' : 'UPCOMING';
  }

  if (end !== null && now >= end) {
    return 'PAST';
  }

  if (now >= start) {
    return 'ONGOING';
  }

  return 'UPCOMING';
}

function isDiscoverableEvent(event: Event): boolean {
  const allowedStatuses = ['PUBLISHED', 'ONGOING', 'COMPLETED'];

  return allowedStatuses.includes(event.status);
}

function StatusBadge({ status }: { status: EventStatus }) {
  const styles: Record<EventStatus, string> = {
    ONGOING: 'border-cyan-200 bg-cyan-50 text-cyan-700',
    UPCOMING: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    PAST: 'border-slate-200 bg-slate-50 text-slate-600',
    CANCELLED: 'border-rose-200 bg-rose-50 text-rose-700',
  };

  const dots: Record<EventStatus, string> = {
    ONGOING: 'bg-cyan-500',
    UPCOMING: 'bg-emerald-500',
    PAST: 'bg-slate-400',
    CANCELLED: 'bg-rose-500',
  };

  const labels: Record<EventStatus, string> = {
    ONGOING: 'HAPPENING NOW',
    UPCOMING: 'UPCOMING',
    PAST: 'COMPLETED',
    CANCELLED: 'CANCELLED',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${styles[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dots[status]}`} />
      {labels[status]}
    </span>
  );
}

function EventSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="aspect-[16/9] animate-pulse bg-slate-200" />

      <div className="space-y-4 p-5">
        <div className="h-3 w-24 animate-pulse rounded bg-slate-200" />
        <div className="h-6 w-3/4 animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
        <div className="mt-6 h-10 animate-pulse rounded-lg bg-slate-100" />
      </div>
    </div>
  );
}

function EventCard({ event, now }: { event: Event; now: number }) {
  const status = getEventStatus(event, now);
  const registrationCount = event._count?.registrations ?? 0;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-900/5">
      <Link
        href={`/events/${event.id}`}
        aria-label={`View ${event.title}`}
        className="relative block aspect-[16/9] overflow-hidden bg-gradient-to-br from-indigo-100 via-white to-cyan-100"
      >
        {event.image ? (
          <img
            src={event.image}
            alt={`${event.title} event`}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <span
              className="text-5xl font-black tracking-[-.06em] text-slate-300 sm:text-6xl"
              style={display}
            >
              Event<span className="text-cyan-400">X</span>
            </span>
          </div>
        )}

        <div className="absolute left-4 top-4">
          <StatusBadge status={status} />
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="truncate text-xs font-semibold uppercase tracking-wider text-indigo-600">
            {event.organization?.name || 'EventX'}
          </span>

          <span className="shrink-0 text-xs text-slate-400">
            #{String(event.id).padStart(3, '0')}
          </span>
        </div>

        <Link href={`/events/${event.id}`} className="mt-3">
          <h3
            className="line-clamp-2 text-xl leading-snug text-slate-900 transition group-hover:text-indigo-600"
            style={display}
          >
            {event.title}
          </h3>
        </Link>

        <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">
          {event.description || 'No event description available.'}
        </p>

        <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-3 text-sm text-slate-600">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
              <svg
                aria-hidden="true"
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <rect x="3" y="5" width="18" height="16" rx="2" />
                <path d="M16 3v4M8 3v4M3 10h18" />
              </svg>
            </span>

            <span>
              <span className="block font-semibold text-slate-800">
                {formatDate(event.startDate)}
              </span>

              <span className="text-xs text-slate-500">
                {formatTime(event.startDate)}
                {formatTime(event.endDate)
                  ? ` – ${formatTime(event.endDate)}`
                  : ''}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-3 text-sm text-slate-600">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-cyan-50 text-cyan-600">
              <svg
                aria-hidden="true"
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
                <circle cx="12" cy="10" r="2.5" />
              </svg>
            </span>

            <span className="line-clamp-1">
              {event.location || 'Location to be announced'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-xs text-slate-500">
              {registrationCount}{' '}
              {registrationCount === 1 ? 'participant' : 'participants'}
            </span>

            {event.capacity !== null && event.capacity !== undefined && (
              <span className="text-xs text-slate-500">
                Capacity: {event.capacity}
              </span>
            )}
          </div>
        </div>

        <Link
          href={`/events/${event.id}`}
          className="group/button mt-6 flex items-center justify-between rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-600/15 transition hover:bg-indigo-500 active:translate-y-px"
        >
          <span>Explore event</span>
          <span
            aria-hidden="true"
            className="transition-transform duration-200 group-hover/button:translate-x-1"
          >
            →
          </span>
        </Link>
      </div>
    </article>
  );
}

export default function PublicEventsPage() {
  const { user, loading: authLoading } = useAuth();

  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterType>('ALL');
  const [page, setPage] = useState(1);
  const [retryKey, setRetryKey] = useState(0);

  const loadEvents = useCallback(
    async (signal: AbortSignal) => {
      try {
        setLoading(true);
        setError('');

        const response = await api.get<Event[]>('/events', {
          signal,
        });

        if (signal.aborted) return;

        if (!Array.isArray(response.data)) {
          throw new Error('Invalid event response from server.');
        }

        setEvents(response.data.filter(isDiscoverableEvent));
      } catch (err) {
        if (signal.aborted || axios.isCancel(err)) return;

        setError(
          getApiErrorMessage(
            err,
            'Unable to load events. Please try again.',
          ),
        );
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    const controller = new AbortController();

    void loadEvents(controller.signal);

    return () => controller.abort();
  }, [loadEvents, retryKey]);

  const now = Date.now();

  const filteredEvents = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return events.filter((event) => {
      const matchesSearch =
        !normalizedSearch ||
        [
          event.title,
          event.description,
          event.location,
          event.organization?.name,
          event.organizer?.name,
        ]
          .filter(Boolean)
          .some((value) =>
            String(value).toLowerCase().includes(normalizedSearch),
          );

      const status = getEventStatus(event, now);

      const matchesFilter =
        filter === 'ALL' ||
        (filter === 'UPCOMING' && status === 'UPCOMING') ||
        (filter === 'ONGOING' && status === 'ONGOING') ||
        (filter === 'PAST' && status === 'PAST');

      return matchesSearch && matchesFilter;
    });
  }, [events, search, filter, now]);

  const upcomingCount = useMemo(
    () =>
      events.filter(
        (event) => getEventStatus(event, now) === 'UPCOMING',
      ).length,
    [events, now],
  );

  const ongoingCount = useMemo(
    () =>
      events.filter(
        (event) => getEventStatus(event, now) === 'ONGOING',
      ).length,
    [events, now],
  );

  const pastCount = useMemo(
    () =>
      events.filter(
        (event) => getEventStatus(event, now) === 'PAST',
      ).length,
    [events, now],
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredEvents.length / PAGE_SIZE),
  );

  const currentPage = Math.min(page, totalPages);

  const paginatedEvents = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;

    return filteredEvents.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredEvents, currentPage]);

  useEffect(() => {
    setPage(1);
  }, [search, filter]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  function clearFilters() {
    setSearch('');
    setFilter('ALL');
    setPage(1);
  }

  function retryLoading() {
    setRetryKey((previous) => previous + 1);
  }

  return (
    <main className="eventx relative min-h-screen overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[38rem] bg-[radial-gradient(ellipse_at_15%_0%,rgba(99,102,241,.12),transparent_55%),radial-gradient(ellipse_at_85%_5%,rgba(6,182,212,.10),transparent_50%)]"
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <section className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-700">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
            Discover experiences
          </span>
        </section>

        <section className="mx-auto mt-10 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white/80 p-4 text-center shadow-sm">
            <p className="text-2xl font-extrabold tracking-tight text-slate-900">
              {loading ? '—' : events.length}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-500">
              Total events
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white/80 p-4 text-center shadow-sm">
            <p className="text-2xl font-extrabold tracking-tight text-emerald-600">
              {loading ? '—' : upcomingCount}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-500">
              Upcoming
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white/80 p-4 text-center shadow-sm">
            <p className="text-2xl font-extrabold tracking-tight text-cyan-600">
              {loading ? '—' : ongoingCount}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-500">
              Happening now
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white/80 p-4 text-center shadow-sm">
            <p className="text-2xl font-extrabold tracking-tight text-slate-600">
              {loading ? '—' : pastCount}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-500">
              Past events
            </p>
          </div>
        </section>

        <section className="mt-14">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                Explore
              </p>

              <h2
                className="mt-2 text-2xl tracking-[-.03em] text-slate-900 sm:text-3xl"
                style={display}
              >
                Discover events
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Find something interesting to be part of.
              </p>
            </div>

            <div
              className="flex flex-wrap gap-2"
              aria-label="Filter events"
            >
              {(
                [
                  ['ALL', 'All events'],
                  ['UPCOMING', 'Upcoming'],
                  ['ONGOING', 'Ongoing'],
                  ['PAST', 'Past events'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFilter(value)}
                  aria-pressed={filter === value}
                  className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                    filter === value
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6">
            <label htmlFor="event-search" className="sr-only">
              Search events
            </label>

            <div className="relative">
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m16 16 4 4" />
              </svg>

              <input
                id="event-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by event, organization, or location..."
                autoComplete="off"
                className="w-full rounded-xl border border-slate-200 bg-white py-4 pl-12 pr-4 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
              />
            </div>
          </div>
        </section>

        {error && !loading && (
          <div
            role="alert"
            className="mt-8 flex flex-col gap-4 rounded-2xl border border-rose-200 bg-rose-50 p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-semibold text-rose-800">
                Could not load events
              </p>

              <p className="mt-1 text-sm leading-6 text-rose-700">
                {error}
              </p>
            </div>

            <button
              type="button"
              onClick={retryLoading}
              className="shrink-0 rounded-lg border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
            >
              Try again
            </button>
          </div>
        )}

        <section className="mt-8" aria-live="polite">
          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <EventSkeleton key={index} />
              ))}
            </div>
          ) : !error && paginatedEvents.length > 0 ? (
            <>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-500">
                  Showing{' '}
                  <span className="font-semibold text-slate-900">
                    {(currentPage - 1) * PAGE_SIZE + 1}
                    {'–'}
                    {Math.min(
                      currentPage * PAGE_SIZE,
                      filteredEvents.length,
                    )}
                  </span>{' '}
                  of{' '}
                  <span className="font-semibold text-slate-900">
                    {filteredEvents.length}
                  </span>{' '}
                  events
                </p>

                {(search || filter !== 'ALL') && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-sm font-semibold text-indigo-600 hover:text-indigo-500"
                  >
                    Clear filters
                  </button>
                )}
              </div>

              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {paginatedEvents.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    now={now}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <nav
                  aria-label="Event pagination"
                  className="mt-10 flex flex-wrap items-center justify-center gap-2"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setPage((current) => Math.max(1, current - 1))
                    }
                    disabled={currentPage === 1}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-indigo-200 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>

                  {Array.from(
                    { length: totalPages },
                    (_, index) => index + 1,
                  )
                    .filter(
                      (pageNumber) =>
                        pageNumber === 1 ||
                        pageNumber === totalPages ||
                        Math.abs(pageNumber - currentPage) <= 1,
                    )
                    .map((pageNumber, index, visiblePages) => {
                      const previous = visiblePages[index - 1];
                      const showEllipsis =
                        previous !== undefined &&
                        pageNumber - previous > 1;

                      return (
                        <span
                          key={pageNumber}
                          className="contents"
                        >
                          {showEllipsis && (
                            <span className="px-1 text-slate-400">
                              …
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => setPage(pageNumber)}
                            aria-label={`Go to page ${pageNumber}`}
                            aria-current={
                              currentPage === pageNumber
                                ? 'page'
                                : undefined
                            }
                            className={`h-10 min-w-10 rounded-lg px-3 text-sm font-semibold transition ${
                              currentPage === pageNumber
                                ? 'bg-indigo-600 text-white'
                                : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-600'
                            }`}
                          >
                            {pageNumber}
                          </button>
                        </span>
                      );
                    })}

                  <button
                    type="button"
                    onClick={() =>
                      setPage((current) =>
                        Math.min(totalPages, current + 1),
                      )
                    }
                    disabled={currentPage === totalPages}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-indigo-200 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </nav>
              )}
            </>
          ) : !error ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 px-5 py-20 text-center">
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-indigo-50 text-2xl text-indigo-500">
                ✦
              </div>

              <h3
                className="mt-5 text-xl text-slate-900"
                style={display}
              >
                {search || filter !== 'ALL'
                  ? 'No matching events'
                  : 'No events available yet'}
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                {search || filter !== 'ALL'
                  ? 'Try another search term or change your filters to discover more events.'
                  : 'There are no published events available right now. Check back soon for new experiences.'}
              </p>

              {(search || filter !== 'ALL') && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-6 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}
