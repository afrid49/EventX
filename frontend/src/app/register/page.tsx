"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";

import api from "@/lib/api";
import {
  AuthResponse,
  registerSchema,
  saveAuth,
  saveOrganizations,
  setActiveOrganization,
} from "@/lib/auth";

const display = {
  fontFamily:
    "var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif",
};

const globalCss = `
  @keyframes aurora {
    0%,100% { transform: translate3d(0,0,0) scale(1); }
    35%     { transform: translate3d(7%,-5%,0) scale(1.12); }
    70%     { transform: translate3d(-5%,6%,0) scale(.94); }
  }

  @keyframes drift {
    0%,100% { transform: translate3d(0,0,0) scale(1); }
    50%     { transform: translate3d(5%,-4%,0) scale(1.08); }
  }

  @keyframes driftReverse {
    0%,100% { transform: translate3d(0,0,0) scale(1); }
    50%     { transform: translate3d(-5%,4%,0) scale(1.08); }
  }

  @keyframes orbit {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
  }

  @keyframes pulseGlow {
    0%, 100% { opacity: .35; transform: scale(1); }
    50%      { opacity: .9;  transform: scale(1.5); }
  }

  @keyframes shimmerSweep {
    0%   { transform: translateX(-130%); }
    100% { transform: translateX(130%); }
  }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(14px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .fade-up   { animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) both; }
  .fade-up-1 { animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) .08s both; }
  .fade-up-2 { animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) .16s both; }
  .fade-up-3 { animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) .24s both; }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: .001ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: .001ms !important;
    }
  }
`;

type RegistrationPath = "PARTICIPANT" | "ORGANIZER";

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

export default function RegisterPage() {
  const router = useRouter();

  const [registrationPath, setRegistrationPath] =
    useState<RegistrationPath>("PARTICIPANT");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [organizationName, setOrganizationName] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");

    const validationResult = registerSchema.safeParse({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      confirmPassword,
    });

    if (!validationResult.success) {
      setError(
        validationResult.error.issues[0]?.message ||
          "Please check your information and try again.",
      );

      return;
    }

    setLoading(true);

    try {
      const response = await api.post<AuthResponse>(
        "/auth/register",
        {
          name: validationResult.data.name,
          email: validationResult.data.email,
          password: validationResult.data.password,
        },
      );

      const {
        accessToken,
        user,
        organizations = [],
      } = response.data;

      saveAuth(response.data);
      saveOrganizations(organizations);

      if (organizations.length > 0) {
        setActiveOrganization(organizations[0].id);
      }

      if (user.role === "SUPER_ADMIN") {
        router.replace("/admin");
        return;
      }

      const organizationOwner = organizations.find(
        (organization) => organization.role === "OWNER",
      );

      const canManageOrganization = organizations.some(
        (organization) =>
          organization.role === "OWNER" ||
          organization.role === "ADMIN" ||
          organization.role === "ORGANIZER",
      );

      if (organizationOwner || canManageOrganization) {
        router.replace("/organizer");
        return;
      }

      router.replace("/dashboard");
    } catch (error) {
      console.error("Registration error:", error);

      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message;

        if (Array.isArray(message)) {
          setError(message.join(", "));
        } else if (typeof message === "string") {
          setError(message);
        } else {
          setError("Registration failed. Please try again.");
        }
      } else {
        setError("Unable to connect to the EventX server.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#03040B] text-white antialiased selection:bg-cyan-300/30 selection:text-white">
      <style dangerouslySetInnerHTML={{ __html: globalCss }} />

      {/* ============================================================
          AMBIENT BACKGROUND
      ============================================================ */}

      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-10%,rgba(82,42,180,.32),transparent_38%),radial-gradient(circle_at_8%_30%,rgba(0,221,255,.12),transparent_25%),radial-gradient(circle_at_92%_45%,rgba(255,90,156,.11),transparent_25%)]" />

        <div
          className="absolute -left-64 -top-64 h-[46rem] w-[46rem] rounded-full bg-[radial-gradient(circle,rgba(124,58,237,.25),transparent_64%)] blur-3xl"
          style={{ animation: 'aurora 20s ease-in-out infinite' }}
        />

        <div
          className="absolute -right-72 top-[18%] h-[44rem] w-[44rem] rounded-full bg-[radial-gradient(circle,rgba(6,182,212,.18),transparent_64%)] blur-3xl"
          style={{
            animation: 'aurora 25s ease-in-out infinite reverse',
          }}
        />

        <div
          className="absolute bottom-[-20rem] left-1/4 h-[48rem] w-[48rem] rounded-full bg-[radial-gradient(circle,rgba(236,72,153,.10),transparent_68%)] blur-3xl"
          style={{ animation: 'drift 30s ease-in-out infinite' }}
        />

        <div className="absolute inset-0 opacity-[.11] [background-image:linear-gradient(rgba(255,255,255,.12)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_at_top,#000_10%,transparent_72%)]" />

        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_0%,rgba(3,4,11,.2)_45%,#03040B_100%)]" />

        <div className="absolute inset-0 opacity-[.025] [background-image:repeating-linear-gradient(0deg,#fff_0_1px,transparent_1px_5px)]" />
      </div>

      {/* ============================================================
          HEADER — same as landing/login
      ============================================================ */}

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
                style={{ animation: 'orbit 5s linear infinite' }}
              />

              <span className="relative text-sm font-black text-cyan-200">
                X
              </span>
            </span>

            <span className="text-xl font-black tracking-[-.04em]">
              Event<span className="text-cyan-300">X</span>
            </span>

            <span className="ml-1 hidden font-mono text-[8px] font-bold uppercase tracking-[.28em] text-white/25 sm:block">
              Event experience platform
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="hidden font-mono text-[9px] font-bold uppercase tracking-[.28em] text-white/30 sm:block">
              Already registered?
            </span>

            <Link
              href="/login"
              className="group relative overflow-hidden rounded-full border border-cyan-200/40 bg-gradient-to-r from-cyan-300 via-cyan-400 to-violet-400 px-4 py-2 text-sm font-bold text-[#031016] shadow-[0_0_30px_-5px_rgba(34,211,238,.8)] transition hover:-translate-y-0.5 hover:shadow-[0_0_42px_-4px_rgba(139,92,246,.9)]"
            >
              <span className="relative z-10">Sign in</span>

              <span className="absolute inset-y-0 left-0 w-1/2 -translate-x-[130%] skew-x-[-20deg] bg-white/60 blur-md group-hover:animate-[shimmerSweep_.7s_ease-out]" />
            </Link>
          </div>
        </nav>
      </header>

      {/* ============================================================
          MAIN GRID
      ============================================================ */}

      <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 gap-12 px-5 py-14 sm:px-8 lg:grid-cols-[1fr_540px] lg:gap-16 lg:py-20">
        {/* ============================================================
            LEFT — PRODUCT STORY
        ============================================================ */}

        <section className="hidden flex-col justify-center lg:flex">
          <div className="max-w-xl">
            <div className="fade-up inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/[.06] px-3 py-1.5 backdrop-blur-md">
              <span className="relative flex h-1.5 w-1.5">
                <span
                  aria-hidden
                  className="absolute inset-0 rounded-full bg-cyan-300"
                  style={{
                    animation: 'pulseGlow 2s ease-in-out infinite',
                  }}
                />
                <span className="relative h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(103,232,249,.9)]" />
              </span>

              <span className="font-mono text-[9px] font-bold uppercase tracking-[.32em] text-cyan-200/80">
                Start with EventX
              </span>
            </div>

            <h1
              className="fade-up-1 mt-7 text-[clamp(2.75rem,5vw,4.5rem)] font-black leading-[.98] tracking-[-.05em]"
              style={display}
            >
              <span className="bg-[linear-gradient(180deg,#fff_0%,#dce7ff_55%,#8da8d9_100%)] bg-clip-text text-transparent">
                One account.
              </span>

              <br />

              <span className="bg-[linear-gradient(100deg,#67e8f9_0%,#8b5cf6_48%,#f472b6_100%)] bg-clip-text text-transparent italic">
                Two ways to start.
              </span>
            </h1>

            <p className="fade-up-2 mt-7 max-w-lg text-base leading-8 text-white/50">
              Join EventX as a participant to discover and attend
              events, or create an organization later and build your
              own events for a community.
            </p>

            {/* Story cards */}
            <div className="fade-up-3 mt-10 space-y-3">
              <div className="rounded-2xl border border-white/[.08] bg-white/[.025] p-5 backdrop-blur-xl transition duration-500 hover:-translate-y-1 hover:border-cyan-300/25 hover:bg-white/[.045]">
                <div className="flex items-start gap-4">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-cyan-300/25 bg-cyan-300/[.08] font-mono text-[10px] font-black tracking-[.15em] text-cyan-200">
                    01
                  </div>

                  <div>
                    <h3 className="text-sm font-black tracking-[-.02em] text-white">
                      Attend events
                    </h3>

                    <p className="mt-1.5 text-xs leading-6 text-white/40">
                      Discover events, register online, use your QR
                      pass for check-in, submit feedback, and receive
                      certificates.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/[.08] bg-white/[.025] p-5 backdrop-blur-xl transition duration-500 hover:-translate-y-1 hover:border-violet-300/25 hover:bg-white/[.045]">
                <div className="flex items-start gap-4">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-violet-300/25 bg-violet-300/[.08] font-mono text-[10px] font-black tracking-[.15em] text-violet-200">
                    02
                  </div>

                  <div>
                    <h3 className="text-sm font-black tracking-[-.02em] text-white">
                      Organize events
                    </h3>

                    <p className="mt-1.5 text-xs leading-6 text-white/40">
                      Create an organization, publish events, manage
                      registrations, track attendance, review
                      feedback, and manage certificates.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="fade-up-3 mt-6 rounded-2xl border border-cyan-300/15 bg-cyan-300/[.035] p-4 backdrop-blur-md">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-cyan-300/25 bg-cyan-300/[.08] font-mono text-[10px] font-bold text-cyan-200">
                  i
                </span>

                <p className="text-xs leading-6 text-white/50">
                  You can start as a participant and create an
                  organization later. Your account can participate in
                  events while also managing events for your
                  organization.
                </p>
              </div>
            </div>

            <div className="fade-up-3 mt-10 flex max-w-lg items-center gap-4">
              <div className="h-px flex-1 bg-gradient-to-r from-cyan-300/25 to-transparent" />

              <span className="font-mono text-[8px] font-bold uppercase tracking-[.3em] text-white/25">
                EventX / 2026
              </span>
            </div>
          </div>
        </section>

        {/* ============================================================
            RIGHT — REGISTRATION CARD
        ============================================================ */}

        <section className="relative flex items-center justify-center">
          <div className="w-full max-w-md">
            {/* Mobile heading */}
            <div className="mb-6 flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/[.06] px-3 py-1.5 backdrop-blur-md lg:hidden">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,.9)]" />

              <span className="font-mono text-[9px] font-bold uppercase tracking-[.3em] text-cyan-200/80">
                Create account
              </span>
            </div>

            {/* Gradient border wrapper */}
            <div className="relative rounded-[2rem] bg-[linear-gradient(135deg,rgba(255,255,255,.35),rgba(255,255,255,.04)_28%,rgba(103,232,249,.25)_58%,rgba(139,92,246,.4))] p-px shadow-[0_40px_100px_-30px_rgba(0,0,0,.95)]">
              <div className="relative overflow-hidden rounded-[2rem] bg-[#070914]/95 p-6 backdrop-blur-2xl sm:p-8">
                {/* Scanlines */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 opacity-[.04] [background-image:repeating-linear-gradient(0deg,#fff_0_1px,transparent_1px_4px)]"
                />

                {/* Top glow */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(ellipse_at_top,rgba(103,232,249,.18),transparent_70%)]"
                />

                <div className="relative">
                  {/* Card header */}
                  <div>
                    <p className="font-mono text-[9px] font-bold uppercase tracking-[.32em] text-cyan-300/60">
                      Create account
                    </p>

                    <h2
                      className="mt-3 text-3xl font-black tracking-[-.04em] text-white"
                      style={display}
                    >
                      Join{" "}
                      <span className="bg-[linear-gradient(100deg,#67e8f9,#8b5cf6,#f472b6)] bg-clip-text text-transparent">
                        EventX
                      </span>
                    </h2>

                    <p className="mt-3 text-sm leading-6 text-white/45">
                      Create your EventX account and start
                      discovering events.
                    </p>
                  </div>

                  {/* Registration path selector */}
                  <div className="mt-7 grid grid-cols-2 gap-3">
                    <PathCard
                      active={registrationPath === "PARTICIPANT"}
                      disabled={loading}
                      accent="cyan"
                      code="P"
                      title="I'm a participant"
                      description="Discover and attend events."
                      onClick={() => {
                        setRegistrationPath("PARTICIPANT");
                        setError("");
                      }}
                    />

                    <PathCard
                      active={registrationPath === "ORGANIZER"}
                      disabled={loading}
                      accent="violet"
                      code="O"
                      title="I'm an organizer"
                      description="Create and manage events."
                      onClick={() => {
                        setRegistrationPath("ORGANIZER");
                        setError("");
                      }}
                    />
                  </div>

                  {/* Error */}
                  {error && (
                    <div
                      role="alert"
                      className="mt-6 flex items-start gap-3 rounded-xl border border-rose-300/25 bg-rose-300/[.08] px-4 py-3 text-sm leading-5 text-rose-100/85"
                    >
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-rose-300/30 bg-rose-300/15 text-[10px] font-bold text-rose-200">
                        !
                      </span>

                      <span>{error}</span>
                    </div>
                  )}

                  {/* Form */}
                  <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="mt-7 space-y-5"
                  >
                    <Field
                      id="name"
                      label="Full name"
                      type="text"
                      value={name}
                      onChange={(value) => {
                        setName(value);
                        if (error) setError("");
                      }}
                      placeholder="Your full name"
                      autoComplete="name"
                      disabled={loading}
                    />

                    <Field
                      id="email"
                      label="Email address"
                      type="email"
                      value={email}
                      onChange={(value) => {
                        setEmail(value);
                        if (error) setError("");
                      }}
                      placeholder="you@example.com"
                      autoComplete="email"
                      inputMode="email"
                      spellCheck={false}
                      disabled={loading}
                    />

                    {registrationPath === "ORGANIZER" && (
                      <div>
                        <Field
                          id="organizationName"
                          label="Organization name"
                          type="text"
                          value={organizationName}
                          onChange={(value) => {
                            setOrganizationName(value);
                            if (error) setError("");
                          }}
                          placeholder="e.g. AIUB, Tech Community"
                          autoComplete="organization"
                          disabled={loading}
                          accent="violet"
                        />

                        <p className="mt-2 font-mono text-[9px] font-bold uppercase tracking-[.22em] text-white/30">
                          Organization creation happens after registration
                        </p>
                      </div>
                    )}

                    <Field
                      id="password"
                      label="Password"
                      type="password"
                      value={password}
                      onChange={(value) => {
                        setPassword(value);
                        if (error) setError("");
                      }}
                      placeholder="Create a password"
                      autoComplete="new-password"
                      disabled={loading}
                    />

                    <Field
                      id="confirmPassword"
                      label="Confirm password"
                      type="password"
                      value={confirmPassword}
                      onChange={(value) => {
                        setConfirmPassword(value);
                        if (error) setError("");
                      }}
                      placeholder="Repeat your password"
                      autoComplete="new-password"
                      disabled={loading}
                    />

                    {/* Path info */}
                    <div
                      className={`rounded-xl border px-4 py-3.5 backdrop-blur-md ${
                        registrationPath === "ORGANIZER"
                          ? "border-violet-300/20 bg-violet-300/[.04]"
                          : "border-cyan-300/20 bg-cyan-300/[.04]"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border font-mono text-[10px] font-bold ${
                            registrationPath === "ORGANIZER"
                              ? "border-violet-300/25 bg-violet-300/[.08] text-violet-200"
                              : "border-cyan-300/25 bg-cyan-300/[.08] text-cyan-200"
                          }`}
                        >
                          i
                        </span>

                        {registrationPath === "ORGANIZER" ? (
                          <p className="text-xs leading-6 text-white/50">
                            Your EventX account will be created first
                            as a participant. After registration, you
                            can create an organization and become its
                            owner.
                          </p>
                        ) : (
                          <p className="text-xs leading-6 text-white/50">
                            You will start as a participant. You can
                            register for events now and create your
                            own organization later whenever you want
                            to organize events.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Submit */}
                    <button
                      type="submit"
                      disabled={loading}
                      className="group relative mt-2 flex h-12 w-full items-center justify-center overflow-hidden rounded-xl border border-cyan-200/40 bg-gradient-to-r from-cyan-300 via-cyan-400 to-violet-400 px-4 font-mono text-[10px] font-bold uppercase tracking-[.28em] text-[#031016] shadow-[0_0_45px_-12px_rgba(34,211,238,.8)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_0_60px_-8px_rgba(139,92,246,.9)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#03040B] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                    >
                      <span className="relative z-10 flex items-center justify-center gap-2">
                        {loading ? (
                          <>
                            <span
                              aria-hidden
                              className="h-4 w-4 animate-spin rounded-full border-2 border-black/20 border-t-black"
                            />

                            Creating account...
                          </>
                        ) : registrationPath === "ORGANIZER" ? (
                          <>
                            Create organizer account
                            <Arrow />
                          </>
                        ) : (
                          <>
                            Create participant account
                            <Arrow />
                          </>
                        )}
                      </span>

                      {!loading && (
                        <span
                          aria-hidden
                          className="absolute inset-y-0 left-0 w-1/2 -translate-x-[130%] skew-x-[-20deg] bg-white/60 blur-md group-hover:animate-[shimmerSweep_.7s_ease-out]"
                        />
                      )}
                    </button>
                  </form>

                  {/* Existing account */}
                  <div className="mt-7 border-t border-white/[.08] pt-6 text-center">
                    <p className="text-sm text-white/35">
                      Already have an EventX account?
                    </p>

                    <Link
                      href="/login"
                      className="group mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-300 transition hover:text-cyan-200"
                    >
                      Sign in
                      <span className="transition-transform duration-300 group-hover:translate-x-1">
                        ↗
                      </span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-6 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="h-1 w-1 rounded-full bg-emerald-300/70 shadow-[0_0_6px_rgba(110,231,183,.6)]" />

                <span className="font-mono text-[8px] font-bold uppercase tracking-[.28em] text-white/25">
                  Secure registration
                </span>
              </div>

              <span className="font-mono text-[8px] font-bold uppercase tracking-[.28em] text-white/25">
                © 2026 EventX
              </span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

/* ======================================================================
   PATH CARD
====================================================================== */

function PathCard({
  active,
  disabled,
  accent,
  code,
  title,
  description,
  onClick,
}: {
  active: boolean;
  disabled: boolean;
  accent: "cyan" | "violet";
  code: string;
  title: string;
  description: string;
  onClick: () => void;
}) {
  const accents = {
    cyan: {
      activeBorder: "border-cyan-300/40",
      activeBg: "bg-cyan-300/[.08]",
      activeShadow: "shadow-[0_0_30px_-15px_rgba(103,232,249,.8)]",
      codeBg: "bg-cyan-300/[.15] text-cyan-200",
      dot: "bg-cyan-300",
      dotGlow: "rgba(103,232,249,0.9)",
    },
    violet: {
      activeBorder: "border-violet-300/40",
      activeBg: "bg-violet-300/[.08]",
      activeShadow: "shadow-[0_0_30px_-15px_rgba(139,92,246,.8)]",
      codeBg: "bg-violet-300/[.15] text-violet-200",
      dot: "bg-violet-300",
      dotGlow: "rgba(167,139,250,0.9)",
    },
  };

  const a = accents[accent];

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`rounded-2xl border p-4 text-left backdrop-blur-md transition duration-300 ${
        active
          ? `${a.activeBorder} ${a.activeBg} ${a.activeShadow}`
          : "border-white/[.08] bg-white/[.025] hover:-translate-y-0.5 hover:border-white/[.16] hover:bg-white/[.045]"
      } disabled:cursor-not-allowed disabled:opacity-60`}
    >
      <div className="flex items-center justify-between">
        <span
          className={`grid h-7 w-7 place-items-center rounded-lg font-mono text-[10px] font-black tracking-[.15em] ${
            active ? a.codeBg : "bg-white/[.05] text-white/40"
          }`}
        >
          {code}
        </span>

        {active && (
          <span
            className={`h-2 w-2 rounded-full ${a.dot}`}
            style={{ boxShadow: `0 0 10px 3px ${a.dotGlow}` }}
          />
        )}
      </div>

      <p className="mt-4 text-sm font-black tracking-[-.01em] text-white/85">
        {title}
      </p>

      <p className="mt-1 font-mono text-[9px] font-bold uppercase tracking-[.20em] text-white/35">
        {description}
      </p>
    </button>
  );
}

/* ======================================================================
   FIELD
====================================================================== */

function Field({
  id,
  label,
  type,
  value,
  onChange,
  placeholder,
  autoComplete,
  inputMode,
  spellCheck,
  disabled,
  accent = "cyan",
}: {
  id: string;
  label: string;
  type: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoComplete?: string;
  inputMode?: "email" | "text" | "tel" | "url" | "search" | "none" | "numeric" | "decimal";
  spellCheck?: boolean;
  disabled?: boolean;
  accent?: "cyan" | "violet";
}) {
  const focusRing =
    accent === "violet"
      ? "focus:border-violet-300/40 focus:ring-violet-300/[.06]"
      : "focus:border-cyan-300/40 focus:ring-cyan-300/[.06]";

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block font-mono text-[10px] font-bold uppercase tracking-[.22em] text-white/45"
      >
        {label}
      </label>

      <input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={inputMode}
        spellCheck={spellCheck}
        disabled={disabled}
        className={`h-12 w-full rounded-xl border border-white/[.09] bg-black/[.18] px-4 text-sm text-white outline-none transition placeholder:text-white/20 focus:bg-black/[.25] focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
      />
    </div>
  );
}