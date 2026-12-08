import Link from 'next/link';

import Reveal from '@/components/reveal';
import SpotlightCard from '@/components/spotlight-card';
import MagneticButton from '@/components/magnetic-button';

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
};

type IconName =
  | 'discover'
  | 'ticket'
  | 'qr'
  | 'attendance'
  | 'feedback'
  | 'certificate';

type IconProps = {
  name: IconName;
  className?: string;
};

type Feature = {
  title: string;
  description: string;
  icon: IconName;
  color: string;
};

type Step = {
  number: string;
  title: string;
  description: string;
};

const iconPaths: Record<IconName, React.ReactNode> = {
  discover: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  ticket: (
    <>
      <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H18a2 2 0 0 1 2 2v3a3 3 0 0 0 0 6v3a2 2 0 0 1-2 2H6.5A2.5 2.5 0 0 1 4 17.5v-3a3 3 0 0 0 0-6z" />
      <path d="M13 7v2m0 3v2m0 3v.01" />
    </>
  ),
  qr: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M14 14h3v3m4-3v.01M14 21v.01M17 21h4v-4" />
    </>
  ),
  attendance: (
    <>
      <path d="M3 3v18h18" />
      <path d="m7 15 4-4 3 3 5-6" />
    </>
  ),
  feedback: (
    <>
      <path d="M21 12a8 8 0 0 1-11.5 7.2L4 20l1.2-4.6A8 8 0 1 1 21 12Z" />
      <path d="M9 12h.01M12 12h.01M15 12h.01" />
    </>
  ),
  certificate: (
    <>
      <path d="M6 3h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4v-4H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
      <path d="m9 10 2 2 4-4" />
    </>
  ),
};

function Icon({ name, className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {iconPaths[name]}
    </svg>
  );
}

function Arrow() {
  return (
    <span
      aria-hidden="true"
      className="transition-transform duration-200 group-hover:translate-x-1"
    >
      →
    </span>
  );
}

function Brand({ footer = false }: { footer?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="EventX home"
      className="flex items-center gap-2.5"
      style={display}
    >
      <span
        className={`grid place-items-center bg-gradient-to-br from-indigo-600 to-cyan-500 font-black text-white ${
          footer
            ? 'h-8 w-8 rounded-lg text-xs'
            : 'h-9 w-9 rounded-xl text-sm shadow-md shadow-indigo-600/20'
        }`}
      >
        X
      </span>
      <span
        className={`font-black tracking-[-.045em] ${
          footer ? 'text-lg' : 'text-xl'
        }`}
      >
        Event<span className="text-indigo-600">X</span>
      </span>
    </Link>
  );
}

const features: Feature[] = [
  {
    title: 'Event discovery',
    description: 'Find published events and explore their details.',
    icon: 'discover',
    color: 'bg-indigo-50 text-indigo-600',
  },
  {
    title: 'Registration',
    description: 'Register for events and manage your tickets in one place.',
    icon: 'ticket',
    color: 'bg-cyan-50 text-cyan-700',
  },
  {
    title: 'QR check-in',
    description: 'Use your event ticket for quick check-in at the venue.',
    icon: 'qr',
    color: 'bg-emerald-50 text-emerald-700',
  },
  {
    title: 'Attendance tracking',
    description: 'Organizers can scan tickets and record attendance.',
    icon: 'attendance',
    color: 'bg-amber-50 text-amber-700',
  },
  {
    title: 'Event feedback',
    description: 'Share a rating and optional comment after an event.',
    icon: 'feedback',
    color: 'bg-rose-50 text-rose-700',
  },
  {
    title: 'Certificates',
    description: 'Access downloadable certificates when available.',
    icon: 'certificate',
    color: 'bg-violet-50 text-violet-700',
  },
];

const steps: Step[] = [
  {
    number: '01',
    title: 'Discover and register',
    description: 'Browse events and register with your EventX account.',
  },
  {
    number: '02',
    title: 'Attend and check in',
    description: 'Present your QR ticket at the event entrance.',
  },
  {
    number: '03',
    title: 'Access your records',
    description:
      'View attendance, share feedback, and access eligible certificates.',
  },
];

