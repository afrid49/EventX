'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import axios from 'axios';

import api from '@/lib/api';
import { getUser, logout } from '@/lib/auth';

interface Event {
  id: number;
  title: string;
  description: string;
  location: string | null;
  image: string | null;
  startDate: string;
  endDate: string;
  status: string;
}

interface Registration {
  id: number;
  status: 'REGISTERED' | 'ATTENDED' | 'CANCELLED';
  registeredAt: string;
  userId: number;
  eventId: number;
  checkInToken: string;
  event: Event;
}

export default function MyEventsPage() {
  const router = useRouter();

  const [registrations, setRegistrations] = useState<
    Registration[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelLoading, setCancelLoading] =
    useState<number | null>(null);

  useEffect(() => {
    const user = getUser();

    if (!user) {
      router.push('/login');
      return;
    }

    if (user.role !== 'PARTICIPANT') {
      router.push('/dashboard');
      return;
    }

    loadRegistrations();
  }, [router]);

  async function loadRegistrations() {
    try {
      setLoading(true);
      setError('');

      const response =
        await api.get<Registration[]>(
          '/registrations/my',
        );

      setRegistrations(response.data);
    } catch (error) {
      console.error(error);

      if (axios.isAxiosError(error)) {
        const message =
          error.response?.data?.message;

        setError(
          Array.isArray(message)
            ? message.join(', ')
            : message ||
                'Failed to load your registrations.',
        );
      } else {
        setError(
          'Failed to load your registrations.',
        );
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleCancel(eventId: number) {
    try {
      setCancelLoading(eventId);
      setError('');

      await api.delete(
        `/registrations/events/${eventId}`,
      );

      await loadRegistrations();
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
      setCancelLoading(null);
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

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 px-4 py-10 text-white">
        <div className="flex min-h-[80vh] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-white/20 border-t-indigo-500" />

            <p className="text-slate-400">
              Loading your events...
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <nav className="border-b border-white/10 bg-slate-950/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5">
          <Link
            href="/dashboard"
            className="text-2xl font-bold tracking-tight"
          >
            Event<span className="text-indigo-500">X</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-lg px-4 py-2 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              Dashboard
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
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-400">
            Participant
          </p>

          <h1 className="mt-2 text-3xl font-bold md:text-4xl">
            My Registered Events
          </h1>

          <p className="mt-3 max-w-2xl text-slate-400">
            View and manage the events you have
            registered for.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            {error}
          </div>
        )}

        {registrations.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-12 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-indigo-500/10 text-3xl">
              🎟️
            </div>

            <h2 className="mt-5 text-xl font-bold">
              No registered events
            </h2>

            <p className="mx-auto mt-2 max-w-md text-slate-400">
              You haven't registered for any events
              yet. Explore available events and reserve
              your spot.
            </p>

            <Link
              href="/dashboard"
              className="mt-6 inline-block rounded-xl bg-indigo-600 px-6 py-3 font-semibold transition hover:bg-indigo-700"
            >
              Explore Events
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {registrations.map((registration) => {
              const event = registration.event;

              return (
                <article
                  key={registration.id}
                  className="overflow-hidden rounded-2xl border border-white/10 bg-white shadow-xl"
                >
                  <div className="relative h-48 overflow-hidden bg-gradient-to-br from-indigo-600 to-purple-700">
                    {event.image ? (
                      <img
                        src={event.image}
                        alt={event.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <span className="text-5xl font-bold text-white/20">
                          EventX
                        </span>
                      </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

                    <span className="absolute right-4 top-4 rounded-full bg-emerald-500 px-3 py-1 text-xs font-bold text-white">
                      {registration.status}
                    </span>
                  </div>

                  <div className="p-5">
                    <h2 className="line-clamp-2 text-xl font-bold text-slate-900">
                      {event.title}
                    </h2>

                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500">
                      {event.description}
                    </p>

                    <div className="mt-5 space-y-3 text-sm">
                      <div className="flex gap-3">
                        <span>📅</span>

                        <div>
                          <p className="font-medium text-slate-800">
                            {formatDate(
                              event.startDate,
                            )}
                          </p>

                          <p className="text-slate-500">
                            {formatTime(
                              event.startDate,
                            )}{' '}
                            –{' '}
                            {formatTime(
                              event.endDate,
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-3">
                        <span>📍</span>

                        <p className="text-slate-600">
                          {event.location ||
                            'Location will be announced'}
                        </p>
                      </div>

                      <div className="flex gap-3">
                        <span>🎟️</span>

                        <p className="text-slate-600">
                          Registered{' '}
                          {formatDate(
                            registration.registeredAt,
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap gap-3">
                        <Link
                          href={`/events/${event.id}`}
                          className="flex-1 rounded-xl bg-indigo-600 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-indigo-700"
                        >
                          View Event
                        </Link>

                        {registration.status !== 'CANCELLED' && (
                          <button
                            type="button"
                            onClick={() =>
                              router.push(
                                `/dashboard/my-events/qr/${registration.id}`,
                              )
                            }
                            className="flex-1 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                          >
                            📱 Show QR
                          </button>
                        )}

                        {registration.status === 'REGISTERED' && (
                          <button
                            type="button"
                            onClick={() => handleCancel(event.id)}
                            disabled={cancelLoading === event.id}
                            className="flex-1 rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {cancelLoading === event.id ? '...' : 'Cancel'}
                          </button>
                        )}

                        {registration.status === 'ATTENDED' && (
                          <button
                            type="button"
                            onClick={() =>
                              router.push(
                                `/dashboard/my-events/feedback/${registration.eventId}`,
                              )
                            }
                            className="flex-1 rounded-xl bg-yellow-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-yellow-600"
                          >
                            ⭐ Give Feedback (Optional)
                          </button>
                        )}
                      </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}