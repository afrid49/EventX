
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';

import api from '@/lib/api';
import { useAuth } from '@/providers/auth-provider';
import { getApiErrorMessage } from '@/lib/auth';

import type { Event, EventStatus } from '@/types/event';

type OrganizerEvent = Omit<Event, 'organization' | 'organizer'> & {
  organization: NonNullable<Event['organization']>;
  organizer: NonNullable<Event['organizer']>;
};

type PendingAction = 'publish' | 'cancel' | 'delete' | null;

type EventStatusStyle = {
  label: string;
  classes: string;
  dot: string;
};

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: '-0.03em',
};

const statusStyles: Record<EventStatus, EventStatusStyle> = {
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

function parseDate(value?: string | Date | null): Date | null {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value?: string | Date | null): string {
  const date = parseDate(value);

  if (!date) return 'Not available';

  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

function formatTime(value?: string | Date | null): string {
  const date = parseDate(value);

  if (!date) return 'Not available';

  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function formatDateTime(value?: string | Date | null): string {
  const date = parseDate(value);

  if (!date) return 'Not available';

  return `${formatDate(date)} at ${formatTime(date)}`;
}

function Arrow() {
  return (
    <span
      aria-hidden="true"
      className="transition-transform duration-200 group-hover:translate-x-0.5"
    >
      →
    </span>
  );
}

export default function OrganizerEventDetailsPage() {
  const router = useRouter();
  const params = useParams<{ eventId: string }>();

  const rawEventId = params.eventId;
  const eventId =
    typeof rawEventId === 'string' && /^\d+$/.test(rawEventId)
      ? Number(rawEventId)
      : NaN;

  const { user, loading: authLoading } = useAuth();

  const [event, setEvent] = useState<OrganizerEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);

  const [pendingAction, setPendingAction] =
    useState<PendingAction>(null);

  const [cancelReason, setCancelReason] = useState('');
  const [imageFailed, setImageFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const loadData = useCallback(
    async (signal: AbortSignal) => {
      if (!Number.isSafeInteger(eventId) || eventId <= 0) {
        setEvent(null);
        setNotFound(true);
        setError('The requested event ID is invalid.');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError('');
        setNotFound(false);

        const response = await api.get<OrganizerEvent>(
          `/events/${eventId}`,
          { signal },
        );

        if (signal.aborted) return;

        const eventData = response.data;

        if (
          !eventData ||
          eventData.id !== eventId ||
          !eventData.organization ||
          !eventData.organizer
        ) {
          setEvent(null);
          setNotFound(true);
          setError(
            'Event not found or you do not have permission to view it.',
          );
          return;
        }

        setEvent(eventData);
        setImageFailed(false);
      } catch (err) {
        if (signal.aborted || axios.isCancel(err)) return;

        console.error('Event details loading error:', err);

        if (axios.isAxiosError(err) && err.response?.status === 404) {
          setNotFound(true);
        }

        setError(
          getApiErrorMessage(
            err,
            'Failed to load the event. Please try again.',
          ),
        );
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    },
    [eventId],
  );

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      router.replace('/login');
      return;
    }

    const controller = new AbortController();

    void loadData(controller.signal);

    return () => controller.abort();
  }, [authLoading, user, router, loadData, reloadKey]);

  const runAction = useCallback(
    async (action: Exclude<PendingAction, null>) => {
      if (!event || actionLoading) return;

      if (action === 'publish' && event.status !== 'DRAFT') return;

      if (action === 'cancel' && event.status !== 'PUBLISHED') return;

      if (action === 'delete' && event.status !== 'DRAFT') return;

      if (action === 'cancel' && !cancelReason.trim()) {
        setError('Please provide a reason for cancelling this event.');
        return;
      }

      try {
        setActionLoading(true);
        setError('');

        if (action === 'publish') {
          await api.patch(`/events/${event.id}/publish`);
        }

        if (action === 'cancel') {
          await api.patch(`/events/${event.id}/cancel`, {
            reason: cancelReason.trim(),
          });
        }

        if (action === 'delete') {
          await api.delete(`/events/${event.id}`);
          router.push('/organizer/events');
          return;
        }

        setPendingAction(null);
        setCancelReason('');
        setReloadKey((key) => key + 1);
      } catch (err) {
        console.error(`Event ${action} error:`, err);

        setError(
          getApiErrorMessage(
            err,
            `The event could not be ${
              action === 'publish'
                ? 'published'
                : action === 'cancel'
                  ? 'cancelled'
                  : 'deleted'
            }.`,
          ),
        );
      } finally {
        setActionLoading(false);
      }
    },
    [event, actionLoading, cancelReason, router],
  );

  if (authLoading || (user && loading)) {
    return (
      <div className="eventx flex min-h-[50vh] items-center justify-center">
        <div
          className="flex flex-col items-center gap-5"
          role="status"
          aria-live="polite"
        >
          <div className="relative h-12 w-12">
            <span className="absolute inset-0 rounded-full border-2 border-slate-200" />
            <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-r-cyan-400 border-t-indigo-600" />
            <span className="absolute inset-4 rounded-full bg-indigo-600" />
          </div>

          <p className="text-sm font-medium text-slate-600">
            Loading event...
          </p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  if (!event) {
    return (
      <div className="eventx">
        <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white px-8 py-12 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-xl font-bold text-rose-600">
            !
          </div>

          <h1
            className="mt-5 text-xl tracking-[-.02em] text-slate-900"
            style={display}
          >
            {notFound ? 'Event unavailable' : 'Unable to load event'}
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-600">
            {error || 'The event could not be found.'}
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {!notFound && (
              <button
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
                className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
              >
                Try again
              </button>
            )}

            <button
              type="button"
              onClick={() => router.push('/organizer/events')}
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Back to events
            </button>
          </div>
        </div>
      </div>
    );
  }

  const registrations = event._count?.registrations ?? 0;
  const status = statusStyles[event.status];

  const canEdit =
    event.status === 'DRAFT' || event.status === 'PUBLISHED';

  const canManageRegistrations = [
    'PUBLISHED',
    'ONGOING',
    'COMPLETED',
  ].includes(event.status);

  return (
    <div className="eventx">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[36rem] bg-[radial-gradient(ellipse_at_20%_0%,rgba(99,102,241,.08),transparent_55%),radial-gradient(ellipse_at_85%_10%,rgba(6,182,212,.08),transparent_50%)]"
      />

      <div className="relative z-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => router.push('/organizer/events')}
            className="group inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-slate-900"
          >
            <span
              aria-hidden="true"
              className="transition-transform duration-200 group-hover:-translate-x-0.5"
            >
              ←
            </span>
            Back to events
          </button>

          <p className="text-xs font-medium text-slate-500">
            Event ID · #{String(event.id).padStart(5, '0')}
          </p>
        </div>

        <section className="mb-8">
          <div className="flex flex-wrap items-center gap-2">
            <StatusChip status={status} />

            <span className="text-xs font-medium text-slate-500">
              {event.organization.name}
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 flex-1">
              <h1
                className="text-3xl leading-tight tracking-[-.04em] text-slate-900 sm:text-4xl lg:text-5xl"
                style={display}
              >
                {event.title}
              </h1>

              <p className="mt-3 break-words text-sm leading-6 text-slate-600">
                {event.organizer.name} · {event.organizer.email}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {canEdit && (
                <ActionButton
                  onClick={() =>
                    router.push(`/organizer/events/${event.id}/edit`)
                  }
                  disabled={actionLoading}
                  label="Edit"
                  variant="secondary"
                />
              )}

              {event.status === 'DRAFT' && (
                <>
                  <ActionButton
                    onClick={() => setPendingAction('publish')}
                    disabled={actionLoading}
                    label="Publish"
                    variant="primary"
                  />

                  <ActionButton
                    onClick={() => setPendingAction('delete')}
                    disabled={actionLoading}
                    label="Delete"
                    variant="danger"
                  />
                </>
              )}

              {event.status === 'PUBLISHED' && (
                <ActionButton
                  onClick={() => setPendingAction('cancel')}
                  disabled={actionLoading}
                  label="Cancel event"
                  variant="danger"
                />
              )}

              {event.status === 'ONGOING' && (
                <ActionButton
                  onClick={() =>
                    router.push(
                      `/organizer/events/${event.id}/registrations`,
                    )
                  }
                  label="View registrations"
                  variant="primary"
                />
              )}
            </div>
          </div>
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

        {pendingAction && (
          <ConfirmPanel
            action={pendingAction}
            loading={actionLoading}
            cancelReason={cancelReason}
            onCancelReasonChange={setCancelReason}
            onCancel={() => {
              if (actionLoading) return;
              setPendingAction(null);
              setCancelReason('');
              setError('');
            }}
            onConfirm={() => void runAction(pendingAction)}
          />
        )}

        <section className="mb-6 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="relative h-56 overflow-hidden bg-gradient-to-br from-indigo-100 via-white to-cyan-100 sm:h-64">
            {event.image && !imageFailed && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={event.image}
                  alt={`${event.title} cover`}
                  loading="eager"
                  decoding="async"
                  onError={() => setImageFailed(true)}
                  className="absolute inset-0 h-full w-full object-cover"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent" />
              </>
            )}

            <div className="relative flex h-full items-end p-6 sm:p-8">
              <div>
                <p
                  className={`text-xs font-medium uppercase tracking-wider ${
                    event.image && !imageFailed
                      ? 'text-white/80'
                      : 'text-slate-600'
                  }`}
                >
                  Event cover
                </p>

                <h2
                  className={`mt-2 max-w-3xl text-xl leading-tight tracking-[-.02em] sm:text-2xl ${
                    event.image && !imageFailed
                      ? 'text-white'
                      : 'text-slate-900'
                  }`}
                  style={display}
                >
                  {event.title}
                </h2>
              </div>
            </div>
          </div>

          <div className="grid divide-y divide-slate-200 border-t border-slate-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <HeroStat
              label="Registrations"
              value={String(registrations)}
              accent
            />

            <HeroStat
              label="Starts"
              value={formatDate(event.startDate)}
              sub={formatTime(event.startDate)}
            />

            <HeroStat
              label="Ends"
              value={formatDate(event.endDate)}
              sub={formatTime(event.endDate)}
            />
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <p className="text-xs font-medium uppercase tracking-wider text-indigo-600">
              About event
            </p>

            <h2
              className="mt-2 text-2xl tracking-[-.02em] text-slate-900"
              style={display}
            >
              Description
            </h2>

            <p className="mt-6 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
              {event.description || 'No description provided.'}
            </p>
          </article>

          <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <p className="text-xs font-medium uppercase tracking-wider text-indigo-600">
              Event information
            </p>

            <h2
              className="mt-2 text-2xl tracking-[-.02em] text-slate-900"
              style={display}
            >
              Details
            </h2>

            <dl className="mt-6 space-y-5">
              <InfoRow
                label="Location"
                value={event.location || 'Online / Not specified'}
              />

              <InfoRow
                label="Organization"
                value={event.organization.name}
                sub={`@${event.organization.slug}`}
              />

              <InfoRow
                label="Organizer"
                value={event.organizer.name}
                sub={event.organizer.email}
              />

              <InfoRow
                label="Created"
                value={formatDateTime(event.createdAt)}
              />

              <InfoRow
                label="Last updated"
                value={formatDateTime(event.updatedAt)}
              />
            </dl>
          </article>
        </section>

        {canManageRegistrations && (
          <section className="mt-6 rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-cyan-50 p-6 sm:p-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-indigo-600">
                  Attendance & registration
                </p>

                <h2
                  className="mt-2 text-2xl tracking-[-.02em] text-slate-900"
                  style={display}
                >
                  Manage participants
                </h2>

                <p className="mt-2 max-w-lg text-sm leading-6 text-slate-600">
                  View registrations, attendance, QR check-ins,
                  feedback, and certificates.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  router.push(
                    `/organizer/events/${event.id}/registrations`,
                  )
                }
                className="group inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 active:translate-y-px"
              >
                Manage registrations <Arrow />
              </button>
            </div>
          </section>
        )}

        <div className="mt-10 flex flex-col gap-2 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>Signed in as {user.email}</span>

          <span>
            EVX-{String(event.id).padStart(5, '0')} · ©{' '}
            {new Date().getFullYear()}
          </span>
        </div>
      </div>
    </div>
  );
}

function StatusChip({ status }: { status: EventStatusStyle }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${status.classes}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${status.dot}`}
      />
      {status.label}
    </span>
  );
}

function ActionButton({
  onClick,
  label,
  disabled = false,
  variant = 'secondary',
}: {
  onClick: () => void;
  label: string;
  disabled?: boolean;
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
      disabled={disabled}
      className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]}`}
    >
      {label}
    </button>
  );
}

