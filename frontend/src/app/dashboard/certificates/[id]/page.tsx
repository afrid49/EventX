'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

import api from '@/lib/api';
import { getUser } from '@/lib/auth';

interface Certificate {
  id: number;
  certificateNo: string;
  issuedAt: string;
  pdfUrl: string | null;

  user: {
    id: number;
    name: string;
    email: string;
  };

  event: {
    id: number;
    title: string;
    description: string;
    location: string | null;
    startDate: string;
    endDate: string;
  };
}

export default function CertificateDetailsPage() {
  const router = useRouter();
  const params = useParams();

  const [certificate, setCertificate] =
    useState<Certificate | null>(null);

  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const certificateId = Number(params.id);

  useEffect(() => {
    const currentUser = getUser();

    if (!currentUser) {
      router.push('/login');
      return;
    }

    async function loadCertificate() {
      try {
        const response =
          await api.get<Certificate>(
            `/certificates/${certificateId}`,
          );

        setCertificate(response.data);
      } catch (error) {
        console.error(
          'Failed to load certificate:',
          error,
        );
      } finally {
        setLoading(false);
      }
    }

    if (!Number.isNaN(certificateId)) {
      loadCertificate();
    } else {
      setLoading(false);
    }
  }, [certificateId, router]);

  async function downloadCertificate() {
    try {
      setDownloading(true);

      const response = await api.get(
        `/certificates/${certificateId}/pdf`,
        {
          responseType: 'blob',
        },
      );

      const url = window.URL.createObjectURL(
        response.data,
      );

      const link = document.createElement('a');

      link.href = url;
      link.download = `certificate-${certificateId}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error(
        'Failed to download certificate:',
        error,
      );

      alert(
        'Failed to download certificate. Please try again.',
      );
    } finally {
      setDownloading(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FBF8F3]">
        <p className="text-[#6B5E80]">Loading certificate…</p>
      </main>
    );
  }

  if (!certificate) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FBF8F3] px-6">
        <div className="rounded-2xl border border-[#DCD3E8] bg-white p-10 text-center">
          <h1
            className="text-xl text-[#1D1330]"
            style={{ fontFamily: 'Fraunces, Georgia, serif' }}
          >
            Certificate not found
          </h1>

          <p className="mt-2 text-sm text-[#6B5E80]">
            This certificate may not exist or you may not have
            permission to view it.
          </p>

          <Link
            href="/dashboard/certificates"
            className="mt-6 inline-block rounded-md bg-[#170B2B] px-5 py-3 text-sm font-semibold text-[#F6F1FF] hover:bg-[#241242]"
          >
            Back to certificates
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FBF8F3]">
      {/* Navbar */}
      <nav className="border-b border-[#DCD3E8] bg-[#FBF8F3]">
        <div className="mx-auto flex max-w-[96rem] items-center justify-between px-8 py-4">
          <Link
            href="/dashboard"
            className="text-xl font-semibold tracking-tight text-[#1D1330]"
            style={{ fontFamily: 'Fraunces, Georgia, serif' }}
          >
            Event<span className="text-[#F2A93B]">X</span>
          </Link>

          <Link
            href="/dashboard/certificates"
            className="text-sm font-semibold text-[#8A5A12] hover:underline"
          >
            ← My certificates
          </Link>
        </div>
      </nav>

      {/* Certificate */}
      <section className="mx-auto max-w-5xl px-6 py-12">
        <div className="overflow-hidden rounded-lg bg-[#FBF8F3] shadow-xl shadow-black/10">
          <div className="border-[10px] border-double border-[#170B2B] p-6 sm:p-10">
            <div className="relative border border-[#C9BEDD] px-6 py-14 text-center sm:px-12">
              {/* Corner flourishes */}
              {[
                'left-0 top-0 border-l border-t',
                'right-0 top-0 border-r border-t',
                'left-0 bottom-0 border-l border-b',
                'right-0 bottom-0 border-r border-b',
              ].map((pos) => (
                <span
                  key={pos}
                  aria-hidden
                  className={`absolute h-5 w-5 border-[#F2A93B] ${pos}`}
                  style={{ margin: '-1px' }}
                />
              ))}

              {/* EventX */}
              <p className="text-sm font-medium uppercase tracking-[0.3em] text-[#8A5A12]">
                EventX
              </p>

              {/* Title */}
              <h1
                className="mt-6 text-3xl leading-tight text-[#1D1330] sm:text-5xl"
                style={{ fontFamily: 'Fraunces, Georgia, serif' }}
              >
                Certificate of Participation
              </h1>

              <p className="mx-auto mt-7 max-w-xl text-[#6B5E80]">
                This certificate is proudly presented to
              </p>

              {/* Participant */}
              <h2
                className="mt-4 text-3xl text-[#8A5A12] sm:text-4xl"
                style={{ fontFamily: 'Fraunces, Georgia, serif' }}
              >
                {certificate.user?.name || 'Participant'}
              </h2>

              <p className="mx-auto mt-5 max-w-2xl text-[#6B5E80]">
                for successfully attending and participating in
              </p>

              {/* Event */}
              <h3
                className="mt-4 text-2xl text-[#1D1330] sm:text-3xl"
                style={{ fontFamily: 'Fraunces, Georgia, serif' }}
              >
                {certificate.event?.title || 'Event'}
              </h3>

              {/* Event Information */}
              <div className="mx-auto mt-8 max-w-xl space-y-2 text-sm text-[#8A7D99]">
                <p>
                  Event date:{' '}
                  <span className="font-semibold text-[#1D1330]">
                    {certificate.event?.startDate
                      ? new Date(
                          certificate.event.startDate,
                        ).toLocaleDateString()
                      : 'N/A'}
                  </span>
                </p>

                <p>
                  Location:{' '}
                  <span className="font-semibold text-[#1D1330]">
                    {certificate.event?.location || 'Location TBA'}
                  </span>
                </p>
              </div>

              {/* Signature / Seal / Issue date */}
              <div className="mt-14 flex flex-col items-center justify-center gap-10 sm:flex-row sm:items-end sm:justify-between">
                <div className="text-center sm:text-left">
                  <div className="mx-auto mb-2 w-48 border-t border-[#C9BEDD] sm:mx-0" />
                  <p className="text-sm font-semibold text-[#1D1330]">
                    Event organizer
                  </p>
                  <p className="text-xs text-[#8A7D99]">
                    EventX Organizer
                  </p>
                </div>

                {/* Seal */}
                <div
                  className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full text-xs font-semibold uppercase tracking-wide text-[#F6F1FF]"
                  style={{
                    background:
                      'radial-gradient(circle at 35% 30%, #F2A93B, #C9821F 70%)',
                  }}
                  aria-hidden
                >
                  <span className="rotate-[-8deg]">EventX</span>
                </div>

                <div className="text-center sm:text-right">
                  <div className="mx-auto mb-2 w-48 border-t border-[#C9BEDD] sm:ml-auto sm:mr-0" />
                  <p className="text-sm font-semibold text-[#1D1330]">
                    Issued date
                  </p>
                  <p className="text-xs text-[#8A7D99]">
                    {new Date(certificate.issuedAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {/* Certificate Number */}
              <div className="mt-10">
                <p className="text-xs uppercase tracking-wider text-[#A398B3]">
                  Certificate number
                </p>
                <p className="mt-1 font-mono text-sm font-semibold text-[#6B5E80]">
                  {certificate.certificateNo}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            onClick={downloadCertificate}
            disabled={downloading}
            className="rounded-md bg-[#170B2B] px-6 py-3 text-sm font-semibold text-[#F6F1FF] transition hover:bg-[#241242] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {downloading ? 'Preparing PDF…' : 'Download certificate PDF'}
          </button>

          <Link
            href="/dashboard/certificates"
            className="rounded-md border border-[#DCD3E8] bg-white px-6 py-3 text-center text-sm font-semibold text-[#1D1330] transition hover:bg-[#F5F1FA]"
          >
            Back to my certificates
          </Link>
        </div>
      </section>
    </main>
  );
}