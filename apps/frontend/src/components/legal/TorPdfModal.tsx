"use client";

import React, { useEffect, useState } from "react";
import { Check, ExternalLink, FileText, Download, X } from "lucide-react";
import { api } from "@/lib/api";
import { DEFAULT_TOR_PDF_URL } from "@/lib/legal-docs";

interface TorPdfModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  onConfirmRead?: () => void;
}

interface TorConfigState {
  url: string;
  fileName: string;
  updatedAt?: string;
  isCustom?: boolean;
}

export function TorPdfModal({
  open,
  onClose,
  title = "Juknis & Terms of Reference (ToR) Sinea.id",
  onConfirmRead,
}: TorPdfModalProps) {
  const [torConfig, setTorConfig] = useState<TorConfigState>({
    url: DEFAULT_TOR_PDF_URL,
    fileName: "ToR.pdf",
    isCustom: false,
  });
  const [loading, setLoading] = useState(false);
  const [reachedBottom, setReachedBottom] = useState(false);

  useEffect(() => {
    if (!open) return;

    let active = true;
    setLoading(true);
    setReachedBottom(false);

    api
      .get("/banner-ad/tor")
      .then((res) => {
        if (!active) return;
        const d = res.data;
        if (d && typeof d.url === "string" && d.url.trim()) {
          setTorConfig({
            url: d.url,
            fileName: d.fileName || "ToR.pdf",
            updatedAt: d.updatedAt,
            isCustom: Boolean(d.isCustom),
          });
        } else {
          setTorConfig({
            url: DEFAULT_TOR_PDF_URL,
            fileName: "ToR.pdf",
            isCustom: false,
          });
        }
      })
      .catch(() => {
        if (!active) return;
        setTorConfig({
          url: DEFAULT_TOR_PDF_URL,
          fileName: "ToR.pdf",
          isCustom: false,
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const fallbackTimer = window.setTimeout(() => {
      if (active) setReachedBottom(true);
    }, 800);

    return () => {
      active = false;
      window.clearTimeout(fallbackTimer);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const apiBase = String(api.defaults.baseURL || "").replace(/\/$/, "");
  const versionParam = torConfig.updatedAt
    ? `v=${encodeURIComponent(torConfig.updatedAt)}`
    : "";

  const viewUrl = torConfig.isCustom
    ? `${apiBase}/banner-ad/tor/file${versionParam ? `?${versionParam}` : ""}`
    : torConfig.url || DEFAULT_TOR_PDF_URL;

  const downloadUrl = torConfig.isCustom
    ? `${apiBase}/banner-ad/tor/file?download=1${versionParam ? `&${versionParam}` : ""}`
    : torConfig.url || DEFAULT_TOR_PDF_URL;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tor-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl h-[85vh] bg-background border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-border bg-muted/40">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-brand/10 text-brand flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="tor-modal-title"
                className="text-sm sm:text-base font-bold text-foreground truncate"
              >
                {title}
              </h2>
              <p className="text-xs text-muted-foreground truncate">
                {torConfig.fileName}
                {torConfig.updatedAt ? ` · Diperbarui ${torConfig.updatedAt}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={viewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tab Baru</span>
            </a>
            <a
              href={downloadUrl}
              download={torConfig.fileName || "ToR.pdf"}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-semibold transition-colors"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Unduh</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau ToR"
              className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 flex flex-col bg-muted/20">
          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="w-8 h-8 rounded-full border-4 border-brand/30 border-t-brand animate-spin" />
            </div>
          ) : (
            <iframe
              src={viewUrl}
              title={torConfig.fileName || title}
              onLoad={() => setReachedBottom(true)}
              className="w-full h-full flex-1 bg-white border-0"
            />
          )}
        </div>

        {onConfirmRead && (
          <div className="px-5 py-3.5 border-t border-border bg-muted/30 flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              {reachedBottom
                ? "Dokumen siap ditandai sudah dibaca."
                : "Memuat dokumen ToR..."}
            </p>
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs sm:text-sm font-semibold text-foreground transition-colors"
              >
                Tutup
              </button>
              <button
                type="button"
                disabled={!reachedBottom}
                onClick={() => {
                  onConfirmRead();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Selesai</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
