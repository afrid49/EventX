'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import Link from 'next/link';

import api from '@/lib/api';
import { getApiErrorMessage } from '@/lib/auth';
import { useAuth } from '@/providers/auth-provider';

import type { Registration } from '@/types/registration';

/* -------------------------------------------------------------------------- */
/*                                   Helpers                                  */
/* -------------------------------------------------------------------------- */

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: '-0.03em',
} as const;

const formatDate = (date: string) => {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return 'Date unavailable';

  return parsed.toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const formatTime = (date: string) => {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return 'Time TBA';

  return parsed.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
};

/* -------------------------------------------------------------------------- */
/*                                   Page                                     */
/* -------------------------------------------------------------------------- */

export default function MyEventsPage() {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id;

  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [cancelLoading, setCancelLoading] = useState<number | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Registration | null>(null);

  const actionLock = useRef(false);

  const loadRegistrations = useCallback(async () => {
    if (!userId) return;

    try {
      setLoading(true);
      setError('');

      const { data } = await api.get<Registration[]>('/registrations/my');

      if (!Array.isArray(data)) {
        throw new Error('Invalid registration response.');
      }

      setRegistrations(data);
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Failed to load your registrations.'),
      );
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (authLoading) return;

    if (!userId) {
      setLoading(false);
      setRegistrations([]);
      return;
    }

    void loadRegistrations();
  }, [authLoading, userId, loadRegistrations]);

  // Escape-to-close + body scroll lock while the modal is open
  useEffect(() => {
    if (!cancelTarget) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !actionLock.current) {
        setCancelTarget(null);
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [cancelTarget]);

  const openCancelConfirmation = (registration: Registration) => {
    if (registration.status !== 'REGISTERED') return;
    if (actionLock.current) return;

    setError('');
    setCancelTarget(registration);
  };

  const confirmCancel = async () => {
    if (!cancelTarget || actionLock.current) return;

    const { id: registrationId, eventId } = cancelTarget;

    const current = registrations.find((item) => item.id === registrationId);
    if (!current || current.status !== 'REGISTERED') {
      setCancelTarget(null);
      return;
    }

    try {
      actionLock.current = true;
      setCancelLoading(registrationId);
      setError('');

      await api.delete(`/registrations/events/${eventId}`);

      setRegistrations((prev) =>
        prev.map((registration) =>
          registration.id === registrationId
            ? { ...registration, status: 'CANCELLED' }
            : registration,
        ),
      );

      setCancelTarget(null);
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Could not cancel your registration.'),
      );
    } finally {
      actionLock.current = false;
      setCancelLoading(null);
    }
  };

  if (authLoading || !user) return null;

  return (
    <div className="eventx">
      <section className="fade-up mb-8">
        <SectionHeader
          title="Your registrations"
          description="Every reservation in one timeline."
          count={loading || error ? undefined : registrations.length}
          actionHref="/dashboard/events"
          actionLabel="Browse events →"
        />

        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800"
          >
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-100 text-[10px] font-bold text-rose-600">
              !
            </span>

            <div className="flex-1">
              <p>{error}</p>

              {!loading && (
                <button
                  type="button"
                  onClick={() => void loadRegistrations()}
                  className="mt-2 text-xs font-semibold text-rose-700 underline underline-offset-4 transition hover:text-rose-900"
                >
                  Retry loading registrations
                </button>
              )}
            </div>
          </div>
        )}

        {loading ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, item) => (
              <div
                key={item}
                className="h-96 animate-pulse rounded-3xl border border-slate-200 bg-slate-200/60"
              />
            ))}
          </div>
        ) : registrations.length === 0 && error ? (
          <StatePanel
            tone="error"
            icon="!"
            title="Unable to load your tickets"
            description="We couldn't retrieve your event registrations. Please check your connection and try again."
          >
            <button
              type="button"
              onClick={() => void loadRegistrations()}
              className="btn btn-primary mt-6"
            >
              Try again
            </button>
          </StatePanel>
        ) : registrations.length === 0 ? (
          <StatePanel
            icon="✦"
            title="No tickets yet"
            description="You haven't reserved an event yet. Explore what's happening and find something worth showing up for."
          >
            <Link href="/dashboard/events" className="btn btn-primary mt-6">
              Explore events
            </Link>
          </StatePanel>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {registrations.map((registration, index) => {
              if (!registration.event) return null;

              return (
                <RegistrationCard
                  key={registration.id}
                  registration={registration}
                  index={index}
                  isCancelling={cancelLoading === registration.id}
                  cancelDisabled={cancelLoading !== null}
                  onCancel={() => openCancelConfirmation(registration)}
                />
              );
            })}
          </div>
        )}
      </section>

      {cancelTarget && (
        <CancelDialog
          target={cancelTarget}
          loading={cancelLoading !== null}
          onClose={() => {
            if (!actionLock.current) setCancelTarget(null);
          }}
          onConfirm={confirmCancel}
        />
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Cancel dialog                               */
/* -------------------------------------------------------------------------- */

function CancelDialog({
  target,
  loading,
  onClose,
  onConfirm,
}: {
  target: Registration;
  loading: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-registration-title"
    >
      <button
        type="button"
        aria-label="Close cancellation dialog"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />

      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        <div className="relative p-7 sm:p-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-xl font-bold text-rose-600">
            !
          </div>

          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-rose-600">
            Confirm cancellation
          </p>

          <h2
            id="cancel-registration-title"
            className="mt-2 text-2xl tracking-[-.02em] text-slate-900"
            style={display}
          >
            Cancel your registration?
          </h2>

          <p className="mt-4 text-sm leading-7 text-slate-600">
            You are about to cancel your registration for{' '}
            <span className="font-semibold text-slate-900">
              {target.event?.title ?? 'this event'}
            </span>
            .
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="btn btn-secondary"
            >
              Keep registration
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className="inline-flex items-center justify-center rounded-lg bg-rose-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-500 active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Cancelling…' : 'Cancel registration'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Section header                               */
/* -------------------------------------------------------------------------- */

function SectionHeader({
  title,
  description,
  count,
  actionHref,
  actionLabel,
}: {
  title: string;
  description: string;
  count?: number;
  actionHref: string;
  actionLabel: string;
}) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4 border-b border-slate-200 pb-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h2
            className="text-xl tracking-[-.02em] text-slate-900"
            style={display}
          >
            {title}
          </h2>

          {typeof count === 'number' && (
            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">
              {count}
            </span>
          )}
        </div>

        <p className="mt-1 text-sm text-slate-600">{description}</p>
      </div>

      <Link
        href={actionHref}
        className="shrink-0 text-sm font-semibold text-indigo-600 transition hover:text-indigo-500"
      >
        {actionLabel}
      </Link>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                State panel                                 */
/* -------------------------------------------------------------------------- */

function StatePanel({
  tone = 'neutral',
  icon,
  title,
  description,
  children,
}: {
  tone?: 'neutral' | 'error';
  icon: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  const isError = tone === 'error';

  return (
    <div
      className={`rounded-3xl border px-6 py-12 text-center ${
        isError
          ? 'border-rose-200 bg-rose-50'
          : 'border-dashed border-slate-300 bg-white'
      }`}
    >
      <div
        className={`mx-auto grid h-12 w-12 place-items-center rounded-2xl text-xl font-bold ${
          isError ? 'bg-rose-100 text-rose-600' : 'bg-indigo-50 text-indigo-600'
        }`}
      >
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

/* -------------------------------------------------------------------------- */
/*                             Registration card                              */
/* -------------------------------------------------------------------------- */

const statusStyles = {
  ATTENDED: {
    pill: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    dot: 'bg-emerald-500',
    label: 'Attended',
    note: {
      title: 'Attendance confirmed',
      body: 'You attended this event. Cancellation is no longer available.',
      className: 'border-emerald-200 bg-emerald-50',
      titleClass: 'text-emerald-700',
    },
  },
  CANCELLED: {
    pill: 'bg-slate-100 text-slate-600 ring-slate-500/20',
    dot: 'bg-slate-400',
    label: 'Cancelled',
    note: {
      title: 'Registration cancelled',
      body: 'This registration is kept in your event history.',
      className: 'border-slate-200 bg-slate-50',
      titleClass: 'text-slate-600',
    },
  },
  REGISTERED: {
    pill: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
    dot: 'bg-indigo-500',
    label: 'Registered',
    note: null,
  },
} as const;

function RegistrationCard({
  registration,
  index,
  isCancelling,
  cancelDisabled,
  onCancel,
}: {
  registration: Registration;
  index: number;
  isCancelling: boolean;
  cancelDisabled: boolean;
  onCancel: () => void;
}) {
  const event = registration.event!;
  const status = statusStyles[registration.status];
  const isCancelled = registration.status === 'CANCELLED';
  const isAttended = registration.status === 'ATTENDED';
  const isRegistered = registration.status === 'REGISTERED';

  return (
    <article
      className={`fade-up group flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-900/10 ${
        isCancelled ? 'opacity-70' : ''
      }`}
      style={{ animationDelay: `${Math.min(index * 70, 500)}ms` }}
    >
      <Link
        href={`/dashboard/events/${event.id}`}
        className="relative block h-44 shrink-0 overflow-hidden bg-slate-100"
      >
        {event.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={event.image}
            alt={event.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-indigo-100 via-white to-cyan-100">
            <span
              className="text-5xl font-black tracking-[-0.05em] text-slate-300"
              style={display}
            >
              Event<span className="text-cyan-400">X</span>
            </span>
          </div>
        )}

        <span
          className={`absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold shadow-sm ring-1 ${status.pill}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
          {status.label}
        </span>

        <span className="absolute right-4 top-4 inline-flex items-center rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-slate-700 shadow-sm ring-1 ring-slate-500/20">
          {formatTime(event.startDate)}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
          {formatDate(event.startDate)}
        </p>

        <h3
          className="mt-2 line-clamp-2 text-lg leading-tight tracking-[-.02em] text-slate-900 transition duration-300 group-hover:text-indigo-700"
          style={display}
        >
          {event.title}
        </h3>

        {event.description && (
          <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">
            {event.description}
          </p>
        )}

        <div className="mt-4 space-y-2 text-sm text-slate-700">
          <div className="flex items-center gap-2">
            <span className="text-indigo-600">◈</span>
            <span className="truncate">
              {formatTime(event.startDate)} — {formatTime(event.endDate)}
            </span>
          </div>

          {event.location && (
            <div className="flex items-center gap-2">
              <span className="text-cyan-600">⌖</span>
              <span className="line-clamp-1">{event.location}</span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <span className="text-violet-600">◷</span>
            <span className="truncate">
              Reserved {formatDate(registration.registeredAt)}
            </span>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <ButtonLink
            href={`/dashboard/events/${event.id}`}
            variant="secondary"
          >
            View event
          </ButtonLink>

          {!isCancelled && (
            <ButtonLink
              href={`/dashboard/qr/${registration.id}`}
              variant="primary"
            >
              QR check-in
            </ButtonLink>
          )}

          {isAttended && (
            <ButtonLink
              href={`/dashboard/events/feedback/${registration.eventId}`}
              variant="success"
            >
              Feedback
            </ButtonLink>
          )}

          {isRegistered && (
            <button
              type="button"
              onClick={onCancel}
              disabled={cancelDisabled}
              className="group/btn inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:border-rose-300 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isCancelling ? (
                <>
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-rose-300 border-t-rose-600" />
                  Cancelling
                </>
              ) : (
                <>
                  Cancel
                  <span className="transition-transform duration-300 group-hover/btn:translate-x-1">
                    →
                  </span>
                </>
              )}
            </button>
          )}
        </div>

        {status.note && (
          <div
            className={`mt-4 rounded-xl border px-4 py-3 ${status.note.className}`}
          >
            <p
              className={`text-xs font-semibold uppercase tracking-[0.18em] ${status.note.titleClass}`}
            >
              {status.note.title}
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              {status.note.body}
            </p>
          </div>
        )}
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 Button link                                */
/* -------------------------------------------------------------------------- */

function ButtonLink({
  href,
  variant,
  children,
}: {
  href: string;
  variant: 'primary' | 'secondary' | 'success';
  children: ReactNode;
}) {
  const variants = {
    primary:
      'bg-indigo-600 text-white shadow-sm hover:bg-indigo-500',
    secondary:
      'border border-slate-300 bg-white text-slate-800 shadow-sm hover:border-slate-400 hover:bg-slate-50',
    success:
      'bg-emerald-600 text-white shadow-sm hover:bg-emerald-500',
  };

  return (
    <Link
      href={href}
      className={`group/btn inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition active:translate-y-px ${variants[variant]}`}
    >
      {children}
      <span className="transition-transform duration-300 group-hover/btn:translate-x-1">
        →
      </span>
    </Link>
  );
}