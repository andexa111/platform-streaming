"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Link2,
  Save,
  Upload,
  Video,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import {
  DEFAULT_TOR_PDF_URL,
  PDF_ARCHIVE_META_KEY,
  SINEA_COMPANY,
  SINEA_LEGAL_UPDATED_EVENT,
  TOR_STORAGE_KEY,
  fetchSineaCompany,
  getSineaCompany,
  saveSineaCompany,
  type SineaCompanyConfig,
} from "@/lib/legal-docs";
import { TorPdfModal } from "@/components/legal/TorPdfModal";

type AdminFooterTab = "dokumen" | "kontak";

interface TutorialItem {
  type: "youtube" | "pdf";
  url: string;
  fileName?: string;
  r2Key?: string;
}

interface PortalTutorialsState {
  kontributor: TutorialItem;
  peserta: TutorialItem;
  updatedAt?: string;
}

export default function AdminFooterPage() {
  const [activeTab, setActiveTab] = useState<AdminFooterTab>("dokumen");
  const [feedback, setFeedback] = useState<string | null>(null);

  // Tab 1: Dokumen (Upload ToR + Tutorial Kontributor & Peserta)
  const [torUrl, setTorUrl] = useState<string>(DEFAULT_TOR_PDF_URL);
  const [torMeta, setTorMeta] = useState<{
    fileName: string;
    updatedAt?: string;
  }>({ fileName: "ToR.pdf" });
  const [uploadingTor, setUploadingTor] = useState(false);
  const [savingKontak, setSavingKontak] = useState(false);
  const [torPreviewOpen, setTorPreviewOpen] = useState(false);

  const [tutorials, setTutorials] = useState<PortalTutorialsState>({
    kontributor: { type: "youtube", url: "" },
    peserta: { type: "youtube", url: "" },
  });
  const [savingTutorials, setSavingTutorials] = useState(false);
  const [uploadingTutorialRole, setUploadingTutorialRole] = useState<
    "kontributor" | "peserta" | null
  >(null);

  // Tab 2: Kontak
  const [companyForm, setCompanyForm] = useState<SineaCompanyConfig>({
    ...SINEA_COMPANY,
  });

  useEffect(() => {
    setCompanyForm(getSineaCompany());

    api
      .get("/banner-ad/tor")
      .then((res) => {
        const d = res.data;
        if (d && typeof d.url === "string" && d.url.trim()) {
          setTorUrl(d.url);
          setTorMeta({
            fileName: d.fileName || "ToR.pdf",
            updatedAt: d.updatedAt,
          });
        }
      })
      .catch(() => {});

    fetchSineaCompany().then((comp) => {
      setCompanyForm(comp);
    });

    api
      .get("/banner-ad/tutorials")
      .then((res) => {
        if (res.data) {
          setTutorials({
            kontributor: res.data.kontributor || { type: "youtube", url: "" },
            peserta: res.data.peserta || { type: "youtube", url: "" },
            updatedAt: res.data.updatedAt,
          });
        }
      })
      .catch(() => {});
  }, []);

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

  const handleUploadTor = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setFeedback("Format file harus PDF (.pdf).");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setFeedback("Ukuran file PDF ToR maksimal 15 MB.");
      return;
    }

    setUploadingTor(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await api.post("/banner-ad/tor/upload", fd);
      const data = res.data;
      try {
        window.localStorage.removeItem(TOR_STORAGE_KEY);
      } catch {
        // ignore
      }
      setTorUrl(data?.url || DEFAULT_TOR_PDF_URL);
      saveTorMeta({
        fileName: data?.fileName || file.name,
        updatedAt: data?.updatedAt,
      });
      window.dispatchEvent(new Event(SINEA_LEGAL_UPDATED_EVENT));
      setFeedback(
        `Dokumen ToR berhasil diunggah ke server: ${data?.fileName || file.name}.`
      );
    } catch (err: any) {
      setFeedback(
        err?.response?.data?.message || "Gagal mengunggah dokumen ToR."
      );
    } finally {
      setUploadingTor(false);
    }
  };

  const handleSaveKontak = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingKontak(true);
    setFeedback(null);
    try {
      const res = await api.post("/banner-ad/footer-contact", companyForm);
      const saved: SineaCompanyConfig = {
        ...companyForm,
        ...(res.data || {}),
      };
      saveSineaCompany(saved);
      setCompanyForm(saved);
      setFeedback("Informasi kontak dan footer Sinea.id berhasil disimpan ke server.");
    } catch (err: any) {
      setFeedback(
        err?.response?.data?.message || "Gagal menyimpan kontak footer."
      );
    } finally {
      setSavingKontak(false);
    }
  };

  const handleUploadTutorialPdf = async (
    roleKey: "kontributor" | "peserta",
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setFeedback("Format file tutorial harus PDF (.pdf).");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setFeedback("Ukuran file PDF tutorial maksimal 15 MB.");
      return;
    }
    setUploadingTutorialRole(roleKey);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await api.post("/banner-ad/tutorials/upload", fd);
      const nextState: PortalTutorialsState = {
        ...tutorials,
        [roleKey]: {
          type: "pdf",
          url: res.data?.url || "",
          fileName: res.data?.fileName || file.name,
          r2Key: res.data?.r2Key,
        },
      };
      const savedRes = await api.post("/banner-ad/tutorials", nextState);
      setTutorials({
        ...nextState,
        updatedAt: savedRes.data?.updatedAt || String(Date.now()),
      });
      setFeedback(
        `PDF Tutorial ${roleKey === "kontributor" ? "Kontributor" : "Peserta"} berhasil diunggah dan disimpan.`
      );
    } catch (err: any) {
      setFeedback(
        err?.response?.data?.message || "Gagal mengunggah PDF tutorial."
      );
    } finally {
      setUploadingTutorialRole(null);
    }
  };

  const handleSaveTutorials = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTutorials(true);
    try {
      await api.post("/banner-ad/tutorials", tutorials);
      setFeedback("Pengaturan Tutorial Kontributor & Peserta berhasil disimpan.");
    } catch (err: any) {
      setFeedback(
        err?.response?.data?.message || "Gagal menyimpan pengaturan tutorial."
      );
    } finally {
      setSavingTutorials(false);
    }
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

        {/* TAB 1: DOKUMEN (Upload ToR + Tutorial Kontributor & Peserta) */}
        {activeTab === "dokumen" && (
          <div className="space-y-6 max-w-3xl">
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
                  {uploadingTor ? "Mengunggah File ToR..." : "Upload File ToR (.pdf)"}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Klik untuk memilih dan mengunggah dokumen PDF baru (maks. 15 MB)
                </p>
              </div>
              <input
                type="file"
                accept="application/pdf"
                disabled={uploadingTor}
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

          {/* Card Tutorial Kontributor & Peserta untuk /deskripsi */}
          <form
            onSubmit={handleSaveTutorials}
            className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-sm space-y-6"
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#E6F0FA] dark:bg-brand/25 text-brand dark:text-[#9AC0FF] flex items-center justify-center shrink-0">
                <Video className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-foreground">
                  Tutorial Pendaftaran &amp; Pengajuan (/deskripsi)
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Tampilkan video YouTube atau dokumen PDF tutorial di halaman /deskripsi untuk masing-masing jalur.
                </p>
              </div>
            </div>

            {(
              [
                { key: "kontributor", label: "Tutorial Kontributor" },
                { key: "peserta", label: "Tutorial Peserta Festival" },
              ] as const
            ).map(({ key, label }) => {
              const item = tutorials[key];
              const isUploading = uploadingTutorialRole === key;
              return (
                <div
                  key={key}
                  className="rounded-xl border border-border bg-muted/20 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-foreground">
                      {label}
                    </h3>
                    <div className="inline-flex rounded-lg border border-border bg-background p-0.5 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          setTutorials((prev) => ({
                            ...prev,
                            [key]: { ...prev[key], type: "youtube" },
                          }))
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold transition-colors ${
                          item.type === "youtube"
                            ? "bg-brand text-white"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <Link2 className="w-3.5 h-3.5" />
                        <span>Link YouTube</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setTutorials((prev) => ({
                            ...prev,
                            [key]: { ...prev[key], type: "pdf" },
                          }))
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold transition-colors ${
                          item.type === "pdf"
                            ? "bg-brand text-white"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Upload PDF</span>
                      </button>
                    </div>
                  </div>

                  {item.type === "youtube" ? (
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground">
                        Link Video YouTube
                      </label>
                      <input
                        type="url"
                        value={item.url}
                        onChange={(e) =>
                          setTutorials((prev) => ({
                            ...prev,
                            [key]: {
                              type: "youtube",
                              url: e.target.value,
                            },
                          }))
                        }
                        placeholder="https://www.youtube.com/watch?v=..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                      />
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <label className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border hover:border-brand bg-background/60 p-4 cursor-pointer transition-colors text-xs font-semibold text-foreground">
                        <Upload className="w-4 h-4 text-brand" />
                        <span>
                          {isUploading
                            ? "Mengunggah PDF..."
                            : "Pilih / Upload File PDF Tutorial (maks. 15 MB)"}
                        </span>
                        <input
                          type="file"
                          accept="application/pdf"
                          disabled={isUploading}
                          className="hidden"
                          onChange={(e) => handleUploadTutorialPdf(key, e)}
                        />
                      </label>
                      {item.url && (
                        <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs">
                          <span className="truncate font-medium text-foreground">
                            {item.fileName || "Tutorial.pdf"}
                          </span>
                          <a
                            href={`${String(api.defaults.baseURL || "").replace(/\/$/, "")}/banner-ad/tutorials/${key}/file${tutorials.updatedAt ? `?v=${encodeURIComponent(tutorials.updatedAt)}` : ""}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-brand font-semibold hover:underline shrink-0"
                          >
                            <span>Lihat PDF</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingTutorials}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold transition-colors disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{savingTutorials ? "Menyimpan..." : "Simpan Tutorial"}</span>
              </button>
            </div>
          </form>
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
                disabled={savingKontak}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{savingKontak ? "Menyimpan..." : "Simpan Perubahan"}</span>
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
