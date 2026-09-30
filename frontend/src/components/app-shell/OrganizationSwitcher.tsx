'use client';

import { useState } from 'react';

interface Organization {
  id: number;
  name: string;
  role: 'OWNER' | 'ADMIN' | 'ORGANIZER' | 'STAFF' | 'PARTICIPANT';
}

interface OrganizationSwitcherProps {
  organizations?: Organization[];
  activeOrganizationId?: number;
  onChange?: (organization: Organization) => void;
}

const defaultOrganizations: Organization[] = [
  { id: 1, name: 'AIUB', role: 'OWNER' },
];

const roleToneMap: Record<
  Organization['role'],
  { label: string; classes: string; dot: string; glow: string }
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
  organizations = defaultOrganizations,
  activeOrganizationId,
  onChange,
}: OrganizationSwitcherProps) {
  const [open, setOpen] = useState(false);

  const activeOrganization =
    organizations.find(
      (organization) =>
        organization.id === activeOrganizationId,
    ) ?? organizations[0];

  if (!activeOrganization) {
    return null;
  }

  const activeTone = roleToneMap[activeOrganization.role];

  return (
    <div className="relative">
      {/* ============================================================
          TRIGGER BUTTON
      ============================================================ */}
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
        {/* Corner glow */}
        <span
          aria-hidden
          className="pointer-events-none absolute -right-10 -top-10 h-24 w-24 rounded-full bg-[radial-gradient(circle,rgba(103,232,249,.16),transparent_65%)] blur-xl"
        />

        <div className="relative flex min-w-0 items-center gap-3">
          {/* Org avatar */}
          <span className="relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-lg border border-cyan-300/25 bg-gradient-to-br from-cyan-400/20 to-violet-500/20">
            <span
              aria-hidden
              className="absolute inset-0 bg-[conic-gradient(from_0deg,transparent,#67e8f9,transparent_35%)] opacity-40"
              style={{ animation: 'orbit 6s linear infinite' }}
            />

            <span className="relative font-mono text-[10px] font-black tracking-[.1em] text-cyan-100">
              {activeOrganization.name.slice(0, 2).toUpperCase()}
            </span>
          </span>

          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-[-.02em] text-white">
              {activeOrganization.name}
            </p>

            <div className="mt-1 flex items-center gap-1.5">
              <span
                className={`h-1 w-1 shrink-0 rounded-full ${activeTone.dot}`}
                style={{ boxShadow: `0 0 8px ${activeTone.glow}` }}
              />

              <span
                className={`font-mono text-[8px] font-bold uppercase tracking-[.28em] ${activeTone.classes} opacity-80`}
              >
                {activeTone.label}
              </span>
            </div>
          </div>
        </div>

        {/* Chevron */}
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

      {/* ============================================================
          DROPDOWN
      ============================================================ */}
      {open && (
        <>
          {/* Invisible click-catcher */}
          <button
            type="button"
            aria-label="Close organization switcher"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
          />

          <div
            role="listbox"
            className="absolute left-0 right-0 top-[calc(100%+10px)] z-50 overflow-hidden rounded-2xl border border-white/[.10] bg-[#070914]/95 backdrop-blur-2xl shadow-[0_30px_80px_-20px_rgba(0,0,0,.9)]"
          >
            {/* Top accent line */}
            <span
              aria-hidden
              className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent"
            />

            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/[.08] px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="h-px w-3 bg-cyan-300/50" />

                <span className="font-mono text-[9px] font-bold uppercase tracking-[.32em] text-white/40">
                  My Organizations
                </span>
              </div>

              <span className="font-mono text-[8px] font-bold tracking-[.15em] text-white/25">
                {String(organizations.length).padStart(2, '0')}
              </span>
            </div>

            {/* Organization list */}
            <div className="max-h-72 overflow-y-auto p-2">
              <div className="space-y-1">
                {organizations.map((organization) => {
                  const isActive =
                    organization.id === activeOrganization.id;
                  const tone = roleToneMap[organization.role];

                  return (
                    <button
                      key={organization.id}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => {
                        onChange?.(organization);
                        setOpen(false);
                      }}
                      className={`group relative flex w-full items-center gap-3 overflow-hidden rounded-xl p-2.5 text-left transition duration-300 ${
                        isActive
                          ? 'bg-gradient-to-r from-cyan-300/[.12] via-cyan-300/[.05] to-transparent'
                          : 'hover:bg-white/[.045]'
                      }`}
                    >
                      {/* Active left indicator */}
                      {isActive && (
                        <span
                          aria-hidden
                          className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-cyan-300 shadow-[0_0_10px_2px_rgba(103,232,249,.7)]"
                        />
                      )}

                      {/* Org avatar */}
                      <span
                        className={`relative grid h-9 w-9 shrink-0 place-items-center rounded-lg border font-mono text-[10px] font-black tracking-[.1em] transition ${
                          isActive
                            ? 'border-cyan-300/30 bg-cyan-300/[.10] text-cyan-200 shadow-[0_0_16px_-4px_rgba(34,211,238,.6)]'
                            : 'border-white/[.08] bg-white/[.04] text-white/50 group-hover:border-white/[.15] group-hover:text-white/80'
                        }`}
                      >
                        {organization.name.slice(0, 2).toUpperCase()}
                      </span>

                      {/* Info */}
                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-sm font-bold tracking-[-.02em] transition ${
                            isActive ? 'text-white' : 'text-white/80 group-hover:text-white'
                          }`}
                        >
                          {organization.name}
                        </p>

                        <div className="mt-1 flex items-center gap-1.5">
                          <span
                            className={`h-1 w-1 shrink-0 rounded-full ${tone.dot}`}
                            style={{ boxShadow: `0 0 6px ${tone.glow}` }}
                          />

                          <span
                            className={`font-mono text-[8px] font-bold uppercase tracking-[.26em] ${tone.classes} opacity-80`}
                          >
                            {tone.label}
                          </span>
                        </div>
                      </div>

                      {/* Active check */}
                      {isActive && (
                        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-cyan-300/40 bg-cyan-300/[.12] text-cyan-200">
                          <svg
                            width="10"
                            height="10"
                            viewBox="0 0 12 12"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden
                          >
                            <path d="M2.5 6L5 8.5L9.5 3.5" />
                          </svg>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Footer — create org */}
            <div className="border-t border-white/[.08] p-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="group flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition hover:bg-white/[.045]"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-dashed border-white/[.15] bg-white/[.02] text-white/40 transition group-hover:border-cyan-300/40 group-hover:bg-cyan-300/[.06] group-hover:text-cyan-200">
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 14 14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    aria-hidden
                  >
                    <path d="M7 2V12M2 7H12" />
                  </svg>
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate font-mono text-[9px] font-bold uppercase tracking-[.26em] text-white/50 transition group-hover:text-white/80">
                    Create organization
                  </p>
                </div>

                <span className="font-mono text-[10px] text-white/25 transition group-hover:translate-x-0.5 group-hover:text-cyan-200">
                  →
                </span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* Keyframes — injected once per mount */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @keyframes orbit {
              from { transform: rotate(0deg); }
              to   { transform: rotate(360deg); }
            }
          `,
        }}
      />
    </div>
  );
}