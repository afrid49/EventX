'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import api from '@/lib/api';

import {
  Organization,
  getActiveOrganizationId,
  getOrganizations,
  isAuthenticated,
} from '@/lib/auth';

interface CreateEventForm {
  title: string;
  description: string;
  location: string;
  image: string;
  startDate: string;
  endDate: string;
  organizationId: string;
}

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
};

const globalCss = `
  @keyframes aurora {
    0%,100% { transform: translate3d(0,0,0) scale(1); }
    35%     { transform: translate3d(7%,-5%,0) scale(1.12); }
    70%     { transform: translate3d(-5%,6%,0) scale(.94); }
  }

  @keyframes drift {
    0%,100% { transform: translate3d(0,0,0) scale(1); }
    50%     { transform: translate3d(5%,-4%,0) scale(1.08); }
  }

  @keyframes driftReverse {
    0%,100% { transform: translate3d(0,0,0) scale(1); }
    50%     { transform: translate3d(-5%,4%,0) scale(1.08); }
  }

  @keyframes orbit {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
  }

  @keyframes pulseGlow {
    0%, 100% { opacity: .35; transform: scale(1); }
    50%      { opacity: .9;  transform: scale(1.5); }
  }

  @keyframes shimmerSweep {
    0%   { transform: translateX(-130%); }
    100% { transform: translateX(130%); }
  }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(14px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .fade-up   { animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) both; }
  .fade-up-1 { animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) .08s both; }
  .fade-up-2 { animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) .16s both; }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: .001ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: .001ms !important;
    }
  }
`;

function Arrow() {
  return (
    <span
      aria-hidden
      className="transition-transform duration-300 group-hover:translate-x-1"
    >
      ↗
    </span>
  );
}

