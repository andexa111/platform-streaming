"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  FileText,
  Globe,
  Save,
  Upload,
  X,
} from "lucide-react";
import {
  DEFAULT_TOR_PDF_URL,
  PDF_ARCHIVE_META_KEY,
  SINEA_COMPANY,
  SINEA_LEGAL_UPDATED_EVENT,
  TOR_STORAGE_KEY,
  getPdfArchiveUrl,
  getSineaCompany,
  saveSineaCompany,
  type SineaCompanyConfig,
} from "@/lib/legal-docs";
import { TorPdfModal } from "@/components/legal/TorPdfModal";

type AdminFooterTab = "dokumen" | "kontak";

export default function AdminFooterPage() {
  const [activeTab, setActiveTab] = useState<AdminFooterTab>("dokumen");
  const [feedback, setFeedback] = useState<string | null>(null);

  // Tab 1: Dokumen (Upload ToR)
  const [torUrl, setTorUrl] = useState<string>(DEFAULT_TOR_PDF_URL);
  const [torMeta, setTorMeta] = useState<{
    fileName: string;
    updatedAt?: string;
  }>({ fileName: "ToR.pdf" });
  const [torPreviewOpen, setTorPreviewOpen] = useState(false);

  // Tab 2: Kontak
  const [companyForm, setCompanyForm] = useState<SineaCompanyConfig>({
    ...SINEA_COMPANY,
  });

  useEffect(() => {
    setTorUrl(getPdfArchiveUrl(TOR_STORAGE_KEY, DEFAULT_TOR_PDF_URL));
    try {
      const rawMeta = window.localStorage.getItem(PDF_ARCHIVE_META_KEY);
      if (rawMeta) {
        const parsed = JSON.parse(rawMeta) as Record<
          string,
          { fileName?: string; updatedAt?: string }
        >;
        if (parsed.tor?.fileName) {
          setTorMeta({
            fileName: parsed.tor.fileName,
            updatedAt: parsed.tor.updatedAt,
          });
        }
      }
    } catch {
      // ignore
    }
    setCompanyForm(getSineaCompany());
  }, []);

  const nowWib = () =>
    new Date().toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }) + " WIB";

  const saveTorMeta = (info: { fileName: string; updatedAt?: string }) => {
    setTorMeta(info);
    try {
      const rawMeta = window.localStorage.getItem(PDF_ARCHIVE_META_KEY);
      const parsed = rawMeta ? JSON.parse(rawMeta) : {};
      parsed.tor = info;
      window.localStorage.setItem(PDF_ARCHIVE_META_KEY, JSON.stringify(parsed));
    } catch {
      // ignore
    }
  };

  const handleUploadTor = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "application/pdf") {
      setFeedback("Format file harus PDF (.pdf).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) return;
      try {
        window.localStorage.setItem(TOR_STORAGE_KEY, result);
        setTorUrl(result);
        saveTorMeta({ fileName: file.name, updatedAt: nowWib() });
        window.dispatchEvent(new Event(SINEA_LEGAL_UPDATED_EVENT));
        setFeedback(`Dokumen ToR berhasil diunggah: ${file.name}.`);
      } catch {
        setFeedback(
          "Ukuran file PDF terlalu besar untuk penyimpanan lokal browser. Coba kompres PDF di bawah 2MB."
        );
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSaveKontak = (e: React.FormEvent) => {
    e.preventDefault();
    saveSineaCompany(companyForm);
    setFeedback("Informasi kontak dan footer Sinea.id berhasil diperbarui.");
  };

  return (
    <>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-foreground">
            Footer
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Kelola dokumen Terms of Reference (ToR) dan informasi kontak yang tampil di Footer Sinea.id.
          </p>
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

        {/* Tabs: Dokumen & Kontak */}
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-muted/70 border border-border self-start">
          {(
            [
              { id: "dokumen", label: "Dokumen", icon: FileText },
              { id: "kontak", label: "Kontak", icon: Globe },
            ] as const
          ).map((tab) => {
            const IconComp = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                  activeTab === tab.id
                    ? "bg-brand text-white shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <IconComp className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: DOKUMEN (Upload ToR) */}
        {activeTab === "dokumen" && (
          <div className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-sm space-y-5 max-w-2xl">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#E6F0FA] dark:bg-brand/25 text-brand dark:text-[#9AC0FF] flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-foreground">
                  Terms of Reference (ToR)
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Dokumen PDF resmi yang ditampilkan di Footer, Aktivasi Peserta, dan Aktivasi Kontributor.
                </p>
              </div>
            </div>

            {/* Slot Upload PDF */}
            <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border hover:border-brand bg-muted/20 p-7 cursor-pointer transition-colors text-center">
              <div className="w-11 h-11 rounded-xl bg-brand/10 text-brand flex items-center justify-center">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-foreground">
                  Upload File ToR (.pdf)
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Klik untuk memilih dan mengunggah dokumen PDF baru
                </p>
              </div>
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={handleUploadTor}
              />
            </label>

            {/* Kolom File Terunggah */}
            {torUrl && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-muted-foreground">
                  Dokumen Terunggah
                </p>
                <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-4 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-brand/10 text-brand flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {torMeta.fileName}
                      </p>
                      {torMeta.updatedAt && (
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Diunggah {torMeta.updatedAt}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setTorPreviewOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand hover:bg-brand-dark text-white text-xs font-semibold shrink-0 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Buka</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: KONTAK */}
        {activeTab === "kontak" && (
          <form
            onSubmit={handleSaveKontak}
            className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-sm space-y-5 max-w-3xl"
          >
            <div>
              <h2 className="text-base font-bold text-foreground">
                Pengaturan Kontak &amp; Identitas Footer
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Perubahan di sini langsung memperbarui Footer di seluruh halaman publik Sinea.id.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-foreground">
                  Nama Perusahaan
                </label>
                <input
                  type="text"
                  value={companyForm.companyName}
                  onChange={(e) =>
                    setCompanyForm((p) => ({
                      ...p,
                      companyName: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-foreground">
                  Email Dukungan
                </label>
                <input
                  type="email"
                  value={companyForm.email}
                  onChange={(e) =>
                    setCompanyForm((p) => ({ ...p, email: e.target.value }))
                  }
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-foreground">
                  Nomor WhatsApp / Telepon
                </label>
                <input
                  type="text"
                  value={companyForm.phone}
                  onChange={(e) =>
                    setCompanyForm((p) => ({ ...p, phone: e.target.value }))
                  }
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-foreground">
                  URL Instagram Resmi
                </label>
                <input
                  type="url"
                  value={companyForm.instagramUrl}
                  onChange={(e) =>
                    setCompanyForm((p) => ({
                      ...p,
                      instagramUrl: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-foreground">
                Deskripsi Singkat di Footer
              </label>
              <textarea
                rows={2}
                value={companyForm.shortDescription}
                onChange={(e) =>
                  setCompanyForm((p) => ({
                    ...p,
                    shortDescription: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-foreground">
                Alamat Lengkap (Terhubung ke Google Maps)
              </label>
              <textarea
                rows={2}
                value={companyForm.address}
                onChange={(e) =>
                  setCompanyForm((p) => ({ ...p, address: e.target.value }))
                }
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t border-border">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold shadow-sm transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Perubahan</span>
              </button>
            </div>
          </form>
        )}
      </div>

      <TorPdfModal
        open={torPreviewOpen}
        onClose={() => setTorPreviewOpen(false)}
        title={torMeta.fileName || "Terms of Reference (ToR) Sinea.id"}
      />
    </>
  );
}
