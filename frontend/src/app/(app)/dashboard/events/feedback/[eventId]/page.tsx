'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';

import api from '@/lib/api';

import type {
  CreateFeedbackPayload,
  MyFeedbackResponse,
} from '@/types/feedback';

/* -------------------------------------------------------------------------- */
/*                              Constants & helpers                           */
/* -------------------------------------------------------------------------- */

type Rating = 1 | 2 | 3 | 4 | 5;

const RATINGS: { value: Rating; label: string }[] = [
  { value: 1, label: 'We can do better' },
  { value: 2, label: 'It could be better' },
  { value: 3, label: 'It was good' },
  { value: 4, label: 'Great experience' },
  { value: 5, label: 'Absolutely loved it' },
];

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: '-0.03em',
} as const;

const ratingLabel = (rating: number) => RATINGS[rating - 1]?.label ?? '';

const extractApiError = (err: unknown): { status?: number; message?: string } => {
  if (axios.isAxiosError(err)) {
    return {
      status: err.response?.status,
      message: (err.response?.data as { message?: string } | undefined)
        ?.message,
    };
  }
  return {};
};

/* -------------------------------------------------------------------------- */
/*                                   Page                                     */
/* -------------------------------------------------------------------------- */

export default function FeedbackPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = Number(params.eventId);

  const [eventTitle, setEventTitle] = useState('');
  const [rating, setRating] = useState<Rating | 0>(0);
  const [comment, setComment] = useState('');

  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!eventId || Number.isNaN(eventId)) {
      setError('Invalid event.');
      setLoading(false);
      return;
    }

    const loadFeedback = async () => {
      try {
        setLoading(true);
        setError('');

        const { data } = await api.get<MyFeedbackResponse>(
          `/feedback/events/${eventId}/my`,
        );

        setSubmitted(data.submitted);

        if (data.feedback) {
          setEventTitle(data.feedback.event?.title ?? '');
          setRating(data.feedback.rating);
          setComment(data.feedback.comment ?? '');
        } else {
          const { data: event } = await api.get<{ title: string }>(
            `/events/${eventId}`,
          );
          setEventTitle(event.title);
        }
      } catch (err) {
        console.error(err);
        setError('Unable to load feedback information.');
      } finally {
        setLoading(false);
      }
    };

    void loadFeedback();
  }, [eventId]);

  const handleSubmit = async () => {
    if (submitting || submitted) return;

    if (rating === 0) {
      setError('Please select a rating from 1 to 5.');
      return;
    }

    const payload: CreateFeedbackPayload = {
      rating,
      comment: comment.trim() || undefined,
    };

    try {
      setSubmitting(true);
      setError('');
      setSuccess('');

      await api.post(`/feedback/events/${eventId}`, payload);

      setSubmitted(true);
      setSuccess('Feedback submitted successfully.');
    } catch (err) {
      console.error(err);
      const { status, message } = extractApiError(err);

      if (status === 409) {
        setSubmitted(true);
        setError('You have already submitted feedback for this event.');
      } else {
        setError(message || 'Failed to submit feedback.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  /* Loading ---------------------------------------------------------------- */

  if (loading) {
    return (
      <div className="eventx">
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="h-10 w-64 animate-pulse rounded-xl bg-slate-200/60" />
          <div className="h-6 w-40 animate-pulse rounded bg-slate-200/60" />
          <div className="h-72 animate-pulse rounded-3xl border border-slate-200 bg-slate-200/60" />
          <div className="h-72 animate-pulse rounded-3xl border border-slate-200 bg-slate-200/60" />
        </div>
      </div>
    );
  }

  /* Ready ------------------------------------------------------------------ */

  const canSubmit = !submitting && !submitted && rating > 0;

  const submitLabel = submitting
    ? 'Submitting…'
    : rating === 0
      ? 'Select a rating first'
      : 'Submit feedback';

  return (
    <div className="eventx">
      <header className="fade-up mb-8">
        <h1
          className="text-3xl leading-tight tracking-[-.04em] text-slate-900 sm:text-4xl"
          style={display}
        >
          Post-event{' '}
          <span className="bg-gradient-to-r from-indigo-600 to-cyan-500 bg-clip-text text-transparent">
            feedback
          </span>
        </h1>

        <p className="mt-2 text-base leading-7 text-slate-600">
          Your experience helps organizers understand what worked, what
          mattered, and what could make the next event even better.
        </p>

        {eventTitle && (
          <p className="mt-3 text-sm font-semibold text-slate-700">
            {eventTitle}
          </p>
        )}
      </header>

      <div className="mx-auto max-w-3xl">
        {submitted ? (
          <SubmittedState
            rating={rating}
            success={success}
            onBack={() => router.push('/dashboard/my-events')}
          />
        ) : (
          <>
            {/* Rating */}
            <section className="fade-up-1 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <h2
                  className="text-xl tracking-[-.02em] text-slate-900"
                  style={display}
                >
                  Your rating
                </h2>

                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Required
                </span>
              </div>

              <p className="mt-2 text-sm leading-6 text-slate-600">
                Give us a quick signal about the event. It only takes a second.
              </p>

              <div
                className="mt-6 flex flex-wrap gap-2 sm:gap-3"
                role="radiogroup"
                aria-label="Rating"
              >
                {RATINGS.map(({ value }) => {
                  const active = value <= rating;

                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={value === rating}
                      aria-label={`Rate ${value} out of 5`}
                      onClick={() => {
                        setRating(value);
                        setError('');
                      }}
                      className={
                        'flex h-14 w-14 items-center justify-center rounded-2xl border transition duration-200 sm:h-16 sm:w-16 ' +
                        (active
                          ? 'border-amber-300 bg-amber-50'
                          : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white')
                      }
                    >
                      <Star active={active} size="lg" />
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 border-t border-slate-200 pt-5">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                  {rating === 0 ? 'Select a rating' : `${rating} of 5`}
                </p>

                <p
                  className={
                    'mt-2 text-lg tracking-[-.01em] ' +
                    (rating === 0 ? 'text-slate-400' : 'text-slate-900')
                  }
                  style={display}
                >
                  {rating === 0
                    ? 'Your rating helps us improve.'
                    : ratingLabel(rating)}
                </p>
              </div>
            </section>

            {/* Comment */}
            <section className="fade-up-2 mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <h2
                  className="text-xl tracking-[-.02em] text-slate-900"
                  style={display}
                >
                  In your words
                </h2>

                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                  Optional
                </span>
              </div>

              <div className="mt-6">
                <label
                  htmlFor="comment"
                  className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-500"
                >
                  Your comment
                </label>

                <textarea
                  id="comment"
                  value={comment}
                  onChange={(e) => {
                    setComment(e.target.value);
                    setError('');
                  }}
                  maxLength={1000}
                  rows={6}
                  placeholder="What did you enjoy? What could be improved?"
                  className="w-full resize-none rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
                />

                <div className="mt-2 flex items-center justify-between gap-3">
                  <p className="text-xs text-slate-500">
                    Be honest. Be constructive.
                  </p>
                  <p className="text-xs font-semibold text-slate-500">
                    {comment.length} / 1000
                  </p>
                </div>
              </div>
            </section>

            {/* Feedback messages */}
            {error && <Alert tone="error">{error}</Alert>}
            {success && <Alert tone="success">{success}</Alert>}

            {/* Actions */}
            <div className="fade-up-3 mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
              <Link href="/dashboard/my-events" className="btn btn-secondary">
                Cancel
              </Link>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={!canSubmit}
                className="btn btn-primary"
              >
                {submitLabel}
                {canSubmit && <span aria-hidden>→</span>}
              </button>
            </div>

            <p className="mt-4 text-center text-xs text-slate-500">
              Your feedback is shared with the event organizer.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Star                                     */
/* -------------------------------------------------------------------------- */

function Star({
  active,
  size = 'md',
}: {
  active: boolean;
  size?: 'md' | 'lg';
}) {
  const sizeClass = size === 'lg' ? 'text-2xl sm:text-3xl' : 'text-2xl';

  return (
    <span
      aria-hidden
      className={`${sizeClass} leading-none transition-colors ${
        active ? 'text-amber-500' : 'text-slate-300'
      }`}
    >
      ★
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Alert                                    */
/* -------------------------------------------------------------------------- */

function Alert({
  tone,
  children,
}: {
  tone: 'error' | 'success';
  children: React.ReactNode;
}) {
  const styles =
    tone === 'error'
      ? {
          wrapper: 'border-rose-200 bg-rose-50 text-rose-800',
          badge: 'bg-rose-100 text-rose-600',
          icon: '!',
          role: 'alert' as const,
        }
      : {
          wrapper: 'border-emerald-200 bg-emerald-50 text-emerald-800',
          badge: 'bg-emerald-100 text-emerald-600',
          icon: '✓',
          role: 'status' as const,
        };

  return (
    <div
      role={styles.role}
      className={`fade-up-3 mt-6 flex items-start gap-3 rounded-2xl border px-5 py-4 text-sm ${styles.wrapper}`}
    >
      <span
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${styles.badge}`}
      >
        {styles.icon}
      </span>
      <span>{children}</span>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Submitted state                               */
/* -------------------------------------------------------------------------- */

function SubmittedState({
  rating,
  success,
  onBack,
}: {
  rating: Rating | 0;
  success: string;
  onBack: () => void;
}) {
  return (
    <div className="fade-up-1 rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-10">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-2xl text-emerald-600">
        ✓
      </div>

      <h2
        className="mt-6 text-2xl tracking-[-.02em] text-slate-900 sm:text-3xl"
        style={display}
      >
        Thank you for your feedback.
      </h2>

      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600">
        Your feedback has been recorded and is now available to the event
        organizer. Every response helps shape better experiences.
      </p>

      {rating > 0 && (
        <div className="mt-8">
          <div className="flex justify-center gap-1.5">
            {RATINGS.map(({ value }) => (
              <Star key={value} active={value <= rating} />
            ))}
          </div>

          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            {rating} / 5 · {ratingLabel(rating)}
          </p>
        </div>
      )}

      {success && <Alert tone="success">{success}</Alert>}

      <div className="mt-8 flex justify-center">
        <button type="button" onClick={onBack} className="btn btn-primary">
          Back to my events <span aria-hidden>→</span>
        </button>
      </div>
    </div>
  );
}