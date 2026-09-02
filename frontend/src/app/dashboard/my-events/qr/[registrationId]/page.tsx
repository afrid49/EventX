'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { QRCodeCanvas } from 'qrcode.react';
import api from '@/lib/api';

interface EventInfo {
  id: number;
  title: string;
  location?: string | null;
  startDate: string;
  endDate: string;
}

interface Registration {
  id: number;
  status: 'REGISTERED' | 'ATTENDED' | 'CANCELLED';
  registeredAt: string;
  checkInToken: string;
  event: EventInfo;
}

export default function CheckInQRPage() {
  const params = useParams();
  const router = useRouter();

  const registrationId = Number(params.registrationId);

  const [registration, setRegistration] =
    useState<Registration | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadRegistration = async () => {
      try {
        setLoading(true);
        setError('');

        const response =
          await api.get<Registration[]>('/registrations/my');

        const foundRegistration = response.data.find(
          (item) => item.id === registrationId,
        );

        if (!foundRegistration) {
          setError('Registration not found.');
          return;
        }

        setRegistration(foundRegistration);
      } catch (err) {
        console.error(err);
        setError(
          'Unable to load your registration. Please try again.',
        );
      } finally {
        setLoading(false);
      }
    };

    if (!Number.isNaN(registrationId)) {
      loadRegistration();
    } else {
      setError('Invalid registration ID.');
      setLoading(false);
    }
  }, [registrationId]);

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 px-6 py-12">
        <div className="mx-auto flex max-w-2xl justify-center">
          <p className="text-gray-600">
            Loading your QR code...
          </p>
        </div>
      </main>
    );
  }

  if (error || !registration) {
    return (
      <main className="min-h-screen bg-gray-50 px-6 py-12">
        <div className="mx-auto max-w-2xl rounded-2xl bg-white p-8 text-center shadow-sm">
          <div className="text-5xl">⚠️</div>

          <h1 className="mt-4 text-2xl font-bold text-gray-900">
            Unable to Load QR Code
          </h1>

          <p className="mt-2 text-gray-500">
            {error || 'Registration not found.'}
          </p>

          <button
            onClick={() =>
              router.push('/dashboard/my-events')
            }
            className="mt-6 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Back to My Events
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-10">
      <div className="mx-auto max-w-2xl">
        {/* Back button */}
        <button
          onClick={() =>
            router.push('/dashboard/my-events')
          }
          className="mb-6 text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          ← Back to My Events
        </button>

        {/* Main card */}
        <div className="rounded-2xl bg-white p-8 shadow-sm">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900">
              Event Check-in
            </h1>

            <p className="mt-2 text-gray-500">
              Show this QR code to the event organizer at
              the entrance.
            </p>
          </div>

          {/* Event information */}
          <div className="mt-8 rounded-xl bg-gray-50 p-5">
            <h2 className="text-xl font-bold text-gray-900">
              {registration.event.title}
            </h2>

            {registration.event.location && (
              <p className="mt-2 text-sm text-gray-600">
                📍 {registration.event.location}
              </p>
            )}

            <p className="mt-1 text-sm text-gray-600">
              📅{' '}
              {new Date(
                registration.event.startDate,
              ).toLocaleString()}
            </p>
          </div>

          {/* QR Code */}
          <div className="mt-8 flex justify-center">
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <QRCodeCanvas
                value={registration.checkInToken}
                size={280}
                level="H"
                includeMargin
              />
            </div>
          </div>

          {/* Status */}
          <div className="mt-8 text-center">
            {registration.status === 'ATTENDED' ? (
              <div className="rounded-xl bg-green-50 p-4">
                <p className="font-semibold text-green-700">
                  ✓ You have already checked in
                </p>

                <p className="mt-1 text-sm text-green-600">
                  Your attendance has been recorded.
                </p>
              </div>
            ) : registration.status === 'CANCELLED' ? (
              <div className="rounded-xl bg-red-50 p-4">
                <p className="font-semibold text-red-700">
                  This registration has been cancelled.
                </p>
              </div>
            ) : (
              <div className="rounded-xl bg-blue-50 p-4">
                <p className="font-semibold text-blue-700">
                  ✓ Registration confirmed
                </p>

                <p className="mt-1 text-sm text-blue-600">
                  Show this QR code at the event entrance.
                </p>
              </div>
            )}
          </div>

          {/* Token reference */}
          <div className="mt-6 border-t border-gray-100 pt-5 text-center">
            <p className="text-xs text-gray-400">
              Check-in token
            </p>

            <p className="mt-1 break-all font-mono text-xs text-gray-500">
              {registration.checkInToken}
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}