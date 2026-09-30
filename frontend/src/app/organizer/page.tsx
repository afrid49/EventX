'use client';

import Link from 'next/link';
import AppShell from '@/components/app-shell/AppShell';
import Card, {
  CardHeader,
  CardBody,
} from '@/components/ui/Card';
import StatCard from '@/components/ui/StatCard';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
};

export default function DashboardPage() {
  return (
    <AppShell
      role="PARTICIPANT"
      userName="Abu Nayem"
      userEmail="participant@eventx.local"
    >
      <div className="space-y-8">
        {/* ============================================================
            HERO — welcome block
        ============================================================ */}
        <section className="relative">
          <div className="fade-up inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/[.06] px-3 py-1.5 backdrop-blur-md">
            <span className="relative flex h-1.5 w-1.5">
              <span
                aria-hidden
                className="absolute inset-0 rounded-full bg-cyan-300"
                style={{
                  animation: 'pulseGlow 2s ease-in-out infinite',
                }}
              />
              <span className="relative h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,.9)]" />
            </span>

            <span className="font-mono text-[9px] font-bold uppercase tracking-[.32em] text-cyan-200/80">
              Participant Workspace · Online
            </span>
          </div>

          <h1 className="mt-6" style={display}>
            <span className="block text-4xl font-black leading-[1.02] tracking-[-.05em] text-white sm:text-5xl">
              Welcome back.
            </span>
            <span className="mt-2 block text-2xl font-bold italic leading-tight tracking-[-.04em] text-white/35 sm:text-3xl">
              Your events are waiting.
            </span>
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-8 text-white/50">
            Manage your events, QR passes, attendance, feedback, and
            certificates from one place.
          </p>
        </section>

        {/* ============================================================
            STATS — 4 metrics
        ============================================================ */}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Registered Events"
            value={12}
            description="Events you've joined"
            accent="cyan"
            icon={<span className="text-sm">◈</span>}
            pad
          />

          <StatCard
            label="Upcoming"
            value={4}
            description="Events coming soon"
            accent="violet"
            icon={<span className="text-sm">◷</span>}
            pad
          />

          <StatCard
            label="Attended"
            value={7}
            description="Events completed"
            accent="emerald"
            icon={<span className="text-sm">✓</span>}
            pad
          />

          <StatCard
            label="Certificates"
            value={5}
            description="Certificates earned"
            accent="pink"
            icon={<span className="text-sm">◇</span>}
            pad
          />
        </section>

        {/* ============================================================
            UPCOMING EVENTS + EVENT JOURNEY
        ============================================================ */}
        <section className="grid gap-6 xl:grid-cols-[1.4fr_0.6fr]">
          {/* Upcoming Events */}
          <Card variant="glass" rounded="lg" accent="cyan">
            <CardHeader
              eyebrow="[ 01 ] · Schedule"
              title="Upcoming events"
              subtitle="Your next registered events"
              actions={
                <Link
                  href="/dashboard/events"
                  className="group inline-flex items-center gap-1.5 font-mono text-[9px] font-bold uppercase tracking-[.24em] text-cyan-300 transition hover:text-cyan-200"
                >
                  View all
                  <span className="transition-transform duration-300 group-hover:translate-x-1">
                    →
                  </span>
                </Link>
              }
            />

            <CardBody>
              {/* Empty state — replace with event list when API is wired */}
              <div className="relative overflow-hidden rounded-2xl border border-dashed border-white/[.10] bg-white/[.015] px-6 py-12 text-center">
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/30 to-transparent"
                />

                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-300/25 bg-cyan-300/[.06]">
                  <span className="text-lg text-cyan-200">◷</span>
                </div>

                <p className="mt-5 font-mono text-[9px] font-bold uppercase tracking-[.32em] text-white/40">
                  No events scheduled
                </p>

                <p className="mt-3 text-sm leading-6 text-white/50">
                  Your registered events will appear here.
                </p>

                <p className="mt-2 font-mono text-[10px] tracking-[.05em] text-white/25">
                  Connecting to API soon...
                </p>
              </div>
            </CardBody>
          </Card>

          {/* Event Journey */}
          <Card variant="glass" rounded="lg" accent="violet">
            <CardHeader
              eyebrow="[ 02 ] · Flow"
              title="Event journey"
              subtitle="Your EventX participation flow"
            />

            <CardBody>
              <ol className="relative space-y-5">
                {/* Vertical timeline line */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute left-[15px] top-2 bottom-2 w-px bg-gradient-to-b from-cyan-300/40 via-violet-400/30 to-transparent"
                />

                {[
                  {
                    number: '01',
                    title: 'Register',
                    description: 'Join an event',
                  },
                  {
                    number: '02',
                    title: 'QR Pass',
                    description: 'Get your entry pass',
                  },
                  {
                    number: '03',
                    title: 'Check-in',
                    description: 'Attend the event',
                  },
                  {
                    number: '04',
                    title: 'Feedback',
                    description: 'Share your experience',
                  },
                  {
                    number: '05',
                    title: 'Certificate',
                    description: 'Receive your certificate',
                  },
                ].map((step) => (
                  <li
                    key={step.number}
                    className="group relative flex items-start gap-4"
                  >
                    {/* Number tile */}
                    <span className="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-cyan-300/25 bg-[#0B0F19] font-mono text-[9px] font-black tracking-[.15em] text-cyan-200 shadow-[0_0_16px_-4px_rgba(34,211,238,.5)] transition duration-300 group-hover:border-cyan-300/50 group-hover:shadow-[0_0_20px_-2px_rgba(34,211,238,.8)]">
                      {step.number}
                    </span>

                    {/* Text */}
                    <div className="min-w-0 pt-0.5">
                      <p className="text-sm font-bold tracking-[-.01em] text-white/85 transition group-hover:text-white">
                        {step.title}
                      </p>
                      <p className="mt-1 font-mono text-[9px] font-bold uppercase tracking-[.22em] text-white/35">
                        {step.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>
        </section>

        {/* ============================================================
            QUICK ACTIONS
        ============================================================ */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <QuickAction
            href="/dashboard/events"
            eyebrow="Browse"
            title="Discover events"
            description="Explore published events and register in one click."
            accent="cyan"
          />

          <QuickAction
            href="/dashboard/qr"
            eyebrow="Access"
            title="Your QR passes"
            description="Present your check-in pass at any event venue."
            accent="violet"
          />

          <QuickAction
            href="/dashboard/certificates"
            eyebrow="Achievements"
            title="Certificates"
            description="Download your earned certificates as PDFs."
            accent="pink"
          />
        </section>
      </div>

      {/* Page-scoped keyframes */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @keyframes pulseGlow {
              0%, 100% { opacity: .35; transform: scale(1); }
              50%      { opacity: .9;  transform: scale(1.5); }
            }

            @keyframes fadeUp {
              from { opacity: 0; transform: translateY(14px); }
              to   { opacity: 1; transform: translateY(0); }
            }

            .fade-up {
              animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) both;
            }
          `,
        }}
      />
    </AppShell>
  );
}

/* ======================================================================
   QUICK ACTION
====================================================================== */

function QuickAction({
  href,
  eyebrow,
  title,
  description,
  accent,
}: {
  href: string;
  eyebrow: string;
  title: string;
  description: string;
  accent: 'cyan' | 'violet' | 'pink';
}) {
  const accents = {
    cyan: {
      dot: 'bg-cyan-300',
      glow: 'rgba(34,211,238,0.8)',
      text: 'text-cyan-200',
      cardAccent: 'cyan' as const,
    },
    violet: {
      dot: 'bg-violet-300',
      glow: 'rgba(167,139,250,0.8)',
      text: 'text-violet-200',
      cardAccent: 'violet' as const,
    },
    pink: {
      dot: 'bg-pink-300',
      glow: 'rgba(244,114,182,0.8)',
      text: 'text-pink-200',
      cardAccent: 'pink' as const,
    },
  };

  const a = accents[accent];

  return (
    <Link href={href} className="group block">
      <Card
        variant="glass"
        rounded="lg"
        accent={a.cardAccent}
        interactive
      >
        <CardBody>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className={`h-1.5 w-1.5 rounded-full ${a.dot}`}
                style={{ boxShadow: `0 0 12px ${a.glow}` }}
              />

              <span className="font-mono text-[9px] font-bold uppercase tracking-[.32em] text-white/40">
                {eyebrow}
              </span>
            </div>

            <span
              className={`font-mono text-sm ${a.text} opacity-60 transition duration-300 group-hover:translate-x-1 group-hover:opacity-100`}
            >
              →
            </span>
          </div>

          <h3
            className="mt-5 text-xl font-black tracking-[-.03em] text-white transition group-hover:text-cyan-50"
            style={display}
          >
            {title}
          </h3>

          <p className="mt-2 text-sm leading-6 text-white/45">
            {description}
          </p>
        </CardBody>
      </Card>
    </Link>
  );
}