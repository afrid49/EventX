'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';

import api from '@/lib/api';
import { getApiErrorMessage } from '@/lib/auth';
import { useAuth } from '@/providers/auth-provider';

import StatCard from '@/components/ui/StatCard';

import type { Event } from '@/types/event';
import type { Feedback } from '@/types/feedback';

interface EventSummary {
  id: number;
  title: string;
  startDate: string;
  status: string;
  _count?: { registrations: number };
}

interface FeedbackRow extends Feedback {
  eventTitle: string;
  eventId: number;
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

export default function OrganizerFeedbackPage() {
  const { user, activeOrganization } = useAuth();

  const orgId = activeOrganization?.id ?? null;

  const [events, setEvents] = useState<EventSummary[]>([]);
  const [rows, setRows] = useState<FeedbackRow[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedEventId, setSelectedEventId] = useState<
    number | 'ALL'
  >('ALL');

  const [search, setSearch] = useState('');

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (!orgId) {
        setEvents([]);
        setRows([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError('');

        const eventsRes = await api.get<Event[]>('/events/my');

        if (cancelled) return;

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

        const feedbackResults = await Promise.allSettled(
          orgEvents.map((event) =>
            api
              .get<Feedback[]>(`/feedback/events/${event.id}`)
              .then((response) => ({
                eventId: event.id,
                eventTitle: event.title,
                feedbacks: response.data ?? [],
              })),
          ),
        );

        if (cancelled) return;

        const combined: FeedbackRow[] = [];

        for (const result of feedbackResults) {
          if (result.status !== 'fulfilled') continue;

          const { eventId, eventTitle, feedbacks } = result.value;

          for (const feedback of feedbacks) {
            combined.push({
              ...feedback,
              eventId,
              eventTitle,
            });
          }
        }

        combined.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() -
            new Date(a.createdAt).getTime(),
        );

        setRows(combined);
      } catch (err) {
        if (!cancelled) {
          setError(
            getApiErrorMessage(err, 'Failed to load feedback.'),
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [orgId]);

  const stats = useMemo(() => {
    const total = rows.length;
    const sum = rows.reduce((acc, row) => acc + row.rating, 0);
    const average = total > 0 ? sum / total : 0;

    const distribution: Record<1 | 2 | 3 | 4 | 5, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };

    const withComments = rows.filter(
      (row) => row.comment && row.comment.trim().length > 0,
    ).length;

    for (const row of rows) {
      const rating = row.rating as 1 | 2 | 3 | 4 | 5;

      if (rating in distribution) {
        distribution[rating]++;
      }
    }

    return { total, average, distribution, withComments };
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

      if (!query) return true;

      const comment = row.comment?.toLowerCase() ?? '';
      const name = row.user?.name?.toLowerCase() ?? '';
      const email = row.user?.email?.toLowerCase() ?? '';
      const title = row.eventTitle.toLowerCase();

      return (
        comment.includes(query) ||
        name.includes(query) ||
        email.includes(query) ||
        title.includes(query)
      );
    });
  }, [rows, selectedEventId, search]);

  function getPercentage(count: number): number {
    if (stats.total === 0) return 0;
    return Math.round((count / stats.total) * 100);
  }

  if (!user) return null;

  if (!activeOrganization) {
    return (
      <div className="eventx">
        <StatePanel
          icon="◈"
          title="No organization selected"
          description="Pick an organization from the switcher in the topbar to view feedback."
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="eventx">
        <div className="fade-up space-y-4">
          <div className="h-10 w-48 animate-pulse rounded-xl bg-slate-200/60" />

          <div className="grid gap-3 sm:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-slate-200/60"
              />
            ))}
          </div>

