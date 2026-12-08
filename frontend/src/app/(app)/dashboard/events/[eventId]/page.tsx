
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';

import api from '@/lib/api';
import { getApiErrorMessage } from '@/lib/auth';

import type { Event } from '@/types/event';

export default function ParticipantEventDetailsPage() {
  const params = useParams<{ eventId: string }>();
  const router = useRouter();

  const eventId = Number(params.eventId);

  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadEvent = useCallback(async (signal: AbortSignal) => {
    if (!Number.isSafeInteger(eventId) || eventId <= 0) {
      setError('Invalid event ID.');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError('');

      const response = await api.get<Event>(
        `/events/${eventId}`,
        { signal },
      );

      setEvent(response.data);
    } catch (err) {
      if (axios.isCancel(err)) return;

      setError(
        getApiErrorMessage(
          err,
          'Unable to load event details.',
        ),
      );
    } finally {
      if (!signal.aborted) {
        setLoading(false);
      }
    }
  }, [eventId]);

  useEffect(() => {
    const controller = new AbortController();

    void loadEvent(controller.signal);

    return () => controller.abort();
  }, [loadEvent]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-3xl py-16">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-semibold text-slate-900">
            Event unavailable
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            {error || 'This event could not be found.'}
          </p>

          <button
            type="button"
            onClick={() => router.back()}
            className="mt-6 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Go back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-12">
      <div>
        <Link
          href="/dashboard/my-events"
          className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
        >
          ← Back to My Events
        </Link>
      </div>

      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        

        <div className="space-y-6 p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              {event.status}
            </span>
          </div>

          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {event.title}
            </h1>

            {event.organization?.name && (
              <p className="mt-3 text-sm text-slate-500">
                Organized by {event.organization.name}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-slate-50 p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Start
              </p>
              <p className="mt-2 font-semibold text-slate-800">
                {new Date(event.startDate).toLocaleString()}
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                End
              </p>
              <p className="mt-2 font-semibold text-slate-800">
                {new Date(event.endDate).toLocaleString()}
              </p>
            </div>
          </div>

          {event.location && (
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Location
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                {event.location}
              </p>
            </div>
          )}

          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              About this event
            </h2>

            <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">
              {event.description}
            </p>
          </div>

          {event.organizer?.name && (
            <div className="border-t border-slate-100 pt-6">
              <h2 className="text-sm font-semibold text-slate-900">
                Organizer
              </h2>

              <p className="mt-2 text-sm text-slate-600">
                {event.organizer.name}
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
