'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

import { getPublicEvents } from '@/lib/services/events';
import { useAuth } from '@/providers/auth-provider';

import type { Event } from '@/types/event';
import type { Organization } from '@/types/organization';

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: '-0.03em',
} as const;

const canManageOrganization = (role: Organization['role']) =>
  role === 'OWNER' || role === 'ADMIN' || role === 'ORGANIZER' || role === 'STAFF';

export default function DashboardPage() {
  const router = useRouter();

  const {
    user,
    organizations,
    organizationsLoaded,
    refreshOrganizations,
    switchOrganization,
    loading: authLoading,
  } = useAuth();

  const [events, setEvents] = useState<Event[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState('');
  const [organizationError, setOrganizationError] = useState('');

  const fetchEvents = useCallback(async () => {
    try {
      setEventsLoading(true);
      setEventsError('');

      const all = await getPublicEvents();

      const upcoming = all
        .filter((event) => event.status === 'PUBLISHED')
        .sort(
          (a, b) =>
            new Date(a.startDate).getTime() - new Date(b.startDate).getTime(),
        );

      setEvents(upcoming.slice(0, 6));
    } catch (error) {
      console.error('Failed to fetch events:', error);
      setEventsError('Unable to load events. Please try again.');
    } finally {
      setEventsLoading(false);
    }
  }, []);

  const fetchOrganizations = useCallback(async () => {
    try {
      setOrganizationError('');
      await refreshOrganizations();
    } catch (error) {
      console.error('Failed to fetch organizations:', error);
      setOrganizationError(
        'Unable to load your organizations. Please try again.',
      );
    }
  }, [refreshOrganizations]);

  useEffect(() => {
    void fetchEvents();
  }, [fetchEvents]);

  useEffect(() => {
    if (authLoading || !user || organizationsLoaded) return;
    void fetchOrganizations();
  }, [authLoading, user, organizationsLoaded, fetchOrganizations]);

  const openOrganization = (organization: Organization) => {
    if (!canManageOrganization(organization.role)) return;
    switchOrganization(organization.id);
    router.push('/organizer');
  };

  const formatDate = (date: string) => {
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return 'Date unavailable';
    return parsed.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatTime = (date: string) => {
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return '';
    return parsed.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  if (authLoading || !user) return null;

  const organizationsLoading = !organizationsLoaded;

  return (
    <div className="eventx">
      {/* Header */}
      <header className="fade-up mb-8">
        <h1
          className="text-3xl leading-tight tracking-[-.04em] text-slate-900 sm:text-4xl"
          style={display}
        >
          Welcome back,{' '}
          <span className="bg-gradient-to-r from-indigo-600 to-cyan-500 bg-clip-text text-transparent">
            {user.name.split(' ')[0] || 'Participant'}
          </span>
        </h1>

        <p className="mt-2 text-base leading-7 text-slate-600">
          Discover events and manage your participation.
        </p>
      </header>

      {/* Quick actions */}
      <section
        aria-label="Quick actions"
        className="fade-up-1 mb-10 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <QuickAction
          href="/events"
          title="Browse events"
          description="Explore upcoming events"
          icon="→"
          accent="indigo"
        />
        <QuickAction
          href="/dashboard/my-events"
          title="My events"
          description="View your registrations"
          icon="✓"
          accent="cyan"
        />
        <QuickAction
          href="/dashboard/qr"
          title="My QR codes"
          description="Access event check-ins"
          icon="▦"
          accent="violet"
        />
        <QuickAction
          href="/dashboard/certificates"
          title="Certificates"
          description="View earned certificates"
          icon="★"
          accent="emerald"
        />
      </section>

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_22rem]">
        {/* Upcoming events */}
        <section className="fade-up-2 min-w-0">
          <SectionHeader
            title="Upcoming events"
            description="Find an event and reserve your place."
            count={eventsLoading || eventsError ? undefined : events.length}
            actionHref="/events"
            actionLabel="View all →"
          />

          {eventsLoading ? (
            <div className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-96 animate-pulse rounded-3xl border border-slate-200 bg-slate-200/60"
                />
              ))}
            </div>
          ) : eventsError ? (
            <StatePanel
              tone="error"
              icon="!"
              title="Event service unavailable"
              description={eventsError}
            >
              <button
                type="button"
                onClick={() => void fetchEvents()}
                className="btn btn-primary mt-6"
              >
                Try again
              </button>
            </StatePanel>
          ) : events.length === 0 ? (
            <StatePanel
              icon="◌"
              title="Nothing on the calendar"
              description="There are currently no published events available."
            >
              <Link href="/events" className="btn btn-primary mt-6">
                Browse events
              </Link>
            </StatePanel>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">
              {events.map((event, index) => (
                <EventCard
                  key={event.id}
                  event={event}
                  index={index}
                  formatDate={formatDate}
                  formatTime={formatTime}
                />
              ))}
            </div>
          )}
        </section>

        {/* Organizations */}
        <aside className="fade-up-2 min-w-0">
          <SectionHeader
            title="My organizations"
            description="Access your workspaces."
            count={
              organizationsLoading || organizationError
                ? undefined
                : organizations.length
            }
            actionHref="/organizations/create"
            actionLabel="+ Create"
          />

          {organizationsLoading ? (
            <div className="space-y-4">
              {[1, 2].map((item) => (
                <div
                  key={item}
                  className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-slate-200/60"
                />
              ))}
            </div>
          ) : organizationError ? (
            <StatePanel
              tone="error"
              icon="!"
              title="Couldn’t load organizations"
              description={organizationError}
            >
              <button
                type="button"
                onClick={() => void fetchOrganizations()}
                className="btn btn-secondary btn-sm mt-5"
              >
                Try again
              </button>
            </StatePanel>
          ) : organizations.length === 0 ? (
            <StatePanel
              icon="◈"
              title="Create your first workspace"
              description="Start an organization, publish events, and manage your team from one place."
            >
              <Link
                href="/organizations/create"
                className="btn btn-primary mt-6"
              >
                Create organization
              </Link>
            </StatePanel>
          ) : (
            <div className="space-y-4">
              {organizations.map((organization) => (
                <OrganizationCard
                  key={organization.id}
                  organization={organization}
                  canManage={canManageOrganization(organization.role)}
                  onOpen={() => openOrganization(organization)}
                />
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 Subcomponents                              */
/* -------------------------------------------------------------------------- */

function SectionHeader({
  title,
  description,
  count,
  actionHref,
  actionLabel,
}: {
  title: string;
  description: string;
  count?: number;
  actionHref: string;
  actionLabel: string;
}) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4 border-b border-slate-200 pb-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h2
            className="text-xl tracking-[-.02em] text-slate-900"
            style={display}
          >
            {title}
          </h2>

          {typeof count === 'number' && (
            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">
              {count}
            </span>
          )}
        </div>

        <p className="mt-1 text-sm text-slate-600">{description}</p>
      </div>

      <Link
        href={actionHref}
        className="shrink-0 text-sm font-semibold text-indigo-600 transition hover:text-indigo-500"
      >
        {actionLabel}
      </Link>
    </div>
  );
}

function StatePanel({
  tone = 'neutral',
  icon,
  title,
  description,
  children,
}: {
  tone?: 'neutral' | 'error';
  icon: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  const isError = tone === 'error';

  return (
    <div
      className={`rounded-3xl border px-6 py-12 text-center ${
        isError
          ? 'border-rose-200 bg-rose-50'
          : 'border-dashed border-slate-300 bg-white'
      }`}
    >
      <div
        className={`mx-auto grid h-12 w-12 place-items-center rounded-2xl text-xl font-bold ${
          isError
            ? 'bg-rose-100 text-rose-600'
            : 'bg-indigo-50 text-indigo-600'
        }`}
      >
        {icon}
      </div>

      <h3
        className="mt-4 text-lg tracking-[-.01em] text-slate-900"
        style={display}
      >
        {title}
      </h3>

      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-600">
        {description}
      </p>

      {children}
    </div>
  );
}

function QuickAction({
  href,
  title,
  description,
  icon,
  accent,
}: {
  href: string;
  title: string;
  description: string;
  icon: string;
  accent: 'cyan' | 'indigo' | 'violet' | 'emerald';
}) {
  const accents = {
    cyan: { tile: 'bg-cyan-50 text-cyan-700', hover: 'hover:border-cyan-300' },
    indigo: {
      tile: 'bg-indigo-50 text-indigo-700',
      hover: 'hover:border-indigo-300',
    },
    violet: {
      tile: 'bg-violet-50 text-violet-700',
      hover: 'hover:border-violet-300',
    },
    emerald: {
      tile: 'bg-emerald-50 text-emerald-700',
      hover: 'hover:border-emerald-300',
    },
  };

  const a = accents[accent];

  return (
    <Link
      href={href}
      className={`group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-md ${a.hover}`}
    >
      <div
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-base font-bold ${a.tile}`}
      >
        {icon}
      </div>

      <div className="min-w-0 flex-1">
        <p
          className="truncate text-sm tracking-[-.01em] text-slate-900"
          style={display}
        >
          {title}
        </p>
        <p className="mt-0.5 truncate text-xs text-slate-600">{description}</p>
      </div>

      <span
        aria-hidden
        className="text-slate-400 transition duration-300 group-hover:translate-x-1 group-hover:text-indigo-600"
      >
        →
      </span>
    </Link>
  );
}

function OrganizationCard({
  organization,
  canManage,
  onOpen,
}: {
  organization: Organization;
  canManage: boolean;
  onOpen: () => void;
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-300 hover:border-indigo-300 hover:shadow-md">
      <div className="flex items-center gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-indigo-50 text-base font-bold text-indigo-700">
          {organization.logo ? (
            <Image
              src={organization.logo}
              alt={`${organization.name} logo`}
              width={44}
              height={44}
              className="h-full w-full object-cover"
            />
          ) : (
            organization.name.charAt(0).toUpperCase()
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm text-slate-900" style={display}>
            {organization.name}
          </h3>
          <p className="mt-0.5 truncate text-xs text-slate-600">
            eventx/{organization.slug}
          </p>
        </div>

        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
            organization.role === 'OWNER'
              ? 'bg-indigo-50 text-indigo-700 ring-indigo-600/20'
              : 'bg-slate-100 text-slate-700 ring-slate-500/20'
          }`}
        >
          {organization.role}
        </span>
      </div>

      {organization.description && (
        <p className="mt-3 line-clamp-2 text-sm leading-5 text-slate-600">
          {organization.description}
        </p>
      )}

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
        <span className="text-xs text-slate-600">
          {canManage ? 'Management access' : 'Participant access'}
        </span>

        {canManage ? (
          <button
            type="button"
            onClick={onOpen}
            className="group/button inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 active:translate-y-px"
          >
            Open workspace
            <span
              aria-hidden
              className="transition-transform group-hover/button:translate-x-0.5"
            >
              →
            </span>
          </button>
        ) : (
          <span className="text-xs font-medium text-slate-600">Member</span>
        )}
      </div>
    </article>
  );
}

function EventCard({
  event,
  index,
  formatDate,
  formatTime,
}: {
  event: Event;
  index: number;
  formatDate: (date: string) => string;
  formatTime: (date: string) => string;
}) {
  return (
    <article
      className="fade-up group flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-900/10"
      style={{ animationDelay: `${Math.min(index * 70, 500)}ms` }}
    >
      <div className="relative h-44 shrink-0 overflow-hidden bg-slate-100">
        {event.image ? (
          <Image
            src={event.image}
            alt={event.title}
            fill
            sizes="(min-width: 1536px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-indigo-100 via-white to-cyan-100">
            <span
              className="text-5xl font-black tracking-[-0.05em] text-slate-300"
              style={display}
            >
              Event<span className="text-cyan-400">X</span>
            </span>
          </div>
        )}

        <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-emerald-700 shadow-sm ring-1 ring-emerald-600/20">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Published
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3
          className="line-clamp-1 text-lg leading-tight tracking-[-.02em] text-slate-900"
          style={display}
        >
          {event.title}
        </h3>

        <p className="mt-2 line-clamp-2 min-h-12 text-sm leading-6 text-slate-600">
          {event.description}
        </p>

        <div className="mt-4 space-y-2 text-sm text-slate-700">
          <div className="flex items-center gap-2">
            <span className="text-indigo-600">◈</span>
            <span className="truncate">
              {formatDate(event.startDate)}
              {formatTime(event.startDate)
                ? ` · ${formatTime(event.startDate)}`
                : ''}
            </span>
          </div>

          {event.location && (
            <div className="flex items-center gap-2">
              <span className="text-cyan-600">⌖</span>
              <span className="line-clamp-1">{event.location}</span>
            </div>
          )}
        </div>

        <Link
          href={`/events/${event.id}`}
          className="btn btn-primary group/btn mt-auto w-full justify-between"
          style={{ marginTop: '1.5rem' }}
        >
          View event
          <span
            aria-hidden
            className="transition-transform duration-300 group-hover/btn:translate-x-1"
          >
            →
          </span>
        </Link>
      </div>
    </article>
  );
}