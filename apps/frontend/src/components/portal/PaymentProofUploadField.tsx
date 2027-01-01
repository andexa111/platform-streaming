"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Receipt,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { api } from "@/lib/api";
import { openProtectedDocument } from "@/lib/pdf-viewer";
import { BankTransferSummaryBox } from "@/components/portal/BankTransferSummaryBox";

export interface PaymentProofUploadFieldProps {
  variant?: "kontributor" | "peserta";
  fileName: string;
  fileUrl: string;
  uploading: boolean;
  onUploadingChange: (uploading: boolean) => void;
  onChange: (next: { fileName: string; fileUrl: string }) => void;
  onError?: (message: string | null) => void;
}

const ALLOWED_EXTS = [".jpg", ".jpeg", ".png", ".webp", ".pdf"];
const ALLOWED_MIMES = [
  "image/jpeg",
  "image/jpg",
  "image/pjpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

function isPdfProof(fileName: string, fileUrl: string): boolean {
  const nameLower = (fileName || "").toLowerCase();
  const urlLower = (fileUrl || "").split("?")[0].toLowerCase();
  return nameLower.endsWith(".pdf") || urlLower.endsWith(".pdf");
}

export function PaymentProofUploadField({
  variant = "kontributor",
  fileName,
  fileUrl,
  uploading,
  onUploadingChange,
  onChange,
  onError,
}: PaymentProofUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);

  const isPeserta = variant === "peserta";
  const accentText = isPeserta ? "text-peserta" : "text-brand";
  const accentHoverBorder = isPeserta ? "hover:border-peserta/60" : "hover:border-brand/60";
  const accentIconBg = isPeserta
    ? "bg-sky-50 dark:bg-peserta/20 text-peserta"
    : "bg-sky-50 dark:bg-sky-950/40 text-brand";

  const isPdf = isPdfProof(fileName, fileUrl);

  // Fetch protected R2 image preview via authenticated backend proxy so media.sinea.id JWT gate never blocks preview
  useEffect(() => {
    if (!fileUrl || fileUrl.startsWith("blob:") || isPdf) {
      setPreviewObjectUrl((prev) => {
        if (prev && prev.startsWith("blob:") && fileUrl.startsWith("blob:")) return fileUrl;
        return fileUrl.startsWith("blob:") ? fileUrl : null;
      });
      return;
    }

    let cancelled = false;
    let createdBlobUrl: string | null = null;

    api
      .get(`/creator/payment-proof?url=${encodeURIComponent(fileUrl)}`, {
        responseType: "blob",
      })
      .then((res) => {
        if (cancelled) return;
        createdBlobUrl = URL.createObjectURL(res.data);
        setPreviewObjectUrl(createdBlobUrl);
      })
      .catch(() => {
        if (!cancelled) setPreviewObjectUrl(null);
      });

    return () => {
      cancelled = true;
      if (createdBlobUrl) {
        URL.revokeObjectURL(createdBlobUrl);
      }
    };
  }, [fileUrl, isPdf]);

  const reportError = (msg: string | null) => {
    setLocalError(msg);
    onError?.(msg);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const isValidType =
      ALLOWED_MIMES.includes(file.type) || ALLOWED_EXTS.some((ext) => lowerName.endsWith(ext));

    if (!isValidType) {
      reportError("Bukti pembayaran harus berformat JPG, PNG, WebP, atau PDF.");
      e.target.value = "";
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      reportError("Ukuran file bukti pembayaran maksimal 20 MB.");
      e.target.value = "";
      return;
    }

    reportError(null);
    const tempObjectUrl = URL.createObjectURL(file);
    onChange({ fileName: file.name, fileUrl: tempObjectUrl });
    if (!lowerName.endsWith(".pdf")) {
      setPreviewObjectUrl(tempObjectUrl);
    } else {
      setPreviewObjectUrl(null);
    }

    onUploadingChange(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await api.post("/creator/upload-payment-proof", fd);
      if (res.data?.paymentProofUrl) {
        onChange({
          fileName: file.name,
          fileUrl: res.data.paymentProofUrl,
        });
      } else {
        throw new Error("URL bukti pembayaran tidak diterima dari server.");
      }
    } catch (err: any) {
      const status = err?.response?.status;
      const serverMsg = Array.isArray(err?.response?.data?.message)
        ? err.response.data.message[0]
        : typeof err?.response?.data?.message === "string"
        ? err.response.data.message
        : "";
      const detail = serverMsg || err?.message || "Gagal menghubungi server.";
      reportError(
        `Gagal mengunggah bukti pembayaran${status ? ` (HTTP ${status})` : ""}: ${detail}`
      );
      onChange({ fileName: "", fileUrl: "" });
      setPreviewObjectUrl(null);
      e.target.value = "";
    } finally {
      URL.revokeObjectURL(tempObjectUrl);
      onUploadingChange(false);
    }
  };

  const handleClear = () => {
    reportError(null);
    setPreviewObjectUrl(null);
    onChange({ fileName: "", fileUrl: "" });
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="flex flex-col gap-3">
      <BankTransferSummaryBox variant={variant} />
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
        onChange={handleFileSelect}
        className="hidden"
      />

      {!fileName && !fileUrl ? (
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className={`border-2 border-dashed border-border ${accentHoverBorder} rounded-2xl p-6 flex flex-col items-center justify-center text-center bg-muted/20 hover:bg-sky-50/40 dark:hover:bg-sky-950/20 transition-colors cursor-pointer disabled:opacity-50`}
        >
          <div className={`w-11 h-11 rounded-xl ${accentIconBg} flex items-center justify-center mb-2.5`}>
            <UploadCloud className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-foreground">
            Unggah Bukti Pembayaran (Transfer / QRIS)
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            JPG, PNG, WebP, atau PDF • Maksimal 20 MB
          </p>
        </button>
      ) : (
        <div className="border border-border rounded-2xl p-4 bg-muted/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {previewObjectUrl && !isPdf ? (
              <img
                src={previewObjectUrl}
                alt="Preview bukti pembayaran"
                className="w-16 h-16 object-cover rounded-xl border border-border shrink-0 bg-background"
              />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-200/70 dark:border-emerald-800/50">
                {isPdf ? <FileText className="w-5 h-5" /> : <Receipt className="w-5 h-5" />}
              </div>
            )}

            <div className="min-w-0">
              {uploading ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 mb-1">
                  Mengunggah ke R2...
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 mb-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Terunggah ke R2
                </span>
              )}
              <p className="text-sm font-semibold text-foreground truncate">
                {fileName || "Bukti_Pembayaran"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {fileUrl && !fileUrl.startsWith("blob:") && (
              <button
                type="button"
                onClick={() =>
                  openProtectedDocument(
                    `/creator/payment-proof?url=${encodeURIComponent(fileUrl)}`,
                    fileUrl
                  )
                }
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold ${accentText} transition-colors`}
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Lihat File</span>
              </button>
            )}
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="px-3.5 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors disabled:opacity-50"
            >
              {uploading ? "Mengunggah..." : "Ganti File"}
            </button>
            <button
              type="button"
              disabled={uploading}
              onClick={handleClear}
              aria-label="Hapus bukti pembayaran"
              className="p-2 rounded-xl border border-border bg-background hover:bg-rose-50 dark:hover:bg-rose-950/30 text-muted-foreground hover:text-rose-600 transition-colors disabled:opacity-50"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {localError && (
        <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{localError}</span>
        </div>
      )}
    </div>
  );
}

