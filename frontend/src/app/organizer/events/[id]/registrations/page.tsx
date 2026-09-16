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
      const participantName =
        registration.user?.name?.toLowerCase() || "";
      const participantEmail =
        registration.user?.email?.toLowerCase() || "";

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
            "border-cyan-400/20 bg-cyan-400/[0.08] text-cyan-300",
          dot: "bg-cyan-300",
        };

      case "CANCELLED":
        return {
          wrapper:
            "border-red-400/20 bg-red-400/[0.08] text-red-300",
          dot: "bg-red-300",
        };

      default:
        return {
          wrapper:
            "border-violet-400/20 bg-violet-400/[0.08] text-violet-300",
          dot: "bg-violet-300",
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

  if (loading) {
    return (
      <div className="min-h-screen bg-[#03040B] text-white overflow-hidden">
        <style jsx global>{`
          @keyframes pulseGlow {
            0%,
            100% {
              opacity: 0.4;
              transform: scale(1);
            }
            50% {
              opacity: 0.8;
              transform: scale(1.08);
            }
          }

          @keyframes gridMove {
            from {
              transform: translateY(0);
            }
            to {
              transform: translateY(40px);
            }
          }

          .loading-orb {
            animation: pulseGlow 3s ease-in-out infinite;
          }
        `}</style>

        <div className="fixed inset-0 pointer-events-none">
          <div className="absolute -top-40 left-[10%] h-[500px] w-[500px] rounded-full bg-cyan-500/10 blur-[130px] loading-orb" />
          <div className="absolute top-[30%] right-[5%] h-[500px] w-[500px] rounded-full bg-violet-600/10 blur-[150px] loading-orb" />
        </div>

        <div className="relative flex min-h-screen items-center justify-center">
          <div className="text-center">
            <div className="mx-auto mb-6 h-14 w-14 rounded-full border border-cyan-300/30 border-t-cyan-300 animate-spin" />

            <p className="text-sm font-mono uppercase tracking-[0.3em] text-cyan-300">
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
    <main className="min-h-screen overflow-x-hidden bg-[#03040B] text-white">
      <style jsx global>{`
        @import url("https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap");

        * {
          box-sizing: border-box;
        }

        html {
          scroll-behavior: smooth;
        }

        body {
          margin: 0;
          background: #03040b;
        }

        @keyframes drift {
          0%,
          100% {
            transform: translate3d(0, 0, 0) scale(1);
          }

          50% {
            transform: translate3d(30px, -25px, 0) scale(1.05);
          }
        }

        @keyframes driftReverse {
          0%,
          100% {
            transform: translate3d(0, 0, 0) scale(1);
          }

          50% {
            transform: translate3d(-35px, 25px, 0) scale(1.06);
          }
        }

        @keyframes fadeUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes shimmer {
          0% {
            transform: translateX(-120%);
          }

          100% {
            transform: translateX(120%);
          }
        }

        @keyframes pingSoft {
          0% {
            box-shadow: 0 0 0 0 rgba(34, 211, 238, 0.45);
          }

          70% {
            box-shadow: 0 0 0 8px rgba(34, 211, 238, 0);
          }

          100% {
            box-shadow: 0 0 0 0 rgba(34, 211, 238, 0);
          }
        }

        @keyframes scan {
          0% {
            transform: translateY(-100%);
            opacity: 0;
          }

          15% {
            opacity: 1;
          }

          85% {
            opacity: 1;
          }

          100% {
            transform: translateY(500%);
            opacity: 0;
          }
        }

        .animate-drift {
          animation: drift 12s ease-in-out infinite;
        }

        .animate-drift-reverse {
          animation: driftReverse 15s ease-in-out infinite;
        }

        .animate-fade-up {
          animation: fadeUp 0.7s ease-out both;
        }

        .animate-ping-soft {
          animation: pingSoft 2.4s infinite;
        }

        .animate-scan {
          animation: scan 4s ease-in-out infinite;
        }

        .glass {
          background: rgba(255, 255, 255, 0.035);
          border: 1px solid rgba(255, 255, 255, 0.09);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
        }

        .glass-strong {
          background: rgba(8, 10, 22, 0.78);
          border: 1px solid rgba(255, 255, 255, 0.1);
          backdrop-filter: blur(30px);
          -webkit-backdrop-filter: blur(30px);
        }

        .font-display {
          font-family: "Instrument Serif", Georgia, serif;
        }

        .font-mono-custom {
          font-family: "DM Mono", monospace;
        }

        .neon-text {
          text-shadow:
            0 0 20px rgba(34, 211, 238, 0.25),
            0 0 50px rgba(139, 92, 246, 0.15);
        }

        .grid-bg {
          background-image:
            linear-gradient(
              rgba(255, 255, 255, 0.025) 1px,
              transparent 1px
            ),
            linear-gradient(
              90deg,
              rgba(255, 255, 255, 0.025) 1px,
              transparent 1px
            );
          background-size: 52px 52px;
          mask-image: linear-gradient(to bottom, black, transparent 80%);
          -webkit-mask-image: linear-gradient(
            to bottom,
            black,
            transparent 80%
          );
        }

        .noise {
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.035'/%3E%3C/svg%3E");
        }

        ::selection {
          background: rgba(34, 211, 238, 0.25);
          color: white;
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            scroll-behavior: auto !important;
          }
        }
      `}</style>

      {/* Ambient background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-70" />
        <div className="absolute inset-0 noise" />

        <div className="absolute -top-60 -left-40 h-[650px] w-[650px] rounded-full bg-cyan-500/[0.10] blur-[140px] animate-drift" />

        <div className="absolute top-[18%] -right-60 h-[720px] w-[720px] rounded-full bg-violet-600/[0.10] blur-[160px] animate-drift-reverse" />

        <div className="absolute bottom-[-300px] left-[30%] h-[650px] w-[650px] rounded-full bg-pink-500/[0.06] blur-[150px] animate-drift" />
      </div>

      {/* Navigation */}
      <nav className="relative z-30 border-b border-white/[0.07] bg-[#03040B]/65 backdrop-blur-2xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link
            href="/organizer"
            className="group flex items-center gap-3"
          >
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-300/[0.06]">
              <div className="absolute inset-1 rounded-lg border border-cyan-300/10" />
              <span className="relative text-sm font-black tracking-tight text-cyan-300">
                X
              </span>
            </div>

            <div>
              <div className="text-lg font-black tracking-[-0.04em]">
                EVENT<span className="text-cyan-300">X</span>
              </div>

              <div className="font-mono-custom text-[8px] uppercase tracking-[0.25em] text-white/30">
                Organizer workspace
              </div>
            </div>
          </Link>

          <div className="hidden items-center gap-3 sm:flex">
            <Link
              href={`/events/${eventId}`}
              className="rounded-full border border-white/10 px-4 py-2 text-xs font-medium text-white/60 transition hover:border-cyan-300/30 hover:text-cyan-200"
            >
              Public page
            </Link>

            <Link
              href="/organizer"
              className="rounded-full border border-cyan-300/20 bg-cyan-300/[0.07] px-4 py-2 text-xs font-medium text-cyan-200 transition hover:bg-cyan-300/[0.12]"
            >
              Workspace
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative z-10">
        <div className="mx-auto max-w-7xl px-5 pb-14 pt-14 sm:px-8 lg:pt-20">
          <div className="max-w-4xl animate-fade-up">
            <div className="mb-6 inline-flex items-center gap-3 rounded-full border border-cyan-300/15 bg-cyan-300/[0.04] px-4 py-2">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-300 opacity-50" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-300" />
              </span>

              <span className="font-mono-custom text-[10px] uppercase tracking-[0.28em] text-cyan-200/70">
                Registration control
              </span>
            </div>

            <h1 className="font-display text-[clamp(3.4rem,8vw,7rem)] leading-[0.82] tracking-[-0.055em] text-white">
              Everyone
              <br />
              who said{" "}
              <span className="bg-gradient-to-r from-cyan-300 via-violet-300 to-pink-300 bg-clip-text text-transparent">
                yes.
              </span>
            </h1>

            <div className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="max-w-2xl text-base leading-7 text-white/45 sm:text-lg">
                  Manage participants, track attendance, and issue certificates
                  from one futuristic event workspace.
                </p>

                {event && (
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-white/55">
                      {event.title}
                    </span>

                    {event.location && (
                      <span className="font-mono-custom text-[10px] uppercase tracking-[0.18em] text-white/30">
                        {event.location}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex shrink-0 gap-3">
                <Link
                  href={`/organizer/events/${eventId}/check-in`}
                  className="group flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/[0.08] px-5 py-3 text-xs font-semibold text-cyan-100 transition hover:border-cyan-300/40 hover:bg-cyan-300/[0.13]"
                >
                  <span>Scan QR</span>
                  <span className="transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </Link>

                <button
                  onClick={() => loadData(true)}
                  disabled={refreshing}
                  className="rounded-full border border-white/10 bg-white/[0.035] px-5 py-3 text-xs font-semibold text-white/60 transition hover:border-white/20 hover:text-white disabled:opacity-40"
                >
                  {refreshing ? "Refreshing..." : "Refresh"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="relative z-10 mx-auto max-w-7xl px-5 pb-8 sm:px-8">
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
              className="glass group relative overflow-hidden rounded-2xl p-5 transition duration-300 hover:-translate-y-1 hover:border-white/[0.15]"
              style={{
                animationDelay: `${index * 80}ms`,
              }}
            >
              <div
                className={`absolute -right-10 -top-10 h-32 w-32 rounded-full blur-[70px] ${
                  stat.accent === "cyan"
                    ? "bg-cyan-400/10"
                    : stat.accent === "violet"
                      ? "bg-violet-500/10"
                      : "bg-pink-500/10"
                }`}
              />

              <div className="relative flex items-start justify-between">
                <span className="font-mono-custom text-[9px] tracking-[0.2em] text-white/25">
                  {stat.icon}
                </span>

                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    stat.accent === "cyan"
                      ? "bg-cyan-300"
                      : stat.accent === "violet"
                        ? "bg-violet-300"
                        : "bg-pink-300"
                  }`}
                />
              </div>

              <div className="relative mt-7">
                <div className="text-3xl font-semibold tracking-tight text-white">
                  {stat.value}
                </div>

                <div className="mt-1 text-xs text-white/35">
                  {stat.label}
                </div>
              </div>

              <div className="absolute bottom-0 left-0 h-px w-full overflow-hidden bg-white/[0.04]">
                <div className="h-full w-1/3 bg-gradient-to-r from-transparent via-cyan-300/50 to-transparent opacity-0 transition duration-500 group-hover:translate-x-[250%] group-hover:opacity-100" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Main ledger */}
      <section className="relative z-10 mx-auto max-w-7xl px-5 pb-24 pt-8 sm:px-8">
        <div className="overflow-hidden rounded-[28px] border border-white/[0.09] bg-[#070912]/80 shadow-2xl shadow-black/30 backdrop-blur-2xl">
          {/* Header */}
          <div className="border-b border-white/[0.07] p-5 sm:p-7">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="font-mono-custom text-[9px] uppercase tracking-[0.25em] text-cyan-300/60">
                  Participant ledger
                </div>

                <h2 className="mt-2 font-display text-4xl tracking-[-0.03em] text-white sm:text-5xl">
                  Registration stream
                </h2>

                <p className="mt-2 text-sm text-white/35">
                  Search and monitor everyone connected to this event.
                </p>
              </div>

              <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/25">
                    ⌕
                  </span>

                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search participant..."
                    className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.035] pl-10 pr-4 text-sm text-white outline-none placeholder:text-white/25 transition focus:border-cyan-300/30 focus:bg-white/[0.05] sm:w-64"
                  />
                </div>

                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  className="h-11 rounded-xl border border-white/10 bg-[#0b0e18] px-4 text-xs text-white/60 outline-none transition focus:border-cyan-300/30"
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
          <div className="hidden overflow-x-auto md:block">
            {filteredRegistrations.length > 0 ? (
              <table className="w-full min-w-[850px]">
                <thead>
                  <tr className="border-b border-white/[0.06]">
                    <th className="px-7 py-4 text-left font-mono-custom text-[9px] uppercase tracking-[0.2em] text-white/25">
                      Participant
                    </th>

                    <th className="px-5 py-4 text-left font-mono-custom text-[9px] uppercase tracking-[0.2em] text-white/25">
                      Registered
                    </th>

                    <th className="px-5 py-4 text-left font-mono-custom text-[9px] uppercase tracking-[0.2em] text-white/25">
                      Status
                    </th>

                    <th className="px-5 py-4 text-left font-mono-custom text-[9px] uppercase tracking-[0.2em] text-white/25">
                      Attendance
                    </th>

                    <th className="px-5 py-4 text-left font-mono-custom text-[9px] uppercase tracking-[0.2em] text-white/25">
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
                        className="group border-b border-white/[0.045] transition hover:bg-white/[0.025]"
                        style={{
                          animation: `fadeUp .45s ease-out ${
                            index * 45
                          }ms both`,
                        }}
                      >
                        <td className="px-7 py-5">
                          <div className="flex items-center gap-4">
                            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-cyan-300/15 bg-gradient-to-br from-cyan-300/10 via-violet-400/10 to-pink-400/10">
                              <span className="font-mono-custom text-xs font-medium text-cyan-200">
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

                              <div className="mt-1 truncate text-xs text-white/30">
                                {registration.user?.email ||
                                  "No email available"}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-5">
                          <div className="text-xs text-white/55">
                            {formatDate(registration.registeredAt)}
                          </div>
                        </td>

                        <td className="px-5 py-5">
                          <span
                            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono-custom text-[9px] uppercase tracking-[0.14em] ${status.wrapper}`}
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
                              <div className="flex items-center gap-2 text-xs text-cyan-200">
                                <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />
                                Checked in
                              </div>

                              <div className="mt-1 text-[10px] text-white/25">
                                {formatDateTime(registration.attendedAt)}
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs text-white/25">
                              Not attended
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-5">
                          {certificate ? (
                            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/15 bg-cyan-300/[0.05] px-3 py-1.5 font-mono-custom text-[9px] uppercase tracking-[0.12em] text-cyan-200">
                              <span>✓</span>
                              Issued
                            </div>
                          ) : registration.status === "ATTENDED" ? (
                            <button
                              onClick={() =>
                                generateCertificate(registration.id)
                              }
                              disabled={generatingId === registration.id}
                              className="group/cert relative overflow-hidden rounded-full border border-violet-300/20 bg-violet-300/[0.06] px-3 py-1.5 font-mono-custom text-[9px] uppercase tracking-[0.12em] text-violet-200 transition hover:border-violet-300/40 hover:bg-violet-300/[0.1] disabled:opacity-40"
                            >
                              <span className="relative z-10">
                                {generatingId === registration.id
                                  ? "Generating..."
                                  : "Issue certificate"}
                              </span>

                              <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 to-transparent transition-transform duration-700 group-hover/cert:translate-x-full" />
                            </button>
                          ) : (
                            <span className="font-mono-custom text-[9px] uppercase tracking-[0.12em] text-white/20">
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
          <div className="md:hidden">
            {filteredRegistrations.length > 0 ? (
              <div className="divide-y divide-white/[0.06]">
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
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-300/15 bg-cyan-300/[0.05]">
                            <span className="font-mono-custom text-xs text-cyan-200">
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

                            <div className="mt-1 truncate text-xs text-white/30">
                              {registration.user?.email}
                            </div>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 rounded-full border px-2.5 py-1 font-mono-custom text-[8px] uppercase tracking-[0.12em] ${status.wrapper}`}
                        >
                          {registration.status}
                        </span>
                      </div>

                      <div className="mt-5 grid grid-cols-2 gap-3">
                        <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
                          <div className="font-mono-custom text-[8px] uppercase tracking-[0.16em] text-white/20">
                            Registered
                          </div>

                          <div className="mt-1 text-xs text-white/55">
                            {formatDate(registration.registeredAt)}
                          </div>
                        </div>

                        <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
                          <div className="font-mono-custom text-[8px] uppercase tracking-[0.16em] text-white/20">
                            Attendance
                          </div>

                          <div className="mt-1 text-xs text-white/55">
                            {registration.attendedAt
                              ? "Checked in"
                              : "Not attended"}
                          </div>
                        </div>
                      </div>

                      <div className="mt-3">
                        {certificate ? (
                          <div className="flex w-full items-center justify-center rounded-xl border border-cyan-300/15 bg-cyan-300/[0.05] py-2.5 font-mono-custom text-[9px] uppercase tracking-[0.12em] text-cyan-200">
                            ✓ Certificate issued
                          </div>
                        ) : registration.status === "ATTENDED" ? (
                          <button
                            onClick={() =>
                              generateCertificate(registration.id)
                            }
                            disabled={generatingId === registration.id}
                            className="w-full rounded-xl border border-violet-300/20 bg-violet-300/[0.06] py-2.5 font-mono-custom text-[9px] uppercase tracking-[0.12em] text-violet-200 transition hover:border-violet-300/40 disabled:opacity-40"
                          >
                            {generatingId === registration.id
                              ? "Generating..."
                              : "Issue certificate"}
                          </button>
                        ) : (
                          <div className="flex w-full items-center justify-center rounded-xl border border-white/[0.06] py-2.5 font-mono-custom text-[9px] uppercase tracking-[0.12em] text-white/20">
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
          <div className="flex flex-col gap-3 border-t border-white/[0.07] bg-white/[0.015] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <div className="font-mono-custom text-[9px] uppercase tracking-[0.16em] text-white/25">
              Showing{" "}
              <span className="text-white/50">
                {filteredRegistrations.length}
              </span>{" "}
              of{" "}
              <span className="text-white/50">
                {registrations.length}
              </span>{" "}
              participants
            </div>

            <div className="flex items-center gap-2 text-[10px] text-white/25">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />
              Live event data
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="relative z-10 mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        <div className="relative overflow-hidden rounded-[28px] border border-cyan-300/10 bg-gradient-to-br from-cyan-300/[0.06] via-violet-500/[0.04] to-pink-500/[0.05] p-7 sm:p-10">
          <div className="absolute -right-20 -top-32 h-72 w-72 rounded-full bg-cyan-400/10 blur-[100px]" />
          <div className="absolute -bottom-40 left-[35%] h-72 w-72 rounded-full bg-violet-500/10 blur-[100px]" />

          <div className="relative flex flex-col gap-7 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="font-mono-custom text-[9px] uppercase tracking-[0.25em] text-cyan-300/60">
                Event operations
              </div>

              <h3 className="mt-3 font-display text-4xl tracking-[-0.03em] text-white sm:text-5xl">
                Ready for the next scan?
              </h3>

              <p className="mt-3 max-w-xl text-sm leading-6 text-white/35">
                Open the live check-in scanner and turn your attendee list
                into real-time event activity.
              </p>
            </div>

            <Link
              href={`/organizer/events/${eventId}/check-in`}
              className="group inline-flex shrink-0 items-center justify-center gap-3 rounded-full border border-cyan-300/25 bg-cyan-300/[0.09] px-6 py-3.5 text-sm font-semibold text-cyan-100 transition hover:border-cyan-300/50 hover:bg-cyan-300/[0.14]"
            >
              Open scanner
              <span className="transition-transform group-hover:translate-x-1">
                →
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/[0.06]">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="font-mono-custom text-[9px] uppercase tracking-[0.22em] text-white/20">
            EVENTX / Organizer infrastructure
          </div>

          <div className="text-xs text-white/20">
            Built for events that move people.
          </div>
        </div>
      </footer>
    </main>
  );
}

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
    <div className="px-6 py-20 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03]">
        <span className="font-mono-custom text-lg text-cyan-300/60">
          0
        </span>
      </div>

      <h3 className="mt-6 font-display text-3xl text-white">
        {hasSearch ? "No matching participants." : "No registrations yet."}
      </h3>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-white/30">
        {hasSearch
          ? "Try changing your search or status filter."
          : "When people register for this event, their registrations will appear here."}
      </p>

      <div className="mt-6 flex justify-center gap-3">
        {hasSearch && (
          <button
            onClick={onClear}
            className="rounded-full border border-white/10 bg-white/[0.035] px-5 py-2.5 text-xs font-medium text-white/60 transition hover:text-white"
          >
            Clear filters
          </button>
        )}

        <Link
          href={`/organizer/events/${eventId}/check-in`}
          className="rounded-full border border-cyan-300/20 bg-cyan-300/[0.07] px-5 py-2.5 text-xs font-medium text-cyan-200 transition hover:bg-cyan-300/[0.12]"
        >
          Open scanner
        </Link>
      </div>
    </div>
  );
}