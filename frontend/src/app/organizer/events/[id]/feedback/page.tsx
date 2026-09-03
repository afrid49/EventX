'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';

import api from '@/lib/api';
import { getUser, logout } from '@/lib/auth';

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

export default function OrganizerFeedbackPage() {
  const params = useParams();
  const router = useRouter();

  const eventId = Number(params.id);

  const [stats, setStats] = useState<FeedbackStats | null>(
    null,
  );

  const [feedbacks, setFeedbacks] = useState<Feedback[]>(
    [],
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const user = getUser();

    if (!user) {
      router.push('/login');
      return;
    }

    if (
      user.role !== 'ORGANIZER' &&
      user.role !== 'ADMIN'
    ) {
      router.push('/dashboard');
      return;
    }

    if (!eventId) {
      setError('Invalid event ID.');
      setLoading(false);
      return;
    }

    loadFeedback();
  }, [eventId, router]);

  async function loadFeedback() {
    try {
      setLoading(true);
      setError('');

      const [statsResponse, feedbackResponse] =
        await Promise.all([
          api.get<FeedbackStats>(
            `/feedback/events/${eventId}/stats`,
          ),
          api.get<Feedback[]>(
            `/feedback/events/${eventId}`,
          ),
        ]);

      setStats(statsResponse.data);
      setFeedbacks(feedbackResponse.data);
    } catch (err) {
      console.error(err);

      if (axios.isAxiosError(err)) {
        const message = err.response?.data?.message;

        setError(
          Array.isArray(message)
            ? message.join(', ')
            : message ||
                'Failed to load feedback.',
        );
      } else {
        setError('Failed to load feedback.');
      }
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    logout();
    router.push('/');
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString(
      'en-US',
      {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      },
    );
  }

  function formatTime(date: string) {
    return new Date(date).toLocaleTimeString(
      'en-US',
      {
        hour: 'numeric',
        minute: '2-digit',
      },
    );
  }

  function getPercentage(count: number) {
    if (!stats || stats.totalResponses === 0) {
      return 0;
    }

    return Math.round(
      (count / stats.totalResponses) * 100,
    );
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 px-4 py-10 text-white">
        <div className="flex min-h-[80vh] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-white/20 border-t-indigo-500" />

            <p className="text-slate-400">
              Loading feedback...
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      {/* Navigation */}
      <nav className="border-b border-white/10 bg-slate-950/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5">
          <Link
            href="/organizer"
            className="text-2xl font-bold tracking-tight"
          >
            Event<span className="text-indigo-500">X</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/organizer"
              className="rounded-lg px-4 py-2 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              Organizer Dashboard
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      <section className="mx-auto max-w-7xl px-4 py-10">
        {/* Header */}
        <div className="mb-8">
          <Link
            href={`/organizer/events/${eventId}/registrations`}
            className="text-sm font-medium text-indigo-400 transition hover:text-indigo-300"
          >
            ← Back to Event
          </Link>

          <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-indigo-400">
            Organizer
          </p>

          <h1 className="mt-2 text-3xl font-bold md:text-4xl">
            Event Feedback
          </h1>

          <p className="mt-2 text-lg text-slate-300">
            {stats?.eventTitle || 'Event'}
          </p>

          <p className="mt-2 max-w-2xl text-slate-400">
            Review participant feedback and understand
            how attendees experienced your event.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-8 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            {error}
          </div>
        )}

        {stats && (
          <>
            {/* Summary Cards */}
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
              {/* Average Rating */}
              <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-400">
                      Average Rating
                    </p>

                    <p className="mt-2 text-4xl font-bold text-white">
                      {stats.averageRating.toFixed(1)}
                    </p>
                  </div>

                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-yellow-500/10 text-2xl">
                    ⭐
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <span
                      key={star}
                      className={
                        star <=
                        Math.round(stats.averageRating)
                          ? 'text-yellow-400'
                          : 'text-slate-600'
                      }
                    >
                      ★
                    </span>
                  ))}
                </div>

                <p className="mt-2 text-xs text-slate-500">
                  Out of 5.0
                </p>
              </div>

              {/* Total Responses */}
              <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-400">
                      Total Responses
                    </p>

                    <p className="mt-2 text-4xl font-bold text-white">
                      {stats.totalResponses}
                    </p>
                  </div>

                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-2xl">
                    💬
                  </div>
                </div>

                <p className="mt-5 text-sm text-slate-500">
                  Participant feedback received
                </p>
              </div>

              {/* Highest Rating */}
              <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-400">
                      5-Star Ratings
                    </p>

                    <p className="mt-2 text-4xl font-bold text-white">
                      {stats.ratingDistribution[5]}
                    </p>
                  </div>

                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-2xl">
                    👍
                  </div>
                </div>

                <p className="mt-5 text-sm text-slate-500">
                  {getPercentage(
                    stats.ratingDistribution[5],
                  )}
                  % of all responses
                </p>
              </div>

              {/* Comments */}
              <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-400">
                      Comments
                    </p>

                    <p className="mt-2 text-4xl font-bold text-white">
                      {
                        feedbacks.filter(
                          (feedback) =>
                            feedback.comment &&
                            feedback.comment.trim()
                              .length > 0,
                        ).length
                      }
                    </p>
                  </div>

                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-500/10 text-2xl">
                    📝
                  </div>
                </div>

                <p className="mt-5 text-sm text-slate-500">
                  Written participant feedback
                </p>
              </div>
            </div>

            {/* Main Content */}
            <div className="mt-8 grid gap-8 lg:grid-cols-2">
              {/* Rating Distribution */}
              <section className="rounded-2xl border border-white/10 bg-white/5 p-6 md:p-8">
                <div className="mb-7">
                  <h2 className="text-xl font-bold">
                    Rating Distribution
                  </h2>

                  <p className="mt-1 text-sm text-slate-400">
                    See how participants rated the event.
                  </p>
                </div>

                <div className="space-y-5">
                  {[5, 4, 3, 2, 1].map((rating) => {
                    const count =
                      stats.ratingDistribution[
                        rating as 1 | 2 | 3 | 4 | 5
                      ];

                    const percentage =
                      getPercentage(count);

                    return (
                      <div key={rating}>
                        <div className="mb-2 flex items-center justify-between text-sm">
                          <div className="flex w-16 items-center gap-2">
                            <span className="font-semibold">
                              {rating}
                            </span>

                            <span className="text-yellow-400">
                              ★
                            </span>
                          </div>

                          <div className="flex flex-1 items-center gap-3">
                            <div className="h-3 flex-1 overflow-hidden rounded-full bg-white/10">
                              <div
                                className="h-full rounded-full bg-yellow-400 transition-all"
                                style={{
                                  width: `${percentage}%`,
                                }}
                              />
                            </div>

                            <span className="w-10 text-right text-slate-400">
                              {count}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {stats.totalResponses === 0 && (
                  <div className="mt-8 rounded-xl border border-white/10 bg-white/5 p-5 text-center">
                    <p className="text-slate-400">
                      No ratings have been submitted yet.
                    </p>
                  </div>
                )}
              </section>

              {/* Rating Overview */}
              <section className="rounded-2xl border border-white/10 bg-white/5 p-6 md:p-8">
                <div className="mb-7">
                  <h2 className="text-xl font-bold">
                    Feedback Overview
                  </h2>

                  <p className="mt-1 text-sm text-slate-400">
                    Quick summary of attendee satisfaction.
                  </p>
                </div>

                <div className="flex flex-col items-center justify-center py-5">
                  <div className="text-6xl font-bold">
                    {stats.averageRating.toFixed(1)}
                  </div>

                  <div className="mt-3 flex gap-1 text-2xl">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <span
                        key={star}
                        className={
                          star <=
                          Math.round(stats.averageRating)
                            ? 'text-yellow-400'
                            : 'text-slate-600'
                        }
                      >
                        ★
                      </span>
                    ))}
                  </div>

                  <p className="mt-3 text-sm text-slate-400">
                    Based on {stats.totalResponses}{' '}
                    response
                    {stats.totalResponses === 1
                      ? ''
                      : 's'}
                  </p>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-white/5 p-4 text-center">
                    <p className="text-2xl font-bold">
                      {getPercentage(
                        stats.ratingDistribution[4] +
                          stats.ratingDistribution[5],
                      )}
                      %
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      4–5 Star Ratings
                    </p>
                  </div>

                  <div className="rounded-xl bg-white/5 p-4 text-center">
                    <p className="text-2xl font-bold">
                      {getPercentage(
                        stats.ratingDistribution[1] +
                          stats.ratingDistribution[2],
                      )}
                      %
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      1–2 Star Ratings
                    </p>
                  </div>
                </div>
              </section>
            </div>

            {/* Participant Comments */}
            <section className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-6 md:p-8">
              <div className="mb-7 flex flex-col justify-between gap-3 md:flex-row md:items-center">
                <div>
                  <h2 className="text-xl font-bold">
                    Participant Comments
                  </h2>

                  <p className="mt-1 text-sm text-slate-400">
                    Read what attendees had to say about
                    the event.
                  </p>
                </div>

                <div className="rounded-full bg-indigo-500/10 px-4 py-2 text-sm font-medium text-indigo-400">
                  {feedbacks.length} response
                  {feedbacks.length === 1 ? '' : 's'}
                </div>
              </div>

              {feedbacks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/10 p-10 text-center">
                  <div className="text-4xl">💬</div>

                  <h3 className="mt-4 text-lg font-semibold">
                    No feedback yet
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    Participant feedback will appear
                    here after attendees submit their
                    responses.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {feedbacks.map((feedback) => (
                    <article
                      key={feedback.id}
                      className="rounded-xl border border-white/10 bg-slate-900/60 p-5"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-500/20 font-bold text-indigo-400">
                            {feedback.user.name
                              .charAt(0)
                              .toUpperCase()}
                          </div>

                          <div>
                            <p className="font-semibold text-white">
                              {feedback.user.name}
                            </p>

                            <p className="text-xs text-slate-500">
                              {feedback.user.email}
                            </p>
                          </div>
                        </div>

                        <div className="text-left sm:text-right">
                          <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map(
                              (star) => (
                                <span
                                  key={star}
                                  className={
                                    star <=
                                    feedback.rating
                                      ? 'text-yellow-400'
                                      : 'text-slate-700'
                                  }
                                >
                                  ★
                                </span>
                              ),
                            )}
                          </div>

                          <p className="mt-1 text-xs text-slate-500">
                            {formatDate(
                              feedback.createdAt,
                            )}{' '}
                            ·{' '}
                            {formatTime(
                              feedback.createdAt,
                            )}
                          </p>
                        </div>
                      </div>

                      {feedback.comment &&
                      feedback.comment.trim() ? (
                        <div className="mt-5 rounded-lg bg-white/5 p-4">
                          <p className="text-sm leading-6 text-slate-300">
                            “{feedback.comment}”
                          </p>
                        </div>
                      ) : (
                        <p className="mt-5 text-sm italic text-slate-600">
                          No written comment provided.
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </section>
    </main>
  );
}