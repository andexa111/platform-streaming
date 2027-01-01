"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  FileText,
  KeyRound,
  Lock,
  RefreshCw,
  Search,
  Unlock,
  X,
  XCircle,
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
    phName?: string | null;
    schoolName?: string | null;
    onboardingStatus: string;
    submissionQuota: number;
    extraSlots: number;
  } | null;
}

interface DocPreviewState {
  user: ManualAccessUserRow;
  creatorId: number;
  agreementNumber?: string;
  agreementHtml?: string;
  ktpUrl?: string | null;
  supportingUrl?: string | null;
}

interface ManualAccessManagerProps {
  portal: "kontributor" | "peserta" | "all";
}

const ROLE_LABELS: Record<string, string> = {
  kontributor: "Kontributor",
  peserta_umum: "Peserta Umum",
  peserta_pelajar: "Peserta Pelajar",
  user: "Penonton",
  guest: "Guest",
};

const ROLE_BADGE_STYLES: Record<string, string> = {
  kontributor: "bg-brand/15 text-brand border border-brand/25",
  peserta_umum: "bg-sky-500/15 text-sky-400 border border-sky-500/25",
  peserta_pelajar: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/25",
  user: "bg-secondary text-muted-foreground border border-border",
  guest: "bg-secondary text-muted-foreground border border-border",
};

const ONBOARDING_STATUS_META: Record<
  string,
  { label: string; badgeClass: string }
> = {
  ACTIVE_UNLOCKED: {
    label: "Aktif (Unlocked)",
    badgeClass: "bg-emerald-500/15 text-emerald-500",
  },
  PENDING_FINAL_ACC: {
    label: "Menunggu ACC Final",
    badgeClass: "bg-sky-500/15 text-sky-500",
  },
  PAID_FILLING_FORM: {
    label: "Sudah Bayar / Lengkapi Data",
    badgeClass: "bg-sky-500/15 text-sky-500",
  },
  APPROVED_FOR_PAYMENT: {
    label: "Menunggu Pembayaran",
    badgeClass: "bg-amber-500/15 text-amber-500",
  },
  PENDING_DOCS: {
    label: "Verifikasi Dokumen",
    badgeClass: "bg-amber-500/15 text-amber-500",
  },
  STEP_AGREEMENT: {
    label: "Draft Agreement",
    badgeClass: "bg-secondary text-muted-foreground",
  },
  STEP_PROFILE: {
    label: "Draft Profil",
    badgeClass: "bg-secondary text-muted-foreground",
  },
  REJECTED: {
    label: "Ditolak",
    badgeClass: "bg-rose-500/15 text-rose-500",
  },
};

function isPdfUrl(url?: string | null): boolean {
  if (!url) return false;
  return url.toLowerCase().split("?")[0].endsWith(".pdf");
}

function resolveUserPortalRole(u: ManualAccessUserRow): RoleTarget | null {
  const candidate = u.creatorProfile?.roleTarget || u.role;
  if (
    candidate === "kontributor" ||
    candidate === "peserta_umum" ||
    candidate === "peserta_pelajar"
  ) {
    return candidate;
  }
  return null;
}

