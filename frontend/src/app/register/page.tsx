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
    *,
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

    const {
      name: validatedName,
      email: validatedEmail,
      password: validatedPassword,
    } = validationResult.data;

    setLoading(true);

    try {
      /*
       * The selected registration path is an onboarding choice.
       *
       * We intentionally do NOT send:
       * role: "ORGANIZER"
       *
       * because ORGANIZER is an organization-level role,
       * not a platform-level UserRole.
       *
       * Both registration paths create the normal EventX user.
       */
      const response = await api.post<AuthResponse>(
        "/auth/register",
        {
          name: validatedName,
          email: validatedEmail,
          password: validatedPassword,
        },
      );

      saveAuth(response.data);

      /*
       * SUPER_ADMIN is the only platform-level elevated role.
       */
      if (response.data.user.role === "SUPER_ADMIN") {
        router.replace("/admin");
        return;
      }

      /*
       * If this is an organizer registration, send the user
       * directly into organization creation.
       *
       * The organization creation process will make this user
       * the OWNER of the new organization.
       */
      if (registrationPath === "ORGANIZER") {
        router.replace("/organizations/create");
        return;
      }

      /*
       * Participant registration goes directly to the
       * participant dashboard.
       */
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

          {/* Logo */}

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

          {/* Login */}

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

      <div className="relative z-10 mx-auto grid min-h-[calc(100vh-80px)] max-w-7xl grid-cols-1 lg:grid-cols-[1fr_520px]">

        {/* ============================================================
            LEFT — PRODUCT STORY
        ============================================================ */}

        <section className="hidden flex-col justify-center px-8 py-16 lg:flex lg:px-12 xl:px-20">

          <div className="max-w-xl">

            {/* Eyebrow */}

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

            {/* Heading */}

            <h1
              className="fade-up-1 mt-6 text-[clamp(3rem,5vw,4.8rem)] font-black leading-[.92] tracking-[-.065em]"
              style={display}
            >
              One account.

              <br />

              <span className="bg-[linear-gradient(100deg,#67e8f9,#8b5cf6,#f472b6)] bg-clip-text text-transparent">
                Every event.
              </span>
            </h1>

            {/* Description */}

            <p className="fade-up-2 mt-7 max-w-lg text-base leading-7 text-white/40">
              Join EventX to discover events, register online,
              check in with QR codes, track attendance, share
              feedback, and receive digital certificates.
            </p>

            {/* Features */}

            <div className="fade-up-3 mt-10 grid max-w-lg grid-cols-2 gap-3">

              {[
                ["01", "Discover events"],
                ["02", "Register online"],
                ["03", "QR check-in"],
                ["04", "Track attendance"],
                ["05", "Share feedback"],
                ["06", "Get certificates"],
              ].map(([number, label]) => (
                <div
                  key={number}
                  className="rounded-2xl border border-white/[.07] bg-white/[.025] px-4 py-4 backdrop-blur-xl"
                >
                  <div className="font-mono text-[9px] text-cyan-300/55">
                    {number}
                  </div>

                  <p className="mt-2 text-xs font-medium text-white/55">
                    {label}
                  </p>
                </div>
              ))}
            </div>

            {/* Organizer note */}

            <div className="mt-8 flex max-w-lg items-start gap-3 rounded-2xl border border-violet-300/10 bg-violet-300/[.025] p-4">

              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-violet-300/70" />

              <p className="text-xs leading-5 text-white/35">
                Already attending events? You can create an
                organization later and start organizing your own
                events from the organizer workspace.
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

          {/* Vertical divider */}

          <div
            aria-hidden
            className="pointer-events-none absolute left-0 top-[15%] hidden h-[70%] w-px bg-gradient-to-b from-transparent via-cyan-300/15 to-transparent lg:block"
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

              {/* Glow */}

              <div
                aria-hidden
                className="pointer-events-none absolute -inset-[3px] rounded-[30px] opacity-60 blur-2xl"
                style={{
                  background:
                    "conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.28) 292deg, rgba(139,92,246,.75) 334deg, #ffffff 357deg, transparent 360deg)",
                  animation: "borderGlow 5s linear infinite",
                }}
              />

              {/* Card */}

              <div className="relative overflow-hidden rounded-[28px] border border-white/[.12] bg-[#111625]/95 p-6 shadow-[0_35px_100px_-40px_rgba(0,0,0,.95)] backdrop-blur-2xl sm:p-8">

                {/* Top border */}

                <div
                  aria-hidden
                  className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/50 to-transparent"
                />

                {/* Corner glow */}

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
                      Choose how you want to use EventX.
                      You can change your journey later.
                    </p>
                  </div>

                  {/* Registration type */}

                  <div className="mt-7">

                    <p className="mb-3 text-sm font-medium text-white/65">
                      How do you want to use EventX?
                    </p>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                      {/* Participant */}

                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => {
                          setRegistrationPath("PARTICIPANT");

                          if (error) {
                            setError("");
                          }
                        }}
                        className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition duration-300 ${
                          registrationPath === "PARTICIPANT"
                            ? "border-cyan-300/40 bg-cyan-300/[.08] shadow-[0_12px_35px_-20px_rgba(34,211,238,.8)]"
                            : "border-white/[.09] bg-white/[.025] hover:border-cyan-300/20 hover:bg-cyan-300/[.035]"
                        } disabled:cursor-not-allowed disabled:opacity-60`}
                      >
                        {registrationPath === "PARTICIPANT" && (
                          <div
                            aria-hidden
                            className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-cyan-300 text-[10px] font-black text-[#071016]"
                          >
                            ✓
                          </div>
                        )}

                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-xl border text-lg transition ${
                            registrationPath === "PARTICIPANT"
                              ? "border-cyan-300/25 bg-cyan-300/[.10] text-cyan-200"
                              : "border-white/[.08] bg-white/[.035] text-white/50"
                          }`}
                        >
                          🎟️
                        </div>

                        <p className="mt-3 text-sm font-semibold text-white">
                          Attend events
                        </p>

                        <p className="mt-1.5 text-[11px] leading-5 text-white/35">
                          Discover, register for, and attend events.
                        </p>
                      </button>

                      {/* Organizer */}

                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => {
                          setRegistrationPath("ORGANIZER");

                          if (error) {
                            setError("");
                          }
                        }}
                        className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition duration-300 ${
                          registrationPath === "ORGANIZER"
                            ? "border-violet-300/40 bg-violet-300/[.08] shadow-[0_12px_35px_-20px_rgba(139,92,246,.8)]"
                            : "border-white/[.09] bg-white/[.025] hover:border-violet-300/20 hover:bg-violet-300/[.035]"
                        } disabled:cursor-not-allowed disabled:opacity-60`}
                      >
                        {registrationPath === "ORGANIZER" && (
                          <div
                            aria-hidden
                            className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-violet-300 text-[10px] font-black text-[#100a1c]"
                          >
                            ✓
                          </div>
                        )}

                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-xl border text-lg transition ${
                            registrationPath === "ORGANIZER"
                              ? "border-violet-300/25 bg-violet-300/[.10] text-violet-200"
                              : "border-white/[.08] bg-white/[.035] text-white/50"
                          }`}
                        >
                          🏢
                        </div>

                        <p className="mt-3 text-sm font-semibold text-white">
                          Organize events
                        </p>

                        <p className="mt-1.5 text-[11px] leading-5 text-white/35">
                          Create an organization and manage events.
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* Selected path information */}

                  <div
                    className={`mt-4 rounded-xl border px-4 py-3.5 ${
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
                          After creating your account, you'll create
                          your organization. You will automatically
                          become its owner and can start creating
                          events.
                        </p>
                      ) : (
                        <p className="text-xs leading-5 text-white/35">
                          Start as a participant and discover events.
                          You can create an organization later if you
                          decide to organize your own events.
                        </p>
                      )}
                    </div>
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

                    {/* Selected account information */}

                    <div className="rounded-xl border border-white/[.07] bg-white/[.025] px-4 py-3.5">
                      <div className="flex items-start gap-3">

                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-300/[.08] text-[10px] text-cyan-300">
                          {registrationPath === "ORGANIZER"
                            ? "O"
                            : "P"}
                        </span>

                        <p className="text-xs leading-5 text-white/35">
                          {registrationPath === "ORGANIZER" ? (
                            <>
                              <span className="font-medium text-white/55">
                                Organizer journey:
                              </span>{" "}
                              after registration, you'll create your
                              organization and become its owner.
                            </>
                          ) : (
                            <>
                              <span className="font-medium text-white/55">
                                Participant journey:
                              </span>{" "}
                              start discovering and attending events.
                              You can create an organization later.
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Submit */}

                    <button
                      type="submit"
                      disabled={loading}
                      className="group relative mt-2 flex h-12 w-full items-center justify-center overflow-hidden rounded-xl bg-white px-4 text-sm font-bold text-[#07090f] shadow-[0_12px_35px_-15px_rgba(103,232,249,.8)] transition duration-300 hover:-translate-y-0.5 hover:bg-cyan-50 hover:shadow-[0_18px_45px_-15px_rgba(103,232,249,.9)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#111625] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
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
                        ) : (
                          <>
                            {registrationPath === "ORGANIZER"
                              ? "Continue to organization setup"
                              : "Create participant account"}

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