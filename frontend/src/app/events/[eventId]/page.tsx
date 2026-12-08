
'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';

import axios from 'axios';

import api from '@/lib/api';
import { getApiErrorMessage } from '@/lib/auth';
import { useAuth } from '@/providers/auth-provider';

import type { Event } from '@/types/event';
import type { Registration } from '@/types/registration';

/* -------------------------------------------------------------------------- */
/* TYPES                                                                      */
/* -------------------------------------------------------------------------- */

type EventWithDeadline = Event & {
  registrationDeadline?: string | null;
};

type RegistrationAction = 'register' | 'cancel';

type DateValue = string | Date;

type EventStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'ONGOING'
  | 'COMPLETED'
  | 'CANCELLED';

/* -------------------------------------------------------------------------- */
/* STYLES                                                                     */
/* -------------------------------------------------------------------------- */

const display = {
  fontFamily:
    'var(--font-geist-sans), Inter, ui-sans-serif, system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: '-0.03em',
};

const pageCss = `
  @keyframes fadeUp {
    from {
      opacity: 0;
      transform: translateY(12px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .fade-up {
    animation: fadeUp .5s cubic-bezier(.2,.7,.2,1) both;
  }

  .fade-up-1 {
    animation: fadeUp .5s cubic-bezier(.2,.7,.2,1) .08s both;
  }

  .fade-up-2 {
    animation: fadeUp .5s cubic-bezier(.2,.7,.2,1) .16s both;
  }

  .fade-up-3 {
    animation: fadeUp .5s cubic-bezier(.2,.7,.2,1) .24s both;
  }

  @media (prefers-reduced-motion: reduce) {
    .fade-up,
    .fade-up-1,
    .fade-up-2,
    .fade-up-3 {
      animation: none !important;
      transition: none !important;
    }
  }
`;

const panel =
  'rounded-3xl border border-slate-200 bg-white shadow-sm';

const dangerBtn =
  'w-full rounded-xl border border-rose-200 bg-rose-50 px-5 py-3 text-sm font-semibold text-rose-700 transition hover:border-rose-300 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50';

const statusStyles: Record<
  EventStatus,
  { label: string; classes: string }
> = {
  DRAFT: {
    label: 'Draft',
    classes: 'bg-violet-50 text-violet-700 ring-violet-600/20',
  },
  PUBLISHED: {
    label: 'Published',
    classes: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  },
  ONGOING: {
    label: 'Ongoing',
    classes: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  },
  COMPLETED: {
    label: 'Completed',
    classes: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  },
  CANCELLED: {
    label: 'Cancelled',
    classes: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  },
};

/* -------------------------------------------------------------------------- */
/* HELPERS                                                                    */
/* -------------------------------------------------------------------------- */

