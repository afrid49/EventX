
'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';

import api from '@/lib/api';
import { useAuth } from '@/providers/auth-provider';
import { getApiErrorMessage } from '@/lib/auth';
import {
  canCreateEvents,
  canManageMembers,
} from '@/lib/permissions';

import type { Event, EventStatus } from '@/types/event';
import StatCard from '@/components/ui/StatCard';

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: '-0.03em',
};

const statusStyles: Partial<
  Record<
    EventStatus,
    {
      label: string;
      classes: string;
      dot: string;
    }
  >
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

const fallbackStatus = {
  label: 'Unknown',
  classes: 'border-slate-200 bg-slate-50 text-slate-500',
  dot: 'bg-slate-400',
};

function isValidDate(value?: string | null): boolean {
  return Boolean(value && !Number.isNaN(new Date(value).getTime()));
}

function formatTime(value?: string | null): string {
  if (!isValidDate(value)) return '--:--';

  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value!));
}

function getTimestamp(value?: string | null): number {
  if (!isValidDate(value)) return 0;

  return new Date(value!).getTime();
}

function getRegistrationCount(event: Event): number {
  const count = event._count?.registrations;

  return typeof count === 'number' && Number.isFinite(count)
    ? Math.max(0, count)
    : 0;
}

function getEventStatus(status: EventStatus) {
  return statusStyles[status] ?? fallbackStatus;
}

function getEventDateParts(value?: string | null) {
  if (!isValidDate(value)) {
    return { month: '—', day: '--' };
  }

  const date = new Date(value!);

  return {
    month: new Intl.DateTimeFormat('en-US', {
      month: 'short',
    }).format(date),
    day: String(date.getDate()),
  };
}

function getFirstName(name?: string | null): string {
  const trimmed = name?.trim();

  return trimmed ? trimmed.split(/\s+/)[0] : 'there';
}

