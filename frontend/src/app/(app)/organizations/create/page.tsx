
'use client';

import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';

import api from '@/lib/api';
import { useAuth } from '@/providers/auth-provider';

const MAX_LOGO_SIZE = 5 * 1024 * 1024;
const ALLOWED_LOGO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: '-0.03em',
};

const inputClass =
  'h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400';

const labelClass = 'mb-2 block text-sm font-medium text-slate-700';

interface CreateOrganizationResponse {
  message: string;
  organization: {
    id: number;
    name: string;
    slug: string;
    description?: string | null;
    logo?: string | null;
    createdAt?: string;
    updatedAt?: string;
  };
  membership: {
    role: 'OWNER';
    userId: number;
  };
}

interface CreateOrganizationForm {
  name: string;
  slug: string;
  description: string;
}

type LogoSource = 'upload' | 'url' | null;

function Arrow() {
  return (
    <span
      aria-hidden="true"
      className="transition-transform duration-200 group-hover:translate-x-0.5"
    >
      →
    </span>
  );
}

function normalizeSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const message = error.response?.data?.message;

    if (Array.isArray(message)) {
      return message.join(', ');
    }

    if (typeof message === 'string' && message.trim()) {
      return message;
    }

    if (status === 400) {
      return 'Please check the organization information and try again.';
    }

    if (status === 401) {
      return 'Your session has expired. Please sign in again.';
    }

    if (status === 403) {
      return 'You do not have permission to create an organization.';
    }

    if (status === 409) {
      return 'This organization slug is already in use. Please choose another one.';
    }

    if (status === 413) {
      return 'The selected logo is too large. Maximum size is 5 MB.';
    }

    if (status === 429) {
      return 'Too many requests. Please wait a moment and try again.';
    }

    if (!error.response) {
      return 'Unable to connect to the EventX server. Please check your connection.';
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'Unable to create the organization. Please try again.';
}

