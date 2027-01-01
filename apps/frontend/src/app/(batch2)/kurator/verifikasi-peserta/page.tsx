"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Eye,
  Phone,
  Search,
  X,
  XCircle,
} from "lucide-react";
import {
  INITIAL_PESERTA_REGISTRATIONS,
  KURATOR_STATE_EVENT,
  loadPesertaRegistrations,
  savePesertaRegistrations,
  type PesertaRegistrationItem,
  type PesertaTrack,
  type PesertaVerifyStatus,
} from "@/lib/kurator-store";
import { TablePagination } from "@/components/portal/TablePagination";
import { api } from "@/lib/api";

const STATUS_META: Record<
  PesertaVerifyStatus,
  { label: string; badgeClass: string }
> = {
  pending: {
    label: "Menunggu Verifikasi",
    badgeClass:
      "bg-peserta/10 text-peserta border-peserta/25 dark:bg-peserta/25 dark:text-sky-200 dark:border-peserta/40",
  },
  approved: {
    label: "Disetujui",
    badgeClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60",
  },
  rejected: {
    label: "Ditolak",
    badgeClass:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60",
  },
};

export default function KuratorVerifikasiPesertaPage() {
  const [items, setItems] = useState<PesertaRegistrationItem[]>(
    INITIAL_PESERTA_REGISTRATIONS
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | PesertaVerifyStatus>(
    "all"
  );
  const [trackFilter, setTrackFilter] = useState<"all" | PesertaTrack>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selectedItem, setSelectedItem] =
    useState<PesertaRegistrationItem | null>(null);
  const [docLightboxOpen, setDocLightboxOpen] = useState(false);
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectionNote, setRejectionNote] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setItems(loadPesertaRegistrations());

    api
      .get("/admin/creator/registrations")
      .then((res) => {
        if (!Array.isArray(res.data)) {
          sync();
          return;
        }
        const pesertaRows: PesertaRegistrationItem[] = res.data
          .filter(
            (r: any) =>
              r.roleTarget === "peserta_umum" || r.roleTarget === "peserta_pelajar"
          )
          .map((r: any) => {
            const track: PesertaTrack =
              r.roleTarget === "peserta_pelajar" ? "pelajar" : "umum";
            const status: PesertaVerifyStatus =
              r.onboardingStatus === "REJECTED"
                ? "rejected"
                : r.onboardingStatus === "APPROVED_FOR_PAYMENT" ||
                  r.onboardingStatus === "PAID_FILLING_FORM" ||
                  r.onboardingStatus === "PENDING_FINAL_ACC" ||
                  r.onboardingStatus === "ACTIVE_UNLOCKED"
                ? "approved"
                : "pending";
            const rawDocKey = r.supportingDocKey || r.ktpDocKey || "";
            return {
              id: String(r.id),
              code: `PST-${new Date(r.createdAt || Date.now()).getFullYear()}-${String(r.id).padStart(3, "0")}`,
              fullName: r.fullName || r.user?.name || "Peserta",
              email: r.user?.email || "-",
              whatsapp: r.phone || "-",
              track,
              institution: r.schoolName || undefined,
              documentLabel: track === "pelajar" ? "Surat Kepala Sekolah" : "KTP",
              documentFileName: rawDocKey
                ? String(rawDocKey).split("/").pop() || "Dokumen_Peserta"
                : "Belum diunggah",
              documentPreviewUrl: "/banners/desktop.png",
              submittedAt:
                new Date(r.updatedAt || r.createdAt || Date.now()).toLocaleString(
                  "id-ID",
                  {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  }
                ) + " WIB",
              status,
              rejectionNote: r.rejectionReason || undefined,
            };
          });
        if (pesertaRows.length > 0) {
          setItems(pesertaRows);
          return;
        }
        sync();
      })
      .catch(() => {
        sync();
      });

    window.addEventListener(KURATOR_STATE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(KURATOR_STATE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    if (!selectedItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (docLightboxOpen) {
          setDocLightboxOpen(false);
        } else {
          setSelectedItem(null);
          setShowRejectBox(false);
          setRejectionNote("");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedItem, docLightboxOpen]);

  const stats = useMemo(
    () => ({
      total: items.length,
      pending: items.filter((i) => i.status === "pending").length,
      approved: items.filter((i) => i.status === "approved").length,
      rejected: items.filter((i) => i.status === "rejected").length,
    }),
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchStatus =
        statusFilter === "all" || item.status === statusFilter;
      const matchTrack = trackFilter === "all" || item.track === trackFilter;
      const matchQuery =
        !q ||
        item.fullName.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.whatsapp.includes(q) ||
        (item.institution || "").toLowerCase().includes(q);
      return matchStatus && matchTrack && matchQuery;
    });
  }, [items, searchQuery, statusFilter, trackFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = filteredItems.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const openModal = async (item: PesertaRegistrationItem) => {
    setSelectedItem(item);
    setDocLightboxOpen(false);
    setShowRejectBox(false);
    setRejectionNote(item.rejectionNote || "");
    if (/^\d+$/.test(item.id)) {
      try {
        const res = await api.get(`/admin/creator/registrations/${item.id}/documents`);
        const url =
          item.track === "pelajar"
            ? res.data?.supportingUrl || res.data?.ktpUrl
            : res.data?.ktpUrl || res.data?.supportingUrl;
        if (url) {
          setSelectedItem((prev) =>
            prev && prev.id === item.id ? { ...prev, documentPreviewUrl: url } : prev
          );
        }
      } catch {
        // Keep fallback preview URL
      }
    }
  };

  const closeModal = () => {
    setSelectedItem(null);
    setDocLightboxOpen(false);
    setShowRejectBox(false);
    setRejectionNote("");
  };

  const nowWib = () =>
    new Date().toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }) + " WIB";

  const handleApprove = async (target: PesertaRegistrationItem) => {
    if (/^\d+$/.test(target.id)) {
      try {
        await api.patch(`/admin/creator/registrations/${target.id}/verify-docs`, {
          approved: true,
        });
      } catch {
        // Fallback to local preview state
      }
    }
    const updated = items.map((item) =>
      item.id === target.id
        ? {
            ...item,
            status: "approved" as const,
            rejectionNote: undefined,
            reviewedAt: nowWib(),
          }
        : item
    );
    setItems(updated);
    savePesertaRegistrations(updated);
    setFeedback(
      `Pendaftaran ${target.fullName} disetujui. Peserta dapat melanjutkan ke tahap pembayaran.`
    );
    closeModal();
  };

  const handleReject = async (target: PesertaRegistrationItem) => {
    if (!rejectionNote.trim()) return;
    if (/^\d+$/.test(target.id)) {
      try {
        await api.patch(`/admin/creator/registrations/${target.id}/verify-docs`, {
          approved: false,
          reason: rejectionNote.trim(),
        });
      } catch {
        // Fallback to local preview state
      }
    }
    const updated = items.map((item) =>
      item.id === target.id
        ? {
            ...item,
            status: "rejected" as const,
            rejectionNote: rejectionNote.trim(),
            reviewedAt: nowWib(),
          }
        : item
    );
    setItems(updated);
    savePesertaRegistrations(updated);
    setFeedback(
      `Pendaftaran ${target.fullName} ditolak beserta catatan perbaikan.`
    );
    closeModal();
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-foreground">
          Verifikasi Register Peserta
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Periksa data pendaftaran dan dokumen KTP (Umum) atau Surat Kepala Sekolah (Pelajar) sebelum peserta masuk ke tahap pembayaran.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-sm font-medium"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 rounded-lg hover:bg-emerald-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            aria-label="Tutup notifikasi"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Minimalist Divided Summary Strip */}
      <section
        aria-label="Ringkasan verifikasi peserta"
        className="bg-card border border-border rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-border"
      >
        {[
          { label: "Total Pendaftar", value: stats.total },
          { label: "Menunggu Verifikasi", value: stats.pending },
          { label: "Disetujui", value: stats.approved },
          { label: "Ditolak", value: stats.rejected },
        ].map((stat) => (
          <div key={stat.label} className="p-4 sm:p-5">
            <p className="text-xs font-medium text-muted-foreground">
              {stat.label}
            </p>
            <p className="text-2xl font-bold text-foreground mt-1 tabular-nums">
              {stat.value}
            </p>
          </div>
        ))}
      </section>

      {/* Table Card */}
      <section className="bg-card border border-border rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-foreground">
            Daftar Pendaftar Peserta
          </h2>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative">
              <Search
                className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                aria-label="Cari nama, email, kode, atau nomor HP peserta"
                placeholder="Cari nama, email, kode, no HP..."
                className="w-full sm:w-56 pl-9 pr-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-peserta/30 focus:border-peserta"
              />
            </div>

            <select
              aria-label="Filter jalur peserta"
              value={trackFilter}
              onChange={(e) => {
                setTrackFilter(e.target.value as "all" | PesertaTrack);
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl border border-border bg-background text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-peserta/30 focus:border-peserta"
            >
              <option value="all">Semua Jalur</option>
              <option value="umum">Umum</option>
              <option value="pelajar">Pelajar</option>
            </select>

            <select
              aria-label="Filter status verifikasi"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as "all" | PesertaVerifyStatus);
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl border border-border bg-background text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-peserta/30 focus:border-peserta"
            >
              <option value="all">Semua Status</option>
              <option value="pending">Menunggu Verifikasi</option>
              <option value="approved">Disetujui</option>
              <option value="rejected">Ditolak</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/30 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="py-3.5 pl-5 pr-2 w-12 text-center">No</th>
                <th className="py-3.5 px-5">Nama</th>
                <th className="py-3.5 px-4">Jalur</th>
                <th className="py-3.5 px-4">Email</th>
                <th className="py-3.5 px-4">No HP</th>
                <th className="py-3.5 px-4">Tanggal</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {paginatedItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-10 px-5 text-center text-sm text-muted-foreground"
                  >
                    Tidak ada pendaftar peserta yang sesuai dengan filter saat ini. Ubah kata kunci atau reset filter untuk melihat semua pendaftar.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((item, idx) => {
                  const meta = STATUS_META[item.status];
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-muted/25 transition-colors"
                    >
                      <td className="py-4 pl-5 pr-2 text-center text-xs font-semibold text-muted-foreground tabular-nums">
                        {(safePage - 1) * pageSize + idx + 1}
                      </td>
                      <td className="py-4 px-5">
                        <p className="font-bold text-foreground">
                          {item.fullName}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                          {item.code}
                        </p>
                      </td>
                      <td className="py-4 px-4">
                        <p className="text-xs font-semibold text-foreground">
                          {item.track === "pelajar" ? "Pelajar" : "Umum"}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {item.documentLabel}
                        </p>
                      </td>
                      <td className="py-4 px-4 text-xs sm:text-sm text-foreground break-all">
                        {item.email}
                      </td>
                      <td className="py-4 px-4 text-xs sm:text-sm font-medium text-foreground tabular-nums whitespace-nowrap">
                        {item.whatsapp}
                      </td>
                      <td className="py-4 px-4 text-xs text-muted-foreground whitespace-nowrap">
                        {item.submittedAt}
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => openModal(item)}
                          title={`Periksa ${item.documentLabel}`}
                          aria-label={`Periksa data ${item.fullName}`}
                          className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-peserta hover:bg-peserta-dark text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-peserta"
                        >
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          currentPage={safePage}
          totalItems={filteredItems.length}
          pageSize={pageSize}
          pageSizeOptions={[10, 15, 30, 50]}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
          onPageChange={setPage}
          accent="peserta"
          itemLabel="pendaftar"
        />
      </section>

      {/* Modal Review 2 Kolom (Tanpa Scroll di Laptop) */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-peserta-modal-title"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-lg md:max-w-4xl max-h-[92vh] overflow-y-auto md:overflow-visible bg-card border border-border rounded-3xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-border flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2
                  id="review-peserta-modal-title"
                  className="text-base sm:text-lg font-bold text-foreground"
                >
                  Review Data Peserta ({selectedItem.track === "pelajar" ? "Pelajar" : "Umum"})
                </h2>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                    STATUS_META[selectedItem.status].badgeClass
                  }`}
                >
                  {STATUS_META[selectedItem.status].label}
                </span>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Tutup modal"
                className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-peserta"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                {/* Left Column: Data Peserta + Catatan Tolak */}
                <div className="md:col-span-5 flex flex-col gap-3">
                  <div className="rounded-2xl border border-border bg-muted/25 p-4 space-y-2.5 text-xs sm:text-sm">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Nama Lengkap
                      </p>
                      <p className="font-bold text-foreground mt-0.5">
                        {selectedItem.fullName}
                      </p>
                      <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                        {selectedItem.code} · {selectedItem.submittedAt}
                      </p>
                    </div>

                    {selectedItem.track === "pelajar" &&
                      selectedItem.institution && (
                        <div className="border-t border-border/70 pt-2.5">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Asal Sekolah / Institusi
                          </p>
                          <p className="font-semibold text-foreground mt-0.5">
                            {selectedItem.institution}
                          </p>
                        </div>
                      )}

                    <div className="border-t border-border/70 pt-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Email
                      </p>
                      <p className="font-medium text-foreground mt-0.5 break-all">
                        {selectedItem.email}
                      </p>
                    </div>

                    <div className="border-t border-border/70 pt-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Nomor WhatsApp
                      </p>
                      <a
                        href={`https://wa.me/${selectedItem.whatsapp.replace(
                          /^0/,
                          "62"
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-semibold text-peserta dark:text-sky-300 hover:underline mt-0.5 tabular-nums"
                      >
                        <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{selectedItem.whatsapp}</span>
                      </a>
                    </div>
                  </div>

                  {selectedItem.status === "rejected" &&
                    selectedItem.rejectionNote &&
                    !showRejectBox && (
                      <div className="rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-300">
                        <p className="font-bold">Catatan Penolakan:</p>
                        <p className="mt-1 leading-relaxed">
                          {selectedItem.rejectionNote}
                        </p>
                      </div>
                    )}

                  {showRejectBox && (
                    <div className="rounded-2xl border border-rose-200 dark:border-rose-800/60 bg-rose-50/60 dark:bg-rose-950/20 p-3.5 space-y-2">
                      <label
                        htmlFor="reject-note-peserta"
                        className="block text-xs font-bold text-foreground"
                      >
                        Alasan Penolakan (Wajib Diisi)
                      </label>
                      <textarea
                        id="reject-note-peserta"
                        rows={3}
                        value={rejectionNote}
                        onChange={(e) => setRejectionNote(e.target.value)}
                        placeholder="Tuliskan dokumen atau data yang perlu diperbaiki peserta..."
                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-rose-500/25 focus:border-rose-500"
                      />
                    </div>
                  )}
                </div>

                {/* Right Column: Preview Dokumen (KTP / Surat Sekolah) */}
                <div className="md:col-span-7 space-y-2">
                  <p className="text-xs font-bold text-foreground truncate">
                    {selectedItem.documentLabel} ({selectedItem.documentFileName})
                  </p>
                  {selectedItem.documentPreviewUrl.toLowerCase().split("?")[0].endsWith(".pdf") ? (
                    <div className="space-y-2">
                      <iframe
                        src={selectedItem.documentPreviewUrl}
                        title={`${selectedItem.documentLabel} ${selectedItem.fullName}`}
                        className="w-full h-[300px] rounded-2xl border border-border bg-white"
                      />
                      <a
                        href={selectedItem.documentPreviewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-peserta hover:underline"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Buka PDF Dokumen di Tab Baru</span>
                      </a>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setDocLightboxOpen(true)}
                      aria-label={`Lihat penuh ${selectedItem.documentLabel} ${selectedItem.fullName}`}
                      className="group relative rounded-2xl overflow-hidden border border-border bg-muted/40 aspect-[16/10] max-h-[300px] w-full flex items-center justify-center cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-peserta"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={selectedItem.documentPreviewUrl}
                        alt={`${selectedItem.documentLabel} ${selectedItem.fullName}`}
                        className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                    </button>
                  )}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-border">
                {selectedItem.status === "approved" ? (
                  <div className="w-full flex flex-wrap items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        Verifikasi sudah disetujui (lanjut ke tahap pembayaran) dan tidak dapat diubah lagi.
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedItem(null)}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-muted hover:bg-muted/80 text-sm font-semibold text-foreground"
                    >
                      Tutup
                    </button>
                  </div>
                ) : !showRejectBox ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowRejectBox(true)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
                    >
                      <XCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Tolak</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApprove(selectedItem)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>Setujui Verifikasi</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowRejectBox(false)}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-muted hover:bg-muted/80 text-sm font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-peserta"
                    >
                      Kembali
                    </button>
                    <button
                      type="button"
                      disabled={!rejectionNote.trim()}
                      onClick={() => handleReject(selectedItem)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
                    >
                      <XCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Konfirmasi Tolak</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Floating Full Preview Dokumen */}
      {selectedItem && docLightboxOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview penuh ${selectedItem.documentLabel} ${selectedItem.fullName}`}
          onClick={() => setDocLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setDocLightboxOpen(false)}
            aria-label="Tutup preview dokumen"
            className="fixed top-4 right-4 sm:top-6 sm:right-6 inline-flex items-center justify-center w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>

          <div
            className="relative max-w-5xl w-full max-h-[88vh] flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selectedItem.documentPreviewUrl}
              alt={`${selectedItem.documentLabel} ${selectedItem.fullName}`}
              className="max-h-[80vh] w-auto max-w-full rounded-2xl object-contain border border-white/15 bg-black/40"
            />
            <p className="text-xs sm:text-sm text-white/85 font-medium">
              {selectedItem.fullName} · {selectedItem.documentFileName}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
