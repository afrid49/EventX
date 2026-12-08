
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import axios from 'axios';

import api from '@/lib/api';
import { useAuth } from '@/providers/auth-provider';
import { getApiErrorMessage } from '@/lib/auth';

import StatCard from '@/components/ui/StatCard';

interface FeedbackStats {
  eventId: number;
  eventTitle: string;
  totalResponses: number;
  averageRating: number;
  ratingDistribution: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
}

interface Feedback {
  id: number;
  rating: number;
  comment: string | null;
  createdAt: string;
  user: {
    id: number;
    name: string;
    email: string;
    avatar: string | null;
  };
}

type Rating = 1 | 2 | 3 | 4 | 5;

const RATING_VALUES: Rating[] = [5, 4, 3, 2, 1];

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: '-0.035em',
};

const EMPTY_DISTRIBUTION: FeedbackStats['ratingDistribution'] = {
  1: 0,
  2: 0,
  3: 0,
  4: 0,
  5: 0,
};

function formatDate(value?: string | null): string {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

function formatTime(value?: string | null): string {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function getInitials(name?: string | null, email?: string | null) {
  if (name?.trim()) {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join('')
      .toUpperCase();
  }

  return email?.slice(0, 2).toUpperCase() || 'U';
}

function getPercentage(count: number, total: number): number {
  if (total <= 0 || count <= 0) return 0;

  return Math.min(100, Math.round((count / total) * 100));
}

function normalizeStats(data: FeedbackStats): FeedbackStats {
  const distribution = data.ratingDistribution ?? EMPTY_DISTRIBUTION;

  const safeDistribution = {
    1: Math.max(0, Number(distribution[1]) || 0),
    2: Math.max(0, Number(distribution[2]) || 0),
    3: Math.max(0, Number(distribution[3]) || 0),
    4: Math.max(0, Number(distribution[4]) || 0),
    5: Math.max(0, Number(distribution[5]) || 0),
  };

  return {
    ...data,
    totalResponses: Math.max(0, Number(data.totalResponses) || 0),
    averageRating: Math.min(
      5,
      Math.max(0, Number(data.averageRating) || 0),
    ),
    ratingDistribution: safeDistribution,
  };
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isCancel(error)) return fallback;

  return getApiErrorMessage(error, fallback);
}

export default function OrganizerFeedbackPage() {
  const params = useParams<{ eventId: string }>();
  const { user, activeOrganization } = useAuth();

  const eventId = Number(params.eventId);
  const validEventId = Number.isSafeInteger(eventId) && eventId > 0;

  const orgId = activeOrganization?.id ?? null;

  const [stats, setStats] = useState<FeedbackStats | null>(null);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);

  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingFeedback, setLoadingFeedback] = useState(true);

  const [statsError, setStatsError] = useState('');
  const [feedbackError, setFeedbackError] = useState('');

  const [retryKey, setRetryKey] = useState(0);

  const loadFeedback = useCallback(
    async (signal: AbortSignal) => {
      if (!validEventId || !orgId) {
        setStats(null);
        setFeedbacks([]);
        setLoadingStats(false);
        setLoadingFeedback(false);
        return;
      }

      setStats(null);
      setFeedbacks([]);
      setStatsError('');
      setFeedbackError('');
      setLoadingStats(true);
      setLoadingFeedback(true);

      const statsRequest = api.get<FeedbackStats>(
        `/feedback/events/${eventId}/stats`,
        { signal },
      );

      const feedbackRequest = api.get<Feedback[]>(
        `/feedback/events/${eventId}`,
        { signal },
      );

      const [statsResult, feedbackResult] = await Promise.allSettled([
        statsRequest,
        feedbackRequest,
      ]);

      if (signal.aborted) return;

      if (statsResult.status === 'fulfilled') {
        setStats(normalizeStats(statsResult.value.data));
      } else {
        setStats(null);
        setStatsError(
          getErrorMessage(
            statsResult.reason,
            'Unable to load feedback statistics.',
          ),
        );
      }

      if (feedbackResult.status === 'fulfilled') {
        setFeedbacks(feedbackResult.value.data ?? []);
      } else {
        setFeedbacks([]);
        setFeedbackError(
          getErrorMessage(
            feedbackResult.reason,
            'Unable to load attendee feedback.',
          ),
        );
      }

      setLoadingStats(false);
      setLoadingFeedback(false);
    },
    [eventId, validEventId, orgId],
  );

  useEffect(() => {
    if (!user || !orgId || !validEventId) {
      setLoadingStats(false);
      setLoadingFeedback(false);
      return;
    }

    const controller = new AbortController();

    void loadFeedback(controller.signal);

    return () => controller.abort();
  }, [user, orgId, validEventId, loadFeedback, retryKey]);

  const comments = useMemo(
    () =>
      feedbacks.filter(
        (feedback) => Boolean(feedback.comment?.trim()),
      ),
    [feedbacks],
  );

  const averageRating = stats?.averageRating ?? 0;
  const totalResponses = stats?.totalResponses ?? 0;
  const distribution = stats?.ratingDistribution ?? EMPTY_DISTRIBUTION;

  const positivePercentage = getPercentage(
    distribution[4] + distribution[5],
    totalResponses,
  );

  const criticalPercentage = getPercentage(
    distribution[1] + distribution[2],
    totalResponses,
  );

  const retry = () => {
    setRetryKey((current) => current + 1);
  };

  if (!user) return null;

  if (!validEventId) {
    return (
      <PageMessage
        title="Invalid event"
        description="The event address is invalid. Return to your events and select a valid event."
        actionHref="/organizer/events"
        actionLabel="View events"
      />
    );
  }

  if (!activeOrganization) {
    return (
      <PageMessage
        title="No organization selected"
        description="Select an organization from the switcher in the topbar to view its event feedback."
        actionHref="/organizer"
        actionLabel="Organizer dashboard"
      />
    );
  }

  const initialLoading = loadingStats && loadingFeedback;

  if (initialLoading) {
    return <LoadingScreen />;
  }

  return (
    <div className="eventx relative min-h-full">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-120 bg-[radial-gradient(ellipse_at_15%_0%,rgba(99,102,241,.08),transparent_55%),radial-gradient(ellipse_at_90%_5%,rgba(6,182,212,.07),transparent_50%)]"
      />

      <div className="relative z-10">
        <header className="mb-8">
          <div className="mb-5 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <Link
              href="/organizer"
              className="transition hover:text-indigo-600"
            >
              Organizer
            </Link>

            <span aria-hidden>/</span>

            <Link
              href="/organizer/events"
              className="transition hover:text-indigo-600"
            >
              Events
            </Link>

            <span aria-hidden>/</span>

            <span className="font-medium text-slate-700">
              Feedback
            </span>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600">
                Event insights
              </p>

              <h1
                className="mt-2 text-3xl leading-tight tracking-[-.04em] text-slate-900 sm:text-4xl"
                style={display}
              >
                Attendee feedback
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
                Understand attendee satisfaction, review ratings, and
                read the feedback submitted after your event.
              </p>

              {stats?.eventTitle && (
                <p className="mt-3 text-sm font-semibold text-indigo-700">
                  {stats.eventTitle}
                </p>
              )}
            </div>

            <Link
              href={`/organizer/events/${eventId}/registrations`}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
            >
              View registrations
            </Link>
          </div>
        </header>

        {(statsError || feedbackError) && (
          <div className="mb-6 space-y-3">
            {statsError && (
              <ErrorMessage
                message={statsError}
                onRetry={retry}
              />
            )}

            {feedbackError && (
              <ErrorMessage
                message={feedbackError}
                onRetry={retry}
              />
            )}
          </div>
        )}

        <section
          aria-label="Feedback overview"
          className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <StatCard
            label="Average rating"
            value={
              loadingStats
                ? '—'
                : stats
                  ? `${averageRating.toFixed(1)} / 5`
                  : '—'
            }
            description="Overall attendee satisfaction"
            accent="violet"
          />

          <StatCard
            label="Total responses"
            value={loadingStats ? '—' : totalResponses}
            description="Submitted ratings"
            accent="cyan"
          />

          <StatCard
            label="Written comments"
            value={loadingFeedback ? '—' : comments.length}
            description="Responses with comments"
            accent="pink"
          />

          <StatCard
            label="Positive ratings"
            value={loadingStats ? '—' : `${positivePercentage}%`}
            description="Ratings of 4 or 5 stars"
            accent="emerald"
          />
        </section>

        {stats && !statsError && (
          <section className="mb-10 grid gap-6 xl:grid-cols-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-3 sm:p-8">
              <div className="mb-7">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600">
                  Rating distribution
                </p>

                <h2
                  className="mt-2 text-xl text-slate-900 sm:text-2xl"
                  style={display}
                >
                  How attendees rated your event
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  Distribution of all submitted ratings.
                </p>
              </div>

              <div className="space-y-6">
                {RATING_VALUES.map((rating) => {
                  const count = distribution[rating];
                  const percentage = getPercentage(
                    count,
                    totalResponses,
                  );

                  return (
                    <div key={rating}>
                      <div className="mb-2 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold tabular-nums text-slate-800">
                            {rating}
                          </span>

                          <span
                            aria-label={`${rating} star${rating === 1 ? '' : 's'}`}
                            className="text-sm text-amber-500"
                          >
                            ★
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-xs text-slate-500">
                          <span>
                            {count} {count === 1 ? 'response' : 'responses'}
                          </span>

                          <span className="w-10 text-right font-semibold tabular-nums text-slate-700">
                            {percentage}%
                          </span>
                        </div>
                      </div>

                      <div
                        role="progressbar"
                        aria-label={`${rating} star ratings`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={percentage}
                        className="h-2.5 overflow-hidden rounded-full bg-slate-100"
                      >
                        <div
                          className="h-full rounded-full bg-linear-to-r from-indigo-500 to-cyan-400 transition-[width] duration-700"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {totalResponses === 0 && (
                <p className="mt-6 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">
                  No ratings have been submitted yet.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600">
                Satisfaction summary
              </p>

              <h2
                className="mt-2 text-xl text-slate-900 sm:text-2xl"
                style={display}
              >
                At a glance
              </h2>

              <div className="mt-8">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-600">
                      Positive ratings
                    </p>

                    <p
                      className="mt-2 text-4xl text-emerald-600"
                      style={display}
                    >
                      {positivePercentage}%
                    </p>
                  </div>

                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    4–5 stars
                  </span>
                </div>

                <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-[width] duration-700"
                    style={{ width: `${positivePercentage}%` }}
                  />
                </div>
              </div>

              <div className="my-7 border-t border-slate-100" />

              <div>
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-600">
                      Critical ratings
                    </p>

                    <p
                      className="mt-2 text-3xl text-rose-600"
                      style={display}
                    >
                      {criticalPercentage}%
                    </p>
                  </div>

                  <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
                    1–2 stars
                  </span>
                </div>

                <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-rose-500 transition-[width] duration-700"
                    style={{ width: `${criticalPercentage}%` }}
                  />
                </div>
              </div>

              <div className="mt-7 rounded-xl bg-indigo-50 p-4">
                <p className="text-sm leading-6 text-indigo-900">
                  {totalResponses > 0
                    ? `Your event received ${totalResponses} ${
                        totalResponses === 1 ? 'response' : 'responses'
                      }. Use the comments below to understand what attendees appreciated and what could improve.`
                    : 'Once attendees submit feedback, your satisfaction summary will appear here.'}
                </p>
              </div>
            </div>
          </section>
        )}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-100 p-5 sm:p-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600">
                Attendee responses
              </p>

              <h2
                className="mt-2 text-xl text-slate-900 sm:text-2xl"
                style={display}
              >
                Written feedback
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Comments and ratings submitted by attendees.
              </p>
            </div>

            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
              {feedbacks.length}{' '}
              {feedbacks.length === 1 ? 'response' : 'responses'}
            </span>
          </div>

          {loadingFeedback ? (
            <LoadingInline />
          ) : feedbackError ? (
            <EmptyState
              title="Feedback unavailable"
              description="The attendee responses could not be loaded. Try again."
              actionLabel="Retry"
              onAction={retry}
            />
          ) : feedbacks.length === 0 ? (
            <EmptyState
              title="No feedback yet"
              description="Attendee feedback will appear here when participants submit their ratings and comments."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {feedbacks.map((feedback) => (
                <FeedbackCard
                  key={feedback.id}
                  feedback={feedback}
                />
              ))}
            </div>
          )}
        </section>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-400">
            Feedback is displayed as submitted by attendees.
          </p>

          <button
            type="button"
            onClick={retry}
            disabled={loadingStats || loadingFeedback}
            className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Refresh feedback
          </button>
        </div>
      </div>
    </div>
  );
}

function FeedbackCard({ feedback }: { feedback: Feedback }) {
  const name = feedback.user?.name || 'Participant';
  const email = feedback.user?.email || '';
  const initials = getInitials(name, email);
  const hasComment = Boolean(feedback.comment?.trim());

  const validRating =
    Number.isInteger(feedback.rating) &&
    feedback.rating >= 1 &&
    feedback.rating <= 5;

  return (
    <article className="p-5 transition-colors hover:bg-slate-50/70 sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-indigo-100 bg-indigo-50 text-sm font-bold text-indigo-700">
            {initials}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900">
              {name}
            </p>

            <p className="mt-0.5 truncate text-xs text-slate-500">
              {email}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <div
                className="flex items-center gap-0.5"
                aria-label={
                  validRating
                    ? `Rated ${feedback.rating} out of 5`
                    : 'Rating unavailable'
                }
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <span
                    key={star}
                    aria-hidden
                    className={
                      validRating && star <= feedback.rating
                        ? 'text-amber-500'
                        : 'text-slate-200'
                    }
                  >
                    ★
                  </span>
                ))}
              </div>

              <span className="text-xs font-semibold text-slate-600">
                {validRating ? `${feedback.rating}/5` : 'No rating'}
              </span>
            </div>
          </div>
        </div>

        <div className="shrink-0 text-left sm:text-right">
          <p className="text-xs font-medium text-slate-600">
            {formatDate(feedback.createdAt)}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {formatTime(feedback.createdAt)}
          </p>
        </div>
      </div>

      {hasComment ? (
        <blockquote className="mt-5 rounded-xl border border-slate-100 bg-slate-50 px-4 py-4 text-sm leading-7 text-slate-700">
          {feedback.comment}
        </blockquote>
      ) : (
        <p className="mt-5 text-sm italic text-slate-400">
          No written comment was provided.
        </p>
      )}
    </article>
  );
}

function LoadingScreen() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="eventx flex min-h-[50vh] items-center justify-center"
    >
      <div className="flex flex-col items-center gap-4">
        <div className="relative h-11 w-11">
          <span className="absolute inset-0 rounded-full border-2 border-slate-200" />
          <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-indigo-600 border-r-cyan-400" />
        </div>

        <p className="text-sm font-medium text-slate-500">
          Loading event feedback...
        </p>
      </div>
    </div>
  );
}

function LoadingInline() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center py-16"
    >
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />

      <p className="mt-3 text-sm text-slate-500">
        Loading attendee responses...
      </p>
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
      className="flex flex-wrap items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3"
    >
      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-rose-600 text-xs font-bold text-white">
        !
      </span>

      <p className="min-w-0 flex-1 text-sm text-rose-700">
        {message}
      </p>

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

function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="px-6 py-16 text-center">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 text-xl text-indigo-600">
        ◌
      </div>

      <h3
        className="mt-4 text-lg text-slate-900"
        style={display}
      >
        {title}
      </h3>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
        {description}
      </p>

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex h-10 items-center rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-500"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

function PageMessage({
  title,
  description,
  actionHref,
  actionLabel,
}: {
  title: string;
  description: string;
  actionHref: string;
  actionLabel: string;
}) {
  return (
    <div className="eventx flex min-h-[50vh] items-center justify-center px-5">
      <div className="max-w-md text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-xl font-bold text-indigo-600">
          ◈
        </div>

        <h1
          className="mt-5 text-2xl text-slate-900"
          style={display}
        >
          {title}
        </h1>

        <p className="mt-3 text-sm leading-6 text-slate-500">
          {description}
        </p>

        <Link
          href={actionHref}
          className="mt-6 inline-flex h-10 items-center rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-500"
        >
          {actionLabel}
        </Link>
      </div>
    </div>
  );
}
