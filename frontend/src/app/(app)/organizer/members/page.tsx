'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  FormEvent,
  MouseEvent as ReactMouseEvent,
} from 'react';
import Link from 'next/link';
import axios from 'axios';

import { useAuth } from '@/providers/auth-provider';
import { getApiErrorMessage } from '@/lib/auth';
import { canManageMembers } from '@/lib/permissions';

import {
  addOrganizationMember,
  getOrganizationMembers,
  removeOrganizationMember,
  transferOrganizationOwnership,
  updateOrganizationMemberRole,
} from '@/lib/services/organizations';

import type { OrganizationMember } from '@/types/organization';
import type { OrganizationRole } from '@/types/auth';

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: '-0.03em',
};

const ROLE_LABELS: Record<OrganizationRole, string> = {
  OWNER: 'Owner',
  ADMIN: 'Admin',
  ORGANIZER: 'Organizer',
  STAFF: 'Staff',
  PARTICIPANT: 'Participant',
};

const ROLE_DESCRIPTIONS: Record<OrganizationRole, string> = {
  OWNER: 'Full ownership — transfer only',
  ADMIN: 'Full management except ownership',
  ORGANIZER: 'Create and manage own events',
  STAFF: 'Check-in and attendance only',
  PARTICIPANT: 'No staff access',
};

const ROLE_TONES: Record<OrganizationRole, string> = {
  OWNER: 'border-cyan-200 bg-cyan-50 text-cyan-700',
  ADMIN: 'border-violet-200 bg-violet-50 text-violet-700',
  ORGANIZER: 'border-pink-200 bg-pink-50 text-pink-700',
  STAFF: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  PARTICIPANT: 'border-slate-200 bg-slate-50 text-slate-700',
};

const FALLBACK_ROLE_TONE =
  'border-slate-200 bg-slate-50 text-slate-700';

type MemberAction = 'role' | 'remove' | 'transfer';

interface ActionLoading {
  userId: number;
  action: MemberAction;
}

type ConfirmRequest =
  | {
      kind: 'remove';
      memberUserId: number;
      memberName: string;
    }
  | {
      kind: 'role';
      memberUserId: number;
      memberName: string;
      currentRole: OrganizationRole;
      nextRole: OrganizationRole;
    }
  | {
      kind: 'transfer';
      memberUserId: number;
      memberName: string;
    };

function getInitials(
  name?: string | null,
  email?: string | null,
): string {
  if (name?.trim()) {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase();
  }

  return email?.slice(0, 2).toUpperCase() ?? 'U';
}

function isValidOrganizationId(
  value: number | null,
): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value > 0
  );
}

