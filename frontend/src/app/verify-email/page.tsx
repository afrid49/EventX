
'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type { AxiosResponse } from 'axios';
import api from '@/lib/api';

type VerificationStatus = 'loading' | 'success' | 'error';

type VerificationResponse = {
  message?: string;
};

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [status, setStatus] = useState<VerificationStatus>('loading');
  const [message, setMessage] = useState(
    'Verifying your email address...',
  );
  const [retryCount, setRetryCount] = useState(0);

  const verificationRequest = useRef<
    Promise<AxiosResponse<VerificationResponse>> | null
  >(null);

  useEffect(() => {
    let active = true;

    if (!token) {
      setStatus('error');
      setMessage('The verification link is invalid or missing its token.');
      return;
    }

    setStatus('loading');
    setMessage('Verifying your email address...');

    const request =
      verificationRequest.current ??
      (verificationRequest.current = api.post<VerificationResponse>(
        '/auth/verify-email',
        { token },
      ));

    const verifyEmail = async () => {
      try {
        const response = await request;

        if (!active) return;

        setStatus('success');
        setMessage(
          response.data?.message ||
            'Your email address has been verified successfully.',
        );
      } catch (error: unknown) {
        if (!active) return;

        const responseMessage =
          typeof error === 'object' &&
          error !== null &&
          'response' in error
            ? (
                error as {
                  response?: {
                    data?: { message?: string | string[] };
                  };
                }
              ).response?.data?.message
            : undefined;

        setStatus('error');
        setMessage(
          Array.isArray(responseMessage)
            ? responseMessage.join(', ')
            : responseMessage ||
                'Verification failed. Your link may have expired or already been used.',
        );
      }
    };

    void verifyEmail();

    return () => {
      active = false;
    };
  }, [token, retryCount]);

  const retryVerification = () => {
    verificationRequest.current = null;
    setStatus('loading');
    setMessage('Trying to verify your email again...');
    setRetryCount((count) => count + 1);
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080812] px-5 py-12 text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(110,65,220,0.20),transparent_45%)]" />

      <section className="relative w-full max-w-md rounded-2xl border border-white/10 bg-[#11111f]/90 p-8 text-center shadow-2xl shadow-purple-950/20 backdrop-blur-xl">
        <div className="mb-6 flex justify-center">
          <div
            className={`flex h-16 w-16 items-center justify-center rounded-full border text-2xl ${
              status === 'success'
                ? 'border-emerald-400/30 bg-emerald-400/10'
                : status === 'error'
                  ? 'border-red-400/30 bg-red-400/10'
                  : 'border-purple-400/30 bg-purple-400/10'
            }`}
          >
            {status === 'loading' && (
              <span className="h-7 w-7 animate-spin rounded-full border-2 border-purple-300/30 border-t-purple-400" />
            )}

            {status === 'success' && '✓'}
            {status === 'error' && '!'}
          </div>
        </div>

        <h1 className="mb-3 text-2xl font-bold tracking-tight">
          {status === 'loading'
            ? 'Verifying your email'
            : status === 'success'
              ? 'Email verified!'
              : 'Verification failed'}
        </h1>

        <p className="mb-8 text-sm leading-6 text-gray-400">
          {message}
        </p>

        {status === 'success' && (
          <Link
            href="/login"
            className="block w-full rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold transition hover:bg-purple-500"
          >
            Go to Login
          </Link>
        )}

        {status === 'error' && token && (
          <button
            type="button"
            onClick={retryVerification}
            className="mb-3 w-full rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold transition hover:bg-purple-500"
          >
            Try Again
          </button>
        )}

        {status === 'error' && (
          <Link
            href="/login"
            className="block w-full rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-gray-300 transition hover:bg-white/5"
          >
            Back to Login
          </Link>
        )}

        <p className="mt-8 text-xs font-medium tracking-wider text-gray-500">
          EVENTX
        </p>
      </section>
    </main>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#080812] text-gray-400">
          Loading verification page...
        </main>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
