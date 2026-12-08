'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';

import api from '@/lib/api';
import { useAuth } from '@/providers/auth-provider';
import { getApiErrorMessage } from '@/lib/auth';
import { canManageSettings } from '@/lib/permissions';

const display = {
  fontFamily:
    'var(--font-geist-sans), Inter, ui-sans-serif, system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: '-0.03em',
};

const pageCss = `
  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(14px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .fade-up   { animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) both; }
  .fade-up-1 { animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) .08s both; }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: .001ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: .001ms !important;
    }
  }
`;

interface UpdateOrganizationResponse {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  logo: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function SettingsPage() {
  const router = useRouter();

  const {
    user,
    activeOrganization,
    organizations,
    refreshAuth,
  } = useAuth();

  const orgId = activeOrganization?.id ?? null;
  const canManage = canManageSettings(activeOrganization);

  const [form, setForm] = useState({
    name: '',
    description: '',
    logo: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    if (!activeOrganization) return;

    setForm({
      name: activeOrganization.name,
      description: activeOrganization.description ?? '',
      logo: activeOrganization.logo ?? '',
    });

    setError('');
    setSuccess('');
  }, [activeOrganization?.id]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!orgId) return;

    setError('');
    setSuccess('');

    const name = form.name.trim();
    const description = form.description.trim();
    const logo = form.logo.trim();

    if (name.length < 2) {
      setError('Organization name must be at least 2 characters.');
      return;
    }

    if (name.length > 150) {
      setError('Organization name must be 150 characters or less.');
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

    if (logo) {
      try {
        const logoUrl = new URL(logo);
        if (
          logoUrl.protocol !== 'http:' &&
          logoUrl.protocol !== 'https:'
        ) {
          setError('Logo URL must start with http:// or https://.');
          return;
        }
      } catch {
        setError('Please enter a valid logo URL.');
        return;
      }
    }

    setLoading(true);

    try {
      await api.patch<UpdateOrganizationResponse>(
        `/organizations/${orgId}`,
        {
          name,
          description,
          logo,
        },
      );

      setSuccess('Organization updated successfully.');
      refreshAuth();
    } catch (err) {
      console.error('Update failed:', err);
      setError(
        getApiErrorMessage(err, 'Unable to update organization.'),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!orgId || !activeOrganization) return;

    if (deleteConfirm.trim() !== activeOrganization.slug) {
      setDeleteError(
        `Type "${activeOrganization.slug}" to confirm deletion.`,
      );
      return;
    }

    setDeleteLoading(true);
    setDeleteError('');

    try {
      await api.delete(`/organizations/${orgId}`);

      const remaining = organizations.filter((o) => o.id !== orgId);

      if (typeof window !== 'undefined') {
        localStorage.setItem(
          'organizations',
          JSON.stringify(remaining),
        );

        if (remaining.length > 0) {
          localStorage.setItem(
            'activeOrganizationId',
            String(remaining[0].id),
          );
        } else {
          localStorage.removeItem('activeOrganizationId');
        }
      }

      refreshAuth();

      router.replace(
        remaining.length > 0 ? '/organizer' : '/dashboard',
      );
    } catch (err) {
      console.error('Delete failed:', err);

      if (axios.isAxiosError(err)) {
        const message = err.response?.data?.message;
        setDeleteError(
          Array.isArray(message)
            ? message.join(', ')
            : message || 'Unable to delete organization.',
        );
      } else {
        setDeleteError(
          getApiErrorMessage(err, 'Unable to delete organization.'),
        );
      }
    } finally {
      setDeleteLoading(false);
    }
  };

  if (!user) return null;

  if (!activeOrganization) {
    return (
      <>
        <style dangerouslySetInnerHTML={{ __html: pageCss }} />
        <div className="fade-up mx-auto max-w-md py-24 text-center">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[.32em] text-white/40">
            No organization selected
          </p>
          <p className="mt-3 text-sm text-white/55">
            Pick an organization from the switcher in the topbar.
          </p>
        </div>
      </>
    );
  }

  if (!canManage) {
    return (
      <>
        <style dangerouslySetInnerHTML={{ __html: pageCss }} />
        <div className="fade-up mx-auto max-w-md py-24 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-300/25 bg-rose-300/[0.08] text-xl font-bold text-rose-200">
            !
          </div>

          <p className="mt-6 font-mono text-[9px] font-bold uppercase tracking-[.32em] text-rose-300/60">
            Access restricted
          </p>

          <h1
            className="mt-4 text-2xl font-black tracking-[-.04em] text-white"
            style={display}
          >
            Settings are managed by owners and admins only.
          </h1>

          <button
            type="button"
            onClick={() => router.push('/organizer')}
            className="mt-8 inline-flex items-center gap-2 rounded-full border border-cyan-200/40 bg-gradient-to-r from-cyan-300 via-cyan-400 to-violet-400 px-6 py-3 font-mono text-[10px] font-bold uppercase tracking-[.28em] text-[#031016] transition duration-300 hover:-translate-y-0.5"
          >
            ← Back to workspace
          </button>
        </div>
      </>
    );
  }

  const isOwner = activeOrganization.role === 'OWNER';

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: pageCss }} />

