import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      {/* Navigation */}
      <nav className="border-b border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link
            href="/"
            className="text-2xl font-bold tracking-tight"
          >
            Event<span className="text-indigo-400">X</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg px-5 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10"
            >
              Sign In
            </Link>

            <Link
              href="/register"
              className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold transition hover:bg-indigo-700"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.18),transparent_40%)]" />

        <div className="relative mx-auto flex min-h-[650px] max-w-7xl items-center px-6 py-24">
          <div className="max-w-3xl">
            <div className="mb-6 inline-flex rounded-full border border-indigo-400/20 bg-indigo-400/10 px-4 py-2 text-sm text-indigo-300">
              Discover. Connect. Experience.
            </div>

            <h1 className="text-5xl font-bold leading-tight tracking-tight sm:text-6xl lg:text-7xl">
              Discover events that
              <span className="block text-indigo-400">
                bring people together.
              </span>
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-400 sm:text-xl">
              EventX is your all-in-one platform for discovering,
              organizing, and experiencing amazing events. From
              technology expos to workshops and community events,
              everything is in one place.
            </p>

            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
              <Link
                href="/register"
                className="rounded-xl bg-indigo-600 px-7 py-4 text-center font-semibold transition hover:bg-indigo-700"
              >
                Create Your Account
              </Link>

              <Link
                href="/login"
                className="rounded-xl border border-white/15 px-7 py-4 text-center font-semibold text-slate-200 transition hover:bg-white/10"
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-white/10 bg-slate-900/60">
        <div className="mx-auto max-w-7xl px-6 py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-indigo-400">
              Everything you need
            </p>

            <h2 className="mt-3 text-3xl font-bold sm:text-4xl">
              A better way to experience events
            </h2>

            <p className="mt-4 text-slate-400">
              EventX connects participants, organizers, and event
              experiences in one platform.
            </p>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-3">
            <FeatureCard
              icon="🔎"
              title="Discover Events"
              description="Find exciting events, expos, workshops, and activities that match your interests."
            />

            <FeatureCard
              icon="🎟️"
              title="Easy Registration"
              description="Register for events quickly and keep track of all your upcoming experiences."
            />

            <FeatureCard
              icon="🎯"
              title="Interactive Activities"
              description="Participate in quizzes, polls, and other interactive activities during events."
            />
          </div>
        </div>
      </section>

      {/* For Organizers */}
      <section className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-6 py-24">
          <div className="rounded-3xl border border-indigo-400/20 bg-indigo-500/10 p-8 sm:p-12">
            <div className="max-w-3xl">
              <p className="text-sm font-semibold uppercase tracking-widest text-indigo-300">
                For organizers
              </p>

              <h2 className="mt-3 text-3xl font-bold sm:text-4xl">
                Create and manage your events with ease.
              </h2>

              <p className="mt-5 leading-7 text-slate-300">
                Publish events, manage registrations, track
                attendance, create interactive activities, and
                provide certificates to participants.
              </p>

              <Link
                href="/register"
                className="mt-8 inline-block rounded-xl bg-white px-6 py-3 font-semibold text-slate-950 transition hover:bg-slate-200"
              >
                Start Organizing
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-white/10">
        <div className="mx-auto max-w-4xl px-6 py-24 text-center">
          <h2 className="text-4xl font-bold sm:text-5xl">
            Ready to experience EventX?
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-400">
            Create your account and start discovering events today.
          </p>

          <Link
            href="/register"
            className="mt-8 inline-block rounded-xl bg-indigo-600 px-8 py-4 font-semibold transition hover:bg-indigo-700"
          >
            Get Started
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-8 sm:flex-row">
          <p className="text-sm text-slate-500">
            © 2026 EventX. All rights reserved.
          </p>

          <div className="flex gap-6 text-sm text-slate-500">
            <Link
              href="/login"
              className="transition hover:text-white"
            >
              Sign In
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

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-slate-950 p-7 transition hover:-translate-y-1 hover:border-indigo-400/30">
      <div className="text-3xl">{icon}</div>

      <h3 className="mt-5 text-xl font-semibold">
        {title}
      </h3>

      <p className="mt-3 leading-7 text-slate-400">
        {description}
      </p>
    </div>
  );
}
