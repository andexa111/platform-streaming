"use client";

import React, { useCallback, useEffect, useState } from "react";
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
  portal: "kontributor" | "peserta";
}

function isPdfUrl(url?: string | null): boolean {
  if (!url) return false;
  return url.toLowerCase().split("?")[0].endsWith(".pdf");
}

export function ManualAccessManager({ portal }: ManualAccessManagerProps) {
  const isPeserta = portal === "peserta";
  const [users, setUsers] = useState<ManualAccessUserRow[]>([]);
  const [search, setSearch] = useState("");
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
    const roleTarget: RoleTarget = isPeserta
      ? u.creatorProfile?.roleTarget === "peserta_pelajar" || u.role === "peserta_pelajar"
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
            {isPeserta
              ? "Akses Manual Peserta FFAB"
              : "Akses Manual Kontributor Sinea"}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            {isPeserta
              ? "Periksa dokumen (KTP / Surat Sekolah) lalu setujui atau buka akses Peserta Umum / Pelajar secara manual."
              : "Periksa dokumen KTP & surat persetujuan lalu setujui atau buka akses Kontributor secara manual."}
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
                <th className="p-4">Dokumen &amp; Surat</th>
                <th className="p-4">{isPeserta ? "Jalur Peserta" : "Role Akses"}</th>
                <th className="p-4 text-right">Aksi Manual</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-muted-foreground">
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
                        {cp?.schoolName && (
                          <p className="text-xs text-sky-500">Sekolah: {cp.schoolName}</p>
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
                        {isPeserta ? (
                          cp?.roleTarget === "peserta_pelajar" || u.role === "peserta_pelajar" ? (
                            <span className="inline-flex items-center px-3 py-1.5 rounded-lg bg-peserta/10 text-peserta text-xs font-semibold">
                              Peserta Pelajar
                            </span>
                          ) : cp?.roleTarget === "peserta_umum" || u.role === "peserta_umum" ? (
                            <span className="inline-flex items-center px-3 py-1.5 rounded-lg bg-peserta/10 text-peserta text-xs font-semibold">
                              Peserta Umum
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-3 py-1.5 rounded-lg bg-muted text-muted-foreground text-xs font-semibold">
                              Belum Pilih Jalur
                            </span>
                          )
                        ) : (
                          <span className="inline-flex items-center px-3 py-1.5 rounded-lg bg-brand/10 text-brand text-xs font-semibold">
                            Kontributor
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