          <div className="h-48 animate-pulse rounded-3xl border border-slate-200 bg-slate-200/60" />
        </div>
      </div>
    );
  }

  return (
    <div className="eventx">
      <header className="fade-up mb-8">
        <h1
          className="text-3xl leading-tight tracking-[-.04em] text-slate-900 sm:text-4xl"
          style={display}
        >
          Event{' '}
          <span className="bg-linear-to-r from-indigo-600 to-cyan-500 bg-clip-text text-transparent">
            feedback
          </span>
        </h1>

        <p className="mt-2 text-base leading-7 text-slate-600">
          What attendees said across every event in this organization.
        </p>
      </header>

      {error && (
        <div
          role="alert"
          className="fade-up mb-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800"
        >
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-100 text-[10px] font-bold text-rose-600">
            !
          </span>
          <span className="flex-1">{error}</span>
        </div>
      )}

      {events.length === 0 && (
        <div className="fade-up-1">
          <StatePanel
            icon="◌"
            title="No events yet"
            description="Feedback appears here once attendees submit reviews for your events."
          >
            <Link
              href="/organizer/events/create"
              className="btn btn-primary mt-6"
            >
              Create event
            </Link>
          </StatePanel>
        </div>
      )}

      {events.length > 0 && (
        <>
          <section className="fade-up-1 mb-8 grid gap-3 sm:grid-cols-3">
            <StatCard
              label="Total responses"
              value={String(stats.total)}
              accent="violet"
              pad
              valueClassName="text-indigo-700"
            />

            <StatCard
              label="Average rating"
              value={stats.total > 0 ? stats.average.toFixed(1) : '—'}
              accent="cyan"
              suffix="/ 5"
              valueClassName="text-cyan-700"
            />

            <StatCard
              label="With comments"
              value={String(stats.withComments)}
              accent="emerald"
              pad
              valueClassName="text-emerald-700"
            />
          </section>

          {stats.total > 0 && (
            <section className="fade-up-1 mb-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
              <div className="mb-6 flex items-end justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <h2
                    className="text-xl tracking-[-.02em] text-slate-900"
                    style={display}
                  >
                    Rating distribution
                  </h2>

                  <p className="mt-1 text-sm text-slate-600">
                    How attendees rated this organization&apos;s events.
                  </p>
                </div>

                <span className="shrink-0 rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">
                  {stats.total}
                </span>
              </div>

              <div className="space-y-4">
                {([5, 4, 3, 2, 1] as const).map((rating) => {
                  const count = stats.distribution[rating];
                  const percentage = getPercentage(count);

                  return (
                    <div key={rating}>
                      <div className="mb-2 flex items-baseline justify-between gap-4">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-5 text-sm tracking-[-.02em] text-slate-900"
                            style={display}
                          >
                            {rating}
                          </span>
                          <span className="text-xs text-amber-500">
                            ★
                          </span>
                        </div>

                        <div className="flex items-baseline gap-3">
                          <span className="text-xs font-semibold text-slate-500">
                            {count}
                          </span>
                          <span className="w-10 text-right text-xs font-semibold text-slate-700">
                            {percentage}%
                          </span>
                        </div>
                      </div>

                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-linear-to-r from-indigo-500 to-cyan-400 transition-[width] duration-700 ease-out"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section className="fade-up-1 mb-6 flex flex-wrap items-center gap-3">
            <select
              value={selectedEventId}
              onChange={(event) => {
                const value = event.target.value;
                setSelectedEventId(
                  value === 'ALL' ? 'ALL' : Number(value),
                );
              }}
              className="h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="ALL">All events</option>
              {events.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.title}
                </option>
              ))}
            </select>

            <div className="relative min-w-55 flex-1 sm:max-w-sm">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                ⌕
              </span>

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search comments, names, events…"
                className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </section>

          {filteredRows.length === 0 ? (
            <div className="fade-up-1">
              <StatePanel
                icon="◌"
                title={
                  stats.total === 0
                    ? 'No feedback yet'
                    : 'Nothing matches your search'
                }
                description={
                  stats.total === 0
                    ? 'Once attendees submit feedback for your events, it will show up here.'
                    : 'Try a different search term or event.'
                }
              />
            </div>
          ) : (
            <div className="fade-up-1 space-y-3">
              {filteredRows.map((row) => (
                <FeedbackCard key={row.id} feedback={row} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StatePanel({
  icon,
  title,
  description,
  children,
}: {
  icon: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 text-xl font-bold text-indigo-600">
        {icon}
      </div>

      <h3
        className="mt-4 text-lg tracking-[-.01em] text-slate-900"
        style={display}
      >
        {title}
      </h3>

      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-600">
        {description}
      </p>

      {children}
    </div>
  );
}

function FeedbackCard({ feedback }: { feedback: FeedbackRow }) {
  const initials = getInitials(
    feedback.user?.name,
    feedback.user?.email,
  );

  const hasComment = Boolean(
    feedback.comment && feedback.comment.trim().length > 0,
  );

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:border-indigo-300 hover:shadow-md">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex min-w-0 items-center gap-3 sm:w-64 sm:shrink-0 sm:items-start">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-indigo-50 text-xs font-bold text-indigo-700">
            {feedback.user?.avatar ? (
              <img
                src={feedback.user.avatar}
                alt={feedback.user.name ?? 'Attendee avatar'}
                className="h-full w-full object-cover"
              />
            ) : (
              initials
            )}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">
              {feedback.user?.name ?? 'Anonymous'}
            </p>

            <p className="mt-0.5 truncate text-xs text-slate-500">
              {feedback.user?.email ?? ''}
            </p>

            <div className="mt-1.5 flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <span
                  key={star}
                  aria-hidden
                  className={
                    'text-sm leading-none ' +
                    (star <= feedback.rating
                      ? 'text-amber-500'
                      : 'text-slate-200')
                  }
                >
                  ★
                </span>
              ))}

              <span className="ml-1.5 text-xs font-semibold text-slate-500">
                {feedback.rating}.0
              </span>
            </div>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          {hasComment ? (
            <blockquote className="relative">
              <span
                aria-hidden
                className="pointer-events-none absolute -left-1 -top-2 select-none text-3xl leading-none text-indigo-200"
                style={display}
              >
                &ldquo;
              </span>

              <p className="pl-5 text-sm leading-6 text-slate-700">
                {feedback.comment}
              </p>
            </blockquote>
          ) : (
            <p className="text-sm italic text-slate-400">
              No written comment — rating only.
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <Link
              href={`/organizer/events/${feedback.eventId}`}
              className="font-semibold text-indigo-600 transition hover:text-indigo-500"
            >
              {feedback.eventTitle}
            </Link>

            <span className="text-slate-300">•</span>

            <span>{formatDate(feedback.createdAt)}</span>
          </div>
        </div>
      </div>
    </article>
  );
}