"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Eye, Film, Lock, Pencil, Search, X } from "lucide-react";
import {
  PESERTA_SUBMISSION_ITEMS,
  type PesertaSubmissionItem,
  type PesertaSubmissionStatus,
} from "@/lib/peserta-submissions";
import { TablePagination } from "@/components/portal/TablePagination";
import { api } from "@/lib/api";

function getStatusPillClass(_status: PesertaSubmissionStatus): string {
  return "bg-[#E6F0FA] text-peserta border-sky-200 dark:bg-peserta/25 dark:text-[#9AC0FF] dark:border-peserta/40";
}

interface EditableSubmissionItem extends PesertaSubmissionItem {
  rawStatus?: string;
  isLocked?: boolean;
}

export default function PesertaHistoryPage() {
  const [items, setItems] = useState<EditableSubmissionItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 5;

  const [editingItem, setEditingItem] = useState<EditableSubmissionItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editSynopsis, setEditSynopsis] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    api
      .get("/creator/submissions/history")
      .then((res) => {
        if (!Array.isArray(res.data)) return;
        const mapped: EditableSubmissionItem[] = res.data.map((s: any) => {
          const formattedDate = new Date(s.submittedAt).toLocaleDateString("id-ID", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          });
          const rawStatus = s.status || "SUBMITTED";
          const isLocked =
            rawStatus === "ACCEPTED" ||
            rawStatus === "PUBLISHED" ||
            rawStatus === "REJECTED";
          const status: PesertaSubmissionStatus = "submitted";
          const statusLabel =
            rawStatus === "ACCEPTED" || rawStatus === "PUBLISHED"
              ? "Lolos Kurasi"
              : rawStatus === "REJECTED"
                ? "Ditolak"
                : "Submitted";
          const logs = Array.isArray(s.logs) && s.logs.length > 0
            ? s.logs
            : [
                {
                  id: `plog-${s.id}-sub`,
                  type: "submitted" as const,
                  label: "Submitted",
                  date: formattedDate,
                  description:
                    "Film berhasil disubmit dan otomatis masuk tahap penilaian kurasi festival.",
                },
              ];
          return {
            id: String(s.id),
            code: `PES-${new Date(s.submittedAt).getFullYear()}-${String(s.id).padStart(4, "0")}`,
            title: s.title,
            genre: s.genre || "Fiksi",
            durationMinutes: s.durationMinutes || 0,
            submittedDate: formattedDate,
            status,
            statusLabel,
            rawStatus,
            isLocked,
            completeness: typeof s.completeness === "number" ? s.completeness : 90,
            synopsis: s.synopsis || "",
            director: s.director || "-",
            fileName: s.gdriveUrl || "-",
            logs,
          };
        });
        setItems(mapped);
      })
      .catch(() => {
        // Fallback to mock items in preview mode
      });
  }, []);

  const openEditModal = (item: EditableSubmissionItem) => {
    setEditingItem(item);
    setEditTitle(item.title);
    setEditSynopsis(item.synopsis || "");
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || editingItem.isLocked) return;
    if (!editTitle.trim()) {
      alert("Judul film wajib diisi.");
      return;
    }

    try {
      setSavingEdit(true);
      await api.patch(`/creator/submissions/${editingItem.id}`, {
        title: editTitle.trim(),
        synopsis: editSynopsis.trim(),
      });
      setItems((prev) =>
        prev.map((it) =>
          it.id === editingItem.id
            ? { ...it, title: editTitle.trim(), synopsis: editSynopsis.trim() }
            : it
        )
      );
      setEditingItem(null);
    } catch (err: any) {
      alert(err?.response?.data?.message || "Gagal memperbarui data film.");
    } finally {
      setSavingEdit(false);
    }
  };

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      return (
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.genre.toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = filteredItems.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-foreground">
          History Submission
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Daftar film yang pernah Anda submit
        </p>
      </div>

      <section
        aria-label="Daftar Riwayat Submission"
        className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden"
      >
        {/* Table Toolbar */}
        <div className="px-5 py-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-bold text-foreground">
              Daftar Submission
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-muted text-muted-foreground tabular-nums">
              {filteredItems.length} submission
            </span>
          </div>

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
              aria-label="Cari judul film atau ID submission"
              placeholder="Cari judul film atau ID..."
              className="w-full sm:w-60 pl-9 pr-3 py-1.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-peserta/30 focus:border-peserta transition-colors"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/35 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="py-3.5 px-5">Film</th>
                <th className="py-3.5 px-4">Tanggal Submit</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {paginatedItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="py-10 px-5 text-center text-sm text-muted-foreground"
                  >
                    Tidak ada riwayat submission yang sesuai dengan pencarian.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3.5">
                        <div className="w-10 h-14 rounded-lg bg-gradient-to-br from-peserta/15 to-sky-500/15 border border-border flex items-center justify-center shrink-0 text-peserta">
                          <Film className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-foreground truncate">
                              {item.title}
                            </p>
                            <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                              {item.code}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {item.genre}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap text-xs sm:text-sm text-muted-foreground tabular-nums">
                      {item.submittedDate}
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${getStatusPillClass(
                          item.status
                        )}`}
                      >
                        {item.statusLabel}
                      </span>
                    </td>

                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {item.isLocked ? (
                          <span
                            title="Sudah lolos kurasi, tidak dapat diedit"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-muted text-muted-foreground text-xs font-semibold border border-border cursor-not-allowed"
                          >
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Terkunci</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            title="Edit judul & deskripsi (sebelum lolos kurasi)"
                            aria-label={`Edit ${item.title}`}
                            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5 text-peserta" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                        )}
                        <Link
                          href={`/peserta/history/${item.id}`}
                          title="Lihat detail"
                          aria-label={`Lihat detail ${item.title}`}
                          className="inline-flex items-center justify-center p-2 rounded-lg bg-peserta hover:bg-peserta-dark text-white shadow-sm transition-colors"
                        >
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          currentPage={safePage}
          totalItems={filteredItems.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          accent="peserta"
          itemLabel="submission"
        />
      </section>

      {/* Edit Modal (Sebelum Lolos Kurasi) */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-card border border-border rounded-2xl shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-border flex items-center justify-between">
              <h3 className="text-base font-bold text-foreground">
                Edit Data Film (Sebelum Lolos Kurasi)
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Judul Film
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-peserta/30 focus:border-peserta"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Sinopsis / Deskripsi Film
                </label>
                <textarea
                  rows={5}
                  value={editSynopsis}
                  onChange={(e) => setEditSynopsis(e.target.value)}
                  placeholder="Perbaiki typo atau perbarui deskripsi film..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-peserta/30 focus:border-peserta resize-none"
                />
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-2 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-xs font-semibold disabled:opacity-50"
                >
                  {savingEdit ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