      {/* HEADER */}

      <section className="fade-up mb-8">
        <h1
          className="text-3xl font-black tracking-[-.045em] text-white sm:text-4xl"
          style={display}
        >
          Settings
        </h1>

        <p className="mt-3 max-w-xl text-sm leading-6 text-white/50">
          Update your organization's public profile and manage
          organization-level actions.
        </p>
      </section>

      {/* UPDATE FORM */}

      <section className="fade-up-1 mb-8">
        <form
          onSubmit={handleSubmit}
          className="rounded-[2rem] border border-white/[.10] bg-[#131A33]/70 p-6 backdrop-blur-2xl sm:p-8"
        >
          <div className="mb-6">
            <h2
              className="text-lg font-black tracking-[-.02em] text-white"
              style={display}
            >
              Organization profile
            </h2>
            <p className="mt-1 text-sm text-white/45">
              This information appears on your public event pages.
            </p>
          </div>

          {/* NAME */}

          <div className="mb-5">
            <label
              htmlFor="org-name"
              className="mb-2 block font-mono text-[10px] font-bold uppercase tracking-[.22em] text-white/45"
            >
              Organization name
            </label>

            <input
              id="org-name"
              type="text"
              value={form.name}
              onChange={(e) =>
                setForm({ ...form, name: e.target.value })
              }
              disabled={loading}
              maxLength={150}
              className="h-12 w-full rounded-xl border border-white/[.09] bg-black/[.18] px-4 text-sm text-white outline-none transition focus:border-cyan-300/40 focus:ring-4 focus:ring-cyan-300/[.06] disabled:opacity-60"
            />
          </div>

          {/* SLUG (read-only) */}

          <div className="mb-5">
            <label
              htmlFor="org-slug"
              className="mb-2 block font-mono text-[10px] font-bold uppercase tracking-[.22em] text-white/45"
            >
              Slug
              <span className="ml-2 font-mono text-[9px] font-bold uppercase tracking-[.22em] text-white/20">
                · cannot be changed
              </span>
            </label>

            <div className="flex items-center rounded-xl border border-white/[.09] bg-black/[.12] px-4">
              <span className="font-mono text-xs text-white/25">
                eventx/
              </span>
              <input
                id="org-slug"
                type="text"
                value={activeOrganization.slug}
                readOnly
                className="h-12 min-w-0 flex-1 cursor-not-allowed bg-transparent px-2 text-sm text-white/40 outline-none"
              />
            </div>
          </div>

          {/* DESCRIPTION */}

          <div className="mb-5">
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="org-description"
                className="block font-mono text-[10px] font-bold uppercase tracking-[.22em] text-white/45"
              >
                Description
              </label>
              <span className="font-mono text-[9px] font-bold uppercase tracking-[.2em] text-white/25">
                {String(form.description.length).padStart(4, '0')} / 2000
              </span>
            </div>

            <textarea
              id="org-description"
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              disabled={loading}
              maxLength={2000}
              rows={5}
              className="w-full resize-none rounded-xl border border-white/[.09] bg-black/[.18] px-4 py-3 text-sm leading-6 text-white outline-none transition focus:border-cyan-300/40 focus:ring-4 focus:ring-cyan-300/[.06] disabled:opacity-60"
            />
          </div>

          {/* LOGO */}

          <div className="mb-6">
            <label
              htmlFor="org-logo"
              className="mb-2 block font-mono text-[10px] font-bold uppercase tracking-[.22em] text-white/45"
            >
              Logo URL
              <span className="ml-2 font-mono text-[9px] font-bold uppercase tracking-[.22em] text-white/20">
                · optional
              </span>
            </label>