const navLinks = [
  { label: 'Features', href: '#features' },
  { label: 'How it works', href: '#how' },
  { label: 'For organizers', href: '#organizers' },
];

const primaryButton =
  'group inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition duration-200 hover:-translate-y-0.5 hover:bg-indigo-700 hover:shadow-xl hover:shadow-indigo-600/25 active:translate-y-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600';

const navLinkClass =
  'rounded-lg px-3.5 py-2 text-sm text-slate-600 transition hover:bg-slate-100 hover:text-slate-900';

const mobileNavLinkClass =
  'block px-4 py-3 text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-900';

function MobileMenu() {
  return (
    <details className="relative lg:hidden">
      <summary className="grid h-10 w-10 cursor-pointer list-none place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 [&::-webkit-details-marker]:hidden">
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
        <span className="sr-only">Open navigation</span>
      </summary>

      <nav
        aria-label="Mobile navigation"
        className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
      >
        <ul className="divide-y divide-slate-100">
          <li>
            <Link
              href="/events"
              className="block px-4 py-3 text-sm font-semibold text-indigo-700 hover:bg-slate-50"
            >
              Browse events
            </Link>
          </li>

          {navLinks.map(({ label, href }) => (
            <li key={href}>
              <a href={href} className={mobileNavLinkClass}>
                {label}
              </a>
            </li>
          ))}

          <li>
            <Link href="/login" className={mobileNavLinkClass}>
              Sign in
            </Link>
          </li>
        </ul>
      </nav>
    </details>
  );
}