export default function OrganizerPage() {
  const router = useRouter();
  const { user, activeOrganization } = useAuth();

  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const orgId = activeOrganization?.id ?? null;
  const userId = user?.id ?? null;

  const load = useCallback(
    async (signal: AbortSignal) => {
      if (!userId || orgId === null) {
        setEvents([]);
        setError('');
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

        if (!Array.isArray(response.data)) {
          throw new Error(
            'The server returned an invalid events response.',
          );
        }

        setEvents(response.data);
      } catch (err) {
        if (signal.aborted || axios.isCancel(err)) return;

        console.error('Organizer dashboard loading error:', err);

        setEvents([]);
        setError(
          getApiErrorMessage(
            err,
            'Failed to load your organization dashboard.',
          ),
        );
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    },
    [userId, orgId],
  );

  useEffect(() => {
    const controller = new AbortController();

    void load(controller.signal);

    return () => controller.abort();
  }, [load]);

  const organizationEvents = useMemo(() => {
    if (orgId === null) return [];

    return events.filter(
      (event) => event.organizationId === orgId,
    );
  }, [events, orgId]);

  const stats = useMemo(() => {
    const total = organizationEvents.length;

    const published = organizationEvents.filter(
      (event) => event.status === 'PUBLISHED',
    ).length;

    const ongoing = organizationEvents.filter(
      (event) => event.status === 'ONGOING',
    ).length;

    const registrations = organizationEvents.reduce(
      (sum, event) => sum + getRegistrationCount(event),
      0,
    );

    return {
      total,
      published,
      ongoing,
      registrations,
    };
  }, [organizationEvents]);

  const upcomingEvents = useMemo(() => {
    const now = Date.now();

    return [...organizationEvents]
      .filter(
        (event) =>
          event.status === 'PUBLISHED' &&
          getTimestamp(event.startDate) > now,
      )
      .sort(
        (a, b) =>
          getTimestamp(a.startDate) -
          getTimestamp(b.startDate),
      )
      .slice(0, 5);
  }, [organizationEvents]);

  const recentEvents = useMemo(() => {
    return [...organizationEvents]
      .sort((a, b) => {
        const aDate = getTimestamp(
          a.createdAt ?? a.startDate,
        );
        const bDate = getTimestamp(
          b.createdAt ?? b.startDate,
        );

        return bDate - aDate;
      })
      .slice(0, 5);
  }, [organizationEvents]);

  const handleRetry = useCallback(() => {
    const controller = new AbortController();
    void load(controller.signal);
  }, [load]);

  if (!user) return null;

  const canCreate = canCreateEvents(activeOrganization);
  const canManageTeam = canManageMembers(activeOrganization);

  return (
    <div className="eventx">
      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={handleRetry} />
      ) : orgId === null ? (
        <NoOrganizationState
          onCreate={() => router.push('/organizations/create')}
        />
      ) : (
        <main className="min-w-0">
          <section className="mb-8">
            <h1
              className="text-3xl leading-tight tracking-[-.04em] text-slate-900 sm:text-4xl"
              style={display}
            >
              Welcome back,{' '}
              <span className="bg-gradient-to-r from-indigo-600 to-cyan-500 bg-clip-text text-transparent">
                {getFirstName(user.name)}.
              </span>
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <p className="text-sm text-slate-600">
                Managing{' '}
                <span className="font-medium text-slate-900">
                  {activeOrganization?.name}
                </span>
              </p>

              {activeOrganization?.role && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-200 bg-cyan-50 px-2.5 py-1 text-xs font-medium text-cyan-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-500" />
                  {activeOrganization.role}
                </span>
              )}
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              {canCreate && (
                <ActionButton
                  variant="primary"
                  onClick={() =>
                    router.push('/organizer/events/create')
                  }
                >
                  Create event
                  <span aria-hidden="true">→</span>
                </ActionButton>
              )}

              <ActionButton
                variant="secondary"
                onClick={() => router.push('/organizer/events')}
              >
                All events
              </ActionButton>

              {canManageTeam && (
                <ActionButton
                  variant="secondary"
                  onClick={() => router.push('/organizer/members')}
                >
                  Members
                </ActionButton>
              )}
            </div>
          </section>

          <section
            aria-label="Organization statistics"
            className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4"
          >
            <StatCard
              label="Total events"
              value={stats.total}
              accent="neutral"
            />

            <StatCard
              label="Published"
              value={stats.published}
              accent="cyan"
            />

            <StatCard
              label="Live now"
              value={stats.ongoing}
              accent="emerald"
            />

            <StatCard
              label="Registrations"
              value={stats.registrations}
              accent="violet"
            />
          </section>

          <section
            aria-label="Event overview"
            className="grid min-w-0 gap-6 lg:grid-cols-2"
          >
            <Panel
              title="Upcoming events"
              subtitle={`${upcomingEvents.length} scheduled`}
              empty={upcomingEvents.length === 0}
              emptyMessage={
                canCreate
                  ? 'No events scheduled. Create one to get started.'
                  : 'No upcoming events are scheduled.'
              }
              action={
                upcomingEvents.length > 0
                  ? {
                      label: 'View all',
                      onClick: () =>
                        router.push('/organizer/events'),
                    }
                  : undefined
              }
            >
              {upcomingEvents.map((event) => (
                <EventRow
                  key={event.id}
                  event={event}
                  onClick={() =>
                    router.push(`/organizer/events/${event.id}`)
                  }
                />
              ))}
            </Panel>

            <Panel
              title="Recent activity"
              subtitle={`${recentEvents.length} recent`}
              empty={recentEvents.length === 0}
              emptyMessage="Your event history will appear here."
              action={
                recentEvents.length > 0
                  ? {
                      label: 'View all',
                      onClick: () =>
                        router.push('/organizer/events'),
                    }
                  : undefined
              }
            >
              {recentEvents.map((event) => (
                <EventRow
                  key={event.id}
                  event={event}
                  onClick={() =>
                    router.push(`/organizer/events/${event.id}`)
                  }
                />
              ))}
            </Panel>
          </section>
        </main>
      )}
    </div>
  );
}

