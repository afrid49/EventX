"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";

interface Participant {
  id: number;
  name?: string | null;
  email: string;
}

interface Registration {
  id: number;
  userId: number;
  eventId: number;
  status: string;
  registeredAt: string;
  attendedAt?: string | null;
  user?: Participant;
}

interface Stats {
  total: number;
  registered: number;
  attended: number;
  cancelled: number;
}

interface EventInfo {
  id: number;
  title: string;
  date?: string;
  startDate?: string;
  endDate?: string;
  location?: string;
  status?: string;
}

interface EventCertificate {
  id: number;
  userId: number;
  registrationId?: number;
  issuedAt?: string;
  certificateUrl?: string | null;
}

interface GeneratedCertificate {
  id: number;
  userId: number;
  registrationId?: number;
  issuedAt?: string;
  certificateUrl?: string | null;
}

/* ────────────────────────────────────────────────────────────────
   TYPOGRAPHY — matches login / dashboard
   ──────────────────────────────────────────────────────────────── */

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
};

const globalCss = `
  @keyframes drift {
    0%   { transform: translate3d(0,0,0) scale(1); }
    50%  { transform: translate3d(30px,-25px,0) scale(1.05); }
    100% { transform: translate3d(0,0,0) scale(1); }
  }

  @keyframes driftReverse {
    0%   { transform: translate3d(0,0,0) scale(1); }
    50%  { transform: translate3d(-35px,25px,0) scale(1.06); }
    100% { transform: translate3d(0,0,0) scale(1); }
  }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(20px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  @keyframes shimmer {
    0%   { transform: translateX(-120%); }
    100% { transform: translateX(120%); }
  }

  @keyframes pingSoft {
    0%   { transform: scale(1); opacity: .75; }
    100% { transform: scale(2.6); opacity: 0; }
  }

  @keyframes orbit {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
  }

  /* ============================================================
     ROTATING BORDER GLOW — same mechanic as login / dashboard
  ============================================================ */

  @property --glow-angle {
    syntax: '<angle>';
    initial-value: 0deg;
    inherits: false;
  }

  @keyframes borderGlow {
    from { --glow-angle: 0deg; }
    to   { --glow-angle: 360deg; }
  }

  .fade-up   { animation: fadeUp .8s cubic-bezier(.2,.7,.2,1) both; }
  .fade-up-1 { animation: fadeUp .8s cubic-bezier(.2,.7,.2,1) .08s both; }
  .fade-up-2 { animation: fadeUp .8s cubic-bezier(.2,.7,.2,1) .16s both; }

  ::selection {
    background: rgba(34, 211, 238, 0.25);
    color: white;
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

export default function ManageRegistrationsPage() {
  const params = useParams();
  const router = useRouter();

  const eventId = String(params.id);

  const [event, setEvent] = useState<EventInfo | null>(null);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [certificates, setCertificates] = useState<EventCertificate[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [generatingId, setGeneratingId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");

  const loadData = async (showRefresh = false) => {
    try {
      if (showRefresh) setRefreshing(true);
      else setLoading(true);

      const [
        eventResponse,
        registrationsResponse,
        statsResponse,
        certificatesResponse,
      ] = await Promise.all([
        api.get(`/events/${eventId}`),
        api.get(`/registrations/events/${eventId}`),
        api.get(`/registrations/events/${eventId}/stats`),
        api.get(`/certificates/events/${eventId}`),
      ]);

      setEvent(eventResponse.data);
      setRegistrations(
        Array.isArray(registrationsResponse.data)
          ? registrationsResponse.data
          : registrationsResponse.data?.registrations || []
      );
      setStats(statsResponse.data);
      setCertificates(
        Array.isArray(certificatesResponse.data)
          ? certificatesResponse.data
          : certificatesResponse.data?.certificates || []
      );
    } catch (error) {
      console.error("Failed to load registration data:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (eventId) {
      loadData();
    }
  }, [eventId]);

  const certificateMap = useMemo(() => {
    const map = new Map<number, EventCertificate>();

    certificates.forEach((certificate) => {
      map.set(certificate.userId, certificate);
    });

    return map;
  }, [certificates]);

  const filteredRegistrations = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return registrations.filter((registration) => {
      const participantName = registration.user?.name?.toLowerCase() || "";
      const participantEmail = registration.user?.email?.toLowerCase() || "";

      const matchesSearch =
        !normalizedSearch ||
        participantName.includes(normalizedSearch) ||
        participantEmail.includes(normalizedSearch);

      const matchesFilter =
        filter === "ALL" || registration.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [registrations, search, filter]);

  const attendanceRate = useMemo(() => {
    if (!stats || stats.total === 0) return 0;
    return Math.round((stats.attended / stats.total) * 100);
  }, [stats]);

  const generateCertificate = async (registrationId: number) => {
    try {
      setGeneratingId(registrationId);

      const response = await api.post(
        `/certificates/registrations/${registrationId}/generate`
      );

      const generated: GeneratedCertificate = response.data;

      setCertificates((previous) => {
        const exists = previous.some(
          (certificate) => certificate.userId === generated.userId
        );

        if (exists) {
          return previous.map((certificate) =>
            certificate.userId === generated.userId
              ? generated
              : certificate
          );
        }

        return [...previous, generated];
      });
    } catch (error) {
      console.error("Certificate generation failed:", error);
    } finally {
      setGeneratingId(null);
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "ATTENDED":
        return {
          wrapper:
            "border-emerald-300/30 bg-emerald-300/[0.10] text-emerald-200",
          dot: "bg-emerald-300 shadow-[0_0_6px_rgba(110,231,183,0.9)]",
        };

      case "CANCELLED":
        return {
          wrapper:
            "border-rose-300/30 bg-rose-300/[0.10] text-rose-200",
          dot: "bg-rose-300 shadow-[0_0_6px_rgba(253,164,175,0.9)]",
        };

      default:
        return {
          wrapper:
            "border-cyan-300/30 bg-cyan-300/[0.10] text-cyan-200",
          dot: "bg-cyan-300 shadow-[0_0_6px_rgba(103,232,249,0.9)]",
        };
    }
  };

  const formatDate = (value?: string | null) => {
    if (!value) return "—";

    try {
      return new Date(value).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return "—";
    }
  };

  const formatDateTime = (value?: string | null) => {
    if (!value) return "—";

    try {
      return new Date(value).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });
    } catch {
      return "—";
    }
  };

  const getInitials = (name?: string | null, email?: string) => {
    if (name) {
      return name
        .split(" ")
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase();
    }

    return email?.slice(0, 2).toUpperCase() || "U";
  };

  /* ──────────────────────────────────────────────────────────────
     LOADING
     ────────────────────────────────────────────────────────────── */

  if (loading) {
    return (
      <div className="relative min-h-screen overflow-hidden bg-[#03040B] text-white">
        <style dangerouslySetInnerHTML={{ __html: globalCss }} />

        <div className="pointer-events-none fixed inset-0">
          <div
            className="absolute -top-40 left-[10%] h-[500px] w-[500px] rounded-full bg-cyan-500/10 blur-[130px]"
            style={{ animation: "drift 26s ease-in-out infinite" }}
          />

          <div
            className="absolute top-[30%] right-[5%] h-[500px] w-[500px] rounded-full bg-violet-600/10 blur-[150px]"
            style={{ animation: "driftReverse 30s ease-in-out infinite" }}
          />
        </div>

        <div className="relative flex min-h-screen items-center justify-center">
          <div className="text-center">
            <div className="relative mx-auto mb-6 h-14 w-14">
              <span className="absolute inset-0 rounded-full border border-white/[0.08]" />

              <span className="absolute inset-0 animate-spin rounded-full border border-transparent border-t-cyan-300 border-r-violet-500" />

              <span className="absolute inset-5 rounded-full bg-cyan-300 shadow-[0_0_20px_rgba(103,232,249,0.8)]" />
            </div>

            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.42em] text-cyan-300/70">
              EVENTX / LOADING
            </p>

            <p className="mt-3 text-sm text-white/40">
              Syncing registration data...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#03040B] text-white antialiased">
      <style dangerouslySetInnerHTML={{ __html: globalCss }} />

      {/* ═══════════════════════════════════════════════════════════
          AMBIENT BACKGROUND — matches dashboard
      ═══════════════════════════════════════════════════════════ */}

      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="absolute -left-[14rem] -top-[16rem] h-[42rem] w-[42rem] rounded-full bg-cyan-400/[0.055] blur-3xl"
          style={{ animation: "drift 26s ease-in-out infinite" }}
        />

        <div
          className="absolute -right-[15rem] top-[16rem] h-[44rem] w-[44rem] rounded-full bg-violet-500/[0.055] blur-3xl"
          style={{ animation: "driftReverse 30s ease-in-out infinite" }}
        />

        <div
          className="absolute bottom-[-18rem] left-[25%] h-[38rem] w-[38rem] rounded-full bg-pink-500/[0.035] blur-3xl"
          style={{ animation: "drift 34s ease-in-out infinite" }}
        />

        <div
          className="absolute inset-0 opacity-[0.045]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.16) 1px, transparent 1px)",
            backgroundSize: "72px 72px",
            maskImage:
              "linear-gradient(to bottom, black 0%, black 65%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, black 0%, black 65%, transparent 100%)",
          }}
        />

        <div
          className="absolute inset-0 opacity-[0.018] mix-blend-screen"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.7'/%3E%3C/svg%3E\")",
          }}
        />
      </div>

      {/* ═══════════════════════════════════════════════════════════
          NAVIGATION — logo matches login / dashboard
      ═══════════════════════════════════════════════════════════ */}

      <header className="relative z-50 mx-auto max-w-[120rem] px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8">
        <nav className="flex items-center justify-between rounded-2xl border border-white/[0.075] bg-white/[0.025] px-4 py-3 shadow-[0_20px_80px_-40px_rgba(0,0,0,0.8)] backdrop-blur-2xl sm:px-6">
          <Link
            href="/organizer"
            className="group flex items-center gap-2 focus-visible:outline-none"
            style={display}
          >
            <span className="relative grid h-9 w-9 place-items-center overflow-hidden rounded-xl border border-cyan-300/25 bg-cyan-300/10 shadow-[0_0_25px_rgba(34,211,238,.15)]">
              <span
                className="absolute inset-0 bg-[conic-gradient(from_0deg,transparent,#67e8f9,transparent_35%)] opacity-60"
                style={{ animation: "orbit 5s linear infinite" }}
              />

              <span className="relative text-sm font-black text-cyan-200">
                X
              </span>
            </span>

            <span className="text-xl font-black tracking-[-.04em] text-white">
              Event<span className="text-cyan-300">X</span>
            </span>

            <span className="ml-1 hidden rounded-full border border-cyan-300/15 bg-cyan-300/[0.05] px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-cyan-200/60 sm:block">
              Registrations
            </span>
          </Link>

          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              href={`/events/${eventId}`}
              className="hidden rounded-full border border-white/[0.10] bg-white/[0.04] px-4 py-2.5 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-white/55 transition-all duration-300 hover:border-cyan-300/30 hover:bg-cyan-300/[0.06] hover:text-white sm:inline-flex"
            >
              Public page
            </Link>

            <Link
              href="/organizer"
              className="inline-flex items-center gap-2 rounded-full border border-white/[0.10] bg-white/[0.04] px-4 py-2.5 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-white/55 transition-all duration-300 hover:border-cyan-300/30 hover:bg-cyan-300/[0.06] hover:text-white"
            >
              <span className="transition-transform duration-300 group-hover:-translate-x-0.5">
                ←
              </span>
              Workspace
            </Link>
          </div>
        </nav>
      </header>

      {/* ═══════════════════════════════════════════════════════════
          HERO
      ═══════════════════════════════════════════════════════════ */}

      <section className="relative z-10">
        <div className="mx-auto max-w-[120rem] px-5 pb-12 pt-12 sm:px-8 lg:pt-16">
          <div className="max-w-4xl fade-up">
            <div className="mb-6 inline-flex items-center gap-3 rounded-full border border-cyan-300/20 bg-cyan-300/[0.05] px-4 py-2 backdrop-blur-md">
              <span className="relative flex h-2 w-2">
                <span
                  className="absolute inline-flex h-full w-full rounded-full bg-cyan-300"
                  style={{
                    animation:
                      "pingSoft 2.4s cubic-bezier(0,0,0.2,1) infinite",
                  }}
                />

                <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.9)]" />
              </span>

              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-cyan-200/80">
                Registration control
              </span>
            </div>

            <h1
              className="font-black leading-[.98] tracking-[-0.05em] text-white"
              style={{
                ...display,
                fontSize: "clamp(2.25rem, 5vw, 4.25rem)",
              }}
            >
              Everyone
              <br />
              who said{" "}
              <span className="bg-gradient-to-r from-cyan-300 via-violet-300 to-pink-300 bg-clip-text font-bold italic text-transparent">
                yes.
              </span>
            </h1>

            <div className="mt-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="max-w-2xl text-sm leading-7 text-white/50 sm:text-base">
                  Manage participants, track attendance, and issue
                  certificates from one futuristic event workspace.
                </p>

                {event && (
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <span className="rounded-full border border-white/[0.10] bg-white/[0.04] px-3 py-1.5 text-xs text-white/65">
                      {event.title}
                    </span>

                    {event.location && (
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">
                        {event.location}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex shrink-0 gap-3">
                <Link
                  href={`/organizer/events/${eventId}/check-in`}
                  className="group inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-gradient-to-r from-cyan-300/15 via-violet-400/15 to-pink-400/15 px-5 py-3 font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white transition duration-300 hover:-translate-y-0.5 hover:border-cyan-300/50 hover:from-cyan-300/25 hover:via-violet-400/25 hover:to-pink-400/25"
                >
                  <span>Scan QR</span>
                  <span className="transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </Link>

                <button
                  onClick={() => loadData(true)}
                  disabled={refreshing}
                  className="rounded-full border border-white/[0.10] bg-white/[0.04] px-5 py-3 font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/60 transition hover:border-white/[0.20] hover:bg-white/[0.08] hover:text-white disabled:opacity-40"
                >
                  {refreshing ? "Refreshing..." : "Refresh"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          STATS
      ═══════════════════════════════════════════════════════════ */}

      <section className="relative z-10 mx-auto max-w-[120rem] px-5 pb-8 sm:px-8">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "Total registrations",
              value: stats?.total ?? registrations.length,
              icon: "01",
              accent: "cyan",
            },
            {
              label: "Registered",
              value: stats?.registered ?? 0,
              icon: "02",
              accent: "violet",
            },
            {
              label: "Attended",
              value: stats?.attended ?? 0,
              icon: "03",
              accent: "pink",
            },
            {
              label: "Attendance rate",
              value: `${attendanceRate}%`,
              icon: "04",
              accent: "cyan",
            },
          ].map((stat, index) => (
            <div
              key={stat.label}
              className="group relative overflow-hidden rounded-2xl border border-white/[0.10] bg-white/[0.04] p-5 backdrop-blur-xl transition duration-500 hover:border-white/[0.20] hover:bg-white/[0.06]"
              style={{ animationDelay: `${index * 80}ms` }}
            >
              <div
                className={`absolute -right-10 -top-10 h-32 w-32 rounded-full blur-[70px] ${
                  stat.accent === "cyan"
                    ? "bg-cyan-400/[0.12]"
                    : stat.accent === "violet"
                      ? "bg-violet-500/[0.12]"
                      : "bg-pink-500/[0.12]"
                }`}
              />

              <div className="relative flex items-start justify-between">
                <span className="font-mono text-[9px] font-bold tracking-[0.2em] text-white/40">
                  {stat.icon}
                </span>

                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    stat.accent === "cyan"
                      ? "bg-cyan-300 shadow-[0_0_10px_rgba(103,232,249,0.9)]"
                      : stat.accent === "violet"
                        ? "bg-violet-300 shadow-[0_0_10px_rgba(167,139,250,0.9)]"
                        : "bg-pink-300 shadow-[0_0_10px_rgba(249,168,212,0.9)]"
                  }`}
                />
              </div>

              <div className="relative mt-6">
                <div className="text-3xl font-black tracking-[-0.04em] text-white">
                  {stat.value}
                </div>

                <div className="mt-1 text-xs text-white/50">
                  {stat.label}
                </div>
              </div>

              <div className="absolute bottom-0 left-0 h-px w-full overflow-hidden bg-white/[0.06]">
                <div className="h-full w-1/3 bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent opacity-0 transition duration-500 group-hover:translate-x-[250%] group-hover:opacity-100" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          MAIN LEDGER — with rotating border glow
      ═══════════════════════════════════════════════════════════ */}

      <section className="relative z-10 mx-auto max-w-[120rem] px-5 pb-20 pt-6 sm:px-8">
        <div className="relative">
          {/* Rotating glow halo */}
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-[3px] rounded-[2.15rem] opacity-50 blur-xl"
            style={{
              background:
                "conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.9) 334deg, #ffffff 357deg, transparent 360deg)",
              animation: "borderGlow 11s linear infinite",
            }}
          />

          <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-[#131A33]/85 shadow-[0_40px_120px_-40px_rgba(0,0,0,0.75)] backdrop-blur-2xl">
            {/* Rotating border light */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 z-30 rounded-[2rem] p-px"
              style={{
                background:
                  "conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.95) 334deg, #ffffff 357deg, transparent 360deg)",
                WebkitMask:
                  "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
                mask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
                WebkitMaskComposite: "xor",
                maskComposite: "exclude",
                animation: "borderGlow 11s linear infinite",
              }}
            />

            {/* Top accent */}
            <div
              aria-hidden
              className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/70 to-transparent"
            />

            {/* Header */}
            <div className="relative border-b border-white/[0.10] p-5 sm:p-7">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <div className="font-mono text-[9px] font-bold uppercase tracking-[0.25em] text-cyan-300/70">
                    Participant ledger
                  </div>

                  <h2
                    className="mt-2 font-black tracking-[-0.045em] text-white"
                    style={{
                      ...display,
                      fontSize: "clamp(1.5rem, 2.5vw, 2rem)",
                    }}
                  >
                    Registration stream
                  </h2>

                  <p className="mt-2 text-sm text-white/50">
                    Search and monitor everyone connected to this event.
                  </p>
                </div>

                <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">
                  <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/35">
                      ⌕
                    </span>

                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search participant..."
                      className="h-11 w-full rounded-xl border border-white/[0.12] bg-white/[0.04] pl-10 pr-4 text-sm text-white outline-none placeholder:text-white/30 transition focus:border-cyan-300/40 focus:bg-white/[0.06] focus:ring-4 focus:ring-cyan-300/[0.06] sm:w-64"
                    />
                  </div>

                  <select
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    className="h-11 rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 text-xs font-bold uppercase tracking-[0.16em] text-white/70 outline-none transition focus:border-cyan-300/40 focus:ring-4 focus:ring-cyan-300/[0.06] [color-scheme:dark]"
                  >
                    <option value="ALL">All statuses</option>
                    <option value="REGISTERED">Registered</option>
                    <option value="ATTENDED">Attended</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Desktop table */}
            <div className="relative hidden overflow-x-auto md:block">
              {filteredRegistrations.length > 0 ? (
                <table className="w-full min-w-[850px]">
                  <thead>
                    <tr className="border-b border-white/[0.10]">
                      <th className="px-7 py-4 text-left font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-white/40">
                        Participant
                      </th>

                      <th className="px-5 py-4 text-left font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-white/40">
                        Registered
                      </th>

                      <th className="px-5 py-4 text-left font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-white/40">
                        Status
                      </th>

                      <th className="px-5 py-4 text-left font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-white/40">
                        Attendance
                      </th>

                      <th className="px-5 py-4 text-left font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-white/40">
                        Certificate
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredRegistrations.map((registration, index) => {
                      const certificate = certificateMap.get(
                        registration.userId
                      );

                      const status = getStatusStyle(registration.status);

                      return (
                        <tr
                          key={registration.id}
                          className="group border-b border-white/[0.06] transition hover:bg-white/[0.03]"
                          style={{
                            animation: `fadeUp .45s ease-out ${
                              index * 45
                            }ms both`,
                          }}
                        >
                          <td className="px-7 py-5">
                            <div className="flex items-center gap-4">
                              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-cyan-300/25 bg-cyan-300/[0.08]">
                                <span className="font-mono text-xs font-bold text-cyan-200">
                                  {getInitials(
                                    registration.user?.name,
                                    registration.user?.email
                                  )}
                                </span>

                                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/50 to-transparent" />
                              </div>

                              <div className="min-w-0">
                                <div className="truncate text-sm font-medium text-white">
                                  {registration.user?.name ||
                                    "Unnamed participant"}
                                </div>

                                <div className="mt-1 truncate text-xs text-white/50">
                                  {registration.user?.email ||
                                    "No email available"}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-5">
                            <div className="font-mono text-xs font-bold text-white/65">
                              {formatDate(registration.registeredAt)}
                            </div>
                          </td>

                          <td className="px-5 py-5">
                            <span
                              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] ${status.wrapper}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${status.dot}`}
                              />

                              {registration.status}
                            </span>
                          </td>

                          <td className="px-5 py-5">
                            {registration.attendedAt ? (
                              <div>
                                <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200">
                                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_6px_rgba(110,231,183,0.9)]" />
                                  Checked in
                                </div>

                                <div className="mt-1 font-mono text-[10px] text-white/40">
                                  {formatDateTime(registration.attendedAt)}
                                </div>
                              </div>
                            ) : (
                              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-white/30">
                                Not attended
                              </span>
                            )}
                          </td>

                          <td className="px-5 py-5">
                            {certificate ? (
                              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/30 bg-emerald-300/[0.10] px-3 py-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-emerald-200">
                                <span>✓</span>
                                Issued
                              </div>
                            ) : registration.status === "ATTENDED" ? (
                              <button
                                onClick={() =>
                                  generateCertificate(registration.id)
                                }
                                disabled={generatingId === registration.id}
                                className="group/cert relative overflow-hidden rounded-full border border-violet-300/30 bg-violet-300/[0.08] px-3 py-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-violet-200 transition hover:border-violet-300/50 hover:bg-violet-300/[0.14] disabled:opacity-40"
                              >
                                <span className="relative z-10">
                                  {generatingId === registration.id
                                    ? "Generating..."
                                    : "Issue certificate"}
                                </span>

                                <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/[0.14] to-transparent transition-transform duration-700 group-hover/cert:translate-x-full" />
                              </button>
                            ) : (
                              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-white/25">
                                Awaiting attendance
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <EmptyState
                  hasSearch={Boolean(search || filter !== "ALL")}
                  onClear={() => {
                    setSearch("");
                    setFilter("ALL");
                  }}
                  eventId={eventId}
                />
              )}
            </div>

            {/* Mobile cards */}
            <div className="relative md:hidden">
              {filteredRegistrations.length > 0 ? (
                <div className="divide-y divide-white/[0.08]">
                  {filteredRegistrations.map((registration, index) => {
                    const certificate = certificateMap.get(
                      registration.userId
                    );

                    const status = getStatusStyle(registration.status);

                    return (
                      <div
                        key={registration.id}
                        className="p-5"
                        style={{
                          animation: `fadeUp .45s ease-out ${
                            index * 45
                          }ms both`,
                        }}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-300/[0.08]">
                              <span className="font-mono text-xs font-bold text-cyan-200">
                                {getInitials(
                                  registration.user?.name,
                                  registration.user?.email
                                )}
                              </span>
                            </div>

                            <div className="min-w-0">
                              <div className="truncate text-sm font-medium text-white">
                                {registration.user?.name ||
                                  "Unnamed participant"}
                              </div>

                              <div className="mt-1 truncate text-xs text-white/50">
                                {registration.user?.email}
                              </div>
                            </div>
                          </div>

                          <span
                            className={`shrink-0 rounded-full border px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.12em] ${status.wrapper}`}
                          >
                            {registration.status}
                          </span>
                        </div>

                        <div className="mt-5 grid grid-cols-2 gap-3">
                          <div className="rounded-xl border border-white/[0.10] bg-white/[0.04] p-3">
                            <div className="font-mono text-[8px] font-bold uppercase tracking-[0.16em] text-white/40">
                              Registered
                            </div>

                            <div className="mt-1 font-mono text-[10px] font-bold text-white/70">
                              {formatDate(registration.registeredAt)}
                            </div>
                          </div>

                          <div className="rounded-xl border border-white/[0.10] bg-white/[0.04] p-3">
                            <div className="font-mono text-[8px] font-bold uppercase tracking-[0.16em] text-white/40">
                              Attendance
                            </div>

                            <div className="mt-1 font-mono text-[10px] font-bold text-white/70">
                              {registration.attendedAt
                                ? "Checked in"
                                : "Not attended"}
                            </div>
                          </div>
                        </div>

                        <div className="mt-3">
                          {certificate ? (
                            <div className="flex w-full items-center justify-center rounded-xl border border-emerald-300/30 bg-emerald-300/[0.10] py-2.5 font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-emerald-200">
                              ✓ Certificate issued
                            </div>
                          ) : registration.status === "ATTENDED" ? (
                            <button
                              onClick={() =>
                                generateCertificate(registration.id)
                              }
                              disabled={generatingId === registration.id}
                              className="w-full rounded-xl border border-violet-300/30 bg-violet-300/[0.08] py-2.5 font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-violet-200 transition hover:border-violet-300/50 disabled:opacity-40"
                            >
                              {generatingId === registration.id
                                ? "Generating..."
                                : "Issue certificate"}
                            </button>
                          ) : (
                            <div className="flex w-full items-center justify-center rounded-xl border border-white/[0.10] py-2.5 font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-white/25">
                              Awaiting attendance
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  hasSearch={Boolean(search || filter !== "ALL")}
                  onClear={() => {
                    setSearch("");
                    setFilter("ALL");
                  }}
                  eventId={eventId}
                />
              )}
            </div>

            {/* Footer summary */}
            <div className="relative flex flex-col gap-3 border-t border-white/[0.10] bg-white/[0.02] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
              <div className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-white/40">
                Showing{" "}
                <span className="text-white/80">
                  {filteredRegistrations.length}
                </span>{" "}
                of{" "}
                <span className="text-white/80">
                  {registrations.length}
                </span>{" "}
                participants
              </div>

              <div className="flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-white/40">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.9)]" />
                Live event data
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          BOTTOM CTA — with rotating glow
      ═══════════════════════════════════════════════════════════ */}

      <section className="relative z-10 mx-auto max-w-[120rem] px-5 pb-16 sm:px-8">
        <div className="relative">
          {/* Rotating glow halo */}
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-[3px] rounded-[2.15rem] opacity-50 blur-xl"
            style={{
              background:
                "conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.9) 334deg, #ffffff 357deg, transparent 360deg)",
              animation: "borderGlow 11s linear infinite",
            }}
          />

          <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-gradient-to-br from-cyan-300/[0.08] via-violet-500/[0.05] to-pink-500/[0.06] p-7 backdrop-blur-2xl sm:p-10">
            {/* Rotating border light */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 z-30 rounded-[2rem] p-px"
              style={{
                background:
                  "conic-gradient(from var(--glow-angle, 0deg), transparent 0deg, transparent 240deg, rgba(103,232,249,.35) 292deg, rgba(139,92,246,.95) 334deg, #ffffff 357deg, transparent 360deg)",
                WebkitMask:
                  "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
                mask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
                WebkitMaskComposite: "xor",
                maskComposite: "exclude",
                animation: "borderGlow 11s linear infinite",
              }}
            />

            <div className="absolute -right-20 -top-32 h-72 w-72 rounded-full bg-cyan-400/[0.10] blur-[100px]" />

            <div className="absolute -bottom-40 left-[35%] h-72 w-72 rounded-full bg-violet-500/[0.10] blur-[100px]" />

            <div className="relative flex flex-col gap-7 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="font-mono text-[9px] font-bold uppercase tracking-[0.25em] text-cyan-300/70">
                  Event operations
                </div>

                <h3
                  className="mt-3 font-black tracking-[-0.045em] text-white"
                  style={{
                    ...display,
                    fontSize: "clamp(1.5rem, 3vw, 2.25rem)",
                    lineHeight: 1.05,
                  }}
                >
                  Ready for the next scan?
                </h3>

                <p className="mt-3 max-w-xl text-sm leading-6 text-white/55">
                  Open the live check-in scanner and turn your attendee
                  list into real-time event activity.
                </p>
              </div>

              <Link
                href={`/organizer/events/${eventId}/check-in`}
                className="group relative inline-flex shrink-0 items-center justify-center gap-3 overflow-hidden rounded-full border border-cyan-300/30 bg-gradient-to-r from-cyan-300/15 via-violet-400/15 to-pink-400/15 px-6 py-3.5 font-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white transition duration-300 hover:-translate-y-0.5 hover:border-cyan-300/50 hover:from-cyan-300/25 hover:via-violet-400/25 hover:to-pink-400/25"
              >
                Open scanner
                <span className="transition-transform group-hover:translate-x-1">
                  →
                </span>

                <span
                  aria-hidden
                  className="absolute inset-y-0 left-[-40%] w-[35%] -skew-x-12 bg-gradient-to-r from-transparent via-white/[0.14] to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          FOOTER
      ═══════════════════════════════════════════════════════════ */}

      <footer className="relative z-10 border-t border-white/[0.06]">
        <div className="mx-auto flex max-w-[120rem] flex-col gap-3 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Link
            href="/organizer"
            className="group flex items-center gap-2"
            style={display}
          >
            <span className="relative grid h-8 w-8 place-items-center overflow-hidden rounded-lg border border-cyan-300/25 bg-cyan-300/10">
              <span
                className="absolute inset-0 bg-[conic-gradient(from_0deg,transparent,#67e8f9,transparent_35%)] opacity-60"
                style={{ animation: "orbit 5s linear infinite" }}
              />

              <span className="relative text-xs font-black text-cyan-200">
                X
              </span>
            </span>

            <span className="text-lg font-black tracking-[-0.04em] text-white">
              Event<span className="text-cyan-300">X</span>
            </span>

            <span className="ml-1 font-mono text-[8px] font-bold uppercase tracking-[0.3em] text-white/35">
              Organizer infrastructure
            </span>
          </Link>

          <div className="font-mono text-[9px] font-bold uppercase tracking-[0.22em] text-white/30">
            Built for events that move people.
          </div>
        </div>
      </footer>
    </main>
  );
}

/* ═══════════════════════════════════════════════════════════════
   EMPTY STATE
════════════════════════════════════════════════════════════════ */

function EmptyState({
  hasSearch,
  onClear,
  eventId,
}: {
  hasSearch: boolean;
  onClear: () => void;
  eventId: string;
}) {
  return (
    <div className="relative px-6 py-20 text-center">
      <div
        aria-hidden
        className="absolute left-1/2 top-0 h-72 w-72 -translate-x-1/2 rounded-full bg-cyan-300/[0.06] blur-3xl"
      />

      <div className="relative">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-300/25 bg-cyan-300/[0.06]">
          <span className="font-mono text-lg font-black text-cyan-200">
            0
          </span>
        </div>

        <h3
          className="mt-6 font-black tracking-[-0.045em] text-white"
          style={{
            ...display,
            fontSize: "clamp(1.5rem, 3vw, 2rem)",
          }}
        >
          {hasSearch ? "No matching participants." : "No registrations yet."}
        </h3>

        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-white/50">
          {hasSearch
            ? "Try changing your search or status filter."
            : "When people register for this event, their registrations will appear here."}
        </p>

        <div className="mt-6 flex justify-center gap-3">
          {hasSearch && (
            <button
              onClick={onClear}
              className="rounded-full border border-white/[0.10] bg-white/[0.04] px-5 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/60 transition hover:border-white/[0.20] hover:bg-white/[0.08] hover:text-white"
            >
              Clear filters
            </button>
          )}

          <Link
            href={`/organizer/events/${eventId}/check-in`}
            className="rounded-full border border-cyan-300/25 bg-cyan-300/[0.08] px-5 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-cyan-200 transition hover:border-cyan-300/45 hover:bg-cyan-300/[0.14]"
          >
            Open scanner
          </Link>
        </div>
      </div>
    </div>
  );
}