function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Brand />

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-1 lg:flex"
        >
          <Link
            href="/events"
            className="rounded-lg px-3.5 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
          >
            Browse events
          </Link>

          {navLinks.map(({ label, href }) => (
            <a key={href} href={href} className={navLinkClass}>
              {label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:text-slate-900 sm:inline-flex"
          >
            Sign in
          </Link>

          <Link
            href="/register"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            Get started <Arrow />
          </Link>

          <MobileMenu />
        </div>
      </div>
    </header>
  );
}

function TicketPreview() {
  const qrCells = Array.from({ length: 64 }, (_, index) => {
    const filled =
      index % 3 === 0 ||
      index < 8 ||
      index >= 56 ||
      index % 8 === 0 ||
      index % 8 === 7 ||
      (index > 20 && index < 28) ||
      (index > 36 && index < 44);

    return filled;
  });

  return (
    <Reveal className="relative mx-auto w-full max-w-md">
      <div
        aria-hidden="true"
        className="absolute -inset-5 rounded-[2rem] bg-gradient-to-br from-indigo-200/60 via-violet-100/50 to-cyan-100/70 blur-2xl"
      />

      <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_30px_90px_-35px_rgba(30,41,59,.3)]">
        <div className="h-1.5 bg-gradient-to-r from-indigo-600 via-violet-500 to-cyan-500" />

        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-[.16em] text-slate-500">
              Ticket preview
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              Demo ticket · EVX-0001
            </p>
          </div>
          <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
            Demo
          </span>
        </div>

        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm text-slate-500">Sample event</p>
              <h2
                className="mt-1 text-2xl font-bold tracking-[-.03em] text-slate-950"
                style={display}
              >
                Future &amp; Innovation Summit
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                A sample of an EventX event ticket.
              </p>
            </div>

            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Icon name="ticket" className="h-6 w-6" />
            </span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-xs text-slate-500">Location</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                Dhaka, Bangladesh
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-xs text-slate-500">Status</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Sample ticket
              </p>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 p-4">
            <div
              aria-hidden="true"
              className="grid h-20 w-20 shrink-0 grid-cols-8 gap-0.5 rounded-lg bg-white p-1.5 ring-1 ring-slate-200"
            >
              {qrCells.map((filled, index) => (
                <span
                  key={index}
                  className={filled ? 'bg-indigo-950' : 'bg-white'}
                />
              ))}
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-900">
                QR check-in
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                Illustrative only—not a scannable ticket.
              </p>
            </div>
          </div>
        </div>
      </div>
    </Reveal>
  );
}

function Hero() {
  return (
    <section className="relative z-10 px-5 pb-20 pt-16 sm:px-8 sm:pt-20 lg:pb-28 lg:pt-28">
      <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[1.05fr_.95fr]">
        <div>
          <Reveal>
            <p className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white/80 px-3.5 py-1.5 text-sm font-medium text-indigo-700 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-indigo-600" />
              Event management made simple
            </p>
          </Reveal>

          <Reveal>
            <h1
              className="mt-6 max-w-3xl text-4xl font-extrabold leading-[1.08] tracking-[-.045em] text-slate-950 sm:text-5xl lg:text-6xl"
              style={display}
            >
              Your events,
              <br />
              <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-600 bg-clip-text text-transparent">
                all in one place.
              </span>
            </h1>
          </Reveal>

          <Reveal>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
              Discover events, manage registrations, check in with QR tickets,
              and access your event records with EventX.
            </p>
          </Reveal>

          <Reveal>
            <div className="mt-8">
              <MagneticButton href="/events" className={primaryButton}>
                Browse events <Arrow />
              </MagneticButton>
            </div>
          </Reveal>

          <Reveal>
            <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
              {['QR check-in', 'Attendance tracking', 'Certificates'].map(
                (item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-50 text-xs font-bold text-emerald-700">
                      ✓
                    </span>
                    {item}
                  </li>
                ),
              )}
            </ul>
          </Reveal>
        </div>

        <TicketPreview />
      </div>
    </section>
  );
}

function FeaturesSection() {
  return (
    <Reveal
      as="section"
      id="features"
      aria-labelledby="features-heading"
      className="relative z-10 scroll-mt-24 px-5 py-20 sm:px-8 lg:py-28"
    >
      <div className="mx-auto max-w-7xl">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[.16em] text-indigo-600">
            Features
          </p>
          <h2
            id="features-heading"
            className="mt-4 text-3xl font-bold tracking-[-.035em] text-slate-950 sm:text-4xl"
            style={display}
          >
            Manage the event journey.
          </h2>
          <p className="mt-4 text-lg leading-8 text-slate-600">
            From registration to attendance and certificates.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <SpotlightCard
              key={feature.title}
              className="group rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-[0_22px_50px_-28px_rgba(79,70,229,.35)]"
            >
              <span
                className={`grid h-12 w-12 place-items-center rounded-xl ${feature.color} transition duration-300 group-hover:scale-105`}
              >
                <Icon name={feature.icon} />
              </span>

              <h3
                className="mt-5 text-lg font-semibold tracking-[-.02em] text-slate-900"
                style={display}
              >
                {feature.title}
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-600">
                {feature.description}
              </p>
            </SpotlightCard>
          ))}
        </div>
      </div>
    </Reveal>
  );
}

function HowItWorksSection() {
  return (
    <Reveal
      as="section"
      id="how"
      aria-labelledby="how-heading"
      className="relative z-10 scroll-mt-24 border-y border-slate-200 bg-white px-5 py-20 sm:px-8 lg:py-28"
    >
      <div className="mx-auto max-w-7xl">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[.16em] text-indigo-600">
            How it works
          </p>
          <h2
            id="how-heading"
            className="mt-4 text-3xl font-bold tracking-[-.035em] text-slate-950 sm:text-4xl"
            style={display}
          >
            From registration to event day.
          </h2>
        </div>

        <ol className="mt-10 grid gap-5 md:grid-cols-3">
          {steps.map((step) => (
            <SpotlightCard
              key={step.number}
              className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 transition duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-lg"
            >
              <span className="text-sm font-bold tracking-[.12em] text-indigo-600">
                {step.number}
              </span>
              <h3
                className="mt-4 text-xl font-semibold tracking-[-.02em] text-slate-900"
                style={display}
              >
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {step.description}
              </p>
            </SpotlightCard>
          ))}
        </ol>
      </div>
    </Reveal>
  );
}

