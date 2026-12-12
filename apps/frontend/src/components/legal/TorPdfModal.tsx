"use client";

import React, { useEffect, useState } from "react";
import { Check, ExternalLink, FileText, Download, X } from "lucide-react";
import { DEFAULT_TOR_PDF_URL, getTorPdfUrl } from "@/lib/legal-docs";

interface TorPdfModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  onConfirmRead?: () => void;
}

export function TorPdfModal({
  open,
  onClose,
  title = "Terms of Reference (ToR) Sinea.id",
  onConfirmRead,
}: TorPdfModalProps) {
  const [pdfUrl, setPdfUrl] = useState<string>(DEFAULT_TOR_PDF_URL);

  useEffect(() => {
    if (open) {
      setPdfUrl(getTorPdfUrl());
    }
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
              <p className="text-xs text-muted-foreground">
                Dokumen PDF resmi (dapat diperbarui melalui Dashboard Kurator)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tab Baru</span>
            </a>
            <a
              href={pdfUrl}
              download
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

        <div className="flex-1 bg-muted/20 p-3 sm:p-4">
          <iframe
            src={pdfUrl}
            title={title}
            className="w-full h-full rounded-xl border border-border bg-white"
          />
        </div>

        {onConfirmRead && (
          <div className="px-5 py-3.5 border-t border-border bg-muted/30 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs sm:text-sm font-semibold text-foreground transition-colors"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={() => {
                onConfirmRead();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Selesai</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