            <input
              id="org-logo"
              type="url"
              value={form.logo}
              onChange={(e) =>
                setForm({ ...form, logo: e.target.value })
              }
              disabled={loading}
              maxLength={1000}
              placeholder="https://example.com/logo.png"
              className="h-12 w-full rounded-xl border border-white/[.09] bg-black/[.18] px-4 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-cyan-300/40 focus:ring-4 focus:ring-cyan-300/[.06] disabled:opacity-60"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-rose-300/25 bg-rose-300/[.08] px-4 py-3 text-sm text-rose-100/85"
            >
              {error}
            </div>
          )}

          {success && (
            <div
              role="status"
              className="mb-5 rounded-xl border border-emerald-300/25 bg-emerald-300/[.08] px-4 py-3 text-sm text-emerald-100/85"
            >
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-cyan-200/40 bg-gradient-to-r from-cyan-300 via-cyan-400 to-violet-400 px-6 py-3 font-mono text-[10px] font-bold uppercase tracking-[.28em] text-[#031016] transition duration-300 hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0"
          >
            {loading ? (
              <>
                <span
                  aria-hidden
                  className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-black/25 border-t-black"
                />
                Saving…
              </>
            ) : (
              'Save changes'
            )}
          </button>
        </form>
      </section>

      {/* DANGER ZONE — OWNER ONLY */}

      {isOwner && (
        <section className="fade-up-1 rounded-[2rem] border border-rose-300/25 bg-rose-300/[0.04] p-6 backdrop-blur-2xl sm:p-8">
          <div className="mb-6">
            <h2
              className="text-lg font-black tracking-[-.02em] text-rose-200"
              style={display}
            >
              Danger zone
            </h2>
            <p className="mt-1 text-sm text-rose-100/60">
              Deleting an organization permanently removes all its
              events, registrations, certificates, and members. This
              cannot be undone.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowDeleteModal(true);
              setDeleteConfirm('');
              setDeleteError('');
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-300/30 bg-rose-300/[.10] px-5 py-3 font-mono text-[10px] font-bold uppercase tracking-[.28em] text-rose-200 transition hover:border-rose-300/50 hover:bg-rose-300/[.16]"
          >
            Delete organization
          </button>
        </section>
      )}

      {/* DELETE MODAL */}

      {showDeleteModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 px-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            aria-label="Close"
            className="absolute inset-0 cursor-default"
            onClick={() => !deleteLoading && setShowDeleteModal(false)}
          />

          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-rose-300/25 bg-[#131A33]/95 backdrop-blur-2xl">
            <div
              aria-hidden
              className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-rose-300/70 to-transparent"
            />

            <div className="relative p-7 sm:p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-300/30 bg-rose-300/[0.10]">
                <span className="text-xl font-black text-rose-200">!</span>
              </div>

              <p className="mt-6 font-mono text-[9px] font-bold uppercase tracking-[0.4em] text-rose-200/70">
                Permanent action
              </p>

              <h2
                className="mt-3 text-2xl font-black tracking-[-0.04em] text-white"
                style={display}
              >
                Delete this organization?
              </h2>

              <p className="mt-3 text-sm leading-6 text-white/55">
                All events, registrations, certificates, and members of{' '}
                <span className="font-medium text-white/85">
                  {activeOrganization.name}
                </span>{' '}
                will be permanently deleted.
              </p>

              <div className="mt-5">
                <label
                  htmlFor="delete-confirm"
                  className="mb-2 block font-mono text-[10px] font-bold uppercase tracking-[.22em] text-white/45"
                >
                  Type{' '}
                  <span className="text-rose-200">
                    {activeOrganization.slug}
                  </span>{' '}
                  to confirm
                </label>

                <input
                  id="delete-confirm"
                  type="text"
                  value={deleteConfirm}
                  onChange={(e) => setDeleteConfirm(e.target.value)}
                  disabled={deleteLoading}
                  className="h-12 w-full rounded-xl border border-rose-300/25 bg-black/[.18] px-4 font-mono text-sm text-white outline-none transition placeholder:text-white/20 focus:border-rose-300/50 focus:ring-4 focus:ring-rose-300/[.06] disabled:opacity-60"
                  placeholder={activeOrganization.slug}
                />
              </div>

              {deleteError && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-rose-300/25 bg-rose-300/[.08] px-4 py-3 text-sm text-rose-100/85"
                >
                  {deleteError}
                </div>
              )}

              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  disabled={deleteLoading}
                  className="rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-3.5 font-mono text-[9px] font-bold uppercase tracking-[0.25em] text-white/65 transition hover:border-white/25 hover:text-white disabled:opacity-40"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={
                    deleteLoading ||
                    deleteConfirm.trim() !== activeOrganization.slug
                  }
                  className="rounded-xl border border-rose-300/30 bg-rose-300/[0.10] px-4 py-3.5 font-mono text-[9px] font-bold uppercase tracking-[0.25em] text-rose-200 transition hover:border-rose-300/50 hover:bg-rose-300/[.16] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {deleteLoading ? 'Deleting…' : 'Delete permanently'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}