function ConfirmPanel({
  action,
  loading,
  cancelReason,
  onCancelReasonChange,
  onCancel,
  onConfirm,
}: {
  action: Exclude<PendingAction, null>;
  loading: boolean;
  cancelReason: string;
  onCancelReasonChange: (value: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const content = {
    publish: {
      title: 'Publish this event?',
      description:
        'The event will become visible to participants and open for registration.',
      confirm: 'Publish event',
      tone: 'indigo' as const,
    },
    cancel: {
      title: 'Cancel this event?',
      description:
        'Attendees will no longer be able to register. Provide a reason before continuing.',
      confirm: 'Cancel event',
      tone: 'rose' as const,
    },
    delete: {
      title: 'Delete this draft?',
      description:
        'This will permanently remove the draft event if the server permits deletion.',
      confirm: 'Delete draft',
      tone: 'rose' as const,
    },
  }[action];

  const isDanger = content.tone === 'rose';

  return (
    <section
      aria-labelledby="confirm-title"
      className={`mb-6 rounded-2xl border p-5 ${
        isDanger
          ? 'border-rose-200 bg-rose-50'
          : 'border-indigo-200 bg-indigo-50'
      }`}
    >
      <h3
        id="confirm-title"
        className={`text-base font-semibold ${
          isDanger ? 'text-rose-900' : 'text-indigo-900'
        }`}
        style={display}
      >
        {content.title}
      </h3>

      <p className={`mt-2 text-sm leading-6 ${
        isDanger ? 'text-rose-700' : 'text-indigo-700'
      }`}>
        {content.description}
      </p>

      {action === 'cancel' && (
        <div className="mt-4">
          <label
            htmlFor="event-cancellation-reason"
            className="mb-2 block text-sm font-medium text-rose-900"
          >
            Cancellation reason
          </label>

          <textarea
            id="event-cancellation-reason"
            value={cancelReason}
            onChange={(event) => onCancelReasonChange(event.target.value)}
            maxLength={1000}
            rows={3}
            required
            disabled={loading}
            placeholder="Explain why this event is being cancelled..."
            className="w-full resize-y rounded-lg border border-rose-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-rose-400 focus:ring-4 focus:ring-rose-500/10 disabled:opacity-60"
          />

          <p className="mt-1 text-right text-xs text-rose-600">
            {cancelReason.length}/1000
          </p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onConfirm}
          disabled={
            loading ||
            (action === 'cancel' && !cancelReason.trim())
          }
          className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold text-white transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 ${
            isDanger
              ? 'bg-rose-600 hover:bg-rose-500'
              : 'bg-indigo-600 hover:bg-indigo-500'
          }`}
        >
          {loading ? (
            <>
              <span
                aria-hidden="true"
                className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white"
              />
              Working...
            </>
          ) : (
            content.confirm
          )}
        </button>

        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
        >
          Keep event
        </button>
      </div>
    </section>
  );
}

function HeroStat({
  label,
  value,
  sub,
  accent = false,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div className="p-6">
      <p className="text-xs font-medium text-slate-500">{label}</p>

      <p
        className={`mt-2 break-words font-black leading-tight tracking-[-.02em] ${
          accent ? 'text-2xl text-indigo-600' : 'text-sm text-slate-900'
        }`}
        style={display}
      >
        {value}
      </p>

      {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

function InfoRow({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>

      <dd className="mt-1 break-words text-sm font-medium text-slate-900">
        {value}
      </dd>

      {sub && (
        <dd className="mt-0.5 break-words text-xs text-slate-500">
          {sub}
        </dd>
      )}
    </div>
  );
}
