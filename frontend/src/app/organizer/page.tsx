'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { getUser, logout, User } from '@/lib/auth';

interface Event {
  id: number;
  title: string;
  description: string;
  location?: string | null;
  image?: string | null;
  startDate: string;
  endDate: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
  organizerId: number;
  _count: {
    registrations: number;
  };
}

export default function OrganizerDashboard() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [publishingId, setPublishingId] = useState<number | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const currentUser = getUser();

    if (!currentUser) {
      router.replace('/login');
      return;
    }

    if (
      currentUser.role !== 'ORGANIZER' &&
      currentUser.role !== 'ADMIN'
    ) {
      router.replace('/dashboard');
      return;
    }

    setUser(currentUser);
    loadEvents();
  }, [router]);

  async function loadEvents() {
    try {
      setLoading(true);
      setError('');

      const response = await api.get<Event[]>('/events/my');

      setEvents(response.data);
    } catch (err: any) {
      console.error(err);

      if (err?.response?.status === 401) {
        logout();
        router.replace('/login');
        return;
      }

      setError(
        err?.response?.data?.message ||
          'Failed to load your events.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function handlePublish(eventId: number) {
    try {
      setPublishingId(eventId);
      setError('');

      await api.patch(`/events/${eventId}/publish`);

      await loadEvents();
    } catch (err: any) {
      console.error(err);

      setError(
        err?.response?.data?.message ||
          'Failed to publish the event.',
      );
    } finally {
      setPublishingId(null);
    }
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }

  const totalEvents = events.length;

  const publishedEvents = events.filter(
    (event) => event.status === 'PUBLISHED',
  ).length;

  const draftEvents = events.filter(
    (event) => event.status === 'DRAFT',
  ).length;

  const totalRegistrations = events.reduce(
    (total, event) =>
      total + event._count.registrations,
    0,
  );

  if (loading && !user) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-slate-600">
          Loading organizer dashboard...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div>
            <p className="text-sm font-medium text-blue-600">
              EventX
            </p>

            <h1 className="text-2xl font-bold text-slate-900">
              Organizer Dashboard
            </h1>

            {user && (
              <p className="mt-1 text-sm text-slate-500">
                Welcome back, {user.name}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push('/dashboard')}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Participant Dashboard
            </button>

            <button
              onClick={() => router.push('/organizer/create-event')}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              + Create Event
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-8">
        {/* Error */}
        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        
        {/* Statistics */}
        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Total Events
            </p>

            <p className="mt-2 text-3xl font-bold text-slate-900">
              {totalEvents}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Published
            </p>

            <p className="mt-2 text-3xl font-bold text-green-600">
              {publishedEvents}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Drafts
            </p>

            <p className="mt-2 text-3xl font-bold text-amber-600">
              {draftEvents}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Total Registrations
            </p>

            <p className="mt-2 text-3xl font-bold text-blue-600">
              {totalRegistrations}
            </p>
          </div>
        </section>

        {/* Events */}
        <section className="mt-10">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                My Events
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Manage the events you have created.
              </p>
            </div>

            <button
              onClick={loadEvents}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="rounded-xl border bg-white p-10 text-center">
              <p className="text-slate-500">
                Loading events...
              </p>
            </div>
          ) : events.length === 0 ? (
            <div className="rounded-xl border bg-white p-12 text-center shadow-sm">
              <h3 className="text-lg font-semibold text-slate-900">
                No events yet
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Create your first event to get started.
              </p>

              <button
                onClick={() =>
                  router.push('/organizer/create-event')
                }
                className="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Create Your First Event
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {events.map((event) => (
                <div
                  key={event.id}
                  className="rounded-xl border bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    {/* Event information */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="text-lg font-bold text-slate-900">
                          {event.title}
                        </h3>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            event.status === 'PUBLISHED'
                              ? 'bg-green-100 text-green-700'
                              : event.status === 'DRAFT'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {event.status}
                        </span>
                      </div>

                      <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                        {event.description}
                      </p>

                      <div className="mt-4 grid gap-2 text-sm text-slate-500 sm:grid-cols-2">
                        <p>
                          <span className="font-medium text-slate-700">
                            Start:
                          </span>{' '}
                          {formatDate(event.startDate)}
                        </p>

                        <p>
                          <span className="font-medium text-slate-700">
                            End:
                          </span>{' '}
                          {formatDate(event.endDate)}
                        </p>

                        {event.location && (
                          <p>
                            <span className="font-medium text-slate-700">
                              Location:
                            </span>{' '}
                            {event.location}
                          </p>
                        )}

                        <p>
                          <span className="font-medium text-slate-700">
                            Registrations:
                          </span>{' '}
                          {event._count.registrations}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap gap-2 lg:justify-end">
                      <button
                        onClick={() =>
                          router.push(`/events/${event.id}`)
                        }
                        className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        View Event
                      </button>

                      <button
                        onClick={() =>
                          router.push(
                            `/organizer/events/${event.id}/registrations`,
                          )
                        }
                        className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100"
                      >
                        Manage Registrations
                      </button>
                        
                      {event.status === 'DRAFT' && (
                        <button
                          onClick={() =>
                            handlePublish(event.id)
                          }
                          disabled={
                            publishingId === event.id
                          }
                          className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {publishingId === event.id
                            ? 'Publishing...'
                            : 'Publish'}
                        </button>
                        
                      )}
                      <button
                        onClick={() =>
                          router.push(
                            `/organizer/events/${event.id}/feedback`,
                          )
                        }
                        className="rounded-lg bg-yellow-500 px-4 py-2 text-sm font-semibold text-white hover:bg-yellow-600"
                      >
                        ⭐ Feedback
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}