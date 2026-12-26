"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ExternalLink, FileText, Download, X } from "lucide-react";
import { DEFAULT_TOR_PDF_URL, getTorPdfUrl } from "@/lib/legal-docs";

interface TorPdfModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  onConfirmRead?: () => void;
}

const TOR_READABLE_SECTIONS = [
  {
    heading: "1. Ketentuan Umum Pendaftaran",
    points: [
      "Sinea.id membuka dua jalur pendaftaran resmi: Kontributor (penayangan karya di platform Sinea.id) dan Peserta Festival Film Anak Bangsa (FFAB).",
      "Biaya pendaftaran: Kontributor Rp500.000 (kuota 2 film), Peserta Umum Rp200.000 (kuota 1 film), dan Peserta Pelajar Rp100.000 (kuota 1 film).",
      "Setiap pendaftar wajib menggunakan nama lengkap resmi sesuai identitas untuk keperluan penerbitan Surat Pernyataan & Persetujuan serta Invoice.",
    ],
  },
  {
    heading: "2. Persyaratan Verifikasi Dokumen",
    points: [
      "Kontributor dan Peserta Umum wajib mengunggah foto/PDF KTP yang terbaca jelas.",
      "Peserta Pelajar wajib mengunggah Surat Keterangan Kepala Sekolah / Kartu Pelajar resmi.",
      "Seluruh dokumen verifikasi otomatis diberi watermark pelindung SINEA.ID dan disimpan pada penyimpanan privat terenkripsi.",
    ],
  },
  {
    heading: "3. Ketentuan Karya, Orisinalitas & Penayangan",
    points: [
      "Karya film wajib orisinal, tidak melanggar hak cipta musik/visual pihak mana pun, serta bebas unsur SARA, pornografi, atau ujaran kebencian.",
      "Masa penayangan karya Kontributor berlaku 7 bulan (210 hari) sejak film ditayangkan oleh admin, sedangkan Peserta Festival pada periode Januari–Juli sesuai jadwal panitia.",
      "Peserta dan Kontributor mengirimkan tautan Google Drive video master (akses dibuka untuk tim kurasi/admin) beserta poster resmi film.",
    ],
  },
  {
    heading: "4. Proses Kurasi & Penilaian",
    points: [
      "Film Peserta FFAB akan dinilai secara independen oleh 4 Kurator resmi dengan skala penilaian hingga 100 per kurator (skor maksimal 400).",
      "Film Kontributor ditinjau kelengkapan metadata dan berkasnya oleh Admin Sinea; jika terdapat kekurangan, Kontributor dapat melakukan revisi melalui dashboard.",
    ],
  },
];

export function TorPdfModal({
  open,
  onClose,
  title = "Juknis & Terms of Reference (ToR) Sinea.id",
  onConfirmRead,
}: TorPdfModalProps) {
  const [pdfUrl, setPdfUrl] = useState<string>(DEFAULT_TOR_PDF_URL);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [reachedBottom, setReachedBottom] = useState(false);

  useEffect(() => {
    if (open) {
      setPdfUrl(getTorPdfUrl());
      setReachedBottom(false);
      const timer = setTimeout(() => {
        const el = scrollContainerRef.current;
        if (el && el.scrollHeight <= el.clientHeight + 24) {
          setReachedBottom(true);
        }
      }, 60);
      return () => clearTimeout(timer);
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

        <div
          ref={scrollContainerRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            if (el.scrollTop + el.clientHeight >= el.scrollHeight - 24) {
              setReachedBottom(true);
            }
          }}
          className="flex-1 overflow-y-auto px-5 sm:px-7 py-5 space-y-5 bg-background text-sm leading-relaxed"
        >
          <div className="rounded-xl border border-brand/25 bg-brand/5 px-4 py-3 text-xs text-muted-foreground">
            Silakan baca ringkasan Juknis &amp; Terms of Reference (ToR) di bawah ini sampai selesai. Jika ingin menyimpan versi PDF lengkapnya, gunakan tombol{" "}
            <strong className="text-foreground">Unduh</strong> di pojok kanan atas.
          </div>

          {TOR_READABLE_SECTIONS.map((sec) => (
            <section key={sec.heading} className="space-y-2">
              <h3 className="text-sm sm:text-base font-bold text-foreground">
                {sec.heading}
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-muted-foreground">
                {sec.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        {onConfirmRead && (
          <div className="px-5 py-3.5 border-t border-border bg-muted/30 flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              {reachedBottom
                ? "Dokumen selesai dibaca."
                : "Scroll ke bawah untuk melanjutkan."}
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
