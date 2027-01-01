"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Eye,
  Phone,
  Search,
  ShieldCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import {
  INITIAL_KONTRIBUTOR_REGISTRATIONS,
  loadKontributorRegistrations,
  saveKontributorRegistrations,
  type KontributorRegistrationItem,
  type KontributorVerifyStatus,
} from "@/lib/admin-kontributor-store";
import { TablePagination } from "@/components/portal/TablePagination";
import { api } from "@/lib/api";

const STATUS_META: Record<
  KontributorVerifyStatus,
  { label: string; badgeClass: string }
> = {
  pending: {
    label: "Menunggu Verifikasi",
    badgeClass:
      "bg-[#E6F0FA] text-brand border-sky-200 dark:bg-brand/25 dark:text-[#9AC0FF] dark:border-brand/40",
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

export default function AdminVerifikasiKontributorPage() {
  const [items, setItems] = useState<KontributorRegistrationItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | KontributorVerifyStatus>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selectedItem, setSelectedItem] =
    useState<KontributorRegistrationItem | null>(null);
  const [ktpLightboxOpen, setKtpLightboxOpen] = useState(false);
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectionNote, setRejectionNote] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    api
      .get("/admin/creator/registrations")
      .then((res) => {
        if (!Array.isArray(res.data)) return;
        const kontributorRows: KontributorRegistrationItem[] = res.data
          .filter((r: any) => r.roleTarget === "kontributor")
          .map((r: any) => {
            const status: KontributorVerifyStatus =
              r.onboardingStatus === "REJECTED"
                ? "rejected"
                : r.onboardingStatus === "APPROVED_FOR_PAYMENT" ||
                  r.onboardingStatus === "PAID_FILLING_FORM" ||
                  r.onboardingStatus === "PENDING_FINAL_ACC" ||
                  r.onboardingStatus === "ACTIVE_UNLOCKED"
                ? "approved"
                : "pending";
            return {
              id: String(r.id),
              code: `KTR-${new Date(r.createdAt || Date.now()).getFullYear()}-${String(r.id).padStart(3, "0")}`,
              fullName: r.fullName || r.user?.name || "Kontributor",
              email: r.user?.email || "-",
              whatsapp: r.phone || "-",
              ktpFileName: r.ktpDocKey ? String(r.ktpDocKey).split("/").pop() || "KTP_Kontributor" : "Belum diunggah",
              ktpPreviewUrl: "/banners/desktop.png",
              submittedAt: new Date(r.updatedAt || r.createdAt || Date.now()).toLocaleString("id-ID", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              }) + " WIB",
              status,
              rejectionNote: r.rejectionReason || undefined,
            };
          });
        setItems(kontributorRows);
      })
      .catch(() => {
        setItems([]);
      });
  }, []);

  useEffect(() => {
    if (!selectedItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (ktpLightboxOpen) {
          setKtpLightboxOpen(false);
        } else {
          setSelectedItem(null);
          setShowRejectBox(false);
          setRejectionNote("");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedItem, ktpLightboxOpen]);

  const stats = useMemo(() => {
    return {
      total: items.length,
      pending: items.filter((i) => i.status === "pending").length,
      approved: items.filter((i) => i.status === "approved").length,
      rejected: items.filter((i) => i.status === "rejected").length,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchStatus =
        statusFilter === "all" || item.status === statusFilter;
      const matchQuery =
        !q ||
        item.fullName.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.whatsapp.includes(q);
      return matchStatus && matchQuery;
    });
  }, [items, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = filteredItems.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const openModal = async (item: KontributorRegistrationItem) => {
    setSelectedItem(item);
    setKtpLightboxOpen(false);
    setShowRejectBox(false);
    setRejectionNote(item.rejectionNote || "");
    if (/^\d+$/.test(item.id)) {
      try {
        const res = await api.get(`/admin/creator/registrations/${item.id}/documents`);
        const url = res.data?.ktpUrl || res.data?.supportingUrl;
        if (url) {
          setSelectedItem((prev) => (prev && prev.id === item.id ? { ...prev, ktpPreviewUrl: url } : prev));
        }
      } catch {
        // Keep fallback preview URL
      }
    }
  };

  const closeModal = () => {
    setSelectedItem(null);
    setKtpLightboxOpen(false);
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

  const handleApprove = async (target: KontributorRegistrationItem) => {
    if (/^\d+$/.test(target.id)) {
      try {
        await api.patch(`/admin/creator/registrations/${target.id}/verify-docs`, {
          approved: true,
        });
      } catch {
        // Fallback to local state in preview mode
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
    saveKontributorRegistrations(updated);
    setFeedback(
      `Pendaftaran ${target.fullName} disetujui. Kontributor dapat melanjutkan ke tahap pembayaran.`
    );
    closeModal();
  };

  const handleReject = async (target: KontributorRegistrationItem) => {
    if (!rejectionNote.trim()) return;
    if (/^\d+$/.test(target.id)) {
      try {
        await api.patch(`/admin/creator/registrations/${target.id}/verify-docs`, {
          approved: false,
          reason: rejectionNote.trim(),
        });
      } catch {
        // Fallback to local state in preview mode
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
    saveKontributorRegistrations(updated);
    setFeedback(`Pendaftaran ${target.fullName} ditolak beserta catatan perbaikan.`);
    closeModal();
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-foreground">
            Verifikasi Register Kontributor
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Periksa data diri dan dokumen KTP pendaftar kontributor sebelum lanjut ke tahap pembayaran aktivasi.
          </p>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-sm font-medium">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 rounded-lg hover:bg-emerald-500/15"
            aria-label="Tutup notifikasi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Total Pendaftar",
            value: stats.total,
            icon: Users,
            tone: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
          },
          {
            label: "Menunggu Verifikasi",
            value: stats.pending,
            icon: Clock,
            tone: "bg-[#E6F0FA] text-brand dark:bg-brand/25 dark:text-[#9AC0FF]",
          },
          {
            label: "Disetujui",
            value: stats.approved,
            icon: ShieldCheck,
            tone: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
          },
          {
            label: "Ditolak",
            value: stats.rejected,
            icon: XCircle,
            tone: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
          },
        ].map((card) => {
          const IconComp = card.icon;
          return (
            <div
              key={card.label}
              className="bg-card border border-border rounded-2xl p-4 sm:p-5 shadow-sm flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  {card.label}
                </p>
                <p className="text-2xl font-bold text-foreground mt-1 tabular-nums">
                  {card.value}
                </p>
              </div>
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.tone}`}
              >
                <IconComp className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Table Card */}
      <section className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-foreground">
            Daftar Pendaftar
          </h2>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari nama, email, kode, no HP..."
                className="w-full sm:w-60 pl-9 pr-3 py-1.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <select
              aria-label="Filter status verifikasi"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as "all" | KontributorVerifyStatus);
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-xl border border-border bg-background text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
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
              <tr className="border-b border-border bg-muted/35 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="py-3.5 pl-5 pr-2 w-12 text-center">No</th>
                <th className="py-3.5 px-5">Nama</th>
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
                    colSpan={7}
                    className="py-10 px-5 text-center text-sm text-muted-foreground"
                  >
                    Tidak ada data pendaftar kontributor yang cocok.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((item, idx) => {
                  const meta = STATUS_META[item.status];
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-muted/30 transition-colors"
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
                          title="Periksa Dokumen KTP"
                          aria-label={`Periksa ${item.fullName}`}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-brand hover:bg-brand-dark text-white shadow-sm transition-colors"
                        >
                          <Eye className="w-4 h-4" />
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
          itemLabel="pendaftar"
        />
      </section>

      {/* Modal Review KTP Kontributor */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-lg md:max-w-4xl max-h-[92vh] overflow-y-auto md:overflow-visible bg-card border border-border rounded-3xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-border flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-base sm:text-lg font-bold text-foreground">
                  Review Data &amp; KTP Kontributor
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
                className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* 2-Column Body on Laptop (No Scroll) */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                {/* Left Column: Data Diri + Catatan Tolak */}
                <div className="md:col-span-5 flex flex-col gap-3">
                  <div className="rounded-2xl border border-border bg-muted/30 p-4 space-y-2.5 text-xs sm:text-sm">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Nama Lengkap (Sesuai KTP)
                      </p>
                      <p className="font-bold text-foreground mt-0.5">
                        {selectedItem.fullName}
                      </p>
                      <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                        {selectedItem.code} · {selectedItem.submittedAt}
                      </p>
                    </div>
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
                        href={`https://wa.me/${selectedItem.whatsapp.replace(/^0/, "62")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-brand hover:underline mt-0.5 tabular-nums"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>{selectedItem.whatsapp}</span>
                      </a>
                    </div>
                  </div>

                  {/* Existing Rejection Note */}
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

                  {/* Form Catatan Penolakan */}
                  {showRejectBox && (
                    <div className="rounded-2xl border border-rose-200 dark:border-rose-800/60 bg-rose-50/60 dark:bg-rose-950/20 p-3.5 space-y-2">
                      <label
                        htmlFor="reject-note-kontributor"
                        className="block text-xs font-bold text-foreground"
                      >
                        Alasan Penolakan (Wajib Diisi)
                      </label>
                      <textarea
                        id="reject-note-kontributor"
                        rows={3}
                        value={rejectionNote}
                        onChange={(e) => setRejectionNote(e.target.value)}
                        placeholder="Jelaskan dokumen yang perlu diperbaiki..."
                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-rose-500/25 focus:border-rose-500"
                      />
                    </div>
                  )}
                </div>

                {/* Right Column: Preview KTP */}
                <div className="md:col-span-7 space-y-2">
                  <p className="text-xs font-bold text-foreground truncate">
                    Dokumen KTP ({selectedItem.ktpFileName})
                  </p>
                  {selectedItem.ktpPreviewUrl.toLowerCase().split("?")[0].endsWith(".pdf") ? (
                    <div className="space-y-2">
                      <iframe
                        src={selectedItem.ktpPreviewUrl}
                        title={`KTP ${selectedItem.fullName}`}
                        className="w-full h-[300px] rounded-2xl border border-border bg-white"
                      />
                      <a
                        href={selectedItem.ktpPreviewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Buka PDF KTP di Tab Baru</span>
                      </a>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setKtpLightboxOpen(true)}
                      aria-label="Perbesar foto KTP"
                      className="group relative rounded-2xl overflow-hidden border border-border bg-muted/40 aspect-[16/10] max-h-[300px] w-full flex items-center justify-center cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-brand/40"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={selectedItem.ktpPreviewUrl}
                        alt={`KTP ${selectedItem.fullName}`}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </button>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-border">
                {selectedItem.status === "approved" ? (
                  <div className="w-full flex flex-wrap items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        Verifikasi sudah disetujui (lanjut ke tahap pembayaran) dan tidak dapat diubah lagi.
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedItem(null)}
                      className="px-4 py-2 rounded-xl bg-muted hover:bg-muted/80 text-sm font-semibold text-foreground"
                    >
                      Tutup
                    </button>
                  </div>
                ) : !showRejectBox ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowRejectBox(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold shadow-sm transition-colors"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Tolak</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApprove(selectedItem)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Setujui Verifikasi</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowRejectBox(false)}
                      className="px-4 py-2 rounded-xl bg-muted hover:bg-muted/80 text-sm font-semibold text-foreground"
                    >
                      Kembali
                    </button>
                    <button
                      type="button"
                      disabled={!rejectionNote.trim()}
                      onClick={() => handleReject(selectedItem)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Konfirmasi Tolak</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Floating Full Preview KTP */}
      {selectedItem && ktpLightboxOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 sm:p-8 animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview penuh KTP ${selectedItem.fullName}`}
          onClick={() => setKtpLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setKtpLightboxOpen(false)}
            aria-label="Tutup preview KTP"
            className="fixed top-4 right-4 sm:top-6 sm:right-6 inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div
            className="relative max-w-5xl w-full max-h-[88vh] flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selectedItem.ktpPreviewUrl}
              alt={`KTP ${selectedItem.fullName}`}
              className="max-h-[80vh] w-auto max-w-full rounded-2xl object-contain shadow-2xl border border-white/15 bg-black/40"
            />
            <p className="text-xs sm:text-sm text-white/85 font-medium">
              {selectedItem.fullName} · {selectedItem.ktpFileName}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
