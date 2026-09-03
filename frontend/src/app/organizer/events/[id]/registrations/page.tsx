'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';

interface Participant {
  id: number;
  name: string;
  email: string;
  avatar?: string | null;
}

interface Registration {
  id: number;
  status: 'REGISTERED' | 'ATTENDED' | 'CANCELLED';
  registeredAt: string;
  userId: number;
  eventId: number;
  user: Participant;
}

interface Stats {
  eventId: number;
  totalRegistrations: number;
  registered: number;
  attended: number;
  cancelled: number;
}

interface EventInfo {
  id: number;
  title: string;
}

interface GeneratedCertificate {
  id: number;
  certificateNo: string;
  registrationId: number;
}

export default function ManageRegistrationsPage() {
  const params = useParams();
  const router = useRouter();

  const eventId = Number(params.id);

  const [event, setEvent] = useState<EventInfo | null>(null);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);

  const [generatedCertificates, setGeneratedCertificates] =
    useState<Record<number, GeneratedCertificate>>({});

  const [generatingCertificate, setGeneratingCertificate] =
    useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!eventId || Number.isNaN(eventId)) {
      setError('Invalid event ID.');
      setLoading(false);
      return;
    }

    loadData();
  }, [eventId]);

  async function loadData() {
    try {
      setLoading(true);
      setError('');

      const [eventResponse, registrationsResponse, statsResponse] =
        await Promise.all([
          api.get<EventInfo>(`/events/${eventId}`),

          api.get<Registration[]>(
            `/registrations/events/${eventId}`,
          ),

          api.get<Stats>(
            `/registrations/events/${eventId}/stats`,
          ),
        ]);

      setEvent(eventResponse.data);
      setRegistrations(registrationsResponse.data);
      setStats(statsResponse.data);
    } catch (err: any) {
      console.error(err);

      if (err?.response?.status === 401) {
        router.replace('/login');
        return;
      }

      setError(
        err?.response?.data?.message ||
          'Failed to load registration information.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function generateCertificate(
    registrationId: number,
  ) {
    try {
      setGeneratingCertificate(registrationId);
      setError('');

      const response =
        await api.post<{
          certificate: {
            id: number;
            certificateNo: string;
          };
        }>(
          `/certificates/registrations/${registrationId}/generate`,
        );

      const certificate = response.data.certificate;

      setGeneratedCertificates((current) => ({
        ...current,
        [registrationId]: {
          id: certificate.id,
          certificateNo: certificate.certificateNo,
          registrationId,
        },
      }));
    } catch (err: any) {
      console.error(err);

      if (err?.response?.status === 401) {
        router.replace('/login');
        return;
      }

      setError(
        err?.response?.data?.message ||
          'Failed to generate certificate.',
      );
    } finally {
      setGeneratingCertificate(null);
    }
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }

  function getStatusClasses(status: Registration['status']) {
    switch (status) {
      case 'REGISTERED':
        return 'bg-green-100 text-green-700';

      case 'ATTENDED':
        return 'bg-blue-100 text-blue-700';

      case 'CANCELLED':
        return 'bg-red-100 text-red-700';

      default:
        return 'bg-slate-100 text-slate-700';
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50">
        <div className="mx-auto flex min-h-screen max-w-7xl items-center justify-center px-6">
          <p className="text-slate-500">
            Loading registrations...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div>
            <p className="text-sm font-medium text-blue-600">
              EventX
            </p>

            <h1 className="text-2xl font-bold text-slate-900">
              Manage Registrations
            </h1>

            {event && (
              <p className="mt-1 text-sm text-slate-500">
                {event.title}
              </p>
            )}
          </div>

          <div className="flex gap-3">
            <button
              onClick={() =>
                router.push(`/events/${eventId}`)
              }
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              View Event
            </button>

            <button
              onClick={() => router.push('/organizer')}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              ← Organizer Dashboard
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-8">
        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Statistics */}
        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Total Registrations
            </p>

            <p className="mt-2 text-3xl font-bold text-slate-900">
              {stats?.totalRegistrations ?? 0}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Registered
            </p>

            <p className="mt-2 text-3xl font-bold text-green-600">
              {stats?.registered ?? 0}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Attended
            </p>

            <p className="mt-2 text-3xl font-bold text-blue-600">
              {stats?.attended ?? 0}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Cancelled
            </p>

            <p className="mt-2 text-3xl font-bold text-red-600">
              {stats?.cancelled ?? 0}
            </p>
          </div>
        </section>

        {/* Registrations */}
        <section className="mt-10">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Participants
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                People registered for this event.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() =>
                  router.push(
                    `/organizer/events/${eventId}/check-in`,
                  )
                }
                className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
              >
                📷 Scan QR
              </button>

              <button
                onClick={loadData}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Refresh
              </button>
            </div>
          </div>

          {registrations.length === 0 ? (
            <div className="rounded-xl border bg-white p-12 text-center shadow-sm">
              <h3 className="text-lg font-semibold text-slate-900">
                No registrations yet
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Participants who register for this event will
                appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px]">
                  <thead className="border-b bg-slate-50">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Participant
                      </th>

                      <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Email
                      </th>

                      <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Registered
                      </th>

                      <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Status
                      </th>

                      <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Certificate
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {registrations.map((registration) => {
                      const certificate =
                        generatedCertificates[
                          registration.id
                        ];

                      return (
                        <tr
                          key={registration.id}
                          className="hover:bg-slate-50"
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              {registration.user.avatar ? (
                                <img
                                  src={registration.user.avatar}
                                  alt={registration.user.name}
                                  className="h-10 w-10 rounded-full object-cover"
                                />
                              ) : (
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-700">
                                  {registration.user.name
                                    .charAt(0)
                                    .toUpperCase()}
                                </div>
                              )}

                              <div>
                                <p className="font-medium text-slate-900">
                                  {registration.user.name}
                                </p>

                                <p className="text-xs text-slate-500">
                                  User #{registration.user.id}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-6 py-4 text-sm text-slate-600">
                            {registration.user.email}
                          </td>

                          <td className="px-6 py-4 text-sm text-slate-600">
                            {formatDate(
                              registration.registeredAt,
                            )}
                          </td>

                          <td className="px-6 py-4">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusClasses(
                                registration.status,
                              )}`}
                            >
                              {registration.status}
                            </span>
                          </td>

                          <td className="px-6 py-4">
                            {registration.status !==
                              'ATTENDED' && (
                              <span className="text-sm text-slate-400">
                                Available after check-in
                              </span>
                            )}

                            {registration.status ===
                              'ATTENDED' &&
                              !certificate && (
                                <button
                                  onClick={() =>
                                    generateCertificate(
                                      registration.id,
                                    )
                                  }
                                  disabled={
                                    generatingCertificate ===
                                    registration.id
                                  }
                                  className="rounded-lg bg-purple-600 px-3 py-2 text-sm font-semibold text-white hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                  {generatingCertificate ===
                                  registration.id
                                    ? 'Generating...'
                                    : '🎓 Generate Certificate'}
                                </button>
                              )}

                            {registration.status ===
                              'ATTENDED' &&
                              certificate && (
                                <div>
                                  <p className="text-sm font-semibold text-green-600">
                                    ✓ Generated
                                  </p>

                                  <p className="mt-1 text-xs text-slate-500">
                                    {certificate.certificateNo}
                                  </p>
                                </div>
                              )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}