export default function CreateEventPage() {
  const router = useRouter();

  const [organizations, setOrganizations] = useState<Organization[]>([]);

  const [form, setForm] = useState<CreateEventForm>({
    title: '',
    description: '',
    location: '',
    image: '',
    startDate: '',
    endDate: '',
    organizationId: '',
  });

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace('/login');
      return;
    }

    loadOrganizations();
  }, [router]);

  const loadOrganizations = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await api.get<Organization[]>(
        '/organizations/my',
      );

      const fetchedOrganizations = response.data;

      setOrganizations(fetchedOrganizations);

      const activeId = getActiveOrganizationId();

      const selectedOrganization =
        fetchedOrganizations.find(
          (organization) => organization.id === activeId,
        ) ?? fetchedOrganizations[0];

      if (selectedOrganization) {
        setForm((current) => ({
          ...current,
          organizationId: String(selectedOrganization.id),
        }));
      }
    } catch (err: unknown) {
      console.error('Failed to load organizations:', err);
      setError('Unable to load your organizations.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (
    field: keyof CreateEventForm,
    value: string,
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    if (error) setError('');
    if (success) setSuccess('');
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setError('');
    setSuccess('');

    const title = form.title.trim();
    const description = form.description.trim();
    const location = form.location.trim();
    const image = form.image.trim();

    if (!title) {
      setError('Please enter an event title.');
      return;
    }

    if (!description) {
      setError('Please enter an event description.');
      return;
    }

    if (!form.startDate) {
      setError('Please select a start date and time.');
      return;
    }

    if (!form.endDate) {
      setError('Please select an end date and time.');
      return;
    }

    if (!form.organizationId) {
      setError('Please select an organization.');
      return;
    }

    const startDate = new Date(form.startDate);
    const endDate = new Date(form.endDate);

    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime())
    ) {
      setError('Invalid event date.');
      return;
    }

    if (startDate <= new Date()) {
      setError('Event start date must be in the future.');
      return;
    }

    if (endDate <= startDate) {
      setError('End date must be after start date.');
      return;
    }

    try {
      setSubmitting(true);

      const response = await api.post('/events', {
        title,
        description,
        location: location || undefined,
        image: image || undefined,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        organizationId: Number(form.organizationId),
      });

      setSuccess('Event created successfully.');

      const createdEvent = response.data;

      setTimeout(() => {
        router.push(`/organizer/events/${createdEvent.id}`);
      }, 700);
    } catch (err: unknown) {
      console.error('Failed to create event:', err);

      if (
        typeof err === 'object' &&
        err !== null &&
        'response' in err
      ) {
        const axiosError = err as {
          response?: {
            data?: {
              message?: string | string[];
            };
          };
        };

        const message = axiosError.response?.data?.message;

        if (Array.isArray(message)) {
          setError(message.join(', '));
        } else if (message) {
          setError(message);
        } else {
          setError('Unable to create the event.');
        }
      } else {
        setError('Unable to connect to the EventX server.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  /* ============================================================
     LOADING
  ============================================================ */

  if (loading) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#03040B] text-white">
        <style dangerouslySetInnerHTML={{ __html: globalCss }} />

        <div
          aria-hidden
          className="absolute left-1/2 top-1/2 h-[32rem] w-[32rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(34,211,238,.08),transparent_65%)] blur-3xl"
        />

        <div className="relative flex flex-col items-center gap-7">
          <div className="relative h-14 w-14">
            <span className="absolute inset-0 rounded-full border border-white/[.08]" />
            <span className="absolute inset-0 animate-spin rounded-full border border-transparent border-t-cyan-300 border-r-violet-500" />
            <span className="absolute inset-2 rounded-full border border-violet-400/20" />
            <span className="absolute inset-5 rounded-full bg-cyan-300 shadow-[0_0_20px_rgba(103,232,249,.8)]" />
          </div>

          <p className="font-mono text-[9px] font-bold uppercase tracking-[.45em] text-white/40">
            Preparing workspace
          </p>
        </div>
      </main>
    );
  }

  /* ============================================================
     MAIN
  ============================================================ */

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#03040B] text-white antialiased selection:bg-cyan-300/30 selection:text-white">
      <style dangerouslySetInnerHTML={{ __html: globalCss }} />

      {/* Ambient background */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-10%,rgba(82,42,180,.28),transparent_38%),radial-gradient(circle_at_8%_30%,rgba(0,221,255,.10),transparent_25%),radial-gradient(circle_at_92%_65%,rgba(255,90,156,.09),transparent_25%)]" />

        <div
          className="absolute -left-64 -top-64 h-[46rem] w-[46rem] rounded-full bg-[radial-gradient(circle,rgba(34,211,238,.10),transparent_68%)] blur-3xl"
          style={{ animation: 'drift 30s ease-in-out infinite' }}
        />

        <div
          className="absolute -right-72 top-[18%] h-[44rem] w-[44rem] rounded-full bg-[radial-gradient(circle,rgba(139,92,246,.10),transparent_68%)] blur-3xl"
          style={{
            animation: 'driftReverse 36s ease-in-out infinite',
          }}
        />

        <div className="absolute inset-0 opacity-[.11] [background-image:linear-gradient(rgba(255,255,255,.12)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_at_top,#000_10%,transparent_72%)]" />

        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_0%,rgba(3,4,11,.2)_45%,#03040B_100%)]" />

        <div className="absolute inset-0 opacity-[.025] [background-image:repeating-linear-gradient(0deg,#fff_0_1px,transparent_1px_5px)]" />
      </div>

      {/* ============================================================
          HEADER
      ============================================================ */}

      <header className="sticky top-0 z-50 px-4 pt-4 sm:px-8">
        <nav className="mx-auto flex max-w-7xl items-center justify-between rounded-2xl border border-white/10 bg-[#070914]/75 px-4 py-3 shadow-[0_20px_70px_-30px_rgba(0,0,0,.9)] backdrop-blur-2xl sm:px-6">
          <a
            href="/"
            className="group flex items-center gap-2"
            style={display}
          >
            <span className="relative grid h-9 w-9 place-items-center overflow-hidden rounded-xl border border-cyan-300/25 bg-cyan-300/10 shadow-[0_0_25px_rgba(34,211,238,.15)]">
              <span
                className="absolute inset-0 bg-[conic-gradient(from_0deg,transparent,#67e8f9,transparent_35%)] opacity-60"
                style={{ animation: 'orbit 5s linear infinite' }}
              />

              <span className="relative text-sm font-black text-cyan-200">
                X
              </span>
            </span>

            <span className="text-xl font-black tracking-[-.04em]">
              Event<span className="text-cyan-300">X</span>
            </span>

            <span className="ml-1 hidden rounded-full border border-cyan-300/25 bg-cyan-300/[.06] px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[.3em] text-cyan-200/70 sm:block">
              Organizer
            </span>
          </a>

          <button
            type="button"
            onClick={() => router.push('/organizer/events')}
            className="group inline-flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[.3em] text-white/45 transition hover:text-white"
          >
            <span className="transition-transform duration-300 group-hover:-translate-x-1">
              ←
            </span>
            Back to events
          </button>
        </nav>
      </header>

      {/* ============================================================
          CONTENT
      ============================================================ */}

      <div className="relative z-10 mx-auto max-w-4xl px-5 py-12 sm:px-8">
        {/* ---------- HERO ---------- */}
        <section className="fade-up mb-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/[.06] px-3 py-1.5 backdrop-blur-md">
            <span className="relative flex h-1.5 w-1.5">
              <span
                aria-hidden
                className="absolute inset-0 rounded-full bg-cyan-300"
                style={{
                  animation: 'pulseGlow 2s ease-in-out infinite',
                }}
              />
              <span className="relative h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(103,232,249,.9)]" />
            </span>

            <span className="font-mono text-[9px] font-bold uppercase tracking-[.32em] text-cyan-200/80">
              Event Creation
            </span>
          </div>

          <h1 className="mt-7" style={display}>
            <span className="block text-4xl font-black leading-[1] tracking-[-.05em] text-white sm:text-5xl lg:text-6xl">
              Create an event.
            </span>

            <span className="mt-2 block text-xl font-bold italic leading-tight tracking-[-.04em] text-white/35 sm:text-2xl">
              Start with a draft. Publish when ready.
            </span>
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-8 text-white/50">
            Set up your event details. It will initially be saved as a
            draft and can be published when everything is ready.
          </p>
        </section>

        {/* ---------- ALERTS ---------- */}
        {error && (
          <div
            role="alert"
            className="fade-up-1 mb-6 flex items-start gap-3 rounded-2xl border border-rose-300/25 bg-rose-300/[.08] px-5 py-4 text-sm text-rose-100/85"
          >
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-rose-300/30 bg-rose-300/15 text-[10px] font-bold text-rose-200">
              !
            </span>

            <span className="flex-1">{error}</span>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="fade-up-1 mb-6 flex items-start gap-3 rounded-2xl border border-emerald-300/25 bg-emerald-300/[.08] px-5 py-4 text-sm text-emerald-100/90"
          >
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-emerald-300/30 bg-emerald-300/15 text-[10px] font-bold text-emerald-200">
              ✓
            </span>

            <span className="flex-1">{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* ============================================================
              01 · BASIC INFORMATION
          ============================================================ */}
          <FormSection
            number="01"
            eyebrow="Basic information"
            title="Tell people about your event"
            accent="cyan"
          >
            <div className="space-y-5">
              <div>
                <label
                  htmlFor="title"
                  className="mb-2 block font-mono text-[10px] font-bold uppercase tracking-[.22em] text-white/45"
                >
                  Event title
                </label>

                <input
                  id="title"
                  value={form.title}
                  onChange={(event) =>
                    handleChange('title', event.target.value)
                  }
                  placeholder="AI & Future Science Expo 2026"
                  maxLength={150}
                  className="h-12 w-full rounded-xl border border-white/[.09] bg-black/[.18] px-4 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-cyan-300/40 focus:bg-black/[.25] focus:ring-4 focus:ring-cyan-300/[.06]"
                />
              </div>

              <div>
                <label
                  htmlFor="description"
                  className="mb-2 block font-mono text-[10px] font-bold uppercase tracking-[.22em] text-white/45"
                >
                  Description
                </label>

                <textarea
                  id="description"
                  value={form.description}
                  onChange={(event) =>
                    handleChange('description', event.target.value)
                  }
                  placeholder="Describe what participants can expect from this event..."
                  rows={6}
                  className="w-full resize-none rounded-xl border border-white/[.09] bg-black/[.18] px-4 py-3.5 text-sm leading-6 text-white outline-none transition placeholder:text-white/20 focus:border-cyan-300/40 focus:bg-black/[.25] focus:ring-4 focus:ring-cyan-300/[.06]"
                />

                <div className="mt-2 text-right font-mono text-[9px] font-bold uppercase tracking-[.22em] text-white/25">
                  {String(form.description.length).padStart(3, '0')}{' '}
                  characters
                </div>
              </div>
            </div>
          </FormSection>

          {/* ============================================================
              02 · SCHEDULE
          ============================================================ */}
          <FormSection
            number="02"
            eyebrow="Schedule"
            title="When is it happening?"
            accent="violet"
          >
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label
                  htmlFor="startDate"
                  className="mb-2 block font-mono text-[10px] font-bold uppercase tracking-[.22em] text-white/45"
                >
                  Start date &amp; time
                </label>

                <input
                  id="startDate"
                  type="datetime-local"
                  value={form.startDate}
                  onChange={(event) =>
                    handleChange('startDate', event.target.value)
                  }
                  className="h-12 w-full rounded-xl border border-white/[.09] bg-black/[.18] px-4 text-sm text-white outline-none transition focus:border-cyan-300/40 focus:bg-black/[.25] focus:ring-4 focus:ring-cyan-300/[.06] [color-scheme:dark]"
                />
              </div>

              <div>
                <label
                  htmlFor="endDate"
                  className="mb-2 block font-mono text-[10px] font-bold uppercase tracking-[.22em] text-white/45"
                >
                  End date &amp; time
                </label>

                <input
                  id="endDate"
                  type="datetime-local"
                  value={form.endDate}
                  onChange={(event) =>
                    handleChange('endDate', event.target.value)
                  }
                  className="h-12 w-full rounded-xl border border-white/[.09] bg-black/[.18] px-4 text-sm text-white outline-none transition focus:border-cyan-300/40 focus:bg-black/[.25] focus:ring-4 focus:ring-cyan-300/[.06] [color-scheme:dark]"
                />
              </div>
            </div>
          </FormSection>

          {/* ============================================================
              03 · LOCATION
          ============================================================ */}
          <FormSection
            number="03"
            eyebrow="Location"
            title="Where will it happen?"
            description="Optional. You can use a venue, campus, address or online meeting information."
            accent="emerald"
          >
            <input
              id="location"
              value={form.location}
              onChange={(event) =>
                handleChange('location', event.target.value)
              }
              placeholder="AIUB Auditorium, Dhaka"
              maxLength={300}
              className="h-12 w-full rounded-xl border border-white/[.09] bg-black/[.18] px-4 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-cyan-300/40 focus:bg-black/[.25] focus:ring-4 focus:ring-cyan-300/[.06]"
            />
          </FormSection>

          {/* ============================================================
              04 · VISUAL
          ============================================================ */}
          <FormSection
            number="04"
            eyebrow="Visual"
            title="Event image"
            description="Optional. Provide an image URL for the event cover."
            accent="pink"
          >
            <input
              id="image"
              value={form.image}
              onChange={(event) =>
                handleChange('image', event.target.value)
              }
              placeholder="https://example.com/event-cover.jpg"
              className="h-12 w-full rounded-xl border border-white/[.09] bg-black/[.18] px-4 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-cyan-300/40 focus:bg-black/[.25] focus:ring-4 focus:ring-cyan-300/[.06]"
            />
          </FormSection>

          {/* ============================================================
              05 · ORGANIZATION
          ============================================================ */}
          <FormSection
            number="05"
            eyebrow="Organization"
            title="Choose the organization"
            accent="cyan"
          >
            {organizations.length === 0 ? (
              <div className="rounded-2xl border border-amber-300/25 bg-amber-300/[.06] p-5 text-sm leading-6 text-amber-100/85">
                You are not currently a member of an organization that
                can create events.
              </div>
            ) : (
              <div className="space-y-3">
                {organizations.map((organization) => {
                  const isSelected =
                    form.organizationId === String(organization.id);

                  return (
                    <label
                      key={organization.id}
                      className={`group flex cursor-pointer items-center gap-4 rounded-2xl border p-4 transition duration-300 ${
                        isSelected
                          ? 'border-cyan-300/30 bg-cyan-300/[.08] shadow-[0_0_30px_-12px_rgba(34,211,238,.6)]'
                          : 'border-white/[.08] bg-white/[.02] hover:-translate-y-0.5 hover:border-cyan-300/20 hover:bg-white/[.045]'
                      }`}
                    >
                      <span
                        className={`relative grid h-5 w-5 shrink-0 place-items-center rounded-full border transition ${
                          isSelected
                            ? 'border-cyan-300/60 bg-cyan-300/[.15]'
                            : 'border-white/[.20] bg-white/[.03]'
                        }`}
                      >
                        {isSelected && (
                          <span className="h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,.9)]" />
                        )}
                      </span>

                      <input
                        type="radio"
                        name="organization"
                        value={organization.id}
                        checked={isSelected}
                        onChange={(event) =>
                          handleChange(
                            'organizationId',
                            event.target.value,
                          )
                        }
                        className="sr-only"
                      />

                      <div className="min-w-0 flex-1">
                        <div
                          className="text-sm font-black tracking-[-.02em] text-white"
                          style={display}
                        >
                          {organization.name}
                        </div>

                        <div className="mt-1.5 flex items-center gap-1.5">
                          <span className="h-1 w-1 rounded-full bg-cyan-300 shadow-[0_0_6px_rgba(103,232,249,.9)]" />

                          <span className="font-mono text-[9px] font-bold uppercase tracking-[.24em] text-cyan-200/70">
                            {organization.role}
                          </span>
                        </div>
                      </div>

                      {organization.counts && (
                        <div className="hidden shrink-0 text-right sm:block">
                          <div className="font-mono text-[10px] font-bold uppercase tracking-[.22em] text-white/55">
                            {String(organization.counts.events).padStart(
                              2,
                              '0',
                            )}{' '}
                            events
                          </div>

                          <div className="mt-1 font-mono text-[9px] font-bold uppercase tracking-[.22em] text-white/30">
                            {String(
                              organization.counts.members,
                            ).padStart(2, '0')}{' '}
                            members
                          </div>
                        </div>
                      )}
                    </label>
                  );
                })}
              </div>
            )}
          </FormSection>

          {/* ============================================================
              SUBMIT
          ============================================================ */}
          <section className="fade-up-2 relative overflow-hidden rounded-[2rem] border border-cyan-300/20 bg-[linear-gradient(135deg,rgba(103,232,249,.06),rgba(139,92,246,.05)_45%,rgba(244,114,182,.04))] p-6 backdrop-blur-2xl sm:p-8">
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/50 to-transparent"
            />

            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-mono text-[9px] font-bold uppercase tracking-[.32em] text-cyan-300/60">
                  Final step
                </p>

                <h2
                  className="mt-3 text-lg font-black tracking-[-.02em] text-white"
                  style={display}
                >
                  Ready to create this event?
                </h2>

                <p className="mt-2 max-w-md text-sm leading-6 text-white/45">
                  The event will be created as a draft. You can review
                  it before publishing.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => router.push('/organizer/events')}
                  disabled={submitting}
                  className="inline-flex h-11 items-center justify-center rounded-full border border-white/[.10] bg-white/[.04] px-5 font-mono text-[10px] font-bold uppercase tracking-[.24em] text-white/60 backdrop-blur-md transition duration-300 hover:-translate-y-0.5 hover:border-white/[.20] hover:bg-white/[.07] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    submitting || organizations.length === 0
                  }
                  className="group relative inline-flex h-11 items-center justify-center gap-2 overflow-hidden rounded-full border border-cyan-200/40 bg-gradient-to-r from-cyan-300 via-cyan-400 to-violet-400 px-6 font-mono text-[10px] font-bold uppercase tracking-[.28em] text-[#031016] shadow-[0_0_45px_-12px_rgba(34,211,238,.8)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_0_60px_-8px_rgba(139,92,246,.9)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
                >
                  <span className="relative z-10 inline-flex items-center gap-2">
                    {submitting ? (
                      <>
                        <span
                          aria-hidden
                          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-black/25 border-t-black"
                        />
                        Creating...
                      </>
                    ) : (
                      <>
                        Create draft event <Arrow />
                      </>
                    )}
                  </span>

                  {!submitting && (
                    <span
                      aria-hidden
                      className="absolute inset-y-0 left-0 w-1/2 -translate-x-[130%] skew-x-[-20deg] bg-white/60 blur-md group-hover:animate-[shimmerSweep_.7s_ease-out]"
                    />
                  )}
                </button>
              </div>
            </div>
          </section>
        </form>
      </div>
    </main>
  );
}

