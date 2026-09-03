'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';

interface FeedbackResponse {
  submitted: boolean;
  feedback: {
    id: number;
    rating: number;
    comment?: string | null;
    createdAt: string;
    eventId: number;
    event: {
      id: number;
      title: string;
    };
  } | null;
}

export default function FeedbackPage() {
  const params = useParams();
  const router = useRouter();

  const eventId = Number(params.eventId);

  const [eventTitle, setEventTitle] = useState('');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!eventId) return;

    const loadFeedback = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await api.get<FeedbackResponse>(
          `/feedback/events/${eventId}/my`,
        );

        setSubmitted(response.data.submitted);

        if (response.data.feedback) {
          setEventTitle(response.data.feedback.event.title);
          setRating(response.data.feedback.rating);
          setComment(response.data.feedback.comment ?? '');
        } else {
          const eventResponse = await api.get<{
            id: number;
            title: string;
          }>(`/events/${eventId}`);

          setEventTitle(eventResponse.data.title);
        }
      } catch (err) {
        console.error(err);
        setError('Unable to load feedback information.');
      } finally {
        setLoading(false);
      }
    };

    loadFeedback();
  }, [eventId]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (rating < 1 || rating > 5) {
      setError('Please select a rating from 1 to 5.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      setSuccess('');

      await api.post(`/feedback/events/${eventId}`, {
        rating,
        comment: comment.trim() || undefined,
      });

      setSubmitted(true);
      setSuccess('Feedback submitted successfully!');
    } catch (err: any) {
      console.error(err);

      if (err.response?.status === 409) {
        setSubmitted(true);
        setError('You have already submitted feedback for this event.');
      } else {
        setError(
          err.response?.data?.message ||
            'Failed to submit feedback.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-gray-600">Loading feedback...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <button
          onClick={() => router.back()}
          className="mb-6 text-sm font-medium text-gray-600 hover:text-gray-900"
        >
          ← Back
        </button>

        <div className="rounded-2xl bg-white p-6 shadow-sm md:p-8">
          <div className="mb-8">
            <p className="mb-2 text-sm font-medium text-blue-600">
              Event Feedback
            </p>

            <h1 className="text-2xl font-bold text-gray-900">
              {eventTitle || 'Event Feedback'}
            </h1>

            <p className="mt-2 text-gray-600">
              How was your experience?
            </p>
          </div>

          {submitted ? (
            <div className="rounded-xl bg-green-50 p-6 text-center">
              <div className="mb-3 text-4xl">✓</div>

              <h2 className="text-xl font-semibold text-green-800">
                Feedback submitted
              </h2>

              <p className="mt-2 text-green-700">
                Thank you for sharing your experience!
              </p>

              <div className="mt-5">
                <button
                  onClick={() => router.back()}
                  className="rounded-lg bg-green-600 px-5 py-2.5 font-semibold text-white hover:bg-green-700"
                >
                  Back to My Events
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="mb-3 block text-sm font-semibold text-gray-800">
                  Your Rating
                </label>

                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className={`text-4xl transition ${
                        star <= rating
                          ? 'text-yellow-400'
                          : 'text-gray-300'
                      } hover:scale-110`}
                      aria-label={`Rate ${star} out of 5`}
                    >
                      ★
                    </button>
                  ))}
                </div>

                <p className="mt-2 text-sm text-gray-500">
                  {rating === 0
                    ? 'Select a rating'
                    : `${rating} out of 5`}
                </p>
              </div>

              <div>
                <label
                  htmlFor="comment"
                  className="mb-2 block text-sm font-semibold text-gray-800"
                >
                  Comment{' '}
                  <span className="font-normal text-gray-400">
                    (optional)
                  </span>
                </label>

                <textarea
                  id="comment"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  maxLength={1000}
                  rows={5}
                  placeholder="Share your experience..."
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />

                <p className="mt-1 text-right text-xs text-gray-400">
                  {comment.length}/1000
                </p>
              </div>

              {error && (
                <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              {success && (
                <div className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">
                  {success}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || rating === 0}
                className="w-full rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300"
              >
                {submitting
                  ? 'Submitting...'
                  : 'Submit Feedback'}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}