function validateLogoUrl(value: string): boolean {
  try {
    const parsed = new URL(value);

    return (
      ['http:', 'https:'].includes(parsed.protocol) &&
      Boolean(parsed.hostname) &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

export default function CreateOrganizationPage() {
  const router = useRouter();
  const { user, refreshOrganizations } = useAuth();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewObjectUrlRef = useRef<string | null>(null);

  const [form, setForm] = useState<CreateOrganizationForm>({
    name: '',
    slug: '',
    description: '',
  });

  const [logoSource, setLogoSource] = useState<LogoSource>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoUrl, setLogoUrl] = useState('');
  const [logoPreview, setLogoPreview] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    return () => {
      if (previewObjectUrlRef.current) {
        URL.revokeObjectURL(previewObjectUrlRef.current);
      }
    };
  }, []);

  const updateForm = (
    field: keyof CreateOrganizationForm,
    value: string,
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setError('');
    setSuccess('');
  };

  const handleNameChange = (value: string) => {
    setForm((current) => {
      const previousAutoSlug = normalizeSlug(current.name);
      const currentSlug = normalizeSlug(current.slug);
      const nextSlug = normalizeSlug(value);

      const shouldAutoUpdateSlug =
        currentSlug === '' || currentSlug === previousAutoSlug;

      return {
        ...current,
        name: value,
        slug: shouldAutoUpdateSlug ? nextSlug : current.slug,
      };
    });

    setError('');
    setSuccess('');
  };

  const clearLogo = () => {
    if (previewObjectUrlRef.current) {
      URL.revokeObjectURL(previewObjectUrlRef.current);
      previewObjectUrlRef.current = null;
    }

    setLogoSource(null);
    setLogoFile(null);
    setLogoUrl('');
    setLogoPreview('');

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    setError('');
  };

  const handleLogoFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError('');

    if (!ALLOWED_LOGO_TYPES.includes(file.type)) {
      setError('Please select a JPG, PNG, or WebP image.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_LOGO_SIZE) {
      setError('Logo image must be 5 MB or smaller.');
      event.target.value = '';
      return;
    }

    if (previewObjectUrlRef.current) {
      URL.revokeObjectURL(previewObjectUrlRef.current);
    }

    const previewUrl = URL.createObjectURL(file);
    previewObjectUrlRef.current = previewUrl;

    setLogoSource('upload');
    setLogoFile(file);
    setLogoUrl('');
    setLogoPreview(previewUrl);
    setSuccess('');
  };

  const handleLogoUrlChange = (value: string) => {
    setLogoUrl(value);
    setLogoSource('url');
    setLogoFile(null);
    setLogoPreview(value.trim());
    setError('');
    setSuccess('');

    if (previewObjectUrlRef.current) {
      URL.revokeObjectURL(previewObjectUrlRef.current);
      previewObjectUrlRef.current = null;
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const validateForm = (): CreateOrganizationForm | null => {
    const name = form.name.trim();
    const slug = normalizeSlug(form.slug);
    const description = form.description.trim();

    if (name.length < 2) {
      setError('Organization name must be at least 2 characters.');
      return null;
    }

    if (name.length > 150) {
      setError('Organization name must be 150 characters or less.');
      return null;
    }

    if (slug.length < 2 || slug.length > 100) {
      setError('Slug must be between 2 and 100 characters.');
      return null;
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      setError(
        'Slug can only contain lowercase letters, numbers, and hyphens.',
      );
      return null;
    }

    if (description.length > 2000) {
      setError('Description must be 2000 characters or less.');
      return null;
    }

    if (logoSource === 'url') {
      const trimmedUrl = logoUrl.trim();

      if (!trimmedUrl) {
        setError('Please enter a logo URL or remove the logo.');
        return null;
      }

      if (trimmedUrl.length > 1000 || !validateLogoUrl(trimmedUrl)) {
        setError('Please enter a valid HTTP or HTTPS logo URL.');
        return null;
      }
    }

    if (logoSource === 'upload' && !logoFile) {
      setError('Please select a logo image again.');
      return null;
    }

    return {
      name,
      slug,
      description,
    };
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (loading) return;

    setError('');
    setSuccess('');

    if (!user) {
      setError('Please sign in before creating an organization.');
      return;
    }

    const validatedForm = validateForm();

    if (!validatedForm) return;

    setLoading(true);

    let organizationCreated = false;

    try {
      const payload = new FormData();

      payload.append('name', validatedForm.name);
      payload.append('slug', validatedForm.slug);

      if (validatedForm.description) {
        payload.append('description', validatedForm.description);
      }

      if (logoSource === 'upload' && logoFile) {
        payload.append('logoFile', logoFile);
      } else if (logoSource === 'url' && logoUrl.trim()) {
        payload.append('logo', logoUrl.trim());
      }

      const response = await api.post<CreateOrganizationResponse>(
        '/organizations',
        payload,
      );

      const created = response.data?.organization;
      const membership = response.data?.membership;

      if (
        !created ||
        typeof created.id !== 'number' ||
        !Number.isInteger(created.id) ||
        created.id <= 0 ||
        typeof created.name !== 'string' ||
        typeof created.slug !== 'string' ||
        membership?.role !== 'OWNER' ||
        typeof membership.userId !== 'number'
      ) {
        throw new Error(
          'The server returned an invalid organization response.',
        );
      }

      organizationCreated = true;

      await refreshOrganizations();

      setSuccess(
        'Organization created successfully. Opening your workspace...',
      );

router.replace('/organizer');
    } catch (err) {
      console.error('Organization creation error:', err);

      if (organizationCreated) {
        setError(
          'Your organization was created successfully, but your workspace could not be refreshed. Please reload the page before trying again.',
        );
      } else {
        setError(getErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="eventx relative">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[36rem] bg-[radial-gradient(ellipse_at_20%_0%,rgba(99,102,241,.10),transparent_55%),radial-gradient(ellipse_at_85%_10%,rgba(6,182,212,.10),transparent_50%)]"
      />

      <div className="relative z-10 mx-auto w-full max-w-2xl py-6">
        <div className="mb-8 text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-indigo-500/20 bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
            Organization setup
          </p>

          <h1
            className="mt-6 text-3xl leading-[1.1] tracking-[-.04em] text-slate-900 sm:text-4xl"
            style={display}
          >
            Build your{' '}
            <span className="bg-gradient-to-r from-indigo-600 to-cyan-500 bg-clip-text text-transparent">
              EventX workspace.
            </span>
          </h1>

          <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-600">
            Create an organization to start publishing events, managing
            registrations, checking attendance, and working with your
            team.
          </p>
        </div>

        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-indigo-900/10">
          <div className="h-1.5 bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-400" />

          <form
            onSubmit={handleSubmit}
            noValidate
            aria-busy={loading}
            className="space-y-6 p-6 sm:p-8"
          >
            {user && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-xs font-medium text-slate-500">
                  Organization owner
                </p>
                <p className="mt-1.5 text-sm font-medium text-slate-900">
                  {user.name}
                  <span className="mx-2 text-slate-400">·</span>
                  <span className="text-xs text-slate-600">
                    {user.email}
                  </span>
                </p>
              </div>
            )}

            <div>
              <label htmlFor="organization-name" className={labelClass}>
                Organization name
              </label>
              <input
                id="organization-name"
                type="text"
                value={form.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="AIUB Tech Community"
                maxLength={150}
                autoComplete="organization"
                disabled={loading}
                required
                aria-invalid={Boolean(error)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="organization-slug" className={labelClass}>
                Organization slug
              </label>

              <div className="flex items-center rounded-xl border border-slate-300 bg-white focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/15">
                <span className="pl-4 text-xs font-medium text-slate-400">
                  eventx/
                </span>

                <input
                  id="organization-slug"
                  type="text"
                  value={form.slug}
                  onChange={(e) =>
                    updateForm('slug', normalizeSlug(e.target.value))
                  }
                  placeholder="aiub-tech"
                  maxLength={100}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={loading}
                  required
                  className="h-12 min-w-0 flex-1 bg-transparent px-2 pr-4 text-sm text-slate-900 outline-none placeholder:text-slate-400 disabled:opacity-60"
                />
              </div>

              <p className="mt-2 text-xs text-slate-500">
                Lowercase letters, numbers, and hyphens only.
              </p>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="organization-description"
                  className={labelClass}
                >
                  Description
                </label>

                <span className="text-xs text-slate-500">
                  {form.description.length} / 2000
                </span>
              </div>

              <textarea
                id="organization-description"
                value={form.description}
                onChange={(e) =>
                  updateForm('description', e.target.value)
                }
                placeholder="Tell people what your organization does..."
                maxLength={2000}
                rows={5}
                disabled={loading}
                className="w-full resize-none rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400"
              />
            </div>

            <div>
              <div className="mb-3">
                <label className={labelClass}>
                  Organization logo{' '}
                  <span className="text-xs font-normal text-slate-500">
                    · optional
                  </span>
                </label>

                <p className="text-xs leading-5 text-slate-500">
                  Upload an image from your device or import one using an
                  image URL. JPG, PNG, and WebP are supported (maximum 5 MB).
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex h-12 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 text-sm font-semibold text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span aria-hidden="true">↑</span>
                  Upload from device
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setLogoSource('url');
                    setLogoFile(null);
                    setLogoPreview(logoUrl.trim());
                    setError('');

                    if (previewObjectUrlRef.current) {
                      URL.revokeObjectURL(previewObjectUrlRef.current);
                      previewObjectUrlRef.current = null;
                    }

                    if (fileInputRef.current) {
                      fileInputRef.current.value = '';
                    }
                  }}
                  className="flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span aria-hidden="true">↗</span>
                  Import from URL
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleLogoFile}
                disabled={loading}
                className="hidden"
                aria-label="Choose organization logo"
              />

              {logoSource === 'url' && (
                <div className="mt-4">
                  <label
                    htmlFor="organization-logo-url"
                    className={labelClass}
                  >
                    Image URL
                  </label>

                  <input
                    id="organization-logo-url"
                    type="url"
                    value={logoUrl}
                    onChange={(e) => handleLogoUrlChange(e.target.value)}
                    placeholder="https://example.com/logo.png"
                    maxLength={1000}
                    autoComplete="url"
                    disabled={loading}
                    className={inputClass}
                  />
                </div>
              )}

              {logoPreview && (
                <div className="mt-4 flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <img
                      src={logoPreview}
                      alt="Organization logo preview"
                      className="h-full w-full object-contain"
                      onError={() => {
                        setLogoPreview('');
                        setError(
                          'Unable to preview this image. Please check the image URL or choose another image.',
                        );
                      }}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-800">
                      Logo selected
                    </p>

                    <p className="mt-1 truncate text-xs text-slate-500">
                      {logoFile?.name ||
                        (logoUrl ? logoUrl : 'Organization logo')}
                    </p>

                    <button
                      type="button"
                      onClick={clearLogo}
                      disabled={loading}
                      className="mt-2 text-xs font-semibold text-rose-600 transition hover:text-rose-700 disabled:opacity-50"
                    >
                      Remove logo
                    </button>
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div
                role="alert"
                aria-live="assertive"
                className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-5 text-rose-700"
              >
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-rose-600 text-[11px] font-bold text-white">
                  !
                </span>
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-5 text-emerald-700"
              >
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-600 text-[11px] font-bold text-white">
                  ✓
                </span>
                <span>{success}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !user}
              className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                  />
                  Creating workspace...
                </>
              ) : (
                <>
                  Create organization <Arrow />
                </>
              )}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          You become the OWNER of an organization you create.
        </p>
      </div>
    </div>
  );
}