/* ======================================================================
   FORM SECTION
====================================================================== */

function FormSection({
  number,
  eyebrow,
  title,
  description,
  accent,
  children,
}: {
  number: string;
  eyebrow: string;
  title: string;
  description?: string;
  accent: 'cyan' | 'violet' | 'emerald' | 'pink';
  children: React.ReactNode;
}) {
  const accents = {
    cyan: {
      line: 'via-cyan-300/40',
      dot: 'bg-cyan-300',
      glow: 'rgba(34,211,238,0.8)',
      eyebrow: 'text-cyan-300/60',
    },
    violet: {
      line: 'via-violet-300/40',
      dot: 'bg-violet-300',
      glow: 'rgba(167,139,250,0.8)',
      eyebrow: 'text-violet-300/60',
    },
    emerald: {
      line: 'via-emerald-300/40',
      dot: 'bg-emerald-300',
      glow: 'rgba(110,231,183,0.8)',
      eyebrow: 'text-emerald-300/60',
    },
    pink: {
      line: 'via-pink-300/40',
      dot: 'bg-pink-300',
      glow: 'rgba(244,114,182,0.8)',
      eyebrow: 'text-pink-300/60',
    },
  };

  const a = accents[accent];

  return (
    <section className="fade-up-1 relative overflow-hidden rounded-[2rem] border border-white/[.10] bg-[#131A33]/70 p-6 backdrop-blur-2xl shadow-[0_20px_60px_-25px_rgba(0,0,0,.7)] sm:p-8">
      {/* Top accent line */}
      <span
        aria-hidden
        className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent ${a.line} to-transparent`}
      />

      <div className="mb-7 flex items-start gap-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/[.10] bg-white/[.04] font-mono text-[10px] font-black tracking-[.15em] text-white/55">
          {number}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className={`h-1 w-1 rounded-full ${a.dot}`}
              style={{ boxShadow: `0 0 8px ${a.glow}` }}
            />

            <span
              className={`font-mono text-[9px] font-bold uppercase tracking-[.32em] ${a.eyebrow}`}
            >
              {eyebrow}
            </span>
          </div>

          <h2
            className="mt-3 text-lg font-black tracking-[-.02em] text-white"
            style={display}
          >
            {title}
          </h2>

          {description && (
            <p className="mt-2 text-sm leading-6 text-white/45">
              {description}
            </p>
          )}
        </div>
      </div>

      {children}
    </section>
  );
}