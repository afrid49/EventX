
'use client';

import { useState } from 'react';
import Link from 'next/link';

import type { Organization } from '@/types/organization';

interface OrganizationSwitcherProps {
  organizations: Organization[];
  activeOrganizationId: number | null;
  onChange: (organization: Organization) => void;
  onReturnToParticipant: () => void;
}

const roleToneMap: Record<
  Organization['role'],
  {
    label: string;
    classes: string;
    dot: string;
    glow: string;
  }
> = {
  OWNER: {
    label: 'Owner',
    classes: 'text-cyan-200',
    dot: 'bg-cyan-300',
    glow: 'rgba(34,211,238,0.8)',
  },
  ADMIN: {
    label: 'Admin',
    classes: 'text-violet-200',
    dot: 'bg-violet-300',
    glow: 'rgba(167,139,250,0.8)',
  },
  ORGANIZER: {
    label: 'Organizer',
    classes: 'text-pink-200',
    dot: 'bg-pink-300',
    glow: 'rgba(244,114,182,0.8)',
  },
  STAFF: {
    label: 'Staff',
    classes: 'text-emerald-200',
    dot: 'bg-emerald-300',
    glow: 'rgba(110,231,183,0.8)',
  },
  PARTICIPANT: {
    label: 'Participant',
    classes: 'text-white/70',
    dot: 'bg-white/60',
    glow: 'rgba(255,255,255,0.5)',
  },
};

export default function OrganizationSwitcher({
  organizations,
  activeOrganizationId,
  onChange,
  onReturnToParticipant,
}: OrganizationSwitcherProps) {
  const [open, setOpen] = useState(false);

  const activeOrganization =
    organizations.find(
      (organization) => organization.id === activeOrganizationId,
    ) ?? null;

  const activeTone = activeOrganization
    ? roleToneMap[activeOrganization.role]
    : null;

  const isParticipantWorkspace = activeOrganization === null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`group relative flex w-full items-center justify-between gap-3 overflow-hidden rounded-xl border bg-white/[.025] px-3 py-2.5 text-left backdrop-blur-md transition duration-300 ${
          open
            ? 'border-cyan-300/30 bg-white/[.045] shadow-[0_0_30px_-10px_rgba(34,211,238,.5)]'
            : 'border-white/[.08] hover:-translate-y-0.5 hover:border-cyan-300/25 hover:bg-white/[.045]'
        }`}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute -right-10 -top-10 h-24 w-24 rounded-full bg-[radial-gradient(circle,rgba(103,232,249,.16),transparent_65%)] blur-xl"
        />

        <div className="relative flex min-w-0 items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-cyan-300/25 bg-gradient-to-br from-cyan-400/20 to-violet-500/20">
            <span className="font-mono text-[10px] font-black tracking-[.1em] text-cyan-100">
              {activeOrganization
                ? activeOrganization.name.slice(0, 2).toUpperCase()
                : 'PT'}
            </span>
          </span>

          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-[-.02em] text-white">
              {activeOrganization?.name ?? 'Participant Workspace'}
            </p>

            <div className="mt-1 flex items-center gap-1.5">
              <span
                className={`h-1 w-1 shrink-0 rounded-full ${
                  activeTone?.dot ?? 'bg-emerald-300'
                }`}
              />

              <span
                className={`font-mono text-[8px] font-bold uppercase tracking-[.28em] ${
                  activeTone?.classes ?? 'text-emerald-200'
                } opacity-80`}
              >
                {activeTone?.label ?? 'Participant'}
              </span>
            </div>
          </div>
        </div>

        <span
          className={`relative grid h-6 w-6 shrink-0 place-items-center rounded-md border border-white/[.10] bg-white/[.025] text-white/50 transition-all duration-300 ${
            open
              ? 'rotate-180 border-cyan-300/40 bg-cyan-300/[.10] text-cyan-200'
              : 'group-hover:border-white/[.20] group-hover:text-white/80'
          }`}
        >
          <svg
            width="10"
            height="10"
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M3 4.5L6 7.5L9 4.5" />
          </svg>
        </span>
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close workspace switcher"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
          />

          <div
            role="listbox"
            aria-label="Select workspace"
            className="absolute left-0 right-0 top-[calc(100%+10px)] z-50 overflow-hidden rounded-2xl border border-white/[.10] bg-[#070914]/95 shadow-[0_30px_80px_-20px_rgba(0,0,0,.9)] backdrop-blur-2xl"
          >
            <div className="border-b border-white/[.08] px-4 py-3">
              <span className="font-mono text-[9px] font-bold uppercase tracking-[.32em] text-white/40">
                Switch Workspace
              </span>
            </div>

            <div className="max-h-72 space-y-1 overflow-y-auto p-2">
              <button
                type="button"
                role="option"
                aria-selected={isParticipantWorkspace}
                onClick={() => {
                  onReturnToParticipant();
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition ${
                  isParticipantWorkspace
                    ? 'bg-gradient-to-r from-cyan-300/[.12] to-transparent'
                    : 'hover:bg-white/[.045]'
                }`}
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-cyan-300/25 bg-cyan-300/[.08] font-mono text-[10px] font-black text-cyan-200">
                  PT
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-white">
                    Participant
                  </span>
                  <span className="mt-1 block font-mono text-[8px] uppercase tracking-[.26em] text-emerald-200">
                    Participant
                  </span>
                </span>

                {isParticipantWorkspace && (
                  <span className="text-cyan-200">✓</span>
                )}
              </button>

              {organizations.map((organization) => {
                const isActive =
                  organization.id === activeOrganizationId;

                const tone = roleToneMap[organization.role];

                return (
                  <button
                    key={organization.id}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => {
                      onChange(organization);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition ${
                      isActive
                        ? 'bg-gradient-to-r from-cyan-300/[.12] to-transparent'
                        : 'hover:bg-white/[.045]'
                    }`}
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/[.10] bg-white/[.04] font-mono text-[10px] font-black text-white/70">
                      {organization.name.slice(0, 2).toUpperCase()}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-white">
                        {organization.name}
                      </span>

                      <span
                        className={`mt-1 block font-mono text-[8px] uppercase tracking-[.26em] ${tone.classes}`}
                      >
                        {tone.label}
                      </span>
                    </span>

                    {isActive && (
                      <span className="text-cyan-200">✓</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="border-t border-white/[.08] p-2">
              <Link
                href="/organizations/create"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-xl p-2.5 transition hover:bg-white/[.045]"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-dashed border-white/[.15] text-white/50">
                  +
                </span>

                <span className="font-mono text-[9px] font-bold uppercase tracking-[.26em] text-white/60">
                  Create organization
                </span>
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
