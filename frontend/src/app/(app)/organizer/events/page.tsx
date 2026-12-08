'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';

import api from '@/lib/api';
import { useAuth } from '@/providers/auth-provider';
import { getApiErrorMessage } from '@/lib/auth';

import type { Event, EventStatus } from '@/types/event';

type Filter =
  | 'ALL'
  | 'DRAFT'
  | 'PUBLISHED'
  | 'ONGOING'
  | 'COMPLETED'
  | 'CANCELLED';

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: '-0.03em',
};

const statusStyles: Record<
  EventStatus,
  {
    label: string;
    classes: string;
    dot: string;
  }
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
    label: 'Live now',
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

function formatDate(date: string) {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return 'Invalid date';

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);
}

function formatTime(date: string) {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return '--:--';

  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(parsed);
}

function formatMonth(date: string) {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return '---';

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
  }).format(parsed);
}

function formatDay(date: string) {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return '--';

  return parsed.getDate();
}

function Arrow() {
  return (
    <span
      aria-hidden
      className="transition-transform duration-200 group-hover:translate-x-0.5"
    >
      →
    </span>
  );
}

type PendingAction = {
  eventId: number;
  kind: 'cancel' | 'delete';
} | null;

export default function OrganizerEventsPage() {
  const router = useRouter();
  const { user, organizations, activeOrganization, switchOrganization } =
    useAuth();

  const [events, setEvents] = useState<Event[]>([]);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);

  const activeOrganizationId = activeOrganization?.id ?? null;

  const loadEvents = useCallback(
    async (signal: AbortSignal) => {
      try {
        setLoading(true);
        setError('');

        const response = await api.get<Event[]>('/events/my', { signal });

        if (signal.aborted) return;

        setEvents(Array.isArray(response.data) ? response.data : []);
      } catch (err) {
        if (signal.aborted || axios.isCancel(err)) return;

        console.error('Failed to load events:', err);

        setError(
          getApiErrorMessage(
            err,
            'Unable to load your organization events.',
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
    if (!user) return;

    const controller = new AbortController();
    void loadEvents(controller.signal);

    return () => {
      controller.abort();
    };
  }, [user, loadEvents]);

  const organizationEvents = useMemo(() => {
    if (activeOrganizationId === null) return [];

    return events.filter(
      (event) => event.organizationId === activeOrganizationId,
    );
  }, [events, activeOrganizationId]);

  const filteredEvents = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return organizationEvents
      .filter((event) => {
        if (filter !== 'ALL' && event.status !== filter) return false;
        if (!normalizedSearch) return true;

        return (
          event.title.toLowerCase().includes(normalizedSearch) ||
          event.description.toLowerCase().includes(normalizedSearch) ||
          event.location?.toLowerCase().includes(normalizedSearch)
        );
      })
      .sort(
        (a, b) =>
          new Date(a.startDate).getTime() -
          new Date(b.startDate).getTime(),
      );
  }, [organizationEvents, filter, search]);

  const counts = useMemo(() => {
    return {
      ALL: organizationEvents.length,
      DRAFT: organizationEvents.filter((e) => e.status === 'DRAFT').length,
      PUBLISHED: organizationEvents.filter((e) => e.status === 'PUBLISHED')
        .length,
      ONGOING: organizationEvents.filter((e) => e.status === 'ONGOING')
        .length,
      COMPLETED: organizationEvents.filter((e) => e.status === 'COMPLETED')
        .length,
      CANCELLED: organizationEvents.filter((e) => e.status === 'CANCELLED')
        .length,
    };
  }, [organizationEvents]);

  const refreshList = useCallback(async () => {
    const controller = new AbortController();
    await loadEvents(controller.signal);
  }, [loadEvents]);

  const handlePublish = async (eventId: number) => {
    try {
      setActionLoading(eventId);
      setError('');

      await api.patch(`/events/${eventId}/publish`);
      await refreshList();
    } catch (err) {
      console.error('Failed to publish event:', err);
      setError(getApiErrorMessage(err, 'Unable to publish this event.'));
    } finally {
      setActionLoading(null);
    }
  };

  const runPendingAction = async () => {
    if (!pendingAction) return;

    const { eventId, kind } = pendingAction;

    try {
      setActionLoading(eventId);
      setError('');

      if (kind === 'cancel') {
        await api.patch(`/events/${eventId}/cancel`);
      } else {
        await api.delete(`/events/${eventId}`);
      }

      await refreshList();
      setPendingAction(null);
    } catch (err) {
      console.error('Failed to update event:', err);
      setError(
        getApiErrorMessage(
          err,
          kind === 'cancel'
            ? 'Unable to cancel this event.'
            : 'Unable to delete this event.',
        ),
      );
    } finally {
      setActionLoading(null);
    }
  };

  const handleOrganizationChange = (organizationId: number) => {
    switchOrganization(organizationId);
    setFilter('ALL');
    setSearch('');
  };

  const filterTabs: Filter[] = [
    'ALL',
    'DRAFT',
    'PUBLISHED',
    'ONGOING',
    'COMPLETED',
    'CANCELLED',
  ];

  /* ============================================================
     LOADING
  ============================================================ */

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
            Loading events...
          </p>
        </div>
      </div>
    );
  }

  /* ============================================================
     MAIN
  ============================================================ */

  return (
    <div className="eventx">
      {/* Ambient background */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[36rem] bg-[radial-gradient(ellipse_at_20%_0%,rgba(99,102,241,.08),transparent_55%),radial-gradient(ellipse_at_85%_10%,rgba(6,182,212,.08),transparent_50%)]"
      />

      <div className="relative z-10">
        {/* HEADER */}
        <section className="mb-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 rounded-full border border-indigo-500/20 bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                Event management
              </p>

              <h1
                className="mt-5 text-3xl leading-tight tracking-[-.04em] text-slate-900 sm:text-4xl"
                style={display}
              >
                Events
              </h1>

              <p className="mt-3 max-w-xl text-base leading-7 text-slate-600">
                Create, manage, publish, and monitor your organization
                events.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              {organizations.length > 1 && (
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="active-org"
                    className="text-xs font-medium text-slate-500"
                  >
                    Active organization
                  </label>

                  <select
                    id="active-org"
                    value={activeOrganizationId ?? ''}
                    onChange={(e) =>
                      handleOrganizationChange(Number(e.target.value))
                    }
                    className="h-11 min-w-[220px] cursor-pointer rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 outline-none transition hover:border-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
                  >
                    {organizations.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="button"
                onClick={() => router.push('/organizer/events/create')}
                className="group inline-flex h-11 items-center justify-center gap-2 self-end rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 active:translate-y-px"
              >
                Create event <Arrow />
              </button>
            </div>
          </div>
        </section>

        {/* ORG IDENTITY */}
        {activeOrganization && (
          <section className="mb-6 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Managing events for
              </p>

              <h2
                className="mt-1.5 text-lg tracking-[-.02em] text-slate-900"
                style={display}
              >
                {activeOrganization.name}
              </h2>
            </div>

            <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1.5 text-xs font-medium text-cyan-700">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-500" />
              {activeOrganization.role}
            </span>
          </section>
        )}

        {/* ERROR */}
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

        {/* INLINE CONFIRM */}
        {pendingAction && (
          <div
            role="alertdialog"
            className={`mb-6 rounded-2xl border p-5 ${
              pendingAction.kind === 'delete'
                ? 'border-rose-200 bg-rose-50'
                : 'border-amber-200 bg-amber-50'
            }`}
          >
            <h3
              className={`text-base font-semibold ${
                pendingAction.kind === 'delete'
                  ? 'text-rose-900'
                  : 'text-amber-900'
              }`}
              style={display}
            >
              {pendingAction.kind === 'delete'
                ? 'Delete this draft?'
                : 'Cancel this event?'}
            </h3>

            <p
              className={`mt-2 text-sm leading-6 ${
                pendingAction.kind === 'delete'
                  ? 'text-rose-700'
                  : 'text-amber-700'
              }`}
            >
              {pendingAction.kind === 'delete'
                ? 'This will permanently remove the draft. This cannot be undone.'
                : 'Attendees will no longer be able to register. This cannot be undone.'}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void runPendingAction()}
                disabled={actionLoading !== null}
                className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold text-white transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 ${
                  pendingAction.kind === 'delete'
                    ? 'bg-rose-600 hover:bg-rose-500'
                    : 'bg-amber-600 hover:bg-amber-500'
                }`}
              >
                {actionLoading !== null ? (
                  <>
                    <span
                      aria-hidden
                      className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white"
                    />
                    Working...
                  </>
                ) : pendingAction.kind === 'delete' ? (
                  'Delete draft'
                ) : (
                  'Cancel event'
                )}
              </button>

              <button
                type="button"
                onClick={() => setPendingAction(null)}
                disabled={actionLoading !== null}
                className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
              >
                Keep
              </button>
            </div>
          </div>
        )}

        {/* FILTER TABS + SEARCH */}
        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            {/* Tabs */}
            <div
              role="tablist"
              aria-label="Filter events by status"
              className="-mx-1 flex flex-wrap gap-1"
            >
              {filterTabs.map((item) => {
                const isActive = filter === item;

                const label =
                  item === 'ALL' ? 'All' : statusStyles[item].label;

                return (
                  <button
                    key={item}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setFilter(item)}
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      isActive
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {label}
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-xs font-semibold ${
                        isActive
                          ? 'bg-indigo-100 text-indigo-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {counts[item]}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Search */}
            <div className="relative lg:w-72">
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
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search events…"
                aria-label="Search events"
                className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
              />
            </div>
          </div>
        </section>

        {/* LIST */}
        {filteredEvents.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-xl font-bold text-indigo-600">
              ◇
            </div>

            <h2
              className="mt-6 text-2xl tracking-[-.02em] text-slate-900"
              style={display}
            >
              {search || filter !== 'ALL'
                ? 'Nothing matches that.'
                : 'Nothing on the schedule yet.'}
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600">
              {search || filter !== 'ALL'
                ? 'Try changing your search or filter.'
                : 'Create your first event to start managing your organization schedule.'}
            </p>

            {!search && filter === 'ALL' && (
              <button
                type="button"
                onClick={() => router.push('/organizer/events/create')}
                className="group mt-8 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 active:translate-y-px"
              >
                Create event <Arrow />
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredEvents.map((event) => (
              <EventRow
                key={event.id}
                event={event}
                status={statusStyles[event.status]}
                busy={actionLoading === event.id}
                onView={() =>
                  router.push(`/organizer/events/${event.id}`)
                }
                onEdit={() =>
                  router.push(`/organizer/events/${event.id}/edit`)
                }
                onPublish={() => void handlePublish(event.id)}
                onCancel={() =>
                  setPendingAction({ eventId: event.id, kind: 'cancel' })
                }
                onDelete={() =>
                  setPendingAction({ eventId: event.id, kind: 'delete' })
                }
              />
            ))}
          </div>
        )}

        {/* FOOTER */}
        <div className="mt-10 flex flex-col gap-2 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>
            {filteredEvents.length} event
            {filteredEvents.length !== 1 ? 's' : ''}
          </span>

          <span>
            {activeOrganization?.name ?? 'EventX'} · ©{' '}
            {new Date().getFullYear()}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   EVENT ROW
   ============================================================ */

function EventRow({
  event,
  status,
  busy,
  onView,
  onEdit,
  onPublish,
  onCancel,
  onDelete,
}: {
  event: Event;
  status: { label: string; classes: string; dot: string };
  busy: boolean;
  onView: () => void;
  onEdit: () => void;
  onPublish: () => void;
  onCancel: () => void;
  onDelete: () => void;
}) {
  const isDraft = event.status === 'DRAFT';

  const isLiveOrPublished =
    event.status === 'PUBLISHED' || event.status === 'ONGOING';

  return (
    <article className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-200 hover:shadow-md">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-center">
        {/* DATE */}
        <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50">
          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
            {formatMonth(event.startDate)}
          </span>

          <span
            className="text-xl font-black leading-none text-indigo-900"
            style={display}
          >
            {formatDay(event.startDate)}
          </span>
        </div>

        {/* INFO */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              className="text-base tracking-[-.01em] text-slate-900"
              style={display}
            >
              {event.title}
            </h2>

            <StatusChip status={status} />
          </div>

          <p className="mt-2 line-clamp-1 text-sm leading-5 text-slate-600">
            {event.description}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span>{formatDate(event.startDate)}</span>
            <span aria-hidden className="text-slate-300">
              •
            </span>
            <span>
              {formatTime(event.startDate)} —{' '}
              {formatTime(event.endDate)}
            </span>

            {event.location && (
              <>
                <span aria-hidden className="text-slate-300">
                  •
                </span>
                <span className="max-w-[220px] truncate">
                  {event.location}
                </span>
              </>
            )}
          </div>
        </div>

        {/* COUNT */}
        <div className="flex shrink-0 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-50 text-xs font-bold text-indigo-600">
            ◎
          </span>

          <div>
            <div
              className="text-sm leading-none text-slate-900"
              style={display}
            >
              {event._count?.registrations ?? 0}
            </div>

            <div className="mt-1 text-[10px] font-medium uppercase tracking-wider text-slate-500">
              registrations
            </div>
          </div>
        </div>

        {/* ACTIONS */}
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={onView} label="View" />

          {isDraft && (
            <>
              <ActionButton
                onClick={onEdit}
                disabled={busy}
                label="Edit"
                variant="secondary"
              />

              <ActionButton
                onClick={onPublish}
                disabled={busy}
                loading={busy}
                label="Publish"
                variant="primary"
              />

              <ActionButton
                onClick={onDelete}
                disabled={busy}
                label="Delete"
                variant="danger"
              />
            </>
          )}

          {isLiveOrPublished && (
            <ActionButton
              onClick={onCancel}
              disabled={busy}
              loading={busy}
              label="Cancel"
              variant="danger"
            />
          )}
        </div>
      </div>
    </article>
  );
}

/* ============================================================
   STATUS CHIP
   ============================================================ */

function StatusChip({
  status,
}: {
  status: { label: string; classes: string; dot: string };
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${status.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
      {status.label}
    </span>
  );
}

/* ============================================================
   ACTION BUTTON
   ============================================================ */

function ActionButton({
  onClick,
  label,
  disabled = false,
  loading = false,
  variant = 'secondary',
}: {
  onClick: () => void;
  label: string;
  disabled?: boolean;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
}) {
  const variants = {
    primary:
      'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500',
    secondary:
      'border border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50',
    danger:
      'border border-rose-200 bg-white text-rose-700 hover:border-rose-300 hover:bg-rose-50',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-sm font-semibold transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]}`}
    >
      {loading && (
        <span
          aria-hidden
          className="h-3 w-3 animate-spin rounded-full border-2 border-current/30 border-t-current"
        />
      )}
      {label}
    </button>
  );
}