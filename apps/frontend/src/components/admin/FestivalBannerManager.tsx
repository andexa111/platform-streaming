"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Image as ImageIcon,
  Monitor,
  Save,
  Smartphone,
  Upload,
  X,
} from "lucide-react";
import {
  DEFAULT_FESTIVAL_BANNER,
  loadFestivalBannerConfig,
  saveFestivalBannerConfig,
  type FestivalBannerConfig,
} from "@/lib/festival-banner-store";
import { api } from "@/lib/api";

export function FestivalBannerManager() {
  const [config, setConfig] = useState<FestivalBannerConfig>(
    DEFAULT_FESTIVAL_BANNER
  );
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">("desktop");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [uploadingField, setUploadingField] = useState<"desktop" | "mobile" | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get("/banner-ad/festival")
      .then((res) => {
        if (res.data) {
          setConfig({ ...DEFAULT_FESTIVAL_BANNER, ...res.data });
        }
      })
      .catch(() => {
        setConfig(loadFestivalBannerConfig());
      });
  }, []);

  const handleImageUpload = async (
    field: "desktop" | "mobile",
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFeedback("Format file harus gambar (PNG, JPG, atau WebP).");
      return;
    }

    setUploadingField(field);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await api.post("/banner-ad/festival/upload", fd);
      if (res.data?.url) {
        setConfig((prev) => ({ ...prev, [field]: res.data.url }));
        setFeedback(
          `Gambar ${field} berhasil diunggah ke R2 (${file.name}). Klik Simpan Perubahan untuk menerbitkan ke semua pengunjung.`
        );
        return;
      }
    } catch (err: any) {
      setFeedback(
        err?.response?.data?.message ||
          `Gagal mengunggah gambar ${field} ke R2. Pastikan ukuran maks 5 MB.`
      );
    } finally {
      setUploadingField(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post("/banner-ad/festival", config);
      const saved = { ...DEFAULT_FESTIVAL_BANNER, ...res.data };
      setConfig(saved);
      saveFestivalBannerConfig(saved);
      setFeedback(
        "Konfigurasi Banner Festival berhasil disimpan ke database & langsung aktif untuk semua browser."
      );
    } catch (err: any) {
      setFeedback(
        err?.response?.data?.message ||
          "Gagal menyimpan konfigurasi Banner Festival ke server."
      );
    } finally {
      setSaving(false);
    }
  };

  const previewDesktopSrc = config.desktop || DEFAULT_FESTIVAL_BANNER.desktop;
  const previewMobileSrc = config.mobile || previewDesktopSrc;

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-5 duration-500">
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

      {/* Live Preview Section */}
      <section className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-foreground">
              Pratinjau Banner Festival (Home)
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {config.enabled
                ? "Banner sedang AKTIF ditampilkan di halaman Beranda."
                : "Banner sedang DISEMBUNYIKAN dari halaman Beranda."}
              {config.updatedAt ? ` · Terakhir diubah ${config.updatedAt}` : ""}
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-muted/70 border border-border">
            <button
              type="button"
              onClick={() => setPreviewMode("desktop")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                previewMode === "desktop"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>Desktop (6:1)</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode("mobile")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                previewMode === "mobile"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Mobile (5:2)</span>
            </button>
          </div>
        </div>

        <div
          className={`rounded-2xl border border-dashed border-border bg-muted/25 p-4 flex items-center justify-center transition-opacity ${
            config.enabled ? "opacity-100" : "opacity-45"
          }`}
        >
          {previewMode === "desktop" ? (
            <div className="relative w-full overflow-hidden rounded-2xl border border-border bg-card shadow-lg aspect-[6/1]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewDesktopSrc}
                alt="Preview Desktop Banner Festival"
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-10">
                <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-brand text-white text-xs sm:text-sm font-semibold border border-white/20 shadow-md">
                  <span>{config.ctaText || "Pelajari & Daftar"}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ) : (
            <div className="relative w-full max-w-[380px] overflow-hidden rounded-2xl border border-border bg-card shadow-lg aspect-[5/2]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewMobileSrc}
                alt="Preview Mobile Banner Festival"
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-2.5 right-2.5 z-10">
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-brand text-white text-[11px] font-semibold border border-white/20 shadow-md">
                  <span>{config.ctaText || "Pelajari & Daftar"}</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Form Pengaturan */}
      <form
        onSubmit={handleSave}
        className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-sm space-y-6"
      >
        {/* Toggle Aktif */}
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-border">
          <div>
            <p className="text-sm font-bold text-foreground">
              Tampilkan Banner Festival di Beranda
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Matikan sementara jika periode pendaftaran festival sedang ditutup.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={config.enabled}
            onClick={() =>
              setConfig((prev) => ({ ...prev, enabled: !prev.enabled }))
            }
            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
              config.enabled ? "bg-brand" : "bg-muted-foreground/30"
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                config.enabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        {/* 2 Gambar Inputs: Desktop & Mobile */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {(
            [
              {
                key: "desktop" as const,
                title: "Banner Desktop (Wajib)",
                spec: "Rasio 6:1 · Rekomendasi 1920 × 320 px",
                icon: Monitor,
                placeholder: "/banners/desktop.png",
              },
              {
                key: "mobile" as const,
                title: "Banner Mobile (Opsional)",
                spec: "Rasio 5:2 · Rekomendasi 800 × 320 px (kosong = ikut Desktop)",
                icon: Smartphone,
                placeholder: "/banners/mobile.png (opsional)",
              },
            ] as const
          ).map((slot) => {
            const IconComp = slot.icon;
            const val = config[slot.key];
            return (
              <div
                key={slot.key}
                className="rounded-2xl border border-border bg-muted/25 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-[#E6F0FA] dark:bg-brand/25 text-brand dark:text-[#9AC0FF] flex items-center justify-center shrink-0">
                      <IconComp className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-foreground">
                        {slot.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {slot.spec}
                      </p>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={val.startsWith("data:") ? "[Gambar terunggah lokal]" : val}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        [slot.key]: e.target.value,
                      }))
                    }
                    placeholder={slot.placeholder}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/70">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand hover:bg-brand-dark text-white text-xs font-semibold cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Gambar</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => handleImageUpload(slot.key, e)}
                    />
                  </label>
                  {val && slot.key !== "desktop" && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfig((prev) => ({ ...prev, [slot.key]: "" }))
                      }
                      className="text-xs font-semibold text-rose-600 hover:underline"
                    >
                      Kosongkan
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Teks Tombol CTA */}
        <div className="space-y-1.5 pt-2 border-t border-border max-w-md">
          <label className="block text-xs font-semibold text-foreground">
            Teks Tombol CTA
          </label>
          <input
            type="text"
            value={config.ctaText}
            onChange={(e) =>
              setConfig((prev) => ({ ...prev, ctaText: e.target.value }))
            }
            placeholder="Pelajari & Daftar"
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
          />
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <ImageIcon className="w-4 h-4 text-brand shrink-0" />
            <span>
              Format disarankan: WebP / PNG. Area kanan bawah hindari teks agar tidak tertutup tombol CTA.
            </span>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>Simpan Perubahan</span>
          </button>
        </div>
      </form>
    </div>
  );
}