function LoadingState() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[50vh] items-center justify-center"
    >
      <div className="flex flex-col items-center gap-5">
        <div className="relative h-12 w-12">
          <span className="absolute inset-0 rounded-full border-2 border-slate-200" />
          <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-indigo-600 border-r-cyan-400" />
          <span className="absolute inset-4 rounded-full bg-indigo-600" />
        </div>

        <p className="text-sm font-medium text-slate-600">
          Loading workspace...
        </p>
      </div>
    </div>
  );
}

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
      className="mx-auto max-w-md rounded-3xl border border-rose-200 bg-rose-50 p-8 py-12 text-center"
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-lg font-bold text-rose-600">
        !
      </div>

      <h1
        className="mt-5 text-xl tracking-[-.02em] text-slate-900"
        style={display}
      >
        Something went wrong
      </h1>

      <p className="mt-3 break-words text-sm leading-6 text-slate-600">
        {message}
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
      >
        Try again
      </button>
    </div>
  );
}

function NoOrganizationState({
  onCreate,
}: {
  onCreate: () => void;
}) {
  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-2xl font-bold text-indigo-600">
        +
      </div>

      <h1
        className="mt-6 text-2xl tracking-[-.02em] text-slate-900"
        style={display}
      >
        No active organization
      </h1>

      <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-600">
        Select an organization from your workspace menu or create
        an organization to start managing events.
      </p>

      <button
        type="button"
        onClick={onCreate}
        className="mt-7 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
      >
        Create organization
        <span aria-hidden="true">→</span>
      </button>
    </div>
  );
}

function ActionButton({
  children,
  onClick,
  variant,
}: {
  children: ReactNode;
  onClick: () => void;
  variant: 'primary' | 'secondary';
}) {
  const classes =
    variant === 'primary'
      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 active:translate-y-px'
      : 'border border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50 active:translate-y-px';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 ${classes}`}
    >
      {children}
    </button>
  );
}

function Panel({
  title,
  subtitle,
  empty,
  emptyMessage,
  action,
  children,
}: {
  title: string;
  subtitle: string;
  empty: boolean;
  emptyMessage: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
      <div className="mb-5 flex items-end justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="min-w-0">
          <h2
            className="text-xl tracking-[-.02em] text-slate-900"
            style={display}
          >
            {title}
          </h2>

          <p className="mt-1 text-xs font-medium text-slate-500">
            {subtitle}
          </p>
        </div>

        {action && (
          <button
            type="button"
            onClick={action.onClick}
            className="shrink-0 text-sm font-semibold text-indigo-600 transition hover:text-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
          >
            {action.label} →
          </button>
        )}
      </div>

      {empty ? (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center text-sm leading-6 text-slate-500">
          {emptyMessage}
        </p>
      ) : (
        <div className="space-y-2">{children}</div>
      )}
    </div>
  );
}

function EventRow({
  event,
  onClick,
}: {
  event: Event;
  onClick: () => void;
}) {
  const status = getEventStatus(event.status);
  const dateParts = getEventDateParts(event.startDate);
  const registrations = getRegistrationCount(event);

  const title =
    typeof event.title === 'string' && event.title.trim()
      ? event.title
      : 'Untitled event';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`View event: ${title}`}
      className="group flex w-full min-w-0 items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 text-left transition duration-300 hover:border-indigo-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
    >
      <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50">
        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
          {dateParts.month}
        </span>

        <span
          className="text-base font-black leading-none text-indigo-900"
          style={display}
        >
          {dateParts.day}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h3
            className="max-w-full truncate text-sm font-bold tracking-[-.01em] text-slate-900"
            style={display}
          >
            {title}
          </h3>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium ${status.classes}`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${status.dot}`}
              aria-hidden="true"
            />
            {status.label}
          </span>
        </div>

        <div className="mt-1 flex min-w-0 flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
          <span>
            {formatTime(event.startDate)} — {formatTime(event.endDate)}
          </span>

          {event.location && (
            <>
              <span aria-hidden="true" className="text-slate-300">
                •
              </span>
              <span className="max-w-full truncate">
                {event.location}
              </span>
            </>
          )}

          {typeof event._count?.registrations === 'number' && (
            <>
              <span aria-hidden="true" className="text-slate-300">
                •
              </span>
              <span>
                {registrations} {registrations === 1 ? 'reg' : 'regs'}
              </span>
            </>
          )}
        </div>
      </div>

      <span
        aria-hidden="true"
        className="shrink-0 text-slate-400 transition duration-300 group-hover:translate-x-1 group-hover:text-indigo-600"
      >
        →
      </span>
    </button>
  );
}
