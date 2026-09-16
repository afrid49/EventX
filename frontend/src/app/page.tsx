import Link from 'next/link';

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
};

const globalCss = `
  html {
    scroll-behavior: smooth;
  }

  @keyframes aurora {
    0%,100% {
      transform: translate3d(0,0,0) scale(1);
    }

    35% {
      transform: translate3d(7%,-5%,0) scale(1.12);
    }

    70% {
      transform: translate3d(-5%,6%,0) scale(.94);
    }
  }

  @keyframes float {
    0%,100% {
      transform: translateY(0) rotate(-2deg);
    }

    50% {
      transform: translateY(-16px) rotate(1deg);
    }
  }

  @keyframes scan {
    0% {
      transform: translateY(-120%);
      opacity: 0;
    }

    12% {
      opacity: 1;
    }

    88% {
      opacity: 1;
    }

    100% {
      transform: translateY(520%);
      opacity: 0;
    }
  }

  @keyframes pulse {
    0%,100% {
      transform: scale(1);
      opacity:.35;
    }

    50% {
      transform: scale(1.35);
      opacity:.7;
    }
  }

  @keyframes shimmer {
    0% {
      transform: translateX(-130%);
    }

    100% {
      transform: translateX(130%);
    }
  }

  @keyframes orbit {
    from {
      transform: rotate(0deg);
    }

    to {
      transform: rotate(360deg);
    }
  }

  @keyframes blink {
    0%,45%,100% {
      opacity:1;
    }

    50%,95% {
      opacity:.25;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation-duration:.001ms !important;
      animation-iteration-count:1 !important;
      scroll-behavior:auto !important;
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

function Sparkle({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`absolute h-1 w-1 rounded-full bg-cyan-200 shadow-[0_0_12px_3px_rgba(103,232,249,.8)] ${className}`}
    />
  );
}

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#03040B] text-white antialiased selection:bg-cyan-300/30 selection:text-white">
      <style dangerouslySetInnerHTML={{ __html: globalCss }} />

      {/* ================================================================
          AMBIENT BACKGROUND
      ================================================================ */}

      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-10%,rgba(82,42,180,.32),transparent_38%),radial-gradient(circle_at_8%_30%,rgba(0,221,255,.12),transparent_25%),radial-gradient(circle_at_92%_45%,rgba(255,90,156,.11),transparent_25%)]" />

        <div
          className="absolute -left-64 -top-64 h-[46rem] w-[46rem] rounded-full bg-[radial-gradient(circle,rgba(124,58,237,.25),transparent_64%)] blur-3xl"
          style={{
            animation: 'aurora 20s ease-in-out infinite',
          }}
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

      {/* ================================================================
          NAVIGATION
      ================================================================ */}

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
                style={{
                  animation: 'orbit 5s linear infinite',
                }}
              />

              <span className="relative text-sm font-black text-cyan-200">
                X
              </span>
            </span>

            <span className="text-xl font-black tracking-[-.04em]">
              Event<span className="text-cyan-300">X</span>
            </span>
          </Link>

          <div className="hidden items-center gap-7 md:flex">
            <a
              href="#discover"
              className="text-sm text-white/55 transition hover:text-white"
            >
              Discover
            </a>

            <a
              href="#how"
              className="text-sm text-white/55 transition hover:text-white"
            >
              How it works
            </a>

            <a
              href="#organizers"
              className="text-sm text-white/55 transition hover:text-white"
            >
              For organizers
            </a>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="hidden rounded-full px-4 py-2 text-sm font-medium text-white/65 transition hover:bg-white/5 hover:text-white sm:block"
            >
              Sign in
            </Link>

            <Link
              href="/register"
              className="group relative overflow-hidden rounded-full border border-cyan-200/30 bg-cyan-300 px-4 py-2 text-sm font-bold text-[#031016] shadow-[0_0_30px_-5px_rgba(34,211,238,.7)] transition hover:-translate-y-0.5 hover:shadow-[0_0_42px_-4px_rgba(34,211,238,.9)]"
            >
              <span className="relative z-10">
                Get started <Arrow />
              </span>

              <span className="absolute inset-y-0 left-0 w-1/2 -translate-x-[130%] skew-x-[-20deg] bg-white/60 blur-md group-hover:animate-[shimmer_.7s_ease-out]" />
            </Link>
          </div>
        </nav>
      </header>

      {/* ================================================================
          HERO
      ================================================================ */}

      <section
        id="discover"
        className="relative z-10 px-6 pb-12 pt-20 sm:px-8 lg:pb-2=6 lg:pt-8"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-16 lg:grid-cols-[1.02fr_.98fr]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-200/15 bg-cyan-200/[.06] px-3 py-1.5 shadow-[inset_0_1px_rgba(255,255,255,.08)] backdrop-blur-xl">
              <span className="relative flex h-2 w-2">
                <span
                  className="absolute inset-0 rounded-full bg-cyan-300"
                  style={{
                    animation: 'pulse 2s infinite',
                  }}
                />

                <span className="relative h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_12px_3px_rgba(103,232,249,.7)]" />
              </span>

              <span className="font-mono text-[8px] font-bold uppercase tracking-[.24em] text-cyan-100/70">
                Event management platform
              </span>
            </div>

            <h1
              className="mt-7 max-w-4xl text-[5.4rem] font-black leading-[1] tracking-[-.04em] sm:text-6xl lg:text-[5.3rem]"
              style={display}
            >
              <span className="bg-[linear-gradient(180deg,#fff_0%,#dce7ff_55%,#8da8d9_100%)] bg-clip-text text-transparent">
                Discover Register
              </span>

              <br />

              <span className="bg-[linear-gradient(100deg,#67e8f9_0%,#8b5cf6_48%,#f472b6_100%)] bg-clip-text text-transparent">
               Attend Events
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-7 text-white/50 sm:text-lg">
              EventX brings event discovery, registration, QR check-in,
              attendance tracking, feedback, and digital certificates into
              one platform.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/register"
                className="group inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 font-bold text-[#05060b] shadow-[0_0_45px_-12px_rgba(255,255,255,.8)] transition hover:-translate-y-1 hover:shadow-[0_0_60px_-8px_rgba(103,232,249,.7)]"
              >
                Sign up <Arrow />
              </Link>

              <Link
                href="/login"
                className="inline-flex items-center justify-center rounded-full border border-white/12 bg-white/[.035] px-7 py-3.5 font-semibold text-white/80 backdrop-blur-xl transition hover:-translate-y-1 hover:border-white/25 hover:bg-white/[.07]"
              >
                Sign in
              </Link>
            </div>

            {/* Actual EventX capabilities */}

            <div className="mt-9 flex flex-wrap gap-2">
              {[
                'Event discovery',
                'Online registration',
                'QR check-in',
                'Attendance tracking',
                'Feedback',
                'Digital certificates',
              ].map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-white/8 bg-white/[.025] px-3 py-1.5 font-mono text-[8px] uppercase tracking-[.16em] text-white/40"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>

          {/* ============================================================
              EVENT PASS
          ============================================================ */}

          <div className="relative mx-39 w-full max-w-[26rem]">
            <Sparkle className="left-5 top-8" />
            <Sparkle className="right-7 top-20" />
            <Sparkle className="bottom-10 left-16" />

            <div
              className="absolute -inset-14 rounded-full bg-[conic-gradient(from_180deg,rgba(34,211,238,.35),rgba(139,92,246,.28),rgba(244,114,182,.22),rgba(34,211,238,.35))] blur-3xl"
              style={{
                animation: 'pulse 7s ease-in-out infinite',
              }}
            />

            <div
              className="relative"
              style={{
                animation: 'float 7s ease-in-out infinite',
              }}
            >
              <div className="rounded-[2rem] bg-[linear-gradient(135deg,rgba(255,255,255,.45),rgba(255,255,255,.05)_28%,rgba(103,232,249,.3)_58%,rgba(139,92,246,.5))] p-px shadow-[0_40px_100px_-30px_rgba(0,0,0,.95)]">
                <div className="relative overflow-hidden rounded-[2rem] bg-[#070914]/95 backdrop-blur-2xl">
                  <div className="absolute inset-0 opacity-[.05] [background-image:repeating-linear-gradient(0deg,#fff_0_1px,transparent_1px_4px)]" />

                  <div className="absolute inset-x-0 top-0 h-20 bg-[radial-gradient(ellipse_at_top,rgba(103,232,249,.22),transparent_70%)]" />

                  <div
                    className="absolute inset-x-0 top-0 z-20 h-24 bg-[linear-gradient(180deg,transparent,rgba(103,232,249,.13),transparent)]"
                    style={{
                      animation: 'scan 5s linear infinite',
                    }}
                  />

                  {/* Pass header */}

                  <div className="relative z-30 flex items-center justify-between border-b border-white/10 px-6 py-5">
                    <div>
                      <p className="font-mono text-[9px] uppercase tracking-[.3em] text-cyan-200/50">
                        EventX / Event
                      </p>

                      <p className="mt-1 text-sm font-bold tracking-tight">
                        EVX // 0001
                      </p>
                    </div>

                    <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[.2em] text-emerald-200">
                      Published
                    </span>
                  </div>

                  {/* Actual EventX event */}

                  <div className="relative z-30 px-6 pb-6 pt-8">
                    <p className="font-mono text-[9px] uppercase tracking-[.35em] text-white/30">
                      Featured Event
                    </p>

                    <h2
                      className="mt-3 text-3xl font-black leading-none tracking-[-.045em] sm:text-4xl"
                      style={display}
                    >
                      AI &amp; Future
                      <br />
                      Science Expo 2026
                    </h2>

                    <p className="mt-4 max-w-xs text-sm leading-6 text-white/45">
                      A technology-focused event managed through EventX,
                      from registration to attendance and certificates.
                    </p>

                    <div className="mt-7 grid grid-cols-2 gap-3">
                      <div className="rounded-2xl border border-white/8 bg-white/[.035] p-4">
                        <p className="font-mono text-[8px] uppercase tracking-[.25em] text-white/30">
                          Location
                        </p>

                        <p className="mt-2 text-sm font-bold">
                          Dhaka
                        </p>

                        <p className="mt-1 text-xs text-white/35">
                          Bangladesh
                        </p>
                      </div>

                      <div className="rounded-2xl border border-white/8 bg-white/[.035] p-4">
                        <p className="font-mono text-[8px] uppercase tracking-[.25em] text-white/30">
                          Status
                        </p>

                        <p className="mt-2 text-sm font-bold text-emerald-300">
                          Published
                        </p>

                        <p className="mt-1 text-xs text-white/35">
                          Registration available
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Actual workflow */}

                  <div className="relative z-30 border-t border-dashed border-white/12 px-6 py-5">
                    <p className="mb-4 font-mono text-[8px] uppercase tracking-[.25em] text-white/25">
                      EventX attendee workflow
                    </p>

                    <div className="grid grid-cols-4 gap-2">
                      <WorkflowItem
                        number="01"
                        title="Register"
                        active
                      />

                      <WorkflowItem
                        number="02"
                        title="QR Check-in"
                      />

                      <WorkflowItem
                        number="03"
                        title="Feedback"
                      />

                      <WorkflowItem
                        number="04"
                        title="Certificate"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          FEATURE STRIP
      ================================================================ */}

      <section className="relative z-10 overflow-hidden border-y border-white/7 bg-white/[.018] py-5">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-8 gap-y-3 px-6 font-mono text-[9px] uppercase tracking-[.25em] text-white/30 sm:px-8">
          <span className="text-cyan-200/60">
            EventX features
          </span>

          <span className="h-1 w-1 rounded-full bg-white/20" />

          <span>Events</span>

          <span className="text-white/15">✦</span>

          <span>Registration</span>

          <span className="text-white/15">✦</span>

          <span>QR Check-in</span>

          <span className="text-white/15">✦</span>

          <span>Attendance</span>

          <span className="text-white/15">✦</span>

          <span>Feedback</span>

          <span className="text-white/15">✦</span>

          <span>Certificates</span>
        </div>
      </section>

      {/* ================================================================
          HOW IT WORKS
      ================================================================ */}

      <section
        id="how"
        className="relative z-10 px-6 py-5 sm:px-8 lg:py-36"
      >
        <div className="mx-auto max-w-10xl">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[.3em] text-cyan-200/55">
                01 / Participant workflow
              </p>

              <h2
                className="mt-4 max-w-2xl text-4xl font-black leading-none tracking-[-.05em] sm:text-6xl"
                style={display}
              >
                From registration
                <br />
                <span className="text-white/35">
                  to certificate.
                </span>
              </h2>
            </div>

            <p className="max-w-sm text-sm leading-6 text-white/40">
              EventX handles the complete participant journey without
              paper tickets or manual attendance lists.
            </p>
          </div>

          <div className="mt-14 grid gap-4 md:grid-cols-3">
            <ProcessStep
              number="01"
              title="Register"
              label="Participant"
              description="Browse published events, view event details, and register directly through your EventX account."
            />

            <ProcessStep
              number="02"
              title="Check in"
              label="QR"
              description="Get a unique QR check-in pass and present it at the event. Organizers scan the code to record attendance."
            />

            <ProcessStep
              number="03"
              title="Get certified"
              label="Complete"
              description="After attendance, participants can submit optional feedback and generate their digital event certificate."
            />
          </div>
        </div>
      </section>

      {/* ================================================================
          ORGANIZER SECTION
      ================================================================ */}

      <section
        id="organizers"
        className="relative z-10 px-6 pb-28 sm:px-8 lg:pb-20"
      >
        <div className="mx-auto max-w-10xl">
          <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[linear-gradient(135deg,rgba(103,232,249,.08),rgba(139,92,246,.07)_45%,rgba(244,114,182,.06))] p-1 shadow-[0_40px_120px_-50px_rgba(34,211,238,.35)]">
            <div className="relative overflow-hidden rounded-[1.85rem] bg-[#070914]/90 p-8 sm:p-12 lg:p-16">
              <div className="absolute right-0 top-0 h-full w-1/2 bg-[radial-gradient(circle_at_70%_35%,rgba(103,232,249,.15),transparent_45%)]" />

              <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full border border-cyan-200/10" />

              <div
                className="absolute -right-10 -top-10 h-52 w-52 rounded-full border border-purple-300/10"
                style={{
                  animation: 'orbit 18s linear infinite',
                }}
              />

              <div className="relative grid items-center gap-14 lg:grid-cols-[1fr_.8fr]">
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[.3em] text-cyan-200/65">
                    02 / For organizers
                  </p>

                  <h2
                    className="mt-5 max-w-2xl text-4xl font-black leading-[.96] tracking-[-.05em] sm:text-6xl"
                    style={display}
                  >
                    Manage your event.
                    <br />

                    <span className="bg-[linear-gradient(100deg,#67e8f9,#8b5cf6,#f472b6)] bg-clip-text text-transparent">
                      Track every attendee.
                    </span>
                  </h2>

                  <p className="mt-6 max-w-xl text-base leading-7 text-white/45">
                    Create and publish events, manage registrations,
                    monitor attendance, scan participant QR codes,
                    review feedback, and manage certificates from the
                    organizer dashboard.
                  </p>

                  <Link
                    href="/register"
                    className="group mt-8 inline-flex items-center gap-2 rounded-full border border-cyan-200/20 bg-cyan-200/10 px-6 py-3.5 font-bold text-cyan-50 transition hover:-translate-y-1 hover:border-cyan-200/40 hover:bg-cyan-200/15"
                  >
                    Start organizing <Arrow />
                  </Link>
                </div>

                {/* ======================================================
                    ORGANIZER DASHBOARD PREVIEW
                ====================================================== */}

                <div className="relative mx-auto w-full max-w-sm">
                  <div className="rounded-3xl border border-white/10 bg-[#0b0e1b]/90 p-4 shadow-2xl backdrop-blur-xl">
                    <div className="flex items-center justify-between border-b border-white/8 pb-4">
                      <div>
                        <p className="font-mono text-[8px] uppercase tracking-[.25em] text-white/30">
                          Organizer dashboard
                        </p>

                        <p className="mt-1 text-sm font-bold">
                          EventX / Overview
                        </p>
                      </div>

                      <span
                        className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_12px_3px_rgba(110,231,183,.45)]"
                        style={{
                          animation: 'blink 2.4s infinite',
                        }}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3 py-4">
                      <Metric
                        label="Registrations"
                        value="Live"
                        description="Participant list"
                      />

                      <Metric
                        label="Attendance"
                        value="QR"
                        description="Check-in status"
                      />

                      <Metric
                        label="Feedback"
                        value="1–5"
                        description="Ratings & comments"
                      />

                      <Metric
                        label="Certificates"
                        value="PDF"
                        description="Digital certificates"
                      />
                    </div>

                    <div className="rounded-2xl border border-white/7 bg-white/[.025] p-4">
                      <p className="font-mono text-[8px] uppercase tracking-[.2em] text-white/25">
                        Event management flow
                      </p>

                      <div className="mt-4 space-y-3">
                        <DashboardRow
                          number="01"
                          title="Create & publish"
                          status="Ready"
                        />

                        <DashboardRow
                          number="02"
                          title="Manage registrations"
                          status="Live"
                        />

                        <DashboardRow
                          number="03"
                          title="Scan QR check-ins"
                          status="Live"
                        />

                        <DashboardRow
                          number="04"
                          title="Review feedback"
                          status="Available"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          PLATFORM FEATURES
      ================================================================ */}

      <section className="relative z-10 px-6 pb-28 sm:px-8 lg:pb-36">
        <div className="mx-auto max-w-7xl">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[.3em] text-cyan-200/55">
              03 / Built into EventX
            </p>

            <h2
              className="mt-4 max-w-3xl text-4xl font-black leading-none tracking-[-.05em] sm:text-6xl"
              style={display}
            >
              Everything needed to
              <br />
              <span className="text-white/35">
                run an event.
              </span>
            </h2>
          </div>

          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Feature
              number="01"
              title="Event discovery"
              description="Browse published events and view their title, description, location, dates, organizer, and availability."
            />

            <Feature
              number="02"
              title="Online registration"
              description="Participants can register for an event and manage their registrations from their dashboard."
            />

            <Feature
              number="03"
              title="QR check-in"
              description="Each registration receives a unique QR token that organizers can scan at the venue."
            />

            <Feature
              number="04"
              title="Attendance tracking"
              description="Organizer check-in updates the participant registration from registered to attended."
            />

            <Feature
              number="05"
              title="Event feedback"
              description="Attendees can optionally submit a 1–5 rating and comment after they have attended."
            />

            <Feature
              number="06"
              title="Digital certificates"
              description="Attended participants can generate and view their EventX digital certificate as a PDF."
            />
          </div>
        </div>
      </section>

      {/* ================================================================
          FINAL CTA
      ================================================================ */}

      <section className="relative z-10 px-6 pb-28 sm:px-8">
        <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[2rem] border border-white/10 bg-white/[.025] px-6 py-20 text-center backdrop-blur-xl sm:px-12">
          <div className="absolute inset-x-0 top-0 h-64 bg-[radial-gradient(ellipse_at_top,rgba(103,232,249,.18),transparent_68%)]" />

          <div className="absolute bottom-0 left-1/2 h-px w-2/3 -translate-x-1/2 bg-[linear-gradient(90deg,transparent,rgba(103,232,249,.6),rgba(139,92,246,.7),transparent)]" />

          <p className="relative font-mono text-[10px] font-bold uppercase tracking-[.35em] text-cyan-200/55">
            04 / EventX
          </p>

          <h2
            className="relative mx-auto mt-5 max-w-3xl text-5xl font-black leading-[.95] tracking-[-.06em] sm:text-7xl"
            style={display}
          >
            Discover.
            <br />

            <span className="bg-[linear-gradient(100deg,#fff,#67e8f9,#a78bfa)] bg-clip-text text-transparent">
              Register. Attend.
            </span>
          </h2>

          <p className="relative mx-auto mt-6 max-w-md text-sm leading-6 text-white/40">
            Join EventX to manage your event journey from registration
            to QR check-in, attendance, feedback, and digital
            certificates.
          </p>

          <Link
            href="/register"
            className="group relative mt-9 inline-flex items-center gap-2 rounded-full bg-white px-8 py-4 font-bold text-[#05060b] shadow-[0_0_55px_-10px_rgba(103,232,249,.9)] transition hover:-translate-y-1 hover:shadow-[0_0_75px_-8px_rgba(139,92,246,.9)]"
          >
            Create your account <Arrow />
          </Link>
        </div>
      </section>

      {/* ================================================================
          FOOTER
      ================================================================ */}

      <footer className="relative z-10 border-t border-white/7 px-6 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 py-8 text-xs text-white/30 sm:flex-row">
          <p className="font-mono tracking-wide">
            © 2026 EventX · Event management platform.
          </p>

          <div className="flex gap-6">
            <Link
              href="/login"
              className="transition hover:text-white"
            >
              Sign in
            </Link>

            <Link
              href="/register"
              className="transition hover:text-white"
            >
              Register
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}

/* ======================================================================
   PROCESS STEP
====================================================================== */

function ProcessStep({
  number,
  title,
  label,
  description,
}: {
  number: string;
  title: string;
  label: string;
  description: string;
}) {
  return (
    <div className="group relative overflow-hidden rounded-[1.5rem] border border-white/9 bg-white/[.025] p-7 transition duration-500 hover:-translate-y-2 hover:border-cyan-200/20 hover:bg-white/[.045] hover:shadow-[0_25px_70px_-35px_rgba(34,211,238,.45)]">
      <div className="absolute -right-20 -top-20 h-48 w-48 rounded-full bg-cyan-300/10 blur-3xl opacity-0 transition duration-500 group-hover:opacity-100" />

      <div className="relative flex items-start justify-between">
        <span className="font-mono text-[10px] tracking-[.3em] text-cyan-200/45">
          {number}
        </span>

        <span className="rounded-full border border-white/8 bg-white/[.035] px-2 py-1 font-mono text-[8px] uppercase tracking-[.2em] text-white/30">
          {label}
        </span>
      </div>

      <h3
        className="relative mt-12 text-2xl font-black tracking-[-.035em]"
        style={display}
      >
        {title}
      </h3>

      <p className="relative mt-3 text-sm leading-6 text-white/40">
        {description}
      </p>

      <div className="relative mt-8 h-px w-full bg-[linear-gradient(90deg,rgba(103,232,249,.55),rgba(139,92,246,.3),transparent)]" />
    </div>
  );
}

/* ======================================================================
   METRIC
====================================================================== */

function Metric({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-white/7 bg-white/[.025] p-3">
      <p className="font-mono text-[7px] uppercase tracking-[.18em] text-white/25">
        {label}
      </p>

      <p className="mt-2 text-lg font-black tracking-tight">
        {value}
      </p>

      <p className="mt-1 text-[9px] text-white/30">
        {description}
      </p>
    </div>
  );
}

/* ======================================================================
   DASHBOARD ROW
====================================================================== */

function DashboardRow({
  number,
  title,
  status,
}: {
  number: string;
  title: string;
  status: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-white/6 bg-white/[.02] px-3 py-2.5">
      <div className="flex items-center gap-3">
        <span className="font-mono text-[8px] text-cyan-200/45">
          {number}
        </span>

        <span className="text-[10px] font-semibold text-white/65">
          {title}
        </span>
      </div>

      <span className="font-mono text-[7px] uppercase tracking-[.15em] text-emerald-300/60">
        {status}
      </span>
    </div>
  );
}

/* ======================================================================
   WORKFLOW ITEM
====================================================================== */

function WorkflowItem({
  number,
  title,
  active = false,
}: {
  number: string;
  title: string;
  active?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-3 ${
        active
          ? 'border-cyan-300/20 bg-cyan-300/[.06]'
          : 'border-white/8 bg-white/[.025]'
      }`}
    >
      <p
        className={`font-mono text-[7px] tracking-[.2em] ${
          active ? 'text-cyan-200/70' : 'text-white/20'
        }`}
      >
        {number}
      </p>

      <p
        className={`mt-2 text-[9px] font-semibold leading-3 ${
          active ? 'text-cyan-100/80' : 'text-white/35'
        }`}
      >
        {title}
      </p>
    </div>
  );
}

/* ======================================================================
   FEATURE
====================================================================== */

function Feature({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="group relative overflow-hidden rounded-[1.5rem] border border-white/9 bg-white/[.025] p-7 transition duration-500 hover:-translate-y-2 hover:border-cyan-200/20 hover:bg-white/[.045] hover:shadow-[0_25px_70px_-35px_rgba(34,211,238,.4)]">
      <div className="absolute -right-20 -top-20 h-48 w-48 rounded-full bg-cyan-300/10 blur-3xl opacity-0 transition duration-500 group-hover:opacity-100" />

      <div className="relative">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[9px] tracking-[.3em] text-cyan-200/45">
            {number}
          </span>

          <span className="h-1.5 w-1.5 rounded-full bg-cyan-300/60 shadow-[0_0_10px_2px_rgba(103,232,249,.35)]" />
        </div>

        <h3
          className="mt-10 text-xl font-black tracking-[-.035em]"
          style={display}
        >
          {title}
        </h3>

        <p className="mt-3 text-sm leading-6 text-white/40">
          {description}
        </p>
      </div>
    </div>
  );
}