function parseDate(value: DateValue | null | undefined): Date | null {
  if (!value) return null;

  const date = value instanceof Date ? value : new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value: DateValue): string {
  const date = parseDate(value);

  if (!date) return 'Date unavailable';

  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

function formatShortDate(value: DateValue): string {
  const date = parseDate(value);

  if (!date) return 'TBA';

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

function formatTime(value: DateValue): string {
  const date = parseDate(value);

  if (!date) return 'TBA';

  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function formatDateTime(value: DateValue): string {
  const date = parseDate(value);

  if (!date) return 'Date unavailable';

  return `${formatDate(date)} at ${formatTime(date)}`;
}

function getEventStatusLabel(status: string): string {
  return (
    statusStyles[status as EventStatus]?.label ??
    status.replaceAll('_', ' ')
  );
}

function canRegister(targetEvent: EventWithDeadline): boolean {
  if (targetEvent.status !== 'PUBLISHED') {
    return false;
  }

  const startTime = parseDate(targetEvent.startDate)?.getTime();

  if (!startTime || startTime <= Date.now()) {
    return false;
  }

  if (targetEvent.registrationDeadline) {
    const deadline = parseDate(
      targetEvent.registrationDeadline,
    )?.getTime();

    if (!deadline || deadline <= Date.now()) {
      return false;
    }
  }

  return true;
}

function getRegistrationUnavailableMessage(
  targetEvent: EventWithDeadline,
): string {
  switch (targetEvent.status) {
    case 'DRAFT':
      return 'This event has not been published yet.';

    case 'CANCELLED':
      return 'This event has been cancelled.';

    case 'COMPLETED':
      return 'This event has already been completed.';

    case 'ONGOING':
      return 'Registration is closed because this event has already started.';

    case 'PUBLISHED':
      break;

    default:
      return 'Registration is currently unavailable.';
  }

  const startTime = parseDate(targetEvent.startDate)?.getTime();

  if (!startTime) {
    return 'The event start date is invalid.';
  }

  if (startTime <= Date.now()) {
    return 'Registration is closed because this event has already started.';
  }

  if (targetEvent.registrationDeadline) {
    const deadline = parseDate(
      targetEvent.registrationDeadline,
    )?.getTime();

    if (!deadline) {
      return 'The registration deadline is invalid.';
    }

    if (deadline <= Date.now()) {
      return 'The registration deadline has passed.';
    }
  }

  return 'Registration is currently unavailable for this event.';
}

/* -------------------------------------------------------------------------- */
/* MAIN PAGE                                                                  */
/* -------------------------------------------------------------------------- */

export default function EventDetailsPage() {
  const router = useRouter();

  const params = useParams<{ eventId: string }>();

  const rawEventId = params.eventId;

  const eventId =
    typeof rawEventId === 'string' &&
    /^\d+$/.test(rawEventId)
      ? Number(rawEventId)
      : NaN;

  const { user, loading: authLoading } = useAuth();

  const [event, setEvent] =
    useState<EventWithDeadline | null>(null);

  const [registration, setRegistration] =
    useState<Registration | null>(null);

  const [loading, setLoading] = useState(true);
  const [registrationLoading, setRegistrationLoading] =
    useState(true);

  const [actionLoading, setActionLoading] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [registrationError, setRegistrationError] = useState('');

  const [showCancelModal, setShowCancelModal] = useState(false);

  const [imageFailed, setImageFailed] = useState(false);
  const [organizationImageFailed, setOrganizationImageFailed] =
    useState(false);

  const [retryKey, setRetryKey] = useState(0);

  const actionLock = useRef(false);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  /* ---------------------------------------------------------------------- */
  /* AUTHENTICATION                                                          */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      router.replace('/login');
    }
  }, [authLoading, user, router]);

  /* ---------------------------------------------------------------------- */
  /* LOAD EVENT AND REGISTRATION                                             */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    if (authLoading || !user) return;

    const controller = new AbortController();
    const { signal } = controller;

    setLoading(true);
    setRegistrationLoading(true);

    setEvent(null);
    setRegistration(null);

    setError('');
    setRegistrationError('');
    setSuccess('');

    setImageFailed(false);
    setOrganizationImageFailed(false);

    if (!Number.isSafeInteger(eventId) || eventId <= 0) {
      setError('The requested event ID is invalid.');
      setLoading(false);
      setRegistrationLoading(false);

      return () => controller.abort();
    }

    async function loadEvent() {
      try {
        const response = await api.get<EventWithDeadline>(
          `/events/${eventId}`,
          { signal },
        );

        if (signal.aborted) return;

        const eventData = response.data;

        if (
          !eventData ||
          !Number.isSafeInteger(eventData.id) ||
          eventData.id !== eventId
        ) {
          throw new Error(
            'The server returned invalid event information.',
          );
        }

        setEvent(eventData);
      } catch (err) {
        if (signal.aborted || axios.isCancel(err)) return;

        console.error('Event loading error:', err);

        setEvent(null);

        setError(
          getApiErrorMessage(
            err,
            'Failed to load this event. Please try again.',
          ),
        );
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    }

    async function loadRegistration() {
      try {
        const response = await api.get<Registration[]>(
          '/registrations/my',
          { signal },
        );

        if (signal.aborted) return;

        if (!Array.isArray(response.data)) {
          throw new Error(
            'The server returned an invalid registration response.',
          );
        }

        const currentRegistration =
          response.data.find(
            (item) => Number(item.eventId) === eventId,
          ) ?? null;

        setRegistration(currentRegistration);
        setRegistrationError('');
      } catch (err) {
        if (signal.aborted || axios.isCancel(err)) return;

        console.error('Registration loading error:', err);

        setRegistration(null);

        setRegistrationError(
          getApiErrorMessage(
            err,
            'Unable to verify your registration status. Please try again.',
          ),
        );
      } finally {
        if (!signal.aborted) {
          setRegistrationLoading(false);
        }
      }
    }

    void loadEvent();
    void loadRegistration();

    return () => {
      controller.abort();
    };
  }, [eventId, user, authLoading, retryKey]);

  /* ---------------------------------------------------------------------- */
  /* CANCEL MODAL ACCESSIBILITY                                              */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    if (!showCancelModal) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = 'hidden';

    cancelButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !actionLock.current) {
        setShowCancelModal(false);
      }
    }

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [showCancelModal]);

  /* ---------------------------------------------------------------------- */
  /* REGISTRATION ACTION                                                     */
  /* ---------------------------------------------------------------------- */

  const handleRegister = useCallback(async () => {
    if (!event || actionLock.current) return;

    if (registrationLoading || registrationError) {
      setError(
        'Your registration status has not been verified yet. Please try again.',
      );
      return;
    }

    if (!canRegister(event)) {
      setError(getRegistrationUnavailableMessage(event));
      return;
    }

    if (
      registration?.status === 'REGISTERED' ||
      registration?.status === 'ATTENDED'
    ) {
      return;
    }

    try {
      actionLock.current = true;

      setActionLoading(true);
      setError('');
      setSuccess('');

      const response = await api.post<Registration>(
        `/registrations/events/${event.id}`,
      );

      if (!response.data) {
        throw new Error(
          'The server did not return your registration information.',
        );
      }

      setRegistration(response.data);
      setRegistrationError('');

      setSuccess(
        'Registration successful. Your event ticket is ready.',
      );
    } catch (err) {
      console.error('Event registration error:', err);

      setError(
        getApiErrorMessage(
          err,
          'Could not register for this event. Please try again.',
        ),
      );
    } finally {
      actionLock.current = false;
      setActionLoading(false);
    }
  }, [
    event,
    registration,
    registrationLoading,
    registrationError,
  ]);

  /* ---------------------------------------------------------------------- */
  /* CANCEL REGISTRATION                                                     */
  /* ---------------------------------------------------------------------- */

  const handleCancel = useCallback(async () => {
    if (!event || actionLock.current) return;

    if (registration?.status !== 'REGISTERED') return;

    try {
      actionLock.current = true;

      setActionLoading(true);
      setError('');
      setSuccess('');

      await api.delete(
        `/registrations/events/${event.id}`,
      );

      setRegistration((current) =>
        current
          ? { ...current, status: 'CANCELLED' }
          : current,
      );

      setShowCancelModal(false);

      setSuccess(
        'Your registration has been cancelled successfully.',
      );
    } catch (err) {
      console.error('Registration cancellation error:', err);

      setError(
        getApiErrorMessage(
          err,
          'Could not cancel your registration. Please try again.',
        ),
      );
    } finally {
      actionLock.current = false;
      setActionLoading(false);
    }
  }, [event, registration]);

  /* ---------------------------------------------------------------------- */
  /* DERIVED STATE                                                           */
  /* ---------------------------------------------------------------------- */

  const registered = registration?.status === 'REGISTERED';

  const attended = registration?.status === 'ATTENDED';

  const cancelled = registration?.status === 'CANCELLED';

  const registrationVerified =
    !registrationLoading && !registrationError;

  const registrationAvailable =
    !!event &&
    registrationVerified &&
    canRegister(event) &&
    !registered &&
    !attended;

  const eventStatusStyle = event
    ? statusStyles[event.status as EventStatus] ??
      statusStyles.PUBLISHED
    : statusStyles.PUBLISHED;

  /* ---------------------------------------------------------------------- */
  /* AUTHENTICATION AND LOADING                                              */
  /* ---------------------------------------------------------------------- */

  if (authLoading || !user) {
    return (
      <div className="eventx">
        <style>{pageCss}</style>

        <div className="flex min-h-[50vh] flex-col items-center justify-center">
          <div className="relative h-12 w-12">
            <span className="absolute inset-0 rounded-full border-2 border-slate-200" />
            <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-indigo-600 border-r-cyan-400" />
            <span className="absolute inset-4 rounded-full bg-indigo-600" />
          </div>

          <p className="mt-5 text-sm font-medium text-slate-600">
            {authLoading
              ? 'Checking your account...'
              : 'Redirecting to login...'}
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="eventx">
        <style>{pageCss}</style>

        <div
          className="fade-up flex flex-col items-center justify-center py-32"
          role="status"
          aria-live="polite"
        >
          <div className="relative h-12 w-12">
            <span className="absolute inset-0 rounded-full border-2 border-slate-200" />
            <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-indigo-600 border-r-cyan-400" />
            <span className="absolute inset-4 rounded-full bg-indigo-600" />
          </div>

          <p className="mt-5 text-sm font-medium text-slate-600">
            Loading event...
          </p>
        </div>
      </div>
    );
  }

  /* ---------------------------------------------------------------------- */
  /* EVENT UNAVAILABLE                                                       */
  /* ---------------------------------------------------------------------- */

  if (!event) {
    return (
      <div className="eventx">
        <style>{pageCss}</style>

        <div className="fade-up mx-auto max-w-md py-24">
          <div className="rounded-3xl border border-rose-200 bg-rose-50 p-8 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-rose-100 text-xl font-bold text-rose-600">
              !
            </div>

            <h1
              className="mt-5 text-xl tracking-[-.02em] text-slate-900"
              style={display}
            >
              We couldn&apos;t find this event
            </h1>

            <p className="mt-3 text-sm leading-6 text-slate-600">
              {error ||
                'The event may have been removed or is no longer available.'}
            </p>

            <div className="mt-7 flex flex-wrap justify-center gap-3">
              {Number.isSafeInteger(eventId) &&
                eventId > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setRetryKey((current) => current + 1)
                    }
                    className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500"
                  >
                    Try again
                  </button>
                )}

              <Link
                href="/dashboard/events"
                className="btn btn-primary group"
              >
                Back to events
                <span aria-hidden> →</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ---------------------------------------------------------------------- */
  /* MAIN PAGE                                                               */
  /* ---------------------------------------------------------------------- */

  return (
    <div className="eventx">
      <style>{pageCss}</style>

      {/* BREADCRUMB */}

      <nav
        aria-label="Breadcrumb"
        className="fade-up flex flex-wrap items-center gap-2 text-sm text-slate-600"
      >
        <Link
          href="/dashboard/events"
          className="font-medium transition hover:text-indigo-600"
        >
          Events
        </Link>

        <span className="text-slate-400">/</span>

        <span className="max-w-[240px] truncate font-medium text-slate-900">
          {event.title}
        </span>
      </nav>

      {/* HERO */}

      <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="fade-up lg:col-span-7">
          <div className={`${panel} overflow-hidden`}>
            <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
              {event.image && !imageFailed ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={event.image}
                    alt={`${event.title} event cover`}
                    loading="eager"
                    decoding="async"
                    onError={() => setImageFailed(true)}
                    className="h-full w-full object-cover"
                  />
                </>
              ) : (
                <div className="flex h-full items-center justify-center bg-gradient-to-br from-indigo-100 via-white to-cyan-100">
                  <span
                    className="text-7xl font-black tracking-[-0.05em] text-slate-300 sm:text-8xl"
                    style={display}
                  >
                    Event<span className="text-cyan-400">X</span>
                  </span>
                </div>
              )}

              <span
                className={`absolute left-5 top-5 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-sm ring-1 backdrop-blur ${eventStatusStyle.classes}`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {getEventStatusLabel(event.status)}
              </span>

              {registered || attended || cancelled ? (
                <span
                  className={`absolute bottom-5 left-5 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-sm ring-1 ${
                    attended
                      ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                      : registered
                        ? 'bg-indigo-50 text-indigo-700 ring-indigo-600/20'
                        : 'bg-white text-slate-700 ring-slate-300'
                  }`}
                >
                  {attended
                    ? 'Attendance confirmed'
                    : registered
                      ? 'You are registered'
                      : 'Registration cancelled'}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        {/* EVENT INFORMATION */}

        <div className="fade-up-1 lg:col-span-5">
          <div className="flex h-full flex-col">
            <p className="text-sm font-medium text-indigo-600">
              Event #{String(event.id).padStart(3, '0')}
            </p>

            <h1
              className="mt-3 text-3xl leading-[1.08] tracking-[-0.04em] text-slate-900 sm:text-4xl xl:text-5xl"
              style={display}
            >
              {event.title}
            </h1>

            {event.organization && (
              <div className="mt-6 flex items-center gap-3">
                {event.organization.logo &&
                !organizationImageFailed ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={event.organization.logo}
                    alt={`${event.organization.name} logo`}
                    loading="lazy"
                    decoding="async"
                    onError={() =>
                      setOrganizationImageFailed(true)
                    }
                    className="h-10 w-10 rounded-xl border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-50 font-black text-indigo-700">
                    {event.organization.name
                      .charAt(0)
                      .toUpperCase()}
                  </div>
                )}

                <div className="min-w-0">
                  <p className="text-xs text-slate-600">
                    Organized by
                  </p>

                  <p className="break-words text-sm font-semibold text-slate-900">
                    {event.organization.name}
                  </p>
                </div>
              </div>
            )}

            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              <InfoCard
                label="Date"
                value={formatShortDate(event.startDate)}
              />

              <InfoCard
                label="Time"
                value={`${formatTime(event.startDate)} – ${formatTime(event.endDate)}`}
              />

              <InfoCard
                label="Location"
                value={event.location || 'Location TBA'}
              />

              <InfoCard
                label="Event status"
                value={getEventStatusLabel(event.status)}
              />
            </div>

            {/* REGISTRATION ACTIONS */}

            <div className="mt-auto pt-8">
              {error && (
                <Alert
                  type="error"
                  message={error}
                  onDismiss={() => setError('')}
                />
              )}

              {success && (
                <Alert
                  type="success"
                  message={success}
                  onDismiss={() => setSuccess('')}
                />
              )}

              {registrationError && (
                <Alert
                  type="warning"
                  message={registrationError}
                  onDismiss={() => setRegistrationError('')}
                />
              )}

              {attended ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                  <p className="text-sm font-semibold text-emerald-800">
                    Attendance confirmed
                  </p>

                  <p className="mt-2 text-sm leading-6 text-slate-700">
                    You attended this event. You can now submit
                    feedback and access your ticket.
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link
                      href={`/dashboard/events/feedback/${event.id}`}
                      className="btn btn-primary btn-sm"
                    >
                      Give feedback
                    </Link>

                    {registration && (
                      <Link
                        href={`/dashboard/qr/${registration.id}`}
                        className="btn btn-secondary btn-sm"
                      >
                        View ticket
                      </Link>
                    )}
                  </div>
                </div>
              ) : registered && registration ? (
                <div className="space-y-3">
                  <Link
                    href={`/dashboard/qr/${registration.id}`}
                    className="btn btn-primary group w-full justify-between"
                  >
                    <span>Open your QR ticket</span>

                    <span
                      aria-hidden
                      className="transition-transform group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => setShowCancelModal(true)}
                    disabled={actionLoading}
                    className={dangerBtn}
                  >
                    Cancel registration
                  </button>
                </div>
              ) : (
                <div>
                  <button
                    type="button"
                    onClick={() => void handleRegister()}
                    disabled={
                      actionLoading ||
                      registrationLoading ||
                      !!registrationError ||
                      !registrationAvailable
                    }
                    className="group flex w-full items-center justify-between rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
                  >
                    <span>
                      {actionLoading
                        ? 'Registering...'
                        : registrationLoading
                          ? 'Checking registration...'
                          : registrationError
                            ? 'Registration status unavailable'
                            : cancelled
                              ? 'Register again'
                              : registrationAvailable
                                ? 'Register for event'
                                : event.status === 'COMPLETED'
                                  ? 'Event completed'
                                  : event.status === 'CANCELLED'
                                    ? 'Event cancelled'
                                    : event.status === 'ONGOING'
                                      ? 'Event already started'
                                      : 'Registration unavailable'}
                    </span>

                    <span
                      aria-hidden
                      className="transition-transform group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </button>

                  {!registrationLoading &&
                    !registrationError &&
                    !registrationAvailable && (
                      <p className="mt-3 text-center text-xs leading-5 text-slate-600">
                        {getRegistrationUnavailableMessage(event)}
                      </p>
                    )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* DESCRIPTION AND TIMELINE */}

      <div className="mt-12 grid gap-8 lg:grid-cols-12">
        <div className="fade-up-2 lg:col-span-8">
          <div className={`${panel} p-7 sm:p-9`}>
            <p className="text-sm font-medium text-indigo-600">
              About this event
            </p>

            <h2
              className="mt-2 text-2xl tracking-[-0.03em] text-slate-900 sm:text-3xl"
              style={display}
            >
              What&apos;s happening
            </h2>

            <div className="mt-5 whitespace-pre-line break-words text-base leading-8 text-slate-700">
              {event.description ||
                'No additional event description has been provided.'}
            </div>
          </div>
        </div>

        <div className="fade-up-3 lg:col-span-4">
          <div className={`${panel} p-7 sm:p-8`}>
            <p className="text-sm font-medium text-indigo-600">
              Timeline
            </p>

            <div className="relative mt-6 space-y-8">
              <TimelineItem
                label="Starts"
                value={formatDate(event.startDate)}
                time={formatTime(event.startDate)}
                active
              />

              <TimelineItem
                label="Ends"
                value={formatDate(event.endDate)}
                time={formatTime(event.endDate)}
              />

              {event.registrationDeadline && (
                <TimelineItem
                  label="Registration deadline"
                  value={formatDate(event.registrationDeadline)}
                  time={formatTime(event.registrationDeadline)}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM NAVIGATION */}

      <div className="mt-10 flex flex-wrap justify-between gap-4 border-t border-slate-200 pt-6">
        <Link
          href="/dashboard/events"
          className="group inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-indigo-600"
        >
          <span
            aria-hidden
            className="transition-transform group-hover:-translate-x-1"
          >
            ←
          </span>

          Back to events
        </Link>

        <Link
          href="/dashboard/my-events"
          className="group inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-indigo-600"
        >
          My tickets

          <span
            aria-hidden
            className="transition-transform group-hover:translate-x-1"
          >
            →
          </span>
        </Link>
      </div>

      {/* CANCEL REGISTRATION MODAL */}

      {showCancelModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 px-4 py-6 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !actionLoading
            ) {
              setShowCancelModal(false);
            }
          }}
        >
          <div
            className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="cancel-registration-title"
            aria-describedby="cancel-registration-description"
          >
            <div className="h-1.5 bg-gradient-to-r from-rose-600 to-rose-300" />

            <div className="p-7 sm:p-8">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-rose-50 text-xl font-black text-rose-600">
                !
              </div>

              <h2
                id="cancel-registration-title"
                className="mt-5 text-2xl tracking-[-0.03em] text-slate-900"
                style={display}
              >
                Cancel this ticket?
              </h2>

              <p
                id="cancel-registration-description"
                className="mt-3 text-sm leading-7 text-slate-600"
              >
                You are about to cancel your registration for{' '}
                <span className="font-semibold text-slate-900">
                  {event.title}
                </span>
                . You may lose your reserved place.
              </p>

              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                <button
                  ref={cancelButtonRef}
                  type="button"
                  onClick={() => setShowCancelModal(false)}
                  disabled={actionLoading}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Keep ticket
                </button>

                <button
                  type="button"
                  onClick={() => void handleCancel()}
                  disabled={actionLoading}
                  className="rounded-xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-600/20 transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {actionLoading ? (
                    <span className="inline-flex items-center justify-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      Cancelling...
                    </span>
                  ) : (
                    'Cancel registration'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* ALERT                                                                      */
/* -------------------------------------------------------------------------- */

function Alert({
  type,
  message,
  onDismiss,
}: {
  type: 'error' | 'success' | 'warning';
  message: string;
  onDismiss?: () => void;
}) {
  const styles = {
    error: {
      container: 'border-rose-200 bg-rose-50 text-rose-700',
      icon: 'bg-rose-600',
      symbol: '!',
    },
    success: {
      container: 'border-emerald-200 bg-emerald-50 text-emerald-800',
      icon: 'bg-emerald-600',
      symbol: '✓',
    },
    warning: {
      container: 'border-amber-200 bg-amber-50 text-amber-800',
      icon: 'bg-amber-600',
      symbol: '!',
    },
  };

  const style = styles[type];

  return (
    <div
      role={type === 'success' ? 'status' : 'alert'}
      className={`mb-4 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-6 ${style.container}`}
    >
      <span
        aria-hidden="true"
        className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold text-white ${style.icon}`}
      >
        {style.symbol}
      </span>

      <span className="min-w-0 flex-1 break-words">
        {message}
      </span>

      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="grid h-6 w-6 shrink-0 place-items-center rounded-md opacity-70 transition hover:bg-black/5 hover:opacity-100"
        >
          ×
        </button>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* INFO CARD                                                                  */
/* -------------------------------------------------------------------------- */

function InfoCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium text-slate-600">
        {label}
      </p>

      <p className="mt-1.5 line-clamp-2 break-words text-sm font-semibold leading-6 text-slate-900">
        {value}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* TIMELINE ITEM                                                              */
/* -------------------------------------------------------------------------- */

function TimelineItem({
  label,
  value,
  time,
  active = false,
}: {
  label: string;
  value: string;
  time: string;
  active?: boolean;
}) {
  return (
    <div className="relative flex gap-4">
      <div className="relative flex w-5 shrink-0 justify-center">
        <span
          className={`mt-1.5 h-3 w-3 rounded-full ${
            active
              ? 'bg-indigo-600 ring-4 ring-indigo-100'
              : 'bg-slate-300 ring-4 ring-slate-100'
          }`}
        />

        <span className="absolute left-1/2 top-6 h-full w-px -translate-x-1/2 bg-slate-200" />
      </div>

      <div className="min-w-0 pb-2">
        <p className="text-xs font-medium text-slate-600">
          {label}
        </p>

        <p className="mt-1 break-words text-sm font-semibold leading-6 text-slate-900">
          {value}
        </p>

        <p className="mt-0.5 text-sm font-medium text-indigo-600">
          {time}
        </p>
      </div>
    </div>
  );
}
