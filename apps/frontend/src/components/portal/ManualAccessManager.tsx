"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  KeyRound,
  Lock,
  RefreshCw,
  Search,
  Unlock,
} from "lucide-react";
import { api } from "@/lib/api";

type RoleTarget = "kontributor" | "peserta_umum" | "peserta_pelajar";

interface ManualAccessUserRow {
  id: number;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  creatorProfile?: {
    id: number;
    roleTarget: RoleTarget;
    fullName?: string | null;
    phone?: string | null;
    schoolName?: string | null;
    onboardingStatus: string;
    submissionQuota: number;
    extraSlots: number;
  } | null;
}

interface ManualAccessManagerProps {
  portal: "kontributor" | "peserta";
}

export function ManualAccessManager({ portal }: ManualAccessManagerProps) {
  const isPeserta = portal === "peserta";
  const [users, setUsers] = useState<ManualAccessUserRow[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<Record<number, RoleTarget>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = useCallback(
    async (query = "") => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get("/admin/creator/manual-access-users", {
          params: {
            portal,
            ...(query.trim() ? { search: query.trim() } : {}),
          },
        });
        const list: ManualAccessUserRow[] = Array.isArray(res.data) ? res.data : [];
        setUsers(list);
        const defaults: Record<number, RoleTarget> = {};
        list.forEach((u) => {
          const existing = u.creatorProfile?.roleTarget || u.role;
          if (isPeserta) {
            defaults[u.id] =
              existing === "peserta_pelajar" ? "peserta_pelajar" : "peserta_umum";
          } else {
            defaults[u.id] = "kontributor";
          }
        });
        setSelectedRoles((prev) => ({ ...defaults, ...prev }));
      } catch (err: any) {
        setError(err?.response?.data?.message || "Gagal memuat daftar user.");
      } finally {
        setLoading(false);
      }
    },
    [portal, isPeserta]
  );

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleManualAction = async (u: ManualAccessUserRow, action: "unlock" | "lock") => {
    setProcessingId(u.id);
    setError(null);
    setNotice(null);
    const roleTarget: RoleTarget = isPeserta
      ? selectedRoles[u.id] === "peserta_pelajar"
        ? "peserta_pelajar"
        : "peserta_umum"
      : "kontributor";

    try {
      const res = await api.post("/admin/creator/manual-access", {
        userId: u.id,
        roleTarget,
        action,
      });
      setNotice(res.data?.message || `Berhasil memproses ${u.email}.`);
      await fetchUsers(search);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Gagal mengubah akses user.");
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-500 mb-1.5">
            <KeyRound className="w-3 h-3" />
            <span>Sementara (Selama Payment Gateway Belum Live)</span>
          </span>
          <h1 className="text-2xl font-bold text-foreground">
            {isPeserta
              ? "Akses Manual Peserta FFAB"
              : "Akses Manual Kontributor Sinea"}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            {isPeserta
              ? "Panel khusus Admin Kurator untuk membuka akses Peserta Umum / Pelajar secara manual (ACTIVE_UNLOCKED & Invoice PAID)."
              : "Panel khusus Admin Sinea untuk membuka akses Kontributor secara manual (ACTIVE_UNLOCKED & Invoice PAID)."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchUsers(search)}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground transition-colors self-start"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Search Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          fetchUsers(search);
        }}
        className="flex flex-col sm:flex-row gap-2"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau email user yang sudah daftar..."
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-border bg-card text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand/40"
          />
        </div>
        <button
          type="submit"
          className={`h-11 px-5 rounded-xl text-white text-sm font-semibold transition-colors ${
            isPeserta
              ? "bg-peserta hover:bg-peserta-dark"
              : "bg-brand hover:bg-brand-dark"
          }`}
        >
          Cari User
        </button>
      </form>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 text-xs sm:text-sm font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-500 text-xs sm:text-sm font-medium">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[11px] uppercase tracking-wider text-muted-foreground">
                <th className="p-4">User / Email</th>
                <th className="p-4">Status Saat Ini</th>
                <th className="p-4">{isPeserta ? "Jalur Peserta" : "Role Akses"}</th>
                <th className="p-4 text-right">Aksi Manual</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-muted-foreground">
                    {loading ? "Memuat data user..." : "Tidak ada user ditemukan."}
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const cp = u.creatorProfile;
                  const isUnlocked = cp?.onboardingStatus === "ACTIVE_UNLOCKED";
                  const currentRole =
                    selectedRoles[u.id] ||
                    (isPeserta ? "peserta_umum" : "kontributor");
                  const busy = processingId === u.id;

                  return (
                    <tr key={u.id} className="hover:bg-muted/20">
                      <td className="p-4">
                        <p className="font-bold text-foreground">
                          {cp?.fullName || u.name}
                        </p>
                        <p className="text-xs text-muted-foreground">{u.email}</p>
                        {cp?.phone && cp.phone !== "-" && (
                          <p className="text-xs text-muted-foreground">WA: {cp.phone}</p>
                        )}
                      </td>
                      <td className="p-4 space-y-1">
                        <div>
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              isUnlocked
                                ? "bg-emerald-500/15 text-emerald-500"
                                : "bg-amber-500/15 text-amber-500"
                            }`}
                          >
                            {cp?.onboardingStatus || "BELUM ISI PROFIL"}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Role DB: <strong>{u.role}</strong>
                          {cp ? ` • Kuota: ${cp.submissionQuota + cp.extraSlots}` : ""}
                        </p>
                      </td>
                      <td className="p-4">
                        {isPeserta ? (
                          <select
                            value={currentRole}
                            onChange={(e) =>
                              setSelectedRoles((prev) => ({
                                ...prev,
                                [u.id]: e.target.value as RoleTarget,
                              }))
                            }
                            disabled={busy}
                            className="h-9 px-3 rounded-lg border border-border bg-background text-xs font-semibold text-foreground"
                          >
                            <option value="peserta_umum">Peserta Umum (1 Slot)</option>
                            <option value="peserta_pelajar">Peserta Pelajar (1 Slot)</option>
                          </select>
                        ) : (
                          <span className="inline-flex items-center px-3 py-1.5 rounded-lg bg-brand/10 text-brand text-xs font-semibold">
                            Kontributor (2 Slot)
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleManualAction(u, "unlock")}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                        >
                          <Unlock className="w-3.5 h-3.5" />
                          <span>
                            {isUnlocked ? "Update / Pastikan Aktif" : "Beri Akses (Unlock)"}
                          </span>
                        </button>
                        {isUnlocked && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleManualAction(u, "lock")}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                          >
                            <Lock className="w-3.5 h-3.5" />
                            <span>Kunci</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

