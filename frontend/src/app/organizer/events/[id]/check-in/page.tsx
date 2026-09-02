'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';

interface Participant {
  id: number;
  name: string;
  email: string;
  avatar?: string | null;
}

interface EventInfo {
  id: number;
  title: string;
  startDate: string;
  endDate: string;
}

interface CheckInRegistration {
  id: number;
  status: 'REGISTERED' | 'ATTENDED' | 'CANCELLED';
  registeredAt: string;
  participant: Participant;
  event: EventInfo;
}

interface CheckInResponse {
  message: string;
  alreadyAttended: boolean;
  registration: CheckInRegistration;
}

export default function CheckInPage() {
  const params = useParams();
  const router = useRouter();

  const eventId = Number(params.id);

  const scannerRef = useRef<any>(null);
  const scanningRef = useRef(false);
  const processingRef = useRef(false);

  const [scannerReady, setScannerReady] = useState(false);
  const [scanning, setScanning] = useState(false);

  const [result, setResult] =
    useState<CheckInResponse | null>(null);

  const [error, setError] = useState('');
  const [cameraError, setCameraError] = useState('');

  useEffect(() => {
    if (!eventId || Number.isNaN(eventId)) {
      setError('Invalid event ID.');
      return;
    }

    startScanner();

    return () => {
      stopScanner();
    };
  }, [eventId]);

  async function startScanner() {
    try {
      setError('');
      setCameraError('');
      setResult(null);

      if (scanningRef.current) {
        return;
      }

      const { Html5Qrcode } =
        await import('html5-qrcode');

      const scanner = new Html5Qrcode(
        'qr-reader',
      );

      scannerRef.current = scanner;
      scanningRef.current = true;
      processingRef.current = false;

      setScannerReady(true);
      setScanning(true);

      await scanner.start(
        {
          facingMode: 'environment',
        },
        {
          fps: 10,
          qrbox: {
            width: 250,
            height: 250,
          },
          aspectRatio: 1,
        },
        async (decodedText: string) => {
          if (processingRef.current) {
            return;
          }

          processingRef.current = true;

          await handleScan(decodedText);
        },
        () => {
          // Normal QR decode failures are ignored.
        },
      );
    } catch (err: any) {
      console.error('Scanner error:', err);

      scanningRef.current = false;
      setScanning(false);
      setScannerReady(false);

      setCameraError(
        err?.message ||
          'Unable to access the camera. Please allow camera permission and try again.',
      );
    }
  }

  async function stopScanner() {
    const scanner = scannerRef.current;

    if (!scanner) {
      return;
    }

    try {
      if (scanningRef.current) {
        await scanner.stop();
      }
    } catch (err) {
      console.error(
        'Failed to stop scanner:',
        err,
      );
    }

    try {
      await scanner.clear();
    } catch (err) {
      console.error(
        'Failed to clear scanner:',
        err,
      );
    }

    scannerRef.current = null;
    scanningRef.current = false;

    setScanning(false);
    setScannerReady(false);
  }

  async function handleScan(token: string) {
    try {
      setError('');
      setCameraError('');

      await stopScanner();

      const response =
        await api.post<CheckInResponse>(
          '/registrations/check-in',
          {
            token,
          },
        );

      setResult(response.data);
    } catch (err: any) {
      console.error(
        'Check-in error:',
        err,
      );

      const message =
        err?.response?.data?.message ||
        'Failed to check in participant.';

      setError(message);

      processingRef.current = false;

      setTimeout(() => {
        startScanner();
      }, 1000);
    }
  }

  async function scanAnother() {
    processingRef.current = false;

    setResult(null);
    setError('');
    setCameraError('');

    await startScanner();
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleString(
      'en-US',
      {
        dateStyle: 'medium',
        timeStyle: 'short',
      },
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <div>
            <p className="text-sm font-medium text-blue-600">
              EventX
            </p>

            <h1 className="text-2xl font-bold text-slate-900">
              QR Check-In
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Scan a participant's QR code to mark
              attendance.
            </p>
          </div>

          <button
            onClick={() =>
              router.push(
                `/organizer/events/${eventId}/registrations`,
              )
            }
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            ← Registrations
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="mx-auto max-w-5xl px-6 py-8">

        {/* Error */}
        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Camera Error */}
        {cameraError && (
          <div className="mb-6 rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
            <p className="font-semibold">
              Camera unavailable
            </p>

            <p className="mt-1">
              {cameraError}
            </p>

            <button
              onClick={scanAnother}
              className="mt-3 rounded-lg bg-yellow-600 px-4 py-2 text-sm font-semibold text-white hover:bg-yellow-700"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Scanner */}
        {!result && (
          <section className="rounded-2xl border bg-white p-6 shadow-sm">
            <div className="mb-6 text-center">
              <h2 className="text-xl font-bold text-slate-900">
                Scan Participant QR
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Point the camera at the participant's
                EventX QR code.
              </p>
            </div>

            <div className="mx-auto max-w-md overflow-hidden rounded-2xl border bg-black">
              <div
                id="qr-reader"
                className="w-full"
              />
            </div>

            {scanning && (
              <div className="mt-5 flex items-center justify-center gap-2 text-sm text-green-600">
                <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />

                Camera is scanning...
              </div>
            )}

            {!scannerReady &&
              !cameraError && (
                <p className="mt-5 text-center text-sm text-slate-500">
                  Starting camera...
                </p>
              )}
          </section>
        )}

        {/* Successful Check-In */}
        {result && (
          <section className="mx-auto max-w-lg">
            <div
              className={`rounded-2xl border p-8 text-center shadow-sm ${
                result.alreadyAttended
                  ? 'border-blue-200 bg-blue-50'
                  : 'border-green-200 bg-green-50'
              }`}
            >
              {/* Icon */}
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white text-3xl shadow-sm">
                {result.alreadyAttended
                  ? '✓'
                  : '🎉'}
              </div>

              {/* Title */}
              <h2 className="mt-5 text-2xl font-bold text-slate-900">
                {result.alreadyAttended
                  ? 'Already Checked In'
                  : 'Check-In Successful'}
              </h2>

              <p className="mt-2 text-sm text-slate-600">
                {result.message}
              </p>

              {/* Participant Information */}
              <div className="mt-6 rounded-xl bg-white p-5 text-left shadow-sm">
                <div className="flex items-center gap-4">
                  {result.registration.participant
                    .avatar ? (
                    <img
                      src={
                        result.registration
                          .participant.avatar
                      }
                      alt={
                        result.registration
                          .participant.name
                      }
                      className="h-14 w-14 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-lg font-bold text-blue-700">
                      {result.registration.participant.name
                        .charAt(0)
                        .toUpperCase()}
                    </div>
                  )}

                  <div>
                    <p className="text-lg font-semibold text-slate-900">
                      {
                        result.registration
                          .participant.name
                      }
                    </p>

                    <p className="text-sm text-slate-500">
                      {
                        result.registration
                          .participant.email
                      }
                    </p>
                  </div>
                </div>

                {/* Event Information */}
                <div className="mt-5 border-t pt-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Event
                  </p>

                  <p className="mt-1 font-semibold text-slate-900">
                    {result.registration.event.title}
                  </p>

                  <p className="mt-2 text-sm text-slate-500">
                    Status:{' '}
                    <span className="font-semibold text-blue-600">
                      {result.registration.status}
                    </span>
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    Registered:{' '}
                    {formatDate(
                      result.registration
                        .registeredAt,
                    )}
                  </p>
                </div>
              </div>

              {/* Buttons */}
              <div className="mt-6 flex gap-3">
                <button
                  onClick={scanAnother}
                  className="flex-1 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  📷 Scan Another
                </button>

                <button
                  onClick={() =>
                    router.push(
                      `/organizer/events/${eventId}/registrations`,
                    )
                  }
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  View Participants
                </button>
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}