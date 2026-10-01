'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import api from '@/lib/api';
import {
  AuthResponse,
  Organization,
  getUser,
  saveOrganizations,
  setActiveOrganization,
} from '@/lib/auth';

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
};

const globalCss = `
  @keyframes aurora {
    0%,100% { transform: translate3d(0,0,0) scale(1); }
    35% { transform: translate3d(7%,-5%,0) scale(1.12); }
    70% { transform: translate3d(-5%,6%,0) scale(.94); }
  }

  @keyframes orbit {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  @keyframes pulseGlow {
    0%,100% { opacity: .35; transform: scale(1); }
    50% { opacity: .9; transform: scale(1.5); }
  }

  @keyframes shimmerSweep {
    0% { transform: translateX(-130%); }
    100% { transform: translateX(130%); }
  }

  @keyframes fadeUp {
    from {
      opacity: 0;
      transform: translateY(14px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .fade-up {
    animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) both;
  }

  .fade-up-1 {
    animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) .08s both;
  }

  .fade-up-2 {
    animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) .16s both;
  }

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

function normalizeSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export default function CreateOrganizationPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    name: '',
    slug: '',
    description: '',
    logo: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const user = getUser();

  const handleChange = (
    field: keyof typeof form,
    value: string,
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    if (error) setError('');
    if (success) setSuccess('');
  };

  const handleNameChange = (value: string) => {
    setForm((current) => ({
      ...current,
      name: value,
      slug:
        current.slug === '' ||
        current.slug === normalizeSlug(current.name)
          ? normalizeSlug(value)
          : current.slug,
    }));

    if (error) setError('');
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setError('');
    setSuccess('');

    const name = form.name.trim();
    const slug = normalizeSlug(form.slug);
    const description = form.description.trim();
    const logo = form.logo.trim();

    if (name.length < 2) {
      setError('Organization name must be at least 2 characters.');
      return;
    }

    if (name.length > 150) {
      setError(
        'Organization name must be 150 characters or less.',
      );
      return;
    }

    if (slug.length < 2 || slug.length > 100) {
      setError('Slug must be between 2 and 100 characters.');
      return;
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      setError(
        'Slug can only contain lowercase letters, numbers, and hyphens.',
      );
      return;
    }

    if (description.length > 2000) {
      setError('Description must be 2000 characters or less.');
      return;
    }

    if (logo.length > 1000) {
      setError('Logo URL must be 1000 characters or less.');
      return;
    }

    setLoading(true);

    try {
      const response = await api.post<Organization>(
        '/organizations',
        {
          name,
          slug,
          ...(description ? { description } : {}),
          ...(logo ? { logo } : {}),
        },
      );

      const organization = response.data;

      const storedOrganizations =
        typeof window !== 'undefined'
          ? localStorage.getItem('organizations')
          : null;

      let organizations: Organization[] = [];

      if (storedOrganizations) {
        try {
          const parsed = JSON.parse(storedOrganizations);

          if (Array.isArray(parsed)) {
            organizations = parsed as Organization[];
          }
        } catch {
          organizations = [];
        }
      }

      const exists = organizations.some(
        (item) => item.id === organization.id,
      );

      if (exists) {
        organizations = organizations.map((item) =>
          item.id === organization.id
            ? organization
            : item,
        );
      } else {
        organizations = [...organizations, organization];
      }

      saveOrganizations(organizations);
      setActiveOrganization(organization.id);

      setSuccess(
        'Organization created successfully. Opening your workspace...',
      );

      setTimeout(() => {
        router.replace('/organizer');
      }, 500);
    } catch (err: unknown) {
      console.error('Organization creation error:', err);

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
        } else if (typeof message === 'string') {
          setError(message);
        } else {
          setError('Unable to create the organization.');
        }
      } else {
        setError('Unable to connect to the EventX server.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#03040B] text-white antialiased selection:bg-cyan-300/30 selection:text-white">
      <style dangerouslySetInnerHTML={{ __html: globalCss }} />

      {/* ============================================================
          AMBIENT BACKGROUND
      ============================================================ */}

      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-10%,rgba(82,42,180,.32),transparent_38%),radial-gradient(circle_at_8%_30%,rgba(0,221,255,.12),transparent_25%),radial-gradient(circle_at_92%_45%,rgba(255,90,156,.11),transparent_25%)]" />

        <div
          className="absolute -left-64 -top-64 h-[46rem] w-[46rem] rounded-full bg-[radial-gradient(circle,rgba(124,58,237,.25),transparent_64%)] blur-3xl"
          style={{ animation: 'aurora 20s ease-in-out infinite' }}
        />

        <div
          className="absolute -right-72 top-[18%] h-[44rem] w-[44rem] rounded-full bg-[radial-gradient(circle,rgba(6,182,212,.18),transparent_64%)] blur-3xl"
          style={{
            animation: 'aurora 25s ease-in-out infinite reverse',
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
          <Link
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

            <span className="ml-1 hidden rounded-full border border-violet-300/25 bg-violet-300/[.06] px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[.3em] text-violet-200/70 sm:block">
              Setup
            </span>
          </Link>

          <Link
            href="/dashboard"
            className="group inline-flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[.3em] text-white/45 transition hover:text-white"
          >
            <span className="transition-transform duration-300 group-hover:-translate-x-1">
              ←
            </span>
            Back to dashboard
          </Link>
        </nav>
      </header>

      {/* ============================================================
          MAIN
      ============================================================ */}

      <section className="relative z-10 flex min-h-[calc(100vh-6rem)] items-center justify-center px-5 py-14 sm:px-8">
        <div className="w-full max-w-2xl">
          {/* Heading */}
          <div className="fade-up mb-8 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-300/[.06] px-3 py-1.5 backdrop-blur-md">
              <span className="relative flex h-1.5 w-1.5">
                <span
                  aria-hidden
                  className="absolute inset-0 rounded-full bg-violet-300"
                  style={{
                    animation: 'pulseGlow 2s ease-in-out infinite',
                  }}
                />

                <span className="relative h-1.5 w-1.5 rounded-full bg-violet-300 shadow-[0_0_10px_rgba(167,139,250,.9)]" />
              </span>

              <span className="font-mono text-[9px] font-bold uppercase tracking-[.32em] text-violet-200/80">
                Organization Setup
              </span>
            </div>

            <h1
              className="mt-7 text-4xl font-black tracking-[-.05em] sm:text-5xl"
              style={display}
            >
              Build your{" "}
              <span className="bg-[linear-gradient(100deg,#67e8f9,#8b5cf6,#f472b6)] bg-clip-text text-transparent">
                EventX workspace.
              </span>
            </h1>

            <p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-white/45">
              Create an organization to start publishing events,
              managing registrations, checking attendance, and
              working with your team.
            </p>
          </div>

          {/* Card — gradient border */}
          <div className="fade-up-1 relative rounded-[2rem] bg-[linear-gradient(135deg,rgba(255,255,255,.35),rgba(255,255,255,.04)_28%,rgba(103,232,249,.25)_58%,rgba(139,92,246,.4))] p-px shadow-[0_40px_100px_-30px_rgba(0,0,0,.95)]">
            <div className="relative overflow-hidden rounded-[2rem] bg-[#070914]/95 p-6 backdrop-blur-2xl sm:p-8">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-[.04] [background-image:repeating-linear-gradient(0deg,#fff_0_1px,transparent_1px_4px)]"
              />

              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(ellipse_at_top,rgba(139,92,246,.18),transparent_70%)]"
              />

              <form
                onSubmit={handleSubmit}
                noValidate
                className="relative space-y-6"
              >
                {/* Owner */}
                {user && (
                  <div className="rounded-xl border border-cyan-300/15 bg-cyan-300/[.04] px-4 py-3 backdrop-blur-md">
                    <p className="font-mono text-[9px] font-bold uppercase tracking-[.24em] text-white/35">
                      Organization owner
                    </p>

                    <p className="mt-1.5 text-sm font-medium text-white/85">
                      {user.name}
                      <span className="mx-2 text-white/20">·</span>
                      <span className="font-mono text-xs text-white/50">
                        {user.email}
                      </span>
                    </p>
                  </div>
                )}

                {/* Name */}
                <div>
                  <label
                    htmlFor="organization-name"
                    className="mb-2 block font-mono text-[10px] font-bold uppercase tracking-[.22em] text-white/45"
                  >
                    Organization name
                  </label>

                  <input
                    id="organization-name"
                    name="name"
                    type="text"
                    value={form.name}
                    onChange={(event) =>
                      handleNameChange(event.target.value)
                    }
                    placeholder="AIUB Tech Community"
                    maxLength={150}
                    disabled={loading}
                    className="h-12 w-full rounded-xl border border-white/[.09] bg-black/[.18] px-4 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-cyan-300/40 focus:bg-black/[.25] focus:ring-4 focus:ring-cyan-300/[.06] disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>

                {/* Slug */}
                <div>
                  <label
                    htmlFor="organization-slug"
                    className="mb-2 block font-mono text-[10px] font-bold uppercase tracking-[.22em] text-white/45"
                  >
                    Organization slug
                  </label>

                  <div className="flex items-center rounded-xl border border-white/[.09] bg-black/[.18] focus-within:border-cyan-300/40 focus-within:ring-4 focus-within:ring-cyan-300/[.06]">
                    <span className="pl-4 font-mono text-xs text-white/25">
                      eventx/
                    </span>

                    <input
                      id="organization-slug"
                      name="slug"
                      type="text"
                      value={form.slug}
                      onChange={(event) =>
                        handleChange(
                          'slug',
                          normalizeSlug(event.target.value),
                        )
                      }
                      placeholder="aiub-tech"
                      maxLength={100}
                      disabled={loading}
                      className="h-12 min-w-0 flex-1 bg-transparent px-2 pr-4 text-sm text-white outline-none placeholder:text-white/20 disabled:cursor-not-allowed disabled:opacity-60"
                    />
                  </div>

                  <p className="mt-2 font-mono text-[9px] font-bold uppercase tracking-[.22em] text-white/25">
                    Lowercase letters, numbers, and hyphens only
                  </p>
                </div>

                {/* Description */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label
                      htmlFor="organization-description"
                      className="block font-mono text-[10px] font-bold uppercase tracking-[.22em] text-white/45"
                    >
                      Description
                    </label>

                    <span className="font-mono text-[9px] font-bold uppercase tracking-[.2em] text-white/25">
                      {String(form.description.length).padStart(4, '0')} / 2000
                    </span>
                  </div>

                  <textarea
                    id="organization-description"
                    name="description"
                    value={form.description}
                    onChange={(event) =>
                      handleChange('description', event.target.value)
                    }
                    placeholder="Tell people what your organization does..."
                    maxLength={2000}
                    rows={5}
                    disabled={loading}
                    className="w-full resize-none rounded-xl border border-white/[.09] bg-black/[.18] px-4 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-white/20 focus:border-cyan-300/40 focus:bg-black/[.25] focus:ring-4 focus:ring-cyan-300/[.06] disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>

                {/* Logo */}
                <div>
                  <label
                    htmlFor="organization-logo"
                    className="mb-2 flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[.22em] text-white/45"
                  >
                    Logo URL
                    <span className="font-mono text-[9px] font-bold uppercase tracking-[.22em] text-white/20">
                      · optional
                    </span>
                  </label>

                  <input
                    id="organization-logo"
                    name="logo"
                    type="url"
                    value={form.logo}
                    onChange={(event) =>
                      handleChange('logo', event.target.value)
                    }
                    placeholder="https://example.com/logo.png"
                    maxLength={1000}
                    disabled={loading}
                    className="h-12 w-full rounded-xl border border-white/[.09] bg-black/[.18] px-4 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-cyan-300/40 focus:bg-black/[.25] focus:ring-4 focus:ring-cyan-300/[.06] disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>

                {/* Error */}
                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-rose-300/25 bg-rose-300/[.08] px-4 py-3 text-sm leading-5 text-rose-100/85"
                  >
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-rose-300/30 bg-rose-300/15 text-[10px] font-bold text-rose-200">
                      !
                    </span>

                    <span>{error}</span>
                  </div>
                )}

                {/* Success */}
                {success && (
                  <div
                    role="status"
                    className="flex items-start gap-3 rounded-xl border border-emerald-300/25 bg-emerald-300/[.08] px-4 py-3 text-sm leading-5 text-emerald-100/85"
                  >
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-emerald-300/30 bg-emerald-300/15 text-[10px] font-bold text-emerald-200">
                      ✓
                    </span>

                    <span>{success}</span>
                  </div>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={loading}
                  className="group relative h-12 w-full overflow-hidden rounded-xl border border-cyan-200/40 bg-gradient-to-r from-cyan-300 via-cyan-400 to-violet-400 font-mono text-[10px] font-bold uppercase tracking-[.28em] text-[#031016] shadow-[0_0_45px_-12px_rgba(34,211,238,.8)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_0_60px_-8px_rgba(139,92,246,.9)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#03040B] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                >
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    {loading ? (
                      <>
                        <span
                          aria-hidden
                          className="h-4 w-4 animate-spin rounded-full border-2 border-black/25 border-t-black"
                        />
                        Creating workspace...
                      </>
                    ) : (
                      <>
                        Create organization <Arrow />
                      </>
                    )}
                  </span>

                  {!loading && (
                    <span
                      aria-hidden
                      className="absolute inset-y-0 left-0 w-1/2 -translate-x-[130%] skew-x-[-20deg] bg-white/60 blur-md group-hover:animate-[shimmerSweep_.7s_ease-out]"
                    />
                  )}
                </button>
              </form>
            </div>
          </div>

          <p className="fade-up-2 mt-6 text-center font-mono text-[9px] font-bold uppercase tracking-[.22em] leading-6 text-white/20">
            You become the OWNER of an organization you create.
          </p>
        </div>
      </section>
    </main>
  );
}