export function ManualAccessManager({ portal }: ManualAccessManagerProps) {
  const isPesertaOnly = portal === "peserta";
  const isAllMode = portal === "all";
  const [users, setUsers] = useState<ManualAccessUserRow[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [loading, setLoading] = useState(false);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [loadingDocsId, setLoadingDocsId] = useState<number | null>(null);
  const [docModal, setDocModal] = useState<DocPreviewState | null>(null);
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
          const resolved = resolveUserPortalRole(u);
          if (resolved) {
            defaults[u.id] = resolved;
          } else {
            defaults[u.id] = isPesertaOnly ? "peserta_umum" : "kontributor";
          }
        });
        setSelectedRoles((prev) => ({ ...defaults, ...prev }));
      } catch (err: any) {
        setError(err?.response?.data?.message || "Gagal memuat daftar user.");
      } finally {
        setLoading(false);
      }
    },
    [portal, isPesertaOnly]
  );

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const filteredUsers = useMemo(() => {
    const baseList = isPesertaOnly
      ? users.filter((u) => {
          const actualRole = resolveUserPortalRole(u);
          return actualRole === "peserta_umum" || actualRole === "peserta_pelajar";
        })
      : users;

    if (roleFilter === "all") return baseList;
    return baseList.filter((u) => {
      const actualRole = resolveUserPortalRole(u) || u.role;
      if (roleFilter === "user") {
        return actualRole === "user" || actualRole === "guest";
      }
      return actualRole === roleFilter;
    });
  }, [users, roleFilter, isPesertaOnly]);

  const handleOpenDocs = async (u: ManualAccessUserRow) => {
    if (!u.creatorProfile?.id) {
      setError("User ini belum mengisi profil & mengunggah dokumen verifikasi.");
      return;
    }
    setLoadingDocsId(u.id);
    setError(null);
    try {
      const res = await api.get(`/admin/creator/registrations/${u.creatorProfile.id}/documents`);
      setDocModal({
        user: u,
        creatorId: u.creatorProfile.id,
        agreementNumber: res.data?.agreementNumber,
        agreementHtml: res.data?.agreementHtml,
        ktpUrl: res.data?.ktpUrl,
        supportingUrl: res.data?.supportingUrl,
      });
    } catch (err: any) {
      setError(err?.response?.data?.message || "Gagal mengambil dokumen verifikasi dari R2.");
    } finally {
      setLoadingDocsId(null);
    }
  };

  const handleVerifyDocs = async (creatorId: number, approved: boolean) => {
    setError(null);
    setNotice(null);
    let reason: string | undefined;
    if (!approved) {
      const input = window.prompt(
        "Masukkan alasan penolakan dokumen:",
        "Dokumen kurang jelas atau tidak sesuai persyaratan."
      );
      if (input === null) return;
      reason = input;
    }
    try {
      const res = await api.patch(`/admin/creator/registrations/${creatorId}/verify-docs`, {
        approved,
        reason,
      });
      setNotice(
        res.data?.message ||
          (approved
            ? "Dokumen disetujui. User lanjut ke pembayaran (atau klik Beri Akses untuk unlock manual)."
            : "Dokumen ditolak dan notifikasi dikirim ke user.")
      );
      setDocModal(null);
      await fetchUsers(search);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Gagal memproses verifikasi dokumen.");
    }
  };

  const handleManualAction = async (u: ManualAccessUserRow, action: "unlock" | "lock") => {
    setProcessingId(u.id);
    setError(null);
    setNotice(null);

    const actualRole = resolveUserPortalRole(u);
    const roleTarget: RoleTarget =
      actualRole ||
      selectedRoles[u.id] ||
      (isPesertaOnly ? "peserta_umum" : "kontributor");

    try {
      const res = await api.post("/admin/creator/manual-access", {
        userId: u.id,
        roleTarget,
        action,
      });
      setNotice(res.data?.message || `Berhasil memproses ${u.email}.`);
      setDocModal(null);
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
            {isPesertaOnly
              ? "Akses Manual Peserta FFAB"
              : isAllMode
              ? "Akses Manual Kontributor & Peserta"
              : "Akses Manual Kontributor Sinea"}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            {isPesertaOnly
              ? "Periksa dokumen (KTP / Surat Sekolah) lalu setujui atau buka akses Peserta Umum / Pelajar secara manual."
              : "Periksa dokumen verifikasi lalu setujui atau buka akses Kontributor / Peserta FFAB secara manual."}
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

      {/* Search & Filter Bar */}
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
            placeholder="Cari nama, email, PH, atau sekolah..."
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-border bg-card text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand/40"
          />
        </div>
        {isAllMode && (
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="h-11 px-4 rounded-xl border border-border bg-card text-xs sm:text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-brand/40"
          >
            <option value="all">Semua Role</option>
            <option value="kontributor">Kontributor</option>
            <option value="peserta_umum">Peserta Umum</option>
            <option value="peserta_pelajar">Peserta Pelajar</option>
            <option value="user">Penonton (Belum Daftar)</option>
          </select>
        )}
        <button
          type="submit"
          className={`h-11 px-5 rounded-xl text-white text-sm font-semibold transition-colors ${
            isPesertaOnly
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
                <th className="p-4 w-12 text-center">No</th>
                <th className="p-4">User / Email</th>
                <th className="p-4">Status Saat Ini</th>
                <th className="p-4">Dokumen &amp; Surat</th>
                <th className="p-4">{isPesertaOnly ? "Jalur Peserta" : "Role Akun"}</th>
                <th className="p-4 text-right">Aksi Manual</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted-foreground">
                    {loading ? "Memuat data user..." : "Tidak ada user ditemukan."}
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u, idx) => {
                  const cp = u.creatorProfile;
                  const isUnlocked = cp?.onboardingStatus === "ACTIVE_UNLOCKED";
                  const actualPortalRole = resolveUserPortalRole(u);
                  const displayRole = actualPortalRole || u.role || "user";
                  const statusMeta = cp?.onboardingStatus
                    ? ONBOARDING_STATUS_META[cp.onboardingStatus] || {
                        label: cp.onboardingStatus,
                        badgeClass: "bg-amber-500/15 text-amber-500",
                      }
                    : {
                        label: "Belum Daftar Portal",
                        badgeClass: "bg-secondary text-muted-foreground",
                      };
                  const busy = processingId === u.id;
                  const selectedTarget =
                    selectedRoles[u.id] ||
                    (isPesertaOnly ? "peserta_umum" : "kontributor");

                  return (
                    <tr key={u.id} className="hover:bg-muted/20">
                      <td className="p-4 text-center text-xs font-semibold text-muted-foreground tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="p-4">
                        <p className="font-bold text-foreground">
                          {cp?.fullName || u.name}
                        </p>
                        <p className="text-xs text-muted-foreground">{u.email}</p>
                        {cp?.phone && cp.phone !== "-" && (
                          <p className="text-xs text-muted-foreground">WA: {cp.phone}</p>
                        )}
                        {cp?.phName && (
                          <p className="text-xs text-brand">PH: {cp.phName}</p>
                        )}
                        {cp?.schoolName && (
                          <p className="text-xs text-sky-500">Sekolah: {cp.schoolName}</p>
                        )}
                      </td>
                      <td className="p-4 space-y-1">
                        <div>
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          {cp
                            ? `Kuota: ${cp.submissionQuota + cp.extraSlots} film`
                            : `Role DB: ${u.role}`}
                        </p>
                      </td>
                      <td className="p-4">
                        {cp ? (
                          <button
                            type="button"
                            onClick={() => handleOpenDocs(u)}
                            disabled={loadingDocsId === u.id}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors disabled:opacity-50"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>
                              {loadingDocsId === u.id ? "Memuat..." : "Cek Dokumen"}
                            </span>
                          </button>
                        ) : (
                          <span className="text-xs text-muted-foreground">Belum upload</span>
                        )}
                      </td>
                      <td className="p-4">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${
                            ROLE_BADGE_STYLES[displayRole] ||
                            "bg-secondary text-muted-foreground border border-border"
                          }`}
                        >
                          {ROLE_LABELS[displayRole] || displayRole}
                        </span>
                      </td>
                      <td className="p-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          {!isPesertaOnly && !actualPortalRole && !isUnlocked && (
                            <select
                              value={selectedTarget}
                              onChange={(e) =>
                                setSelectedRoles((prev) => ({
                                  ...prev,
                                  [u.id]: e.target.value as RoleTarget,
                                }))
                              }
                              className="h-8 px-2.5 rounded-lg border border-border bg-background text-xs font-semibold text-foreground focus:outline-none focus:border-brand"
                            >
                              <option value="kontributor">Kontributor</option>
                              <option value="peserta_umum">Peserta Umum</option>
                              <option value="peserta_pelajar">Peserta Pelajar</option>
                            </select>
                          )}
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
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Cek Dokumen & Verifikasi */}
      {docModal && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setDocModal(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] rounded-2xl border border-border bg-background shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-muted/40">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-foreground">
                  Cek Dokumen Verifikasi — {docModal.user.creatorProfile?.fullName || docModal.user.name}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {docModal.user.email} • Status: {docModal.user.creatorProfile?.onboardingStatus}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDocModal(null)}
                className="p-2 rounded-lg border border-border hover:bg-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Preview KTP */}
              {docModal.ktpUrl && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Dokumen Identitas / KTP (Ber-Watermark R2)
                    </p>
                    <a
                      href={docModal.ktpUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                    >
                      <span>Buka Tab Baru</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  {isPdfUrl(docModal.ktpUrl) ? (
                    <iframe
                      src={docModal.ktpUrl}
                      title="Preview Dokumen PDF"
                      className="w-full h-80 rounded-xl border border-border bg-white"
                    />
                  ) : (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={docModal.ktpUrl}
                      alt="Dokumen KTP"
                      className="w-full max-h-80 object-contain rounded-xl border border-border bg-muted/30"
                    />
                  )}
                </div>
              )}

              {/* Preview Surat Pendukung / Kepala Sekolah */}
              {docModal.supportingUrl && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Surat Keterangan Sekolah / Dokumen Pendukung (Ber-Watermark R2)
                    </p>
                    <a
                      href={docModal.supportingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                    >
                      <span>Buka Tab Baru</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  {isPdfUrl(docModal.supportingUrl) ? (
                    <iframe
                      src={docModal.supportingUrl}
                      title="Preview Surat Pendukung PDF"
                      className="w-full h-80 rounded-xl border border-border bg-white"
                    />
                  ) : (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={docModal.supportingUrl}
                      alt="Dokumen Pendukung"
                      className="w-full max-h-80 object-contain rounded-xl border border-border bg-muted/30"
                    />
                  )}
                </div>
              )}

              {!docModal.ktpUrl && !docModal.supportingUrl && (
                <div className="p-4 rounded-xl border border-border bg-muted/30 text-xs text-muted-foreground flex items-center gap-2">
                  <FileText className="w-4 h-4 shrink-0" />
                  <span>Belum ada file dokumen yang terunggah di R2.</span>
                </div>
              )}

              {/* Surat Persetujuan */}
              {docModal.agreementHtml && (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Surat Persetujuan ({docModal.agreementNumber})
                  </p>
                  <div
                    className="bg-white text-black rounded-xl border border-border p-4 overflow-x-auto max-h-72 overflow-y-auto"
                    dangerouslySetInnerHTML={{ __html: docModal.agreementHtml }}
                  />
                </div>
              )}
            </div>

            <div className="px-5 py-4 border-t border-border bg-muted/30 flex flex-wrap items-center justify-end gap-2">
              {["APPROVED_FOR_PAYMENT", "PAID_FILLING_FORM", "PENDING_FINAL_ACC", "ACTIVE_UNLOCKED"].includes(
                docModal.user.creatorProfile?.onboardingStatus || ""
              ) ? (
                <div className="w-full flex flex-wrap items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      Verifikasi dokumen sudah disetujui dan tidak dapat diubah lagi.
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setDocModal(null)}
                    className="px-3.5 py-2 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-semibold"
                  >
                    Tutup
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleVerifyDocs(docModal.creatorId, false)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Tolak</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleVerifyDocs(docModal.creatorId, true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand hover:bg-brand-dark text-white text-xs font-semibold"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Setujui</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
