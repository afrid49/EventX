
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import type { Html5Qrcode } from 'html5-qrcode';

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

interface ApiErrorResponse {
  message?: string | string[];
}

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
};

const scannerCss = `
  #qr-reader {
    width: 100% !important;
    height: 100% !important;
    border: none !important;
  }

  #qr-reader video {
    display: block !important;
    width: 100% !important;
    height: 100% !important;
    border-radius: 0 !important;
    object-fit: cover !important;
  }

  #qr-reader__scan_region {
    background: transparent !important;
  }

  #qr-reader__scan_region img,
  #qr-reader__dashboard,
  #qr-reader__header_message,
  #qr-reader__status_span,
  #qr-reader__filescan_input,
  #qr-reader canvas,
  #qr-reader img[alt="Info icon"] {
    display: none !important;
  }

  #qr-shaded-region {
    border-width: 0 !important;
  }
`;

function getErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (
      error as {
        response?: {
          data?: ApiErrorResponse;
        };
      }
    ).response;

    const message = response?.data?.message;

    if (Array.isArray(message)) {
      return message.join(', ');
    }

    if (typeof message === 'string' && message.trim()) {
      return message;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'An unexpected error occurred. Please try again.';
}

function formatDate(date: string): string {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Unavailable';
  }

  return parsedDate.toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export default function CheckInPage() {
  const params = useParams<Record<string, string | string[]>>();

  const rawEventId = params.id ?? params.eventId;
  const eventId = Number(
    Array.isArray(rawEventId) ? rawEventId[0] : rawEventId,
  );

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scanningRef = useRef(false);
  const processingRef = useRef(false);
  const startingRef = useRef(false);
  const mountedRef = useRef(false);

  const lifecycleRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleScanRef = useRef<(token: string) => Promise<void>>(
    async () => {},
  );

  const [scannerStarting, setScannerStarting] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<CheckInResponse | null>(null);
  const [error, setError] = useState('');
  const [cameraError, setCameraError] = useState('');

  const clearRetryTimer = useCallback(() => {
    if (retryTimerRef.current !== null) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const disposeScanner = useCallback(async (scanner: Html5Qrcode) => {
    try {
      if (scanner.isScanning) {
        await scanner.stop();
      }
    } catch (error) {
      console.error('Failed to stop QR scanner:', error);
    }

    try {
      scanner.clear();
    } catch (error) {
      console.error('Failed to clear QR scanner:', error);
    }
  }, []);

  const stopScanner = useCallback(
    async (updateState = true) => {
      lifecycleRef.current += 1;

      const scanner = scannerRef.current;

      scannerRef.current = null;
      scanningRef.current = false;
      startingRef.current = false;

      if (updateState && mountedRef.current) {
        setScanning(false);
        setScannerStarting(false);
      }

      if (scanner) {
        await disposeScanner(scanner);
      }
    },
    [disposeScanner],
  );

  const startScanner = useCallback(async () => {
    if (!mountedRef.current) return;

    if (!Number.isSafeInteger(eventId) || eventId <= 0) {
      setError('Invalid event ID.');
      return;
    }

    if (scannerRef.current || startingRef.current) {
      return;
    }

    clearRetryTimer();

    const lifecycle = ++lifecycleRef.current;

    startingRef.current = true;
    scanningRef.current = false;

    setScannerStarting(true);
    setScanning(false);
    setCameraError('');

    let scanner: Html5Qrcode | null = null;

    try {
      const { Html5Qrcode } = await import('html5-qrcode');

      if (
        lifecycle !== lifecycleRef.current ||
        !mountedRef.current
      ) {
        return;
      }

      const element = document.getElementById('qr-reader');

      if (!element) {
        throw new Error('QR scanner element could not be initialized.');
      }

      scanner = new Html5Qrcode('qr-reader');
      scannerRef.current = scanner;

      processingRef.current = false;

      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: {
            width: 250,
            height: 250,
          },
          aspectRatio: 1,
        },
        async (decodedText: string) => {
          if (
            lifecycle !== lifecycleRef.current ||
            processingRef.current ||
            !mountedRef.current
          ) {
            return;
          }

          const token = decodedText.trim();

          if (!token) return;

          processingRef.current = true;
          setProcessing(true);

          await handleScanRef.current(token);
        },
        () => {},
      );

      if (
        lifecycle !== lifecycleRef.current ||
        !mountedRef.current
      ) {
        await disposeScanner(scanner);
        return;
      }

      scanningRef.current = true;
      setScannerStarting(false);
      setScanning(true);
    } catch (error) {
      if (scanner) {
        if (scannerRef.current === scanner) {
          scannerRef.current = null;
        }

        await disposeScanner(scanner);
      }

      if (
        lifecycle !== lifecycleRef.current ||
        !mountedRef.current
      ) {
        return;
      }

      console.error('QR scanner initialization failed:', error);

      scanningRef.current = false;
      setScanning(false);
      setScannerStarting(false);
      setCameraError(
        getErrorMessage(error) ||
          'Unable to access the camera. Please allow camera permission and try again.',
      );
    } finally {
      if (lifecycle === lifecycleRef.current) {
        startingRef.current = false;
      }
    }
  }, [clearRetryTimer, disposeScanner, eventId]);

  const handleScan = useCallback(
    async (token: string) => {
      await stopScanner();

      if (!mountedRef.current) return;

      try {
        setError('');
        setCameraError('');

        const response = await api.post<CheckInResponse>(
          '/registrations/check-in',
          {
            token,
            eventId,
          },
        );

        if (
          response.data.registration.event.id !== eventId
        ) {
          throw new Error(
            'This QR code does not belong to this event.',
          );
        }

        if (!mountedRef.current) return;

        setResult(response.data);
        setProcessing(false);
      } catch (error) {
        if (!mountedRef.current) return;

        console.error('Check-in request failed:', error);

        setError(getErrorMessage(error));
        processingRef.current = false;
        setProcessing(false);

        clearRetryTimer();

        retryTimerRef.current = setTimeout(() => {
          retryTimerRef.current = null;

          if (mountedRef.current) {
            void startScanner();
          }
        }, 1200);
      }
    },
    [clearRetryTimer, eventId, startScanner, stopScanner],
  );

  handleScanRef.current = handleScan;

  const scanAnother = useCallback(async () => {
    clearRetryTimer();

    processingRef.current = false;

    setResult(null);
    setError('');
    setCameraError('');
    setProcessing(false);

    await startScanner();
  }, [clearRetryTimer, startScanner]);

  useEffect(() => {
    mountedRef.current = true;

    if (!Number.isSafeInteger(eventId) || eventId <= 0) {
      setError('Invalid event ID.');
    } else {
      void startScanner();
    }

    return () => {
      mountedRef.current = false;
      clearRetryTimer();
      void stopScanner(false);
    };
  }, [eventId, startScanner, stopScanner, clearRetryTimer]);

  const isAlready = result?.alreadyAttended ?? false;

  return (
    <div className="eventx">
      <style dangerouslySetInnerHTML={{ __html: scannerCss }} />

      <header className="fade-up mb-8">
        <Link
          href={`/organizer/events/${eventId}/registrations`}
          className="group inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-slate-900"
        >
          <span
            aria-hidden="true"
            className="transition-transform duration-200 group-hover:-translate-x-0.5"
          >
            ←
          </span>
          Back to registrations
        </Link>

        <h1
          className="mt-4 text-3xl leading-tight tracking-[-.04em] text-slate-900 sm:text-4xl"
          style={display}
        >
          QR check-in
        </h1>

      </header>

      <div className="mx-auto max-w-3xl">
        {error && (
          <div
            role="alert"
            className="fade-up-1 mb-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800"
          >
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-100 text-[10px] font-bold text-rose-600">
              !
            </span>
            <span>{error}</span>
          </div>
        )}

        {cameraError && !result && (
          <div className="fade-up-1 mb-6 rounded-3xl border border-amber-200 bg-amber-50 p-6 sm:p-7">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-700">
                !
              </span>

              <div className="flex-1">
                <p className="text-sm font-semibold text-amber-900">
                  Camera unavailable
                </p>

                <p className="mt-2 text-sm leading-6 text-amber-800">
                  {cameraError}
                </p>

                <p className="mt-2 text-xs leading-5 text-amber-700/80">
                  Check that your browser has camera permission and
                  that you&apos;re serving over HTTPS or localhost.
                </p>

                <button
                  type="button"
                  onClick={() => void scanAnother()}
                  className="btn btn-secondary btn-sm mt-5"
                >
                  Try again <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {!result && (
          <div className="fade-up-1 rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className={`inline-flex h-2 w-2 rounded-full ${
                    scanning
                      ? 'bg-emerald-500'
                      : cameraError
                        ? 'bg-rose-500'
                        : 'bg-slate-300'
                  }`}
                />

                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-600">
                  {scanning
                    ? 'Scanning'
                    : cameraError
                      ? 'Offline'
                      : processing
                        ? 'Processing'
                        : scannerStarting
                          ? 'Starting'
                          : 'Ready'}
                </span>
              </div>

              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                EventX · QR
              </span>
            </div>

            <div className="relative mx-auto w-full max-w-sm px-5 py-6">
              <div className="relative mx-auto aspect-square w-full max-w-xs overflow-hidden rounded-xl bg-slate-900">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-3 z-20 h-5 w-5 border-l-2 border-t-2 border-indigo-400"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-3 z-20 h-5 w-5 border-r-2 border-t-2 border-indigo-400"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-3 left-3 z-20 h-5 w-5 border-b-2 border-l-2 border-cyan-400"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-3 right-3 z-20 h-5 w-5 border-b-2 border-r-2 border-cyan-400"
                />

                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-6 w-px -translate-x-1/2 -translate-y-1/2 bg-indigo-300/60"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-px w-6 -translate-x-1/2 -translate-y-1/2 bg-indigo-300/60"
                />

                {scanning && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
                  >
                    <div className="eventx-scanline absolute inset-x-0 h-14 bg-[linear-gradient(180deg,transparent,rgba(79,70,229,0.35),transparent)]" />
                  </div>
                )}

                <div id="qr-reader" className="h-full w-full" />
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                {scanning
                  ? 'Camera ready'
                  : cameraError
                    ? 'Camera unavailable'
                    : 'Starting camera…'}
              </span>

              {scanning && (
                <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600">
                  <span
                    aria-hidden="true"
                    className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-500"
                  />
                  Live
                </span>
              )}
            </div>
          </div>
        )}

        {!result && (
          <p className="mt-5 text-center text-sm text-slate-500">
            Position the QR code inside the frame. It will detect
            automatically.
          </p>
        )}

        {result && (
          <div className="fade-up-1">
            <div className="mb-6 flex justify-center">
              <div
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
                  isAlready
                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`inline-flex h-1.5 w-1.5 rounded-full ${
                    isAlready ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                />

                {isAlready ? 'Duplicate scan' : 'Checked in'}
              </div>
            </div>

            <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-200 px-6 py-8 sm:px-8 sm:py-10">
                <div className="flex flex-col items-center text-center">
                  {result.registration.participant.avatar ? (
                    <img
                      src={result.registration.participant.avatar}
                      alt={result.registration.participant.name}
                      className="h-20 w-20 rounded-full border border-slate-200 object-cover"
                    />
                  ) : (
                    <div
                      className={`flex h-20 w-20 items-center justify-center rounded-full text-2xl font-black ${
                        isAlready
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                      style={display}
                    >
                      {result.registration.participant.name
                        .charAt(0)
                        .toUpperCase()}
                    </div>
                  )}

                  <h2
                    className="mt-5 text-2xl tracking-[-.02em] text-slate-900"
                    style={display}
                  >
                    {result.registration.participant.name}
                  </h2>

                  <p className="mt-1 text-sm text-slate-600">
                    {result.registration.participant.email}
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-x-6 gap-y-6 px-6 py-7 sm:px-8">
                <div className="col-span-2">
                  <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Event
                  </dt>

                  <dd
                    className="mt-1.5 text-base leading-snug tracking-[-.01em] text-slate-900"
                    style={display}
                  >
                    {result.registration.event.title}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Status
                  </dt>

                  <dd className="mt-1.5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                        result.registration.status === 'ATTENDED'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-amber-200 bg-amber-50 text-amber-700'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          result.registration.status === 'ATTENDED'
                            ? 'bg-emerald-500'
                            : 'bg-amber-500'
                        }`}
                      />

                      {result.registration.status}
                    </span>
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Registered
                  </dt>

                  <dd className="mt-1.5 text-sm font-semibold text-slate-900">
                    {formatDate(result.registration.registeredAt)}
                  </dd>
                </div>
              </dl>

              <div className="border-t border-slate-200 bg-slate-50 px-6 py-4 text-center sm:px-8">
                <p className="text-sm text-slate-600">
                  {result.message}
                </p>
              </div>
            </article>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={() => void scanAnother()}
                className="btn btn-primary"
              >
                Scan another <span aria-hidden="true">→</span>
              </button>

              <Link
                href={`/organizer/events/${eventId}/registrations`}
                className="btn btn-secondary"
              >
                View registrations
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
