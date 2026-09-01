'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

import api from '@/lib/api';
import { getUser, logout, User } from '@/lib/auth';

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

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const currentUser = getUser();

    if (!currentUser) {
      router.push('/login');
      return;
    }

    setUser(currentUser);

    async function loadEvents() {
      try {
        const response = await api.get<Event[]>('/events');

        setEvents(
          response.data.filter(
            (event) => event.status === 'PUBLISHED',
          ),
        );
      } catch (error) {
        console.error('Failed to load events:', error);
      } finally {
        setLoading(false);
      }
    }

    loadEvents();
  }, [router]);

  function handleLogout() {
    logout();
    router.push('/login');
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        Loading...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100">
      {/* Navbar */}
      <nav className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link
            href="/"
            className="text-2xl font-bold text-slate-900"
          >
            Event<span className="text-indigo-600">X</span>
          </Link>

          <div className="flex items-center gap-5">
            <span className="text-sm text-slate-600">
              Welcome,{' '}
              <span className="font-semibold text-slate-900">
                {user.name}
              </span>
            </span>

            <button
              onClick={handleLogout}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      {/* Header */}
      <section className="bg-slate-950 px-6 py-16 text-white">
        <div className="mx-auto max-w-7xl">
          <p className="mb-2 text-sm font-medium text-indigo-400">
            PARTICIPANT DASHBOARD
          </p>

          <h1 className="text-4xl font-bold">
            Discover Events
          </h1>

          <p className="mt-3 max-w-2xl text-slate-400">
            Explore upcoming events, register for the ones
            you love, and keep track of your participation.
          </p>
        </div>
      </section>

      {/* Events */}
      <section className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              Upcoming Events
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Find something interesting to attend.
            </p>
          </div>

          <Link
            href="/dashboard/my-events"
            className="text-sm font-semibold text-indigo-600 hover:underline"
          >
            My Registrations →
          </Link>
        </div>

        {loading ? (
          <div className="rounded-xl bg-white p-10 text-center shadow-sm">
            <p className="text-slate-500">
              Loading events...
            </p>
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-xl bg-white p-10 text-center shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900">
              No published events yet
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Check back later for upcoming events.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <div
                key={event.id}
                className="overflow-hidden rounded-2xl bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                {event.image ? (
                  <img
                    src={event.image}
                    alt={event.title}
                    className="h-48 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-48 items-center justify-center bg-gradient-to-br from-indigo-600 to-purple-600">
                    <span className="text-5xl font-bold text-white">
                      EX
                    </span>
                  </div>
                )}

                <div className="p-6">
                  <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                    Published
                  </span>

                  <h3 className="mt-4 text-xl font-bold text-slate-900">
                    {event.title}
                  </h3>

                  <p className="mt-2 line-clamp-2 text-sm text-slate-500">
                    {event.description}
                  </p>

                  <div className="mt-4 space-y-2 text-sm text-slate-600">
                    <p>
                      📍 {event.location || 'Location TBA'}
                    </p>

                    <p>
                      📅{' '}
                      {new Date(
                        event.startDate,
                      ).toLocaleDateString()}
                    </p>

                    <p>
                      🕐{' '}
                      {new Date(
                        event.startDate,
                      ).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>

                  <Link
                    href={`/events/${event.id}`}
                    className="mt-5 block w-full rounded-lg bg-indigo-600 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-indigo-700"
                  >
                    View Event
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}