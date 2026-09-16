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
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
};

const globalCss = `
  @keyframes drift {
    0% { transform: translate3d(0, 0, 0) scale(1); }
    50% { transform: translate3d(4%, -3%, 0) scale(1.08); }
    100% { transform: translate3d(0, 0, 0) scale(1); }
  }

  @keyframes driftReverse {
    0% { transform: translate3d(0, 0, 0) scale(1); }
    50% { transform: translate3d(-5%, 4%, 0) scale(1.07); }
    100% { transform: translate3d(0, 0, 0) scale(1); }
  }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(18px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @keyframes pingSoft {
    0% { transform: scale(1); opacity: .8; }
    100% { transform: scale(2.8); opacity: 0; }
  }

  @keyframes scanLine {
    0% { transform: translateY(-120%); opacity: 0; }
    15% { opacity: .7; }
    85% { opacity: .7; }
    100% { transform: translateY(700%); opacity: 0; }
  }

  @keyframes shimmer {
    0% { transform: translateX(-120%); }
    100% { transform: translateX(120%); }
  }

  @property --glow-angle {
    syntax: '<angle>';
    initial-value: 0deg;
    inherits: false;
  }

  @keyframes borderGlow {
    from { --glow-angle: 0deg; }
    to { --glow-angle: 360deg; }
  }

  .fade-up {
    animation: fadeUp .8s cubic-bezier(.2,.7,.2,1) both;
  }

  .fade-up-1 {
    animation: fadeUp .8s cubic-bezier(.2,.7,.2,1) .08s both;
  }

  .fade-up-2 {
    animation: fadeUp .8s cubic-bezier(.2,.7,.2,1) .16s both;
  }

  .fade-up-3 {
    animation: fadeUp .8s cubic-bezier(.2,.7,.2,1) .24s both;
  }

  .glass {
    background: rgba(255,255,255,.035);
    border: 1px solid rgba(255,255,255,.09);
    backdrop-filter: blur(24px);
    -webkit-backdrop-filter: blur(24px);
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

  .neon-text {
    text-shadow:
      0 0 25px rgba(34,211,238,.20),
      0 0 55px rgba(139,92,246,.12);
  }

  .scan-line {
    animation: scanLine 4s ease-in-out infinite;
  }

  .shimmer {
    animation: shimmer 2.8s ease-in-out infinite;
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

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [role, setRole] = useState<"PARTICIPANT" | "ORGANIZER">(
    "PARTICIPANT"
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");

    const validationResult = registerSchema.safeParse({
      name,
      email,
      password,
      confirmPassword,
      role,
    });

    if (!validationResult.success) {
      const firstError = validationResult.error.issues[0]?.message;

      setError(
        firstError || "Please check your information and try again."
      );

      return;
    }

    const {
      name: validatedName,
      email: validatedEmail,
      password: validatedPassword,
      role: validatedRole,
    } = validationResult.data;

    setLoading(true);

    try {
      const response = await api.post<AuthResponse>("/auth/register", {
        name: validatedName,
        email: validatedEmail,
        password: validatedPassword,
        role: validatedRole,
      });

      saveAuth(response.data);

      const registeredRole = response.data.user.role;

      if (registeredRole === "ADMIN") {
        router.push("/admin");
      } else if (registeredRole === "ORGANIZER") {
        router.push("/organizer");
      } else {
        router.push("/dashboard");
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message;

        if (Array.isArray(message)) {
          setError(message.join(", "));
        } else {
          setError(message || "Registration failed. Please try again.");
        }
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#03040B] text-white antialiased">
      <style dangerouslySetInnerHTML={{ __html: globalCss }} />

      {/* AMBIENT BACKGROUND */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute inset-0 grid-bg opacity-80" />
        <div className="absolute inset-0 noise opacity-70" />

        <div
          className="absolute -left-[18rem] -top-[18rem] h-[52rem] w-[52rem] rounded-full bg-cyan-500/[0.10] blur-[130px]"
          style={{ animation: "drift 18s ease-in-out infinite" }}
        />

        <div
          className="absolute -right-[20rem] top-[8%] h-[55rem] w-[55rem] rounded-full bg-violet-600/[0.11] blur-[150px]"
          style={{ animation: "driftReverse 21s ease-in-out infinite" }}
        />

        <div
          className="absolute bottom-[-25rem] left-[25%] h-[48rem] w-[48rem] rounded-full bg-pink-500/[0.07] blur-[150px]"
          style={{ animation: "drift 25s ease-in-out infinite" }}
        />
      </div>

      {/* NAVIGATION */}
      <header className="relative z-30 border-b border-white/[0.07] bg-[#03040B]/70 backdrop-blur-2xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link href="/" className="group flex items-center gap-3">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-300/[0.05]">
              <div className="absolute inset-1 rounded-lg border border-cyan-300/10" />

              <span className="relative text-sm font-black tracking-tight text-cyan-300">
                X
              </span>
            </div>

            <div>
              <div
                className="text-lg font-black tracking-[-0.05em]"
                style={display}
              >
                EVENT<span className="text-cyan-300">X</span>
              </div>

              <div className="font-mono text-[8px] uppercase tracking-[0.28em] text-white/25">
                Event infrastructure
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden font-mono text-[9px] uppercase tracking-[0.22em] text-white/25 sm:block">
              Already registered?
            </span>

            <Link
              href="/login"
              className="rounded-full border border-white/10 bg-white/[0.035] px-4 py-2.5 text-xs font-medium text-white/65 transition hover:border-cyan-300/30 hover:bg-cyan-300/[0.06] hover:text-cyan-200"
            >
              Sign in
            </Link>
          </div>
        </div>
      </header>

      {/* MAIN */}
      <div className="relative z-10 mx-auto grid min-h-[calc(100vh-80px)] max-w-7xl grid-cols-1 lg:grid-cols-[1fr_520px]">
        {/* LEFT STORY PANEL */}
        <section className="hidden flex-col justify-center px-8 py-16 lg:flex lg:px-12 xl:px-20">
          <div className="max-w-xl">
            <div className="fade-up inline-flex items-center gap-3 rounded-full border border-cyan-300/15 bg-cyan-300/[0.035] px-4 py-2">
              <span className="relative flex h-2 w-2">
                <span
                  className="absolute inline-flex h-full w-full rounded-full bg-cyan-300"
                  style={{
                    animation:
                      "pingSoft 2.4s cubic-bezier(0,0,0.2,1) infinite",
                  }}
                />

                <span className="relative h-2 w-2 rounded-full bg-cyan-300" />
              </span>

              <span className="font-mono text-[8px] uppercase tracking-[0.32em] text-cyan-200/70">
                Create your EventX identity
              </span>
            </div>

            <h1
              className="fade-up-1 neon-text mt-8 text-[clamp(0.1rem,5vw,5rem)] font-black leading-[0.82] tracking-[-0.0em]"
              style={display}
            >
              Your next event
              <br />
              <span className="bg-gradient-to-r from-cyan-300 via-violet-300 to-pink-300 bg-clip-text text-transparent">
                starts here.
              </span>
              <br />
            </h1>

            <p className="fade-up-2 mt-8 max-w-lg text-base leading-7 text-white/40">
              One account connects you to the entire EventX
              ecosystem. Discover experiences, reserve your
              place, or build something people remember.
            </p>

            <div className="fade-up-3 mt-12 grid max-w-lg grid-cols-2 gap-3">
              <div className="glass rounded-2xl p-5">
                <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-cyan-300/60">
                  01 / Participant
                </div>

                <p className="mt-4 text-sm leading-6 text-white/55">
                  Discover events, register instantly,
                  and check in with your QR pass.
                </p>
              </div>

              <div className="glass rounded-2xl p-5">
                <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-violet-300/60">
                  02 / Organizer
                </div>

                <p className="mt-4 text-sm leading-6 text-white/55">
                  Create events, manage registrations,
                  scan attendees, and issue certificates.
                </p>
              </div>
            </div>

            <div className="mt-12 flex max-w-lg items-center gap-4">
              <div className="h-px flex-1 bg-gradient-to-r from-cyan-300/30 to-transparent" />

              <span className="font-mono text-[8px] uppercase tracking-[0.3em] text-white/20">
                EVENTX / 2026
              </span>
            </div>
          </div>
        </section>

        {/* RIGHT FORM PANEL */}
        <section className="relative flex items-center justify-center px-5 py-12 sm:px-8 lg:px-10">
          <div
            aria-hidden
            className="pointer-events-none absolute left-0 top-[15%] hidden h-[70%] w-px bg-gradient-to-b from-transparent via-cyan-300/20 to-transparent lg:block"
          />

          <div className="w-full max-w-md">
            <div className="mb-7 lg:hidden">
              <div className="inline-flex items-center gap-3 rounded-full border border-cyan-300/15 bg-cyan-300/[0.035] px-4 py-2">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />

                <span className="font-mono text-[9px] uppercase tracking-[0.3em] text-cyan-200/70">
                  Create account
                </span>
              </div>
            </div>

            {/* FORM CARD with rotating glow */}
            <div className="relative">
              <div
                aria-hidden
                className="pointer-events-none absolute -inset-[3px] rounded-[30px] opacity-70 blur-2xl"
                style={{
                  background:
                    'conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.9) 334deg, #ffffff 357deg, transparent 360deg)',
                  animation: 'borderGlow 4s linear infinite',
                }}
              />

              <div className="relative overflow-hidden rounded-[28px] border border-white/20 bg-[#232B4A]/90 p-6 shadow-2xl shadow-black/50 backdrop-blur-2xl sm:p-8">
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 rounded-[28px] p-px"
                  style={{
                    background:
                      'conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.95) 334deg, #ffffff 357deg, transparent 360deg)',
                    WebkitMask:
                      'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
                    mask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
                    WebkitMaskComposite: 'xor',
                    maskComposite: 'exclude',
                    animation: 'borderGlow 4s linear infinite',
                  }}
                />

                <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/50 to-transparent" />

                <div className="pointer-events-none absolute inset-x-0 top-0 h-20 overflow-hidden opacity-30">
                  <div className="scan-line h-px w-full bg-gradient-to-r from-transparent via-cyan-300 to-transparent" />
                </div>

                <div
                  aria-hidden
                  className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(103,232,249,.18),transparent_68%)] blur-2xl"
                />

                <div className="relative">
                  <div className="font-mono text-[9px] uppercase tracking-[0.32em] text-cyan-300/70">
                    [ 01 ] — Initialize
                  </div>

                  <h2
                    className="mt-4 text-4xl font-black leading-[0.95] tracking-[-0.035em] text-white sm:text-5xl"
                    style={display}
                  >
                    Create your
                    <br />
                    <span className="text-white/50">account.</span>
                  </h2>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="mt-6 flex items-start gap-3 rounded-xl border border-red-400/30 bg-red-400/[0.10] px-4 py-3 text-sm text-red-200"
                  >
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-red-400/20 text-[10px] font-bold">
                      !
                    </span>

                    <span>{error}</span>
                  </div>
                )}

                <form
                  onSubmit={handleSubmit}
                  className="relative mt-8 space-y-5"
                  noValidate
                >
                  <div>
                    <label
                      htmlFor="name"
                      className="mb-2 block font-mono text-[9px] uppercase tracking-[0.26em] text-white/55"
                    >
                      Full name
                    </label>

                    <input
                      id="name"
                      type="text"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="Your name"
                      autoComplete="name"
                      className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3.5 text-sm text-white outline-none placeholder:text-white/30 transition focus:border-cyan-300/50 focus:bg-cyan-300/[0.06] focus:ring-2 focus:ring-cyan-300/15"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="email"
                      className="mb-2 block font-mono text-[9px] uppercase tracking-[0.26em] text-white/55"
                    >
                      Email address
                    </label>

                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="Enter Your Email"
                      autoComplete="email"
                      className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3.5 text-sm text-white outline-none placeholder:text-white/30 transition focus:border-cyan-300/50 focus:bg-cyan-300/[0.06] focus:ring-2 focus:ring-cyan-300/15"
                    />
                  </div>

                  <div>
                    <span className="mb-2 block font-mono text-[9px] uppercase tracking-[0.26em] text-white/55">
                      Account type
                    </span>

                    <div
                      role="radiogroup"
                      aria-label="Account type"
                      className="grid grid-cols-2 gap-2"
                    >
                      {(
                        [
                          {
                            value: "PARTICIPANT",
                            label: "Participant",
                            description: "Join events",
                          },
                          {
                            value: "ORGANIZER",
                            label: "Organizer",
                            description: "Run events",
                          },
                        ] as const
                      ).map((option) => {
                        const active = role === option.value;

                        return (
                          <button
                            key={option.value}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => setRole(option.value)}
                            className={`group relative overflow-hidden rounded-xl border p-4 text-left transition ${
                              active
                                ? "border-cyan-300/45 bg-cyan-300/[0.12]"
                                : "border-white/12 bg-white/[0.04] hover:border-white/25"
                            }`}
                          >
                            {active && (
                              <div className="absolute left-0 top-0 h-px w-full bg-gradient-to-r from-transparent via-cyan-300 to-transparent" />
                            )}

                            <div className="flex items-center justify-between">
                              <span
                                className={`font-mono text-[10px] uppercase tracking-[0.18em] ${
                                  active ? "text-cyan-200" : "text-white/55"
                                }`}
                              >
                                {option.label}
                              </span>

                              <span
                                className={`h-2 w-2 rounded-full transition ${
                                  active
                                    ? "bg-cyan-300 shadow-[0_0_12px_rgba(34,211,238,.8)]"
                                    : "bg-white/15"
                                }`}
                              />
                            </div>

                            <p className="mt-2 text-xs text-white/40">
                              {option.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    <p className="mt-2 text-[11px] text-white/40">
                      {role === "PARTICIPANT"
                        ? "Discover and join events created by organizers."
                        : "Create and manage your own EventX experiences."}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="password"
                      className="mb-2 block font-mono text-[9px] uppercase tracking-[0.26em] text-white/55"
                    >
                      Password
                    </label>

                    <input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="••••••••"
                      autoComplete="new-password"
                      className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3.5 text-sm text-white outline-none placeholder:text-white/30 transition focus:border-cyan-300/50 focus:bg-cyan-300/[0.06] focus:ring-2 focus:ring-cyan-300/15"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="confirmPassword"
                      className="mb-2 block font-mono text-[9px] uppercase tracking-[0.26em] text-white/55"
                    >
                      Confirm password
                    </label>

                    <input
                      id="confirmPassword"
                      type="password"
                      value={confirmPassword}
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                      placeholder="••••••••"
                      autoComplete="new-password"
                      className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3.5 text-sm text-white outline-none placeholder:text-white/30 transition focus:border-cyan-300/50 focus:bg-cyan-300/[0.06] focus:ring-2 focus:ring-cyan-300/15"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="group relative mt-2 flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl border border-cyan-300/30 bg-gradient-to-r from-cyan-300/15 via-violet-400/15 to-pink-400/15 px-4 py-3.5 text-sm font-semibold text-white transition duration-300 hover:border-cyan-300/50 hover:from-cyan-300/25 hover:via-violet-400/25 hover:to-pink-400/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/30 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/[0.10] to-transparent group-hover:animate-[shimmer_1.2s_ease-out]" />

                    <span className="relative z-10 flex items-center justify-center gap-2">
                      {loading ? (
                        <>
                          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/20 border-t-cyan-300" />
                          Creating account...
                        </>
                      ) : (
                        <>
                          Create account
                          <span className="transition-transform duration-300 group-hover:translate-x-1">
                            →
                          </span>
                        </>
                      )}
                    </span>
                  </button>
                </form>

                <div className="mt-7 flex items-center gap-3">
                  <span className="h-px flex-1 bg-white/15" />

                  <span className="font-mono text-[8px] uppercase tracking-[0.25em] text-white/35">
                    Existing identity
                  </span>

                  <span className="h-px flex-1 bg-white/15" />
                </div>

                <Link
                  href="/login"
                  className="group mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-3.5 text-sm font-semibold text-white/85 transition duration-300 hover:border-white/25 hover:bg-white/[0.09] hover:text-white"
                >
                  Sign in instead

                  <span className="transition-transform duration-300 group-hover:translate-x-1">
                    →
                  </span>
                </Link>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between px-1">
              <span className="font-mono text-[8px] uppercase tracking-[0.25em] text-white/20">
                Secure registration
              </span>

              <span className="font-mono text-[8px] uppercase tracking-[0.25em] text-white/20">
                © 2026 EventX
              </span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}