'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';

import api from '@/lib/api';
import { getUser } from '@/lib/auth';

interface Event {
  id: number;
  title: string;
  description: string;
  location: string | null;
  image: string | null;
  startDate: string;
  endDate: string;
  status: string;
  organizerId: number;
}

interface Registration {
  id: number;
  status: string;
  registeredAt: string;
  userId: number;
  eventId: number;
}

export default function EventDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const eventId = Number(params.id);

  const [event, setEvent] = useState<Event | null>(null);
  const [registration, setRegistration] =
    useState<Registration | null>(null);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  useEffect(() => {
    async function loadEvent() {
      try {
        setLoading(true);
        setError('');

        const response = await api.get<Event>(
          `/events/${eventId}`,
        );

        setEvent(response.data);
      } catch (error) {
        console.error(error);

        if (axios.isAxiosError(error)) {
          const message = error.response?.data?.message;

          setError(
            Array.isArray(message)
              ? message.join(', ')
              : message || 'Failed to load event.',
          );
        } else {
          setError('Failed to load event.');
        }
      } finally {
        setLoading(false);
      }
    }

    if (eventId) {
      loadEvent();
    }
  }, [eventId]);

  useEffect(() => {
    async function checkRegistration() {
      const user = getUser();

      if (!user || user.role !== 'PARTICIPANT') {
        return;
      }

      try {
        const response = await api.get('/registrations/my');

        const registrations: Registration[] =
          response.data;

        const currentRegistration =
          registrations.find(
            (item) =>
              item.eventId === eventId &&
              item.status !== 'CANCELLED',
          );

        setRegistration(
          currentRegistration || null,
        );
      } catch (error) {
        console.error(
          'Could not check registration:',
          error,
        );
      }
    }

    if (eventId) {
      checkRegistration();
    }
  }, [eventId]);

  async function handleRegister() {
    const user = getUser();

    if (!user) {
      router.push('/login');
      return;
    }

    if (user.role !== 'PARTICIPANT') {
      setError(
        'Only participants can register for events.',
      );
      return;
    }

    try {
      setActionLoading(true);
      setError('');
      setActionMessage('');

      const response =
        await api.post<Registration>(
          `/registrations/events/${eventId}`,
        );

      setRegistration(response.data);

      setActionMessage(
        'You have successfully registered for this event!',
      );
    } catch (error) {
      console.error(error);

      if (axios.isAxiosError(error)) {
        const message =
          error.response?.data?.message;

        setError(
          Array.isArray(message)
            ? message.join(', ')
            : message ||
                'Registration failed. Please try again.',
        );
      } else {
        setError(
          'Registration failed. Please try again.',
        );
      }
    } finally {
      setActionLoading(false);
    }
  }

  async function handleCancel() {
    try {
      setActionLoading(true);
      setError('');
      setActionMessage('');

      await api.delete(
        `/registrations/events/${eventId}`,
      );

      setRegistration(null);

      setActionMessage(
        'Your registration has been cancelled.',
      );
    } catch (error) {
      console.error(error);

      if (axios.isAxiosError(error)) {
        const message =
          error.response?.data?.message;

        setError(
          Array.isArray(message)
            ? message.join(', ')
            : message ||
                'Could not cancel registration.',
        );
      } else {
        setError(
          'Could not cancel registration.',
        );
      }
    } finally {
      setActionLoading(false);
    }
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString(
      'en-US',
      {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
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

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 px-4 py-10 text-white">
        <div className="mx-auto flex min-h-[80vh] max-w-5xl items-center justify-center">
          <div className="text-center">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-white/20 border-t-indigo-500" />

            <p className="text-slate-400">
              Loading event...
            </p>
          </div>
        </div>
      </main>
    );
  }

  if (error && !event) {
    return (
      <main className="min-h-screen bg-slate-950 px-4 py-10 text-white">
        <div className="mx-auto max-w-5xl">
          <Link
            href="/dashboard"
            className="inline-flex items-center text-sm text-slate-400 transition hover:text-white"
          >
            ← Back to Dashboard
          </Link>

          <div className="mt-10 rounded-2xl border border-red-500/20 bg-red-500/10 p-8 text-center">
            <h1 className="text-2xl font-bold text-red-400">
              Event Not Found
            </h1>

            <p className="mt-3 text-slate-300">
              {error}
            </p>
          </div>
        </div>
      </main>
    );
  }

  if (!event) {
    return null;
  }

  const user = getUser();
  const isParticipant =
    user?.role === 'PARTICIPANT';

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/dashboard"
          className="inline-flex items-center text-sm text-slate-400 transition hover:text-white"
        >
          ← Back to Dashboard
        </Link>

        {error && (
          <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            {error}
          </div>
        )}

        {actionMessage && (
          <div className="mt-6 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-400">
            {actionMessage}
          </div>
        )}

        <div className="mt-6 overflow-hidden rounded-3xl border border-white/10 bg-white shadow-2xl">
          <div className="relative h-72 overflow-hidden bg-gradient-to-br from-indigo-600 to-purple-700">
            {event.image ? (
              <img
                src={event.image}
                alt={event.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <span className="text-7xl font-bold text-white/20">
                  EventX
                </span>
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

            <div className="absolute bottom-6 left-6">
              <span className="rounded-full bg-emerald-500 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
                {event.status}
              </span>

              <h1 className="mt-3 max-w-3xl text-3xl font-bold text-white md:text-4xl">
                {event.title}
              </h1>
            </div>
          </div>

          <div className="p-6 md:p-8">
            <div className="grid gap-8 md:grid-cols-[1fr_300px]">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  About This Event
                </h2>

                <p className="mt-4 whitespace-pre-line leading-7 text-slate-600">
                  {event.description}
                </p>

                <div className="mt-8 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Date
                    </p>

                    <p className="mt-2 font-semibold text-slate-900">
                      {formatDate(event.startDate)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Time
                    </p>

                    <p className="mt-2 font-semibold text-slate-900">
                      {formatTime(event.startDate)}
                      {' – '}
                      {formatTime(event.endDate)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4 sm:col-span-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Location
                    </p>

                    <p className="mt-2 font-semibold text-slate-900">
                      {event.location ||
                        'Location will be announced'}
                    </p>
                  </div>
                </div>
              </div>

              <aside className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <h3 className="font-bold text-slate-900">
                  Event Registration
                </h3>

                {isParticipant ? (
                  <>
                    {registration ? (
                      <>
                        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                          <div className="flex items-center gap-2">
                            <span className="text-lg">
                              ✓
                            </span>

                            <p className="font-semibold text-emerald-700">
                              You are registered
                            </p>
                          </div>

                          <p className="mt-2 text-sm text-emerald-600">
                            You are registered for this
                            event.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={handleCancel}
                          disabled={actionLoading}
                          className="mt-5 w-full rounded-xl border border-red-200 bg-white px-4 py-3 font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {actionLoading
                            ? 'Cancelling...'
                            : 'Cancel Registration'}
                        </button>
                      </>
                    ) : (
                      <>
                        <p className="mt-3 text-sm leading-6 text-slate-500">
                          Reserve your place at this
                          event.
                        </p>

                        <button
                          type="button"
                          onClick={handleRegister}
                          disabled={
                            actionLoading ||
                            event.status !==
                              'PUBLISHED'
                          }
                          className="mt-5 w-full rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {actionLoading
                            ? 'Registering...'
                            : event.status ===
                                'PUBLISHED'
                              ? 'Register for Event'
                              : 'Registration Unavailable'}
                        </button>
                      </>
                    )}
                  </>
                ) : user ? (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <p className="text-sm text-amber-700">
                      Only participant accounts can
                      register for events.
                    </p>
                  </div>
                ) : (
                  <>
                    <p className="mt-3 text-sm leading-6 text-slate-500">
                      Sign in as a participant to
                      register for this event.
                    </p>

                    <Link
                      href="/login"
                      className="mt-5 block w-full rounded-xl bg-indigo-600 px-4 py-3 text-center font-semibold text-white transition hover:bg-indigo-700"
                    >
                      Sign In to Register
                    </Link>
                  </>
                )}
              </aside>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}