function OrganizerSection() {
  const workspaceItems = [
    'Create and publish events',
    'Manage registrations',
    'Scan QR tickets',
    'Review feedback',
  ];

  const workspaceCards = [
    ['Registrations', 'Manage'],
    ['Attendance', 'Track'],
    ['Feedback', 'Review'],
    ['Certificates', 'Access'],
  ];

  return (
    <Reveal
      as="section"
      id="organizers"
      aria-labelledby="organizers-heading"
      className="relative z-10 scroll-mt-24 px-5 py-20 sm:px-8 lg:py-28"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-12 rounded-3xl border border-slate-200 bg-white p-7 shadow-[0_25px_80px_-45px_rgba(15,23,42,.3)] sm:p-10 lg:grid-cols-[1fr_.9fr] lg:p-14">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[.16em] text-indigo-600">
            For organizers
          </p>
          <h2
            id="organizers-heading"
            className="mt-4 text-3xl font-bold leading-tight tracking-[-.035em] text-slate-950 sm:text-4xl"
            style={display}
          >
            Run your events from one workspace.
          </h2>
          <p className="mt-5 max-w-xl text-lg leading-8 text-slate-600">
            Create events, manage registrations, check in attendees, and review
            event feedback.
          </p>

          <div className="mt-8">
            <MagneticButton href="/organizer" className={primaryButton}>
              Create an organization <Arrow />
            </MagneticButton>
          </div>
        </div>

        <div
          aria-label="Illustrative organizer workspace preview"
          className="rounded-2xl border border-slate-200 bg-slate-50 p-5"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <p className="text-xs text-slate-500">Organizer workspace</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                Event overview
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              Preview
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 py-4">
            {workspaceCards.map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl border border-slate-200 bg-white p-3.5"
              >
                <p className="text-xs text-slate-500">{label}</p>
                <p className="mt-1 text-base font-semibold text-slate-900">
                  {value}
                </p>
              </div>
            ))}
          </div>

          <ul className="space-y-2">
            {workspaceItems.map((item) => (
              <li
                key={item}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
              >
                <span className="text-emerald-600" aria-hidden="true">
                  ✓
                </span>
                {item}
              </li>
            ))}
          </ul>

          <p className="mt-3 text-center text-xs text-slate-500">
            Illustrative preview
          </p>
        </div>
      </div>
    </Reveal>
  );
}

function Footer() {
  return (
    <footer className="relative z-10 border-t border-slate-200 bg-white px-5 sm:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 py-8 sm:flex-row sm:items-center sm:justify-between">
        <Brand footer />

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap gap-5 text-sm text-slate-600"
        >
          <Link href="/events" className="transition hover:text-indigo-700">
            Browse events
          </Link>
          <Link href="/login" className="transition hover:text-indigo-700">
            Sign in
          </Link>
          <Link href="/register" className="transition hover:text-indigo-700">
            Create account
          </Link>
        </nav>

        <p className="text-sm text-slate-500">
          © {new Date().getFullYear()} EventX
        </p>
      </div>
    </footer>
  );
}

export default function Home() {
  return (
    <main className="eventx relative min-h-screen select-none overflow-x-clip bg-slate-50 text-slate-900 antialiased selection:bg-indigo-200">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-lg bg-white px-4 py-2 text-indigo-700 focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:outline focus:outline-2 focus:outline-indigo-600"
      >
        Skip to content
      </a>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-[42rem] bg-[radial-gradient(ellipse_at_15%_0%,rgba(99,102,241,.15),transparent_55%),radial-gradient(ellipse_at_90%_10%,rgba(6,182,212,.12),transparent_48%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-[42rem] bg-[linear-gradient(to_right,rgba(15,23,42,.025)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,.025)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:linear-gradient(to_bottom,black,transparent)]"
      />

      <Header />

      <div id="main-content">
        <Hero />
        <FeaturesSection />
        <HowItWorksSection />
        <OrganizerSection />
      </div>

      <Footer />
    </main>
  );
}