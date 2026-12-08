'use client';

import { useMemo } from 'react';
import Link from 'next/link';

import { useAuth } from '@/providers/auth-provider';

import type { Organization } from '@/types/organization';

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: '-0.03em',
};

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function formatRole(role: string): string {
  return role
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function ProfilePage() {
  const { user, organizations, activeOrganization } = useAuth();

  const initials = useMemo(
    () => (user ? getInitials(user.name) : ''),
    [user],
  );

  if (!user) return null;

  const currentRole = activeOrganization
    ? formatRole(activeOrganization.role)
    : formatRole(user.role);

  return (
    <div className="eventx">
      <header className="fade-up mb-8">
        <h1
          className="text-3xl leading-tight tracking-[-.04em] text-slate-900 sm:text-4xl"
          style={display}
        >
          Your{' '}
          <span className="bg-gradient-to-r from-indigo-600 to-cyan-500 bg-clip-text text-transparent">
            profile
          </span>
          .
        </h1>

        <p className="mt-2 text-base leading-7 text-slate-600">
          Manage your EventX account information and organization access.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="fade-up-1 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="relative h-32 overflow-hidden border-b border-slate-200 bg-gradient-to-br from-indigo-100 via-white to-cyan-100" />

          <div className="relative px-6 pb-8 sm:px-8">
            <div className="-mt-14 mb-6 flex items-end justify-between gap-4">
              <div className="relative">
                <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-3xl border-4 border-white bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-500 text-3xl font-black text-white shadow-lg">
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="h-full w-full rounded-[20px] object-cover"
                    />
                  ) : (
                    initials
                  )}
                </div>

                <span className="absolute bottom-2 right-2 h-4 w-4 rounded-full border-2 border-white bg-emerald-500" />
              </div>

              <span className="hidden rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20 sm:inline-flex">
                Active account
              </span>
            </div>

            <div className="mb-8">
              <h2
                className="text-2xl tracking-[-.02em] text-slate-900"
                style={display}
              >
                {user.name}
              </h2>

              <p className="mt-1 text-sm text-slate-600">{user.email}</p>

              <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-600/20">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                {currentRole}
              </span>

              {activeOrganization && (
                <p className="mt-2 text-xs text-slate-500">
                  Role in {activeOrganization.name}
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <InfoTile label="Full name" value={user.name} />
              <InfoTile label="Email address" value={user.email} />
              <InfoTile label="Current role" value={currentRole} />
              <InfoTile
                label="Organizations"
                value={String(organizations.length)}
              />
            </div>
          </div>
        </section>

        <aside className="fade-up-2 space-y-6">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 border-b border-slate-200 pb-4">
              <h3
                className="text-lg tracking-[-.02em] text-slate-900"
                style={display}
              >
                Account shortcuts
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Jump to your personal pages.
              </p>
            </div>

            <div className="space-y-3">
              <QuickLink
                href="/dashboard/my-events"
                title="My Events"
                description="View your registrations"
                accent="indigo"
              />
              <QuickLink
                href="/dashboard/qr"
                title="My QR Codes"
                description="Access event check-in codes"
                accent="cyan"
              />
              <QuickLink
                href="/dashboard/certificates"
                title="Certificates"
                description="View earned certificates"
                accent="emerald"
              />
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-end justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="min-w-0">
                <h3
                  className="text-lg tracking-[-.02em] text-slate-900"
                  style={display}
                >
                  Organizations
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Your memberships.
                </p>
              </div>

              <span className="shrink-0 rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">
                {organizations.length}
              </span>
            </div>

            {organizations.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold text-indigo-600">
                  ∅
                </div>

                <p className="text-sm font-semibold text-slate-900">
                  No organizations yet
                </p>

                <p className="mt-1 text-xs leading-5 text-slate-600">
                  You are currently participating independently.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {organizations.map((organization) => (
                  <MembershipRow
                    key={organization.id}
                    organization={organization}
                    isActive={organization.id === activeOrganization?.id}
                  />
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
        {label}
      </p>
      <p className="truncate text-sm font-semibold text-slate-900">
        {value}
      </p>
    </div>
  );
}

function MembershipRow({
  organization,
  isActive,
}: {
  organization: Organization;
  isActive: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-3 rounded-2xl border p-3 transition duration-300 ${
        isActive
          ? 'border-indigo-300 bg-indigo-50'
          : 'border-slate-200 bg-slate-50 hover:border-indigo-300 hover:bg-white'
      }`}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-indigo-100 to-cyan-100">
        {organization.logo ? (
          <img
            src={organization.logo}
            alt={organization.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-xs font-black text-indigo-700">
            {getInitials(organization.name)}
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900">
          {organization.name}
        </p>

        <p className="mt-0.5 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
          {formatRole(organization.role)}
          {isActive ? ' · Active' : ''}
        </p>
      </div>
    </div>
  );
}

function QuickLink({
  href,
  title,
  description,
  accent,
}: {
  href: string;
  title: string;
  description: string;
  accent: 'indigo' | 'cyan' | 'emerald';
}) {
  const accents = {
    indigo: {
      dot: 'bg-indigo-500',
      hoverBorder: 'hover:border-indigo-300',
      hoverBg: 'hover:bg-indigo-50',
      hoverText: 'group-hover:text-indigo-700',
    },
    cyan: {
      dot: 'bg-cyan-500',
      hoverBorder: 'hover:border-cyan-300',
      hoverBg: 'hover:bg-cyan-50',
      hoverText: 'group-hover:text-cyan-700',
    },
    emerald: {
      dot: 'bg-emerald-500',
      hoverBorder: 'hover:border-emerald-300',
      hoverBg: 'hover:bg-emerald-50',
      hoverText: 'group-hover:text-emerald-700',
    },
  };

  const a = accents[accent];

  return (
    <Link
      href={href}
      className={`group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 transition duration-300 hover:-translate-y-0.5 ${a.hoverBorder} ${a.hoverBg}`}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${a.dot}`} />
          <p className="truncate text-sm font-semibold text-slate-900">
            {title}
          </p>
        </div>

        <p className="mt-1 truncate text-xs text-slate-600">
          {description}
        </p>
      </div>

      <span
        className={`shrink-0 text-slate-400 transition duration-300 group-hover:translate-x-1 ${a.hoverText}`}
      >
        →
      </span>
    </Link>
  );
}