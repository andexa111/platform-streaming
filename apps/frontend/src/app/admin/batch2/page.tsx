"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  FileText,
  Film,
  RefreshCw,
  ShieldCheck,
  Star,
  Unlock,
  X,
  XCircle,
} from "lucide-react";
import { api } from "@/lib/api";

type ActiveTab = "registrations" | "kontributor-films" | "peserta-kurasi";

export default function AdminBatch2TestingPage() {
  const [tab, setTab] = useState<ActiveTab>("registrations");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Tab 1: Registrations
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [docModal, setDocModal] = useState<{
    creatorName: string;
    agreementNumber?: string;
    agreementHtml?: string;
    ktpUrl?: string | null;
    supportingUrl?: string | null;
  } | null>(null);

  // Tab 2: Kontributor submissions
  const [kontributorSubs, setKontributorSubs] = useState<any[]>([]);

  // Tab 3: Peserta curator submissions
  const [pesertaSubs, setPesertaSubs] = useState<any[]>([]);
  const [scoreInputs, setScoreInputs] = useState<
    Record<
      number,
      {
        predicate: "kurang_baik" | "cukup" | "baik" | "baik_sekali";
        score: number;
        notes: string;
      }
    >
  >({});

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [regRes, konRes, pesRes] = await Promise.all([
        api.get("/admin/creator/registrations").catch(() => ({ data: [] })),
        api.get("/admin/creator/submissions").catch(() => ({ data: [] })),
        api.get("/curator/submissions").catch(() => ({ data: [] })),
      ]);
      setRegistrations(Array.isArray(regRes.data) ? regRes.data : []);
      setKontributorSubs(Array.isArray(konRes.data) ? konRes.data : []);
      setPesertaSubs(Array.isArray(pesRes.data) ? pesRes.data : []);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Gagal memuat data Batch 2.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const handleOpenDocs = async (reg: any) => {
    setError(null);
    try {
      const res = await api.get(`/admin/creator/registrations/${reg.id}/documents`);
      setDocModal({
        creatorName: reg.fullName || reg.user?.name || "Pendaftar",
        agreementNumber: res.data?.agreementNumber,
        agreementHtml: res.data?.agreementHtml,
        ktpUrl: res.data?.ktpUrl,
        supportingUrl: res.data?.supportingUrl,
      });
    } catch (err: any) {
      setError(err?.response?.data?.message || "Gagal mengambil dokumen presigned R2.");
    }
  };

  const handleVerifyDocs = async (id: number, approved: boolean) => {
    setError(null);
    let reason: string | undefined;
    if (!approved) {
      const input = window.prompt("Masukkan alasan penolakan berkas:", "Dokumen belum jelas / tidak sesuai.");
      if (input === null) return;
      reason = input;
    }
    try {
      await api.patch(`/admin/creator/registrations/${id}/verify-docs`, {
        approved,
        reason,
      });
      showToast(
        approved
          ? "Berkas disetujui! Status user kini APPROVED_FOR_PAYMENT (lanjut ke pembayaran)."
          : "Berkas ditolak dan notifikasi dikirim ke user."
      );
      fetchAll();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Gagal memproses verifikasi berkas.");
    }
  };

  const handleSimulatePaidUnlock = async (id: number) => {
    setError(null);
    try {
      await api.patch(`/admin/creator/registrations/${id}/final-approve`, {
        approved: true,
      });
      showToast("Akun berhasil di-unlock (ACTIVE_UNLOCKED) untuk keperluan testing!");
      fetchAll();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Gagal meng-unlock akun.");
    }
  };

  const handleReviewKontributorFilm = async (id: number, action: "ACCEPT" | "REVISION_REQUIRED") => {
    setError(null);
    let note: string | undefined;
    if (action === "REVISION_REQUIRED") {
      const input = window.prompt("Catatan revisi untuk Kontributor:", "Mohon perbaiki link Google Drive / kelengkapan sinopsis.");
      if (input === null) return;
      note = input;
    }
    try {
      await api.patch(`/admin/creator/submissions/${id}/review`, {
        action,
        note,
      });
      showToast(action === "ACCEPT" ? "Film Kontributor di-ACC!" : "Permintaan revisi dikirim ke Kontributor.");
      fetchAll();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Gagal memproses review film.");
    }
  };

  const handleAssessPesertaFilm = async (submissionId: number) => {
    setError(null);
    const current = scoreInputs[submissionId] || {
      predicate: "baik",
      score: 85,
      notes: "",
    };
    try {
      await api.post(`/curator/submissions/${submissionId}/assess`, {
        predicate: current.predicate,
        score: Number(current.score),
        notes: current.notes || undefined,
      });
      showToast("Penilaian kurator berhasil disimpan!");
      fetchAll();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Gagal menyimpan skor kurasi.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-500 mb-1.5">
            Panel Testing Sementara (Menunggu UI Final FE)
          </span>
          <h1 className="text-2xl font-bold text-foreground">
            Admin Testing — Batch 2 (Kontributor, Peserta &amp; Kurator)
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Satu menu gabungan untuk menguji verifikasi berkas PDF/KTP ber-watermark, unlock akun, review film Kontributor, dan penilaian Kurator FFAB.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchAll}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground transition-colors self-start"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh Data</span>
        </button>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 text-xs sm:text-sm font-medium">
          {notice}
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-500 text-xs sm:text-sm font-medium">
          {error}
        </div>
      )}

      {/* Role Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        <button
          type="button"
          onClick={() => setTab("registrations")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
            tab === "registrations"
              ? "bg-brand text-white"
              : "bg-card border border-border text-muted-foreground hover:text-foreground"
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>1. Admin Verifikasi Pendaftar ({registrations.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setTab("kontributor-films")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
            tab === "kontributor-films"
              ? "bg-brand text-white"
              : "bg-card border border-border text-muted-foreground hover:text-foreground"
          }`}
        >
          <Film className="w-4 h-4" />
          <span>2. Admin Film Kontributor ({kontributorSubs.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setTab("peserta-kurasi")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
            tab === "peserta-kurasi"
              ? "bg-brand text-white"
              : "bg-card border border-border text-muted-foreground hover:text-foreground"
          }`}
        >
          <Star className="w-4 h-4" />
          <span>3. Admin Peserta / Kurator FFAB ({pesertaSubs.length})</span>
        </button>
      </div>

      {/* TAB 1: VERIFIKASI PENDAFTAR */}
      {tab === "registrations" && (
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="p-4">Pendaftar</th>
                  <th className="p-4">Kategori</th>
                  <th className="p-4">Status Onboarding</th>
                  <th className="p-4">Berkas &amp; Surat</th>
                  <th className="p-4 text-right">Aksi Testing Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {registrations.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-muted-foreground">
                      Belum ada pendaftar Kontributor / Peserta.
                    </td>
                  </tr>
                ) : (
                  registrations.map((reg) => (
                    <tr key={reg.id} className="hover:bg-muted/20">
                      <td className="p-4">
                        <p className="font-bold text-foreground">{reg.fullName || reg.user?.name}</p>
                        <p className="text-xs text-muted-foreground">{reg.user?.email}</p>
                        <p className="text-xs text-muted-foreground">{reg.phone}</p>
                        {reg.schoolName && (
                          <p className="text-xs text-sky-500 mt-0.5">Sekolah: {reg.schoolName}</p>
                        )}
                      </td>
                      <td className="p-4">
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-muted text-foreground">
                          {reg.roleTarget}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-brand/10 text-brand">
                          {reg.onboardingStatus}
                        </span>
                      </td>
                      <td className="p-4">
                        <button
                          type="button"
                          onClick={() => handleOpenDocs(reg)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-muted text-xs font-semibold"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Lihat PDF/KTP &amp; Surat</span>
                        </button>
                      </td>
                      <td className="p-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleVerifyDocs(reg.id, true)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>ACC Berkas</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVerifyDocs(reg.id, false)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Tolak</span>
                        </button>
                        {reg.onboardingStatus !== "ACTIVE_UNLOCKED" && (
                          <button
                            type="button"
                            onClick={() => handleSimulatePaidUnlock(reg.id)}
                            title="Bypass pembayaran untuk testing dashboard unlocked"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
                          >
                            <Unlock className="w-3.5 h-3.5" />
                            <span>Simulasi Paid/Unlock</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: FILM KONTRIBUTOR */}
      {tab === "kontributor-films" && (
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="p-4">Judul Film</th>
                  <th className="p-4">Kontributor</th>
                  <th className="p-4">Link Drive &amp; Poster</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Aksi Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {kontributorSubs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-muted-foreground">
                      Belum ada pengajuan film dari Kontributor.
                    </td>
                  </tr>
                ) : (
                  kontributorSubs.map((sub) => (
                    <tr key={sub.id} className="hover:bg-muted/20">
                      <td className="p-4">
                        <p className="font-bold text-foreground">{sub.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {sub.genre || "-"} • {sub.durationMinutes || 0} menit
                        </p>
                      </td>
                      <td className="p-4">
                        <p className="font-semibold">{sub.creator?.fullName || sub.creator?.user?.name}</p>
                        <p className="text-xs text-muted-foreground">{sub.creator?.user?.email}</p>
                      </td>
                      <td className="p-4 space-x-2">
                        {sub.gdriveUrl && (
                          <a
                            href={sub.gdriveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Video Drive</span>
                          </a>
                        )}
                        {sub.posterUrl && (
                          <a
                            href={sub.posterUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500 hover:underline"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Poster R2</span>
                          </a>
                        )}
                      </td>
                      <td className="p-4">
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-muted">
                          {sub.status}
                        </span>
                      </td>
                      <td className="p-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleReviewKontributorFilm(sub.id, "ACCEPT")}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          ACC Film
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReviewKontributorFilm(sub.id, "REVISION_REQUIRED")}
                          className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
                        >
                          Minta Revisi
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: KURASI FILM PESERTA */}
      {tab === "peserta-kurasi" && (
        <div className="space-y-4">
          {pesertaSubs.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
              Belum ada pengajuan film dari Peserta FFAB.
            </div>
          ) : (
            pesertaSubs.map((sub: any) => {
              const input = scoreInputs[sub.id] || {
                predicate: "baik",
                score: 85,
                notes: "",
              };
              return (
                <div
                  key={sub.id}
                  className="rounded-2xl border border-border bg-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-base text-foreground">{sub.title}</h3>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-brand/10 text-brand">
                        {sub.status}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Peserta: <strong>{sub.creator?.fullName || sub.creator?.user?.name}</strong> •{" "}
                      {sub.genre || "Fiksi"} • {sub.durationMinutes || 0} menit
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Total Skor Kurator Saat Ini:{" "}
                      <strong className="text-foreground">
                        {sub.totalScore ?? 0} / 400
                      </strong>{" "}
                      ({sub.assessmentsCount ?? sub.assessments?.length ?? 0}/4 Kurator menilai)
                    </p>
                    <div className="flex items-center gap-3 pt-1">
                      {sub.gdriveUrl && (
                        <a
                          href={sub.gdriveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Tonton Link Google Drive</span>
                        </a>
                      )}
                      {sub.posterUrl && (
                        <a
                          href={sub.posterUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500 hover:underline"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Lihat Poster R2</span>
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={input.predicate}
                      onChange={(e) =>
                        setScoreInputs((prev) => ({
                          ...prev,
                          [sub.id]: {
                            ...input,
                            predicate: e.target.value as any,
                          },
                        }))
                      }
                      className="h-9 px-3 rounded-lg border border-border bg-background text-xs font-semibold"
                    >
                      <option value="kurang_baik">Kurang Baik</option>
                      <option value="cukup">Cukup</option>
                      <option value="baik">Baik</option>
                      <option value="baik_sekali">Baik Sekali</option>
                    </select>

                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={input.score}
                      onChange={(e) =>
                        setScoreInputs((prev) => ({
                          ...prev,
                          [sub.id]: {
                            ...input,
                            score: Number(e.target.value),
                          },
                        }))
                      }
                      placeholder="Skor 0-100"
                      className="w-24 h-9 px-3 rounded-lg border border-border bg-background text-xs font-semibold"
                    />

                    <input
                      type="text"
                      value={input.notes}
                      onChange={(e) =>
                        setScoreInputs((prev) => ({
                          ...prev,
                          [sub.id]: {
                            ...input,
                            notes: e.target.value,
                          },
                        }))
                      }
                      placeholder="Catatan kurator..."
                      className="w-44 h-9 px-3 rounded-lg border border-border bg-background text-xs"
                    />

                    <button
                      type="button"
                      onClick={() => handleAssessPesertaFilm(sub.id)}
                      className="h-9 px-4 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-semibold"
                    >
                      Simpan Nilai
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Modal Dokumen & Surat Persetujuan */}
      {docModal && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setDocModal(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[88vh] rounded-2xl border border-border bg-background shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-muted/40">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-foreground">
                  Berkas Verifikasi — {docModal.creatorName}
                </h3>
                <p className="text-xs text-muted-foreground">
                  Presigned URL privat R2 (berlaku 5 menit, sudah ber-watermark SINEA.ID)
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
              <div className="flex flex-wrap gap-3">
                {docModal.ktpUrl ? (
                  <a
                    href={docModal.ktpUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand text-white text-xs font-semibold hover:bg-brand-dark"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Buka Dokumen KTP / PDF (R2 Privat)</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <span className="text-xs text-muted-foreground">Tidak ada file KTP.</span>
                )}

                {docModal.supportingUrl && (
                  <a
                    href={docModal.supportingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Buka Surat Keterangan Kepala Sekolah (R2 Privat)</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              {docModal.agreementHtml && (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Surat Persetujuan ({docModal.agreementNumber})
                  </p>
                  <div
                    className="bg-white text-black rounded-xl border border-border p-4 overflow-x-auto"
                    dangerouslySetInnerHTML={{ __html: docModal.agreementHtml }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

