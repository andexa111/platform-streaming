"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Link2,
  Save,
  Trash2,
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

interface FeedbackState {
  type: "success" | "error";
  message: string;
}

function getErrorMessage(err: any, fallback: string): string {
  if (err?.response?.status === 413) {
    return "Ukuran file PDF terlalu besar untuk server (maks. 20 MB).";
  }
  const msg = err?.response?.data?.message;
  if (Array.isArray(msg) && msg.length > 0) return String(msg[0]);
  if (typeof msg === "string" && msg.trim()) return msg;
  if (err?.response?.status === 413) {
    return "Ukuran file ditolak server (HTTP 413). Pastikan batas Nginx client_max_body_size sudah dinaikkan dan file maksimal 20 MB.";
  }
  if (typeof err?.message === "string" && err.message.trim()) {
    return `${fallback} (${err.message})`;
  }
  return fallback;
}

export default function AdminFooterPage() {
  const [activeTab, setActiveTab] = useState<AdminFooterTab>("dokumen");
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);

  // Tab 1: Dokumen (Upload ToR + Tutorial Kontributor & Peserta)
  const [torUrl, setTorUrl] = useState<string>(DEFAULT_TOR_PDF_URL);
  const [torIsCustom, setTorIsCustom] = useState(false);
  const [torMeta, setTorMeta] = useState<{
    fileName: string;
    updatedAt?: string;
  }>({ fileName: "ToR.pdf" });
  const [uploadingTor, setUploadingTor] = useState(false);
  const [deletingTor, setDeletingTor] = useState(false);
  const [deletingTutorialRole, setDeletingTutorialRole] = useState<
    "kontributor" | "peserta" | null
  >(null);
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
          setTorIsCustom(Boolean(d.isCustom));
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
      setFeedback({ type: "error", message: "Format file harus PDF (.pdf)." });
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setFeedback({
        type: "error",
        message: "Ukuran file PDF ToR maksimal 20 MB.",
      });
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
      setTorIsCustom(true);
      saveTorMeta({
        fileName: data?.fileName || file.name,
        updatedAt: data?.updatedAt,
      });
      window.dispatchEvent(new Event(SINEA_LEGAL_UPDATED_EVENT));
      setFeedback({
        type: "success",
        message: `Dokumen ToR berhasil diunggah ke server: ${data?.fileName || file.name}.`,
      });
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: getErrorMessage(err, "Gagal mengunggah dokumen ToR."),
      });
    } finally {
      setUploadingTor(false);
    }
  };

  const handleDeleteTor = async () => {
    if (!torIsCustom || deletingTor) return;
    if (
      !window.confirm(
        `Hapus dokumen ToR "${torMeta.fileName}" dan kembalikan ke dokumen default sistem?`
      )
    ) {
      return;
    }
    setDeletingTor(true);
    setFeedback(null);
    try {
      await api.delete("/banner-ad/tor");
      try {
        window.localStorage.removeItem(TOR_STORAGE_KEY);
        const rawMeta = window.localStorage.getItem(PDF_ARCHIVE_META_KEY);
        if (rawMeta) {
          const parsed = JSON.parse(rawMeta);
          delete parsed.tor;
          window.localStorage.setItem(
            PDF_ARCHIVE_META_KEY,
            JSON.stringify(parsed)
          );
        }
      } catch {
        // ignore
      }
      setTorUrl(DEFAULT_TOR_PDF_URL);
      setTorIsCustom(false);
      setTorMeta({ fileName: "ToR.pdf" });
      window.dispatchEvent(new Event(SINEA_LEGAL_UPDATED_EVENT));
      setFeedback({
        type: "success",
        message: "Dokumen ToR kustom berhasil dihapus (kembali ke default ToR.pdf).",
      });
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: getErrorMessage(err, "Gagal menghapus dokumen ToR."),
      });
    } finally {
      setDeletingTor(false);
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
      setFeedback({
        type: "success",
        message: "Informasi kontak dan footer Sinea.id berhasil disimpan ke server.",
      });
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: getErrorMessage(err, "Gagal menyimpan kontak footer."),
      });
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
      setFeedback({
        type: "error",
        message: "Format file tutorial harus PDF (.pdf).",
      });
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setFeedback({
        type: "error",
        message: "Ukuran file PDF tutorial maksimal 20 MB.",
      });
      return;
    }
    setUploadingTutorialRole(roleKey);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await api.post("/banner-ad/tutorials/upload", fd);
      const uploadedItem: TutorialItem = {
        type: "pdf",
        url: res.data?.url || "",
        fileName: res.data?.fileName || file.name,
        r2Key: res.data?.r2Key,
      };
      const payloadToSave: PortalTutorialsState = {
        kontributor:
          roleKey === "kontributor" ? uploadedItem : tutorials.kontributor,
        peserta: roleKey === "peserta" ? uploadedItem : tutorials.peserta,
      };
      const savedRes = await api.post("/banner-ad/tutorials", payloadToSave);
      setTutorials({
        kontributor:
          savedRes.data?.kontributor || payloadToSave.kontributor,
        peserta: savedRes.data?.peserta || payloadToSave.peserta,
        updatedAt: savedRes.data?.updatedAt || String(Date.now()),
      });
      setFeedback({
        type: "success",
        message: `PDF Tutorial ${
          roleKey === "kontributor" ? "Kontributor" : "Peserta"
        } berhasil diunggah dan disimpan.`,
      });
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: getErrorMessage(err, "Gagal mengunggah PDF tutorial."),
      });
    } finally {
      setUploadingTutorialRole(null);
    }
  };

  const handleDeleteTutorialPdf = async (roleKey: "kontributor" | "peserta") => {
    if (deletingTutorialRole) return;
    const roleLabel = roleKey === "kontributor" ? "Kontributor" : "Peserta";
    if (
      !window.confirm(
        `Hapus dokumen PDF Tutorial ${roleLabel}?`
      )
    ) {
      return;
    }
    setDeletingTutorialRole(roleKey);
    setFeedback(null);
    try {
      const res = await api.delete(`/banner-ad/tutorials/${roleKey}/pdf`);
      setTutorials((prev) => ({
        kontributor: res.data?.kontributor || (roleKey === "kontributor" ? { type: "pdf", url: "" } : prev.kontributor),
        peserta: res.data?.peserta || (roleKey === "peserta" ? { type: "pdf", url: "" } : prev.peserta),
        updatedAt: res.data?.updatedAt || String(Date.now()),
      }));
      setFeedback({
        type: "success",
        message: `PDF Tutorial ${roleLabel} berhasil dihapus.`,
      });
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: getErrorMessage(err, `Gagal menghapus PDF Tutorial ${roleLabel}.`),
      });
    } finally {
      setDeletingTutorialRole(null);
    }
  };

  const handleSaveTutorials = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTutorials(true);
    setFeedback(null);
    try {
      const res = await api.post("/banner-ad/tutorials", tutorials);
      setTutorials({
        kontributor: res.data?.kontributor || tutorials.kontributor,
        peserta: res.data?.peserta || tutorials.peserta,
        updatedAt: res.data?.updatedAt || tutorials.updatedAt,
      });
      setFeedback({
        type: "success",
        message: "Pengaturan Tutorial Kontributor & Peserta berhasil disimpan.",
      });
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: getErrorMessage(err, "Gagal menyimpan pengaturan tutorial."),
      });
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
          <div
            className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-sm font-medium ${
              feedback.type === "error"
                ? "border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300"
                : "border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300"
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === "error" ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className={`p-1 rounded-lg ${
                feedback.type === "error"
                  ? "hover:bg-rose-500/15"
                  : "hover:bg-emerald-500/15"
              }`}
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
                  Klik untuk memilih dan mengunggah dokumen PDF baru (maks. 20 MB)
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
                  {torIsCustom ? "Dokumen Terunggah" : "Dokumen Aktif (Default Sistem)"}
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

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setTorPreviewOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand hover:bg-brand-dark text-white text-xs font-semibold transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Buka</span>
                    </button>
                    {torIsCustom && (
                      <button
                        type="button"
                        disabled={deletingTor}
                        onClick={handleDeleteTor}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600/15 hover:bg-rose-600/25 text-rose-500 border border-rose-500/30 text-xs font-semibold transition-colors disabled:opacity-50"
                        title="Hapus dokumen ToR terunggah"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{deletingTor ? "Menghapus..." : "Hapus"}</span>
                      </button>
                    )}
                  </div>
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
                            : "Pilih / Upload File PDF Tutorial (maks. 20 MB)"}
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
                          <div className="flex items-center gap-3 shrink-0">
                            <a
                              href={`${String(api.defaults.baseURL || "").replace(/\/$/, "")}/banner-ad/tutorials/${key}/file${tutorials.updatedAt ? `?v=${encodeURIComponent(tutorials.updatedAt)}` : ""}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-brand font-semibold hover:underline"
                            >
                              <span>Lihat PDF</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                            <button
                              type="button"
                              disabled={deletingTutorialRole === key}
                              onClick={() => handleDeleteTutorialPdf(key)}
                              className="inline-flex items-center gap-1 text-rose-500 hover:text-rose-400 font-semibold disabled:opacity-50"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>
                                {deletingTutorialRole === key ? "Menghapus..." : "Hapus"}
                              </span>
                            </button>
                          </div>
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