export default function MembersPage() {
  const { user, activeOrganization } = useAuth();

  const orgId = activeOrganization?.id ?? null;
  const canManage = canManageMembers(activeOrganization);
  const isOwner = activeOrganization?.role === 'OWNER';

  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] =
    useState<ActionLoading | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [confirmRequest, setConfirmRequest] =
    useState<ConfirmRequest | null>(null);

  const requestIdRef = useRef(0);
  const currentOrgIdRef = useRef(orgId);

  currentOrgIdRef.current = orgId;

  const load = useCallback(
    async (signal?: AbortSignal, showLoader = true) => {
      if (!isValidOrganizationId(orgId)) {
        setMembers([]);
        setLoading(false);
        return;
      }

      const requestId = ++requestIdRef.current;

      try {
        if (showLoader) setLoading(true);
        setError('');

        const data = await getOrganizationMembers(orgId);

        if (
          signal?.aborted ||
          requestId !== requestIdRef.current ||
          currentOrgIdRef.current !== orgId
        ) {
          return;
        }

        if (!Array.isArray(data)) {
          throw new Error('Invalid members response.');
        }

        setMembers(data);
      } catch (err) {
        if (
          signal?.aborted ||
          axios.isCancel(err) ||
          requestId !== requestIdRef.current ||
          currentOrgIdRef.current !== orgId
        ) {
          return;
        }

        setError(
          getApiErrorMessage(
            err,
            'Failed to load organization members.',
          ),
        );
      } finally {
        if (
          !signal?.aborted &&
          requestId === requestIdRef.current &&
          currentOrgIdRef.current === orgId
        ) {
          setLoading(false);
        }
      }
    },
    [orgId],
  );

  useEffect(() => {
    const controller = new AbortController();

    setMembers([]);
    setError('');
    setActionLoading(null);
    setShowAddModal(false);
    setConfirmRequest(null);

    void load(controller.signal);

    return () => {
      controller.abort();
    };
  }, [load]);

  /* ============================================================
     Confirm request openers — no more window.confirm
     ============================================================ */

  const openRemoveConfirm = useCallback(
    (memberUserId: number) => {
      if (!isValidOrganizationId(orgId) || actionLoading) return;

      const member = members.find(
        (item) => item.userId === memberUserId,
      );

      if (!member || member.role === 'OWNER') return;

      setConfirmRequest({
        kind: 'remove',
        memberUserId,
        memberName:
          member.user?.name ||
          member.user?.email ||
          'this member',
      });
    },
    [orgId, actionLoading, members],
  );

  const openRoleConfirm = useCallback(
    (memberUserId: number, nextRole: OrganizationRole) => {
      if (!isValidOrganizationId(orgId) || actionLoading) return;

      const member = members.find(
        (item) => item.userId === memberUserId,
      );

      if (
        !member ||
        member.role === nextRole ||
        member.role === 'OWNER' ||
        !user ||
        member.userId === user.id
      ) {
        return;
      }

      setConfirmRequest({
        kind: 'role',
        memberUserId,
        memberName:
          member.user?.name ||
          member.user?.email ||
          'this member',
        currentRole: member.role,
        nextRole,
      });
    },
    [orgId, actionLoading, members, user],
  );

  const openTransferConfirm = useCallback(
    (memberUserId: number) => {
      if (
        !isValidOrganizationId(orgId) ||
        !isOwner ||
        actionLoading ||
        !user
      ) {
        return;
      }

      const member = members.find(
        (item) => item.userId === memberUserId,
      );

      if (
        !member ||
        member.role === 'OWNER' ||
        memberUserId === user.id
      ) {
        return;
      }

      setConfirmRequest({
        kind: 'transfer',
        memberUserId,
        memberName:
          member.user?.name ||
          member.user?.email ||
          'this member',
      });
    },
    [orgId, isOwner, actionLoading, members, user],
  );

  /* ============================================================
     Actual handlers — now called from the ConfirmDialog
     ============================================================ */

  const handleRemove = useCallback(
    async (memberUserId: number) => {
      if (!isValidOrganizationId(orgId) || actionLoading) return;

      const member = members.find(
        (item) => item.userId === memberUserId,
      );

      if (!member || member.role === 'OWNER') return;

      const organizationId = orgId;

      try {
        setActionLoading({
          userId: memberUserId,
          action: 'remove',
        });
        setError('');

        await removeOrganizationMember(
          organizationId,
          memberUserId,
        );

        if (currentOrgIdRef.current !== organizationId) return;

        setConfirmRequest(null);
        await load(undefined, false);
      } catch (err) {
        if (currentOrgIdRef.current === organizationId) {
          setError(
            getApiErrorMessage(err, 'Could not remove member.'),
          );
        }
      } finally {
        if (currentOrgIdRef.current === organizationId) {
          setActionLoading(null);
        }
      }
    },
    [orgId, actionLoading, members, load],
  );

  const handleRoleChange = useCallback(
    async (memberUserId: number, role: OrganizationRole) => {
      if (!isValidOrganizationId(orgId) || actionLoading) return;

      const member = members.find(
        (item) => item.userId === memberUserId,
      );

      if (
        !member ||
        member.role === role ||
        member.role === 'OWNER' ||
        !user ||
        member.userId === user.id
      ) {
        return;
      }

      const organizationId = orgId;

      try {
        setActionLoading({
          userId: memberUserId,
          action: 'role',
        });
        setError('');

        await updateOrganizationMemberRole(
          organizationId,
          memberUserId,
          { role },
        );

        if (currentOrgIdRef.current !== organizationId) return;

        setConfirmRequest(null);
        await load(undefined, false);
      } catch (err) {
        if (currentOrgIdRef.current === organizationId) {
          setError(
            getApiErrorMessage(
              err,
              'Could not update member role.',
            ),
          );
        }
      } finally {
        if (currentOrgIdRef.current === organizationId) {
          setActionLoading(null);
        }
      }
    },
    [orgId, actionLoading, members, user, load],
  );

  const handleTransferOwnership = useCallback(
    async (memberUserId: number) => {
      if (
        !isValidOrganizationId(orgId) ||
        !isOwner ||
        actionLoading ||
        !user
      ) {
        return;
      }

      const organizationId = orgId;

      try {
        setActionLoading({
          userId: memberUserId,
          action: 'transfer',
        });
        setError('');

        await transferOrganizationOwnership(
          organizationId,
          memberUserId,
        );

        if (currentOrgIdRef.current !== organizationId) return;

        setConfirmRequest(null);

        // Reload to refresh the auth provider's organization role.
        window.location.reload();
      } catch (err) {
        if (currentOrgIdRef.current === organizationId) {
          setError(
            getApiErrorMessage(
              err,
              'Could not transfer organization ownership.',
            ),
          );
        }
        setActionLoading(null);
      }
    },
    [orgId, isOwner, actionLoading, user],
  );

  const handleCloseModal = useCallback(() => {
    setShowAddModal(false);
  }, []);

  const handleMemberAdded = useCallback(() => {
    setShowAddModal(false);
    void load(undefined, false);
  }, [load]);

  /* ============================================================
     Routing guards
     ============================================================ */

  if (!user) return null;

  if (!activeOrganization) {
    return (
      <div className="eventx">
        <div className="mx-auto max-w-md py-24 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-xl font-bold text-indigo-600">
            ◈
          </div>

          <h2
            className="mt-5 text-xl tracking-[-.02em] text-slate-900"
            style={display}
          >
            No organization selected
          </h2>

          <p className="mt-2 text-sm text-slate-600">
            Pick an organization from the switcher in the topbar.
          </p>
        </div>
      </div>
    );
  }

  if (!canManage) {
    return (
      <div className="eventx">
        <div className="mx-auto max-w-md py-24 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-rose-50 text-xl font-bold text-rose-600">
            !
          </div>

          <h2
            className="mt-5 text-xl tracking-[-.02em] text-slate-900"
            style={display}
          >
            Access restricted
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            Members are managed by owners and admins only.
          </p>

          <Link
            href="/organizer"
            className="group mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 active:translate-y-px"
          >
            <span
              aria-hidden="true"
              className="transition-transform duration-200 group-hover:-translate-x-0.5"
            >
              ←
            </span>
            Back to workspace
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div
        className="eventx flex min-h-[50vh] items-center justify-center"
        role="status"
        aria-live="polite"
      >
        <div className="flex flex-col items-center gap-5">
          <div
            aria-hidden="true"
            className="relative h-12 w-12"
          >
            <span className="absolute inset-0 rounded-full border-2 border-slate-200" />
            <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-indigo-600 border-r-cyan-400" />
            <span className="absolute inset-4 rounded-full bg-indigo-600" />
          </div>

          <p className="text-sm font-medium text-slate-600">
            Loading members...
          </p>
        </div>
      </div>
    );
  }

  const assignableRoles: OrganizationRole[] = isOwner
    ? ['ADMIN', 'ORGANIZER', 'STAFF', 'PARTICIPANT']
    : ['ORGANIZER', 'STAFF', 'PARTICIPANT'];

  return (
    <div className="eventx">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[36rem] bg-[radial-gradient(ellipse_at_20%_0%,rgba(99,102,241,.08),transparent_55%),radial-gradient(ellipse_at_85%_10%,rgba(6,182,212,.08),transparent_50%)]"
      />

      <div className="relative z-10">
        <section className="mb-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <h1
                className="text-3xl leading-tight tracking-[-.04em] text-slate-900 sm:text-4xl"
                style={display}
              >
                Team members
              </h1>

              <p className="mt-3 max-w-xl text-base leading-7 text-slate-600">
                Manage who can help run events, check in participants,
                and access organization settings.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="group inline-flex h-11 items-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 active:translate-y-px"
            >
              Add member
              <span
                aria-hidden="true"
                className="transition-transform duration-200 group-hover:translate-x-0.5"
              >
                →
              </span>
            </button>
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm leading-6 text-rose-700"
          >
            <span
              aria-hidden="true"
              className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-rose-600 text-[11px] font-bold text-white"
            >
              !
            </span>

            <span className="flex-1">{error}</span>

            <button
              type="button"
              onClick={() => setError('')}
              aria-label="Dismiss error"
              className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-rose-500 transition hover:bg-rose-100"
            >
              ✕
            </button>
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {members.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-xl font-bold text-indigo-600">
                ◌
              </div>

              <h2
                className="mt-5 text-xl tracking-[-.02em] text-slate-900"
                style={display}
              >
                {error ? 'Unable to load members' : 'No members yet'}
              </h2>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
                {error
                  ? 'There was a problem retrieving your organization members. Please try again.'
                  : 'Add your first team member to start collaborating on events.'}
              </p>

              {error ? (
                <button
                  type="button"
                  onClick={() => void load()}
                  className="mt-6 inline-flex h-10 items-center justify-center rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500"
                >
                  Try again
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="group mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 active:translate-y-px"
                >
                  Add member
                  <span
                    aria-hidden="true"
                    className="transition-transform duration-200 group-hover:translate-x-0.5"
                  >
                    →
                  </span>
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {members.map((member) => {
                const canManageThisMember =
                  member.userId !== user.id &&
                  member.role !== 'OWNER' &&
                  (isOwner || member.role !== 'ADMIN');

                const canTransfer =
                  isOwner &&
                  member.userId !== user.id &&
                  member.role !== 'OWNER';

                return (
                  <li key={member.id}>
                    <MemberRow
                      member={member}
                      currentUserId={user.id}
                      canManage={canManageThisMember}
                      canTransfer={canTransfer}
                      assignableRoles={assignableRoles}
                      busy={actionLoading?.userId === member.userId}
                      busyAction={
                        actionLoading?.userId === member.userId
                          ? actionLoading.action
                          : null
                      }
                      onRoleChange={(role) =>
                        openRoleConfirm(member.userId, role)
                      }
                      onRemove={() =>
                        openRemoveConfirm(member.userId)
                      }
                      onTransfer={() =>
                        openTransferConfirm(member.userId)
                      }
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {showAddModal && (
          <AddMemberModal
            orgId={orgId!}
            assignableRoles={assignableRoles}
            onClose={handleCloseModal}
            onAdded={handleMemberAdded}
          />
        )}

        {confirmRequest && (
          <ConfirmDialog
            request={confirmRequest}
            loading={actionLoading !== null}
            onCancel={() => setConfirmRequest(null)}
            onConfirm={() => {
              if (confirmRequest.kind === 'remove') {
                void handleRemove(confirmRequest.memberUserId);
              } else if (confirmRequest.kind === 'role') {
                void handleRoleChange(
                  confirmRequest.memberUserId,
                  confirmRequest.nextRole,
                );
              } else if (confirmRequest.kind === 'transfer') {
                void handleTransferOwnership(
                  confirmRequest.memberUserId,
                );
              }
            }}
          />
        )}
      </div>
    </div>
  );
}

/* ============================================================
   MemberRow
   ============================================================ */

function MemberRow({
  member,
  currentUserId,
  canManage,
  canTransfer,
  assignableRoles,
  busy,
  busyAction,
  onRoleChange,
  onRemove,
  onTransfer,
}: {
  member: OrganizationMember;
  currentUserId: number;
  canManage: boolean;
  canTransfer: boolean;
  assignableRoles: OrganizationRole[];
  busy: boolean;
  busyAction: MemberAction | null;
  onRoleChange: (role: OrganizationRole) => void;
  onRemove: () => void;
  onTransfer: () => void;
}) {
  const isSelf = member.userId === currentUserId;

  const initials = getInitials(
    member.user?.name,
    member.user?.email,
  );

  return (
    <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-indigo-50 text-sm font-bold text-indigo-700">
          {member.user?.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={member.user.avatar}
              alt={
                member.user.name
                  ? `${member.user.name}'s avatar`
                  : 'Member avatar'
              }
              className="h-full w-full object-cover"
              loading="lazy"
              referrerPolicy="no-referrer"
            />
          ) : (
            initials
          )}
        </div>

        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-slate-900">
            {member.user?.name ?? 'Unnamed user'}

            {isSelf && (
              <span className="ml-2 rounded-full bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700">
                you
              </span>
            )}
          </p>

          <p className="mt-0.5 truncate text-xs text-slate-500">
            {member.user?.email ?? ''}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${
            ROLE_TONES[member.role] ?? FALLBACK_ROLE_TONE
          }`}
        >
          {ROLE_LABELS[member.role] ?? 'Unknown role'}
        </span>

        {canManage && (
          <>
            <label
              className="sr-only"
              htmlFor={`role-${member.id}`}
            >
              Change role for {member.user?.name ?? 'member'}
            </label>

            <select
              id={`role-${member.id}`}
              value={member.role}
              onChange={(event) => {
                const nextRole = event.target.value;

                if (
                  assignableRoles.includes(
                    nextRole as OrganizationRole,
                  ) &&
                  nextRole !== member.role
                ) {
                  onRoleChange(nextRole as OrganizationRole);
                }
              }}
              disabled={busy}
              className="h-9 cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-900 outline-none transition hover:border-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value={member.role} disabled>
                {ROLE_LABELS[member.role] ?? 'Current role'}
              </option>

              {assignableRoles
                .filter((role) => role !== member.role)
                .map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </option>
                ))}
            </select>

            <button
              type="button"
              onClick={onRemove}
              disabled={busy}
              aria-label={`Remove ${member.user?.name ?? 'member'}`}
              className="inline-flex h-9 items-center rounded-lg border border-rose-200 bg-white px-3 text-xs font-semibold text-rose-700 transition hover:border-rose-300 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy && busyAction === 'remove'
                ? 'Removing...'
                : 'Remove'}
            </button>
          </>
        )}

        {canTransfer && (
          <button
            type="button"
            onClick={onTransfer}
            disabled={busy}
            aria-label={`Transfer ownership to ${member.user?.name ?? 'member'}`}
            className="inline-flex h-9 items-center rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-800 transition hover:border-amber-400 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy && busyAction === 'transfer'
              ? 'Transferring...'
              : 'Transfer ownership'}
          </button>
        )}

        {busy && (
          <span
            className="text-xs text-slate-500"
            role="status"
            aria-live="polite"
          >
            {busyAction === 'role' && 'Saving role...'}
            {busyAction === 'remove' && 'Removing member...'}
            {busyAction === 'transfer' && 'Transferring ownership...'}
          </span>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   ConfirmDialog — replaces window.confirm + window.alert
   ============================================================ */

function ConfirmDialog({
  request,
  loading,
  onCancel,
  onConfirm,
}: {
  request: ConfirmRequest;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const loadingRef = useRef(loading);

  loadingRef.current = loading;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement as HTMLElement | null;

    document.body.style.overflow = 'hidden';
    cancelButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (!loadingRef.current) {
          event.preventDefault();
          onCancel();
        }
        return;
      }

      if (event.key !== 'Tab') return;

      const focusableElements =
        dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled), [href], [tabindex]:not([tabindex="-1"])',
        );

      if (!focusableElements?.length) return;

      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [onCancel]);

  const handleBackdropClick = (
    event: ReactMouseEvent<HTMLDivElement>,
  ) => {
    if (event.target === event.currentTarget && !loading) {
      onCancel();
    }
  };

  const config = getConfirmConfig(request);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-900/40 px-4 py-8 backdrop-blur-sm"
      onMouseDown={handleBackdropClick}
    >
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-description"
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20"
      >
        {/* Icon band */}
        <div
          className={`flex items-center gap-3 border-b px-6 py-5 ${config.bandClass}`}
        >
          <span
            aria-hidden="true"
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-base font-bold ${config.iconClass}`}
          >
            {config.icon}
          </span>

          <div className="min-w-0">
            <p
              className={`text-xs font-semibold uppercase tracking-wider ${config.eyebrowClass}`}
            >
              {config.eyebrow}
            </p>

            <h2
              id="confirm-title"
              className="mt-0.5 text-base tracking-[-.01em] text-slate-900"
              style={display}
            >
              {config.title}
            </h2>
          </div>
        </div>

        {/* Body */}
        <div id="confirm-description" className="px-6 py-5">
          <p className="text-sm leading-6 text-slate-700">
            {config.description}
          </p>

          {config.detailBlock && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              {config.detailBlock}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="grid gap-2 border-t border-slate-100 px-6 py-4 sm:grid-cols-2">
          <button
            ref={cancelButtonRef}
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`inline-flex h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold text-white shadow-lg transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 ${config.confirmClass}`}
          >
            {loading ? (
              <>
                <span
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                />
                Working...
              </>
            ) : (
              config.confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   Confirm config — the copy that replaces window.confirm text
   ============================================================ */

function getConfirmConfig(request: ConfirmRequest) {
  if (request.kind === 'remove') {
    return {
      icon: '−',
      eyebrow: 'Remove member',
      title: `Remove ${request.memberName}?`,
      description:
        'They will immediately lose access to organization resources and permissions. This can be reverted by adding them back later.',
      detailBlock: null,
      confirmLabel: 'Remove member',
      bandClass: 'border-rose-100 bg-rose-50',
      iconClass: 'bg-rose-100 text-rose-700',
      eyebrowClass: 'text-rose-700',
      confirmClass:
        'bg-rose-600 hover:bg-rose-500 shadow-rose-600/25',
    };
  }

  if (request.kind === 'role') {
    const from = ROLE_LABELS[request.currentRole];
    const to = ROLE_LABELS[request.nextRole];
    const toDescription = ROLE_DESCRIPTIONS[request.nextRole];

    return {
      icon: '↻',
      eyebrow: 'Change role',
      title: `Change ${request.memberName}'s role?`,
      description:
        'Their permissions take effect immediately after this change.',
      detailBlock: (
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500">From</span>
            <span className="font-semibold text-slate-900">{from}</span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500">To</span>
            <span className="font-semibold text-slate-900">{to}</span>
          </div>

          <div className="border-t border-slate-200 pt-2 text-xs leading-5 text-slate-600">
            {toDescription}
          </div>
        </div>
      ),
      confirmLabel: 'Change role',
      bandClass: 'border-indigo-100 bg-indigo-50',
      iconClass: 'bg-indigo-100 text-indigo-700',
      eyebrowClass: 'text-indigo-700',
      confirmClass:
        'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/25',
    };
  }

  return {
    icon: '⇪',
    eyebrow: 'Transfer ownership',
    title: `Transfer ownership to ${request.memberName}?`,
    description:
      'Only the new owner will have ownership privileges after this action. This cannot be undone by you.',
    detailBlock: (
      <ul className="space-y-2 text-sm text-slate-700">
        <li className="flex gap-2">
          <span className="text-amber-600">•</span>
          <span>They will become the new <strong>Owner</strong>.</span>
        </li>
        <li className="flex gap-2">
          <span className="text-amber-600">•</span>
          <span>Your role will change from <strong>Owner</strong> to <strong>Admin</strong>.</span>
        </li>
        <li className="flex gap-2">
          <span className="text-amber-600">•</span>
          <span>You will lose the ability to transfer ownership.</span>
        </li>
      </ul>
    ),
    confirmLabel: 'Transfer ownership',
    bandClass: 'border-amber-100 bg-amber-50',
    iconClass: 'bg-amber-100 text-amber-700',
    eyebrowClass: 'text-amber-700',
    confirmClass:
      'bg-amber-600 hover:bg-amber-500 shadow-amber-600/25',
  };
}

/* ============================================================
   AddMemberModal
   ============================================================ */

function AddMemberModal({
  orgId,
  assignableRoles,
  onClose,
  onAdded,
}: {
  orgId: number;
  assignableRoles: OrganizationRole[];
  onClose: () => void;
  onAdded: () => void;
}) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<OrganizationRole>(
    assignableRoles[0] ?? 'PARTICIPANT',
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const dialogRef = useRef<HTMLDivElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const loadingRef = useRef(loading);

  loadingRef.current = loading;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement as HTMLElement | null;

    document.body.style.overflow = 'hidden';
    emailInputRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (!loadingRef.current) {
          event.preventDefault();
          onClose();
        }
        return;
      }

      if (event.key !== 'Tab') return;

      const focusableElements =
        dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [href], [tabindex]:not([tabindex="-1"])',
        );

      if (!focusableElements?.length) return;

      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [onClose]);

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (loading) return;

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setError('Please enter an email address.');
      return;
    }

    if (!assignableRoles.includes(role)) {
      setError('Please select a valid member role.');
      return;
    }

    try {
      setLoading(true);
      setError('');

      await addOrganizationMember(orgId, {
        email: normalizedEmail,
        role,
      });

      onAdded();
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Could not add this member.'),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleBackdropClick = (
    event: ReactMouseEvent<HTMLDivElement>,
  ) => {
    if (event.target === event.currentTarget && !loading) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-900/40 px-4 py-8 backdrop-blur-sm"
      onMouseDown={handleBackdropClick}
    >
      <div
        ref={dialogRef}
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-member-title"
        aria-describedby="add-member-description"
      >
        <div className="h-1.5 bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-400" />

        <form
          onSubmit={handleSubmit}
          className="relative p-6 sm:p-7"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Add team member
          </p>

          <h2
            id="add-member-title"
            className="mt-2 text-xl tracking-[-.02em] text-slate-900 sm:text-2xl"
            style={display}
          >
            Invite someone to help
          </h2>

          <p
            id="add-member-description"
            className="mt-2 text-sm leading-6 text-slate-600"
          >
            They need an existing EventX account. Enter the email they
            signed up with.
          </p>

          <div className="mt-5">
            <label
              htmlFor="member-email"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Email address
            </label>

            <input
              ref={emailInputRef}
              id="member-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="teammate@example.com"
              required
              disabled={loading}
              autoComplete="email"
              maxLength={254}
              className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400"
            />
          </div>

          <fieldset className="mt-5">
            <legend className="mb-2 text-sm font-medium text-slate-700">
              Role
            </legend>

            <div className="space-y-2">
              {assignableRoles.map((r) => {
                const selected = role === r;

                return (
                  <label
                    key={r}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border px-4 py-3 transition ${
                      selected
                        ? 'border-indigo-300 bg-indigo-50'
                        : 'border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50'
                    } ${
                      loading ? 'cursor-not-allowed opacity-60' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">
                        {ROLE_LABELS[r]}
                      </p>

                      <p className="mt-0.5 text-xs text-slate-500">
                        {ROLE_DESCRIPTIONS[r]}
                      </p>
                    </div>

                    <span
                      aria-hidden="true"
                      className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border transition ${
                        selected
                          ? 'border-indigo-600 bg-indigo-600'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {selected && (
                        <span className="h-2 w-2 rounded-full bg-white" />
                      )}
                    </span>

                    <input
                      type="radio"
                      name="member-role"
                      value={r}
                      checked={selected}
                      onChange={() => setRole(r)}
                      disabled={loading}
                      className="sr-only"
                    />
                  </label>
                );
              })}
            </div>
          </fieldset>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-5 text-rose-700"
            >
              {error}
            </div>
          )}

          <div className="mt-6 grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading || assignableRoles.length === 0}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                  />
                  Adding...
                </>
              ) : (
                'Add member'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}