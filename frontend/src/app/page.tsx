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
} from "@/lib/auth";

const display = {
  fontFamily:
    "var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif",
};

const globalCss = `
  @keyframes drift {
    0% {
      transform: translate3d(0, 0, 0) scale(1);
    }

    50% {
      transform: translate3d(4%, -3%, 0) scale(1.08);
    }

    100% {
      transform: translate3d(0, 0, 0) scale(1);
    }
  }

  @keyframes driftReverse {
    0% {
      transform: translate3d(0, 0, 0) scale(1);
    }

    50% {
      transform: translate3d(-5%, 4%, 0) scale(1.07);
    }

    100% {
      transform: translate3d(0, 0, 0) scale(1);
    }
  }

  @keyframes fadeUp {
    from {
      opacity: 0;
      transform: translateY(18px);
    }

    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes pulseSoft {
    0%,
    100% {
      opacity: .35;
      transform: scale(1);
    }

    50% {
      opacity: 1;
      transform: scale(1.35);
    }
  }

  @property --glow-angle {
    syntax: '<angle>';
    initial-value: 0deg;
    inherits: false;
  }

  @keyframes borderGlow {
    from {
      --glow-angle: 0deg;
    }

    to {
      --glow-angle: 360deg;
    }
  }

  .fade-up {
    animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) both;
  }

  .fade-up-1 {
    animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) .08s both;
  }

  .fade-up-2 {
    animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) .16s both;
  }

  .fade-up-3 {
    animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) .24s both;
  }

  .grid-bg {
    background-image:
      linear-gradient(rgba(255,255,255,.025) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,.025) 1px, transparent 1px);
    background-size: 52px 52px;
    mask-image: linear-gradient(to bottom, black, transparent 90%);
    -webkit-mask-image: linear-gradient(to bottom, black, transparent 90%);
  }

  .noise {
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.035'/%3E%3C/svg%3E");
  }

  @media (prefers-reduced-motion: reduce) {
    * ,
    *::before,
    *::after {
      animation-duration: .001ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: .001ms !important;
    }
  }
`;

type RegistrationPath = "PARTICIPANT" | "ORGANIZER";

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
      email: email.trim(),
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

    if (
      registrationPath === "ORGANIZER" &&
      !organizationName.trim()
    ) {
      setError("Please enter your organization name.");

      return;
    }

    setLoading(true);

    try {
      /*
       * IMPORTANT:
       *
       * User.role remains PARTICIPANT at platform level.
       *
       * Organizer access is represented by the user's
       * OrganizationMember role.
       *
       * Therefore public registration itself does not send:
       *
       * role: "ORGANIZER"
       *
       * to /auth/register.
       */
      const response = await api.post<AuthResponse>(
        "/auth/register",
        {
          name: validationResult.data.name,
          email: validationResult.data.email,
          password: validationResult.data.password,
        },
      );

      saveAuth(response.data);

      /*
       * ------------------------------------------------------------
       * ORGANIZER PATH
       * ------------------------------------------------------------
       *
       * The account has been created.
       *
       * If the backend already creates an organization during
       * organizer onboarding, use that organization.
       *
       * Otherwise send the user to the organization creation page.
       */
      if (registrationPath === "ORGANIZER") {
        /*
         * If the backend registration response already contains
         * an organization where the user is OWNER, go directly
         * to the organizer workspace.
         */
        const ownerOrganization =
          response.data.organizations?.find(
            (organization) => organization.role === "OWNER",
          );

        if (ownerOrganization) {
          router.replace("/organizer");
          return;
        }

        /*
         * Store the requested organization name temporarily so
         * the organization creation page can use it.
         *
         * This does NOT affect authentication or authorization.
         */
        if (typeof window !== "undefined") {
          sessionStorage.setItem(
            "pendingOrganizationName",
            organizationName.trim(),
          );
        }

        router.replace("/organizations/create");
        return;
      }

      /*
       * ------------------------------------------------------------
       * PARTICIPANT PATH
       * ------------------------------------------------------------
       */

      if (response.data.user.role === "SUPER_ADMIN") {
        router.replace("/admin");
        return;
      }

      /*
       * A user may already belong to an organization.
       *
       * If they have organizer-level access, allow them to enter
       * the organizer workspace.
       */
      const canManageOrganization =
        response.data.organizations?.some(
          (organization) =>
            organization.role === "OWNER" ||
            organization.role === "ADMIN" ||
            organization.role === "ORGANIZER",
        );

      if (canManageOrganization) {
        router.replace("/organizer");
        return;
      }

      router.replace("/dashboard");
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message;

        if (Array.isArray(message)) {
          setError(message.join(", "));
        } else {
          setError(
            message || "Registration failed. Please try again.",
          );
        }
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#07090f] text-white antialiased">
      <style dangerouslySetInnerHTML={{ __html: globalCss }} />

      {/* ============================================================
          BACKGROUND
      ============================================================ */}

      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute inset-0 grid-bg opacity-80" />

        <div className="absolute inset-0 noise opacity-70" />

        <div
          className="absolute -left-[18rem] -top-[18rem] h-[52rem] w-[52rem] rounded-full bg-cyan-500/[.08] blur-[130px]"
          style={{
            animation: "drift 18s ease-in-out infinite",
          }}
        />

        <div
          className="absolute -right-[20rem] top-[8%] h-[55rem] w-[55rem] rounded-full bg-violet-600/[.09] blur-[150px]"
          style={{
            animation: "driftReverse 21s ease-in-out infinite",
          }}
        />

        <div
          className="absolute bottom-[-25rem] left-[25%] h-[48rem] w-[48rem] rounded-full bg-pink-500/[.06] blur-[150px]"
          style={{
            animation: "drift 25s ease-in-out infinite",
          }}
        />
      </div>

      {/* ============================================================
          NAVIGATION
      ============================================================ */}

      <header className="relative z-30 border-b border-white/[.07] bg-[#07090f]/75 backdrop-blur-2xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link
            href="/"
            className="group flex items-center gap-3"
          >
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-300/[.05]">
              <div className="absolute inset-1 rounded-lg border border-cyan-300/10" />

              <span className="relative text-sm font-black tracking-tight text-cyan-300">
                X
              </span>
            </div>

            <div>
              <div
                className="text-lg font-black tracking-[-.05em]"
                style={display}
              >
                EVENT<span className="text-cyan-300">X</span>
              </div>

              <div className="font-mono text-[8px] uppercase tracking-[.28em] text-white/25">
                Event experience platform
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden font-mono text-[9px] uppercase tracking-[.22em] text-white/25 sm:block">
              Already have an account?
            </span>

            <Link
              href="/login"
              className="rounded-full border border-white/10 bg-white/[.035] px-4 py-2.5 text-xs font-semibold text-white/65 transition hover:border-cyan-300/30 hover:bg-cyan-300/[.06] hover:text-cyan-200"
            >
              Sign in
            </Link>
          </div>
        </div>
      </header>

      {/* ============================================================
          MAIN
      ============================================================ */}

      <div className="relative z-10 mx-auto grid min-h-[calc(100vh-80px)] max-w-7xl grid-cols-1 lg:grid-cols-[1fr_540px]">
        {/* ============================================================
            LEFT — PRODUCT STORY
        ============================================================ */}

        <section className="hidden flex-col justify-center px-8 py-16 lg:flex lg:px-12 xl:px-20">
          <div className="max-w-xl">
            <div className="fade-up inline-flex items-center gap-3 rounded-full border border-cyan-300/15 bg-cyan-300/[.035] px-4 py-2">
              <span className="relative flex h-2 w-2">
                <span
                  className="absolute inset-0 rounded-full bg-cyan-300"
                  style={{
                    animation:
                      "pulseSoft 2s ease-in-out infinite",
                  }}
                />

                <span className="relative h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(34,211,238,.65)]" />
              </span>

              <span className="font-mono text-[8px] uppercase tracking-[.32em] text-cyan-200/70">
                Start with EventX
              </span>
            </div>

            <h1
              className="fade-up-1 mt-6 text-[clamp(3rem,5vw,4.8rem)] font-black leading-[.92] tracking-[-.065em]"
              style={display}
            >
              One account.

              <br />

              <span className="bg-[linear-gradient(100deg,#67e8f9,#8b5cf6,#f472b6)] bg-clip-text text-transparent">
                Two ways to start.
              </span>
            </h1>

            <p className="fade-up-2 mt-7 max-w-lg text-base leading-7 text-white/40">
              Join EventX as a participant to discover and attend
              events, or start an organization and build your own
              events for a community.
            </p>

            <div className="fade-up-3 mt-10 space-y-3">
              <div className="rounded-2xl border border-white/[.07] bg-white/[.025] p-5">
                <div className="flex items-start gap-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-300/15 bg-cyan-300/[.05] text-cyan-300">
                    01
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-white/75">
                      Attend events
                    </h3>

                    <p className="mt-1 text-xs leading-5 text-white/35">
                      Discover events, register online, use your
                      QR pass for check-in, submit feedback, and
                      receive certificates.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-violet-300/10 bg-violet-300/[.025] p-5">
                <div className="flex items-start gap-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-300/15 bg-violet-300/[.05] text-violet-300">
                    02
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-white/75">
                      Organize events
                    </h3>

                    <p className="mt-1 text-xs leading-5 text-white/35">
                      Create an organization, publish events,
                      manage registrations, track attendance,
                      review feedback, and manage certificates.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 rounded-2xl border border-cyan-300/10 bg-cyan-300/[.025] p-4">
              <p className="text-xs leading-5 text-white/35">
                You can start as a participant and create an
                organization later. Your account can participate
                in events while also managing events for your
                organization.
              </p>
            </div>

            <div className="mt-10 flex max-w-lg items-center gap-4">
              <div className="h-px flex-1 bg-gradient-to-r from-cyan-300/25 to-transparent" />

              <span className="font-mono text-[8px] uppercase tracking-[.3em] text-white/20">
                EVENTX / 2026
              </span>
            </div>
          </div>
        </section>

        {/* ============================================================
            RIGHT — REGISTRATION
        ============================================================ */}

        <section className="relative flex items-center justify-center px-5 py-12 sm:px-8 lg:px-10">
          <div
            aria-hidden
            className="pointer-events-none absolute left-0 top-[10%] hidden h-[80%] w-px bg-gradient-to-b from-transparent via-cyan-300/15 to-transparent lg:block"
          />

          <div className="w-full max-w-md">
            {/* Mobile heading */}

            <div className="mb-7 lg:hidden">
              <div className="inline-flex items-center gap-3 rounded-full border border-cyan-300/15 bg-cyan-300/[.035] px-4 py-2">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />

                <span className="font-mono text-[9px] uppercase tracking-[.3em] text-cyan-200/70">
                  Create account
                </span>
              </div>
            </div>

            {/* Card */}

            <div className="relative">
              <div
                aria-hidden
                className="pointer-events-none absolute -inset-[3px] rounded-[30px] opacity-60 blur-2xl"
                style={{
                  background:
                    "conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.28) 292deg, rgba(139,92,246,.75) 334deg, #ffffff 357deg, transparent 360deg)",
                  animation: "borderGlow 5s linear infinite",
                }}
              />

              <div className="relative overflow-hidden rounded-[28px] border border-white/[.12] bg-[#111625]/95 p-6 shadow-[0_35px_100px_-40px_rgba(0,0,0,.95)] backdrop-blur-2xl sm:p-8">
                <div
                  aria-hidden
                  className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/50 to-transparent"
                />

                <div
                  aria-hidden
                  className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(103,232,249,.12),transparent_68%)] blur-2xl"
                />

                <div className="relative">
                  {/* Header */}

                  <div>
                    <p className="font-mono text-[9px] font-semibold uppercase tracking-[.3em] text-cyan-300/65">
                      Create account
                    </p>

                    <h2
                      className="mt-3 text-3xl font-black tracking-[-.05em] text-white"
                      style={display}
                    >
                      Join EventX
                    </h2>

                    <p className="mt-3 text-sm leading-6 text-white/40">
                      Choose how you want to start with EventX.
                    </p>
                  </div>

                  {/* Registration path */}

                  <div className="mt-7 grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        setRegistrationPath("PARTICIPANT");
                        setError("");
                      }}
                      className={`rounded-2xl border p-4 text-left transition ${
                        registrationPath === "PARTICIPANT"
                          ? "border-cyan-300/35 bg-cyan-300/[.08] shadow-[0_0_30px_-15px_rgba(103,232,249,.8)]"
                          : "border-white/[.08] bg-white/[.025] hover:border-white/[.16] hover:bg-white/[.045]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`flex h-7 w-7 items-center justify-center rounded-lg text-[10px] font-bold ${
                            registrationPath === "PARTICIPANT"
                              ? "bg-cyan-300/15 text-cyan-300"
                              : "bg-white/[.05] text-white/35"
                          }`}
                        >
                          P
                        </span>

                        {registrationPath === "PARTICIPANT" && (
                          <span className="h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_10px_3px_rgba(103,232,249,.35)]" />
                        )}
                      </div>

                      <p className="mt-4 text-sm font-bold text-white/80">
                        I’m a participant
                      </p>

                      <p className="mt-1 text-[11px] leading-5 text-white/30">
                        Discover and attend events.
                      </p>
                    </button>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        setRegistrationPath("ORGANIZER");
                        setError("");
                      }}
                      className={`rounded-2xl border p-4 text-left transition ${
                        registrationPath === "ORGANIZER"
                          ? "border-violet-300/35 bg-violet-300/[.08] shadow-[0_0_30px_-15px_rgba(139,92,246,.8)]"
                          : "border-white/[.08] bg-white/[.025] hover:border-white/[.16] hover:bg-white/[.045]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`flex h-7 w-7 items-center justify-center rounded-lg text-[10px] font-bold ${
                            registrationPath === "ORGANIZER"
                              ? "bg-violet-300/15 text-violet-300"
                              : "bg-white/[.05] text-white/35"
                          }`}
                        >
                          O
                        </span>

                        {registrationPath === "ORGANIZER" && (
                          <span className="h-2 w-2 rounded-full bg-violet-300 shadow-[0_0_10px_3px_rgba(139,92,246,.35)]" />
                        )}
                      </div>

                      <p className="mt-4 text-sm font-bold text-white/80">
                        I’m an organizer
                      </p>

                      <p className="mt-1 text-[11px] leading-5 text-white/30">
                        Create and manage events.
                      </p>
                    </button>
                  </div>

                  {/* Error */}

                  {error && (
                    <div
                      role="alert"
                      className="mt-6 flex items-start gap-3 rounded-xl border border-rose-300/20 bg-rose-300/[.07] px-4 py-3 text-sm leading-5 text-rose-100/85"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-rose-300/20 bg-rose-300/10 text-[10px] font-bold text-rose-200">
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
                    {/* Name */}

                    <div>
                      <label
                        htmlFor="name"
                        className="mb-2 block text-sm font-medium text-white/65"
                      >
                        Full name
                      </label>

                      <input
                        id="name"
                        type="text"
                        value={name}
                        onChange={(event) => {
                          setName(event.target.value);

                          if (error) {
                            setError("");
                          }
                        }}
                        placeholder="Your full name"
                        autoComplete="name"
                        disabled={loading}
                        className="h-12 w-full rounded-xl border border-white/[.10] bg-black/[.16] px-4 text-sm text-white outline-none placeholder:text-white/20 transition focus:border-cyan-300/40 focus:bg-black/[.23] focus:ring-4 focus:ring-cyan-300/[.06] disabled:cursor-not-allowed disabled:opacity-60"
                      />
                    </div>

                    {/* Email */}

                    <div>
                      <label
                        htmlFor="email"
                        className="mb-2 block text-sm font-medium text-white/65"
                      >
                        Email address
                      </label>

                      <input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value);

                          if (error) {
                            setError("");
                          }
                        }}
                        placeholder="you@example.com"
                        autoComplete="email"
                        inputMode="email"
                        spellCheck={false}
                        disabled={loading}
                        className="h-12 w-full rounded-xl border border-white/[.10] bg-black/[.16] px-4 text-sm text-white outline-none placeholder:text-white/20 transition focus:border-cyan-300/40 focus:bg-black/[.23] focus:ring-4 focus:ring-cyan-300/[.06] disabled:cursor-not-allowed disabled:opacity-60"
                      />
                    </div>

                    {/* Organization name */}

                    {registrationPath === "ORGANIZER" && (
                      <div>
                        <label
                          htmlFor="organizationName"
                          className="mb-2 block text-sm font-medium text-white/65"
                        >
                          Organization name
                        </label>

                        <input
                          id="organizationName"
                          type="text"
                          value={organizationName}
                          onChange={(event) => {
                            setOrganizationName(event.target.value);

                            if (error) {
                              setError("");
                            }
                          }}
                          placeholder="e.g. AIUB, Tech Community"
                          autoComplete="organization"
                          disabled={loading}
                          className="h-12 w-full rounded-xl border border-violet-300/15 bg-black/[.16] px-4 text-sm text-white outline-none placeholder:text-white/20 transition focus:border-violet-300/40 focus:bg-black/[.23] focus:ring-4 focus:ring-violet-300/[.06] disabled:cursor-not-allowed disabled:opacity-60"
                        />

                        <p className="mt-2 text-[11px] leading-5 text-white/25">
                          This organization will be created under
                          your account.
                        </p>
                      </div>
                    )}

                    {/* Password */}

                    <div>
                      <label
                        htmlFor="password"
                        className="mb-2 block text-sm font-medium text-white/65"
                      >
                        Password
                      </label>

                      <input
                        id="password"
                        type="password"
                        value={password}
                        onChange={(event) => {
                          setPassword(event.target.value);

                          if (error) {
                            setError("");
                          }
                        }}
                        placeholder="Create a password"
                        autoComplete="new-password"
                        disabled={loading}
                        className="h-12 w-full rounded-xl border border-white/[.10] bg-black/[.16] px-4 text-sm text-white outline-none placeholder:text-white/20 transition focus:border-cyan-300/40 focus:bg-black/[.23] focus:ring-4 focus:ring-cyan-300/[.06] disabled:cursor-not-allowed disabled:opacity-60"
                      />
                    </div>

                    {/* Confirm password */}

                    <div>
                      <label
                        htmlFor="confirmPassword"
                        className="mb-2 block text-sm font-medium text-white/65"
                      >
                        Confirm password
                      </label>

                      <input
                        id="confirmPassword"
                        type="password"
                        value={confirmPassword}
                        onChange={(event) => {
                          setConfirmPassword(event.target.value);

                          if (error) {
                            setError("");
                          }
                        }}
                        placeholder="Repeat your password"
                        autoComplete="new-password"
                        disabled={loading}
                        className="h-12 w-full rounded-xl border border-white/[.10] bg-black/[.16] px-4 text-sm text-white outline-none placeholder:text-white/20 transition focus:border-cyan-300/40 focus:bg-black/[.23] focus:ring-4 focus:ring-cyan-300/[.06] disabled:cursor-not-allowed disabled:opacity-60"
                      />
                    </div>

                    {/* Path information */}

                    <div
                      className={`rounded-xl border px-4 py-3.5 ${
                        registrationPath === "ORGANIZER"
                          ? "border-violet-300/10 bg-violet-300/[.025]"
                          : "border-cyan-300/10 bg-cyan-300/[.025]"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] ${
                            registrationPath === "ORGANIZER"
                              ? "bg-violet-300/[.08] text-violet-300"
                              : "bg-cyan-300/[.08] text-cyan-300"
                          }`}
                        >
                          i
                        </span>

                        {registrationPath === "ORGANIZER" ? (
                          <p className="text-xs leading-5 text-white/35">
                            Your account will be created first.
                            Then your organization will be created
                            and you will become its owner. You can
                            then manage and publish events.
                          </p>
                        ) : (
                          <p className="text-xs leading-5 text-white/35">
                            You will start as a participant. You
                            can register for events now and create
                            your own organization later whenever
                            you want to organize events.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Submit */}

                    <button
                      type="submit"
                      disabled={loading}
                      className={`group relative mt-2 flex h-12 w-full items-center justify-center overflow-hidden rounded-xl px-4 text-sm font-bold shadow-[0_12px_35px_-15px_rgba(103,232,249,.8)] transition duration-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#111625] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 ${
                        registrationPath === "ORGANIZER"
                          ? "bg-violet-100 text-[#0b0715] hover:bg-violet-50"
                          : "bg-white text-[#07090f] hover:bg-cyan-50"
                      }`}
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
                            Create organization account

                            <span className="transition-transform duration-300 group-hover:translate-x-1">
                              →
                            </span>
                          </>
                        ) : (
                          <>
                            Create participant account

                            <span className="transition-transform duration-300 group-hover:translate-x-1">
                              →
                            </span>
                          </>
                        )}
                      </span>

                      {!loading && (
                        <span
                          aria-hidden
                          className="absolute inset-y-0 left-0 w-1/3 -translate-x-[150%] skew-x-[-20deg] bg-cyan-200/60 blur-md transition-transform duration-700 group-hover:translate-x-[450%]"
                        />
                      )}
                    </button>
                  </form>

                  {/* Existing account */}

                  <div className="mt-7 border-t border-white/[.07] pt-6 text-center">
                    <p className="text-sm text-white/35">
                      Already have an EventX account?
                    </p>

                    <Link
                      href="/login"
                      className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-300 transition hover:text-cyan-200"
                    >
                      Sign in

                      <span className="transition-transform duration-300 group-hover:translate-x-1">
                        →
                      </span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}

            <div className="mt-6 flex items-center justify-between px-1">
              <span className="font-mono text-[8px] uppercase tracking-[.25em] text-white/20">
                Secure registration
              </span>

              <span className="font-mono text-[8px] uppercase tracking-[.25em] text-white/20">
                © 2026 EventX
              </span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}