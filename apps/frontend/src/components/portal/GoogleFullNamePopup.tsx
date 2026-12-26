"use client";

import React, { useEffect, useState } from "react";
import { UserCheck, ArrowRight } from "lucide-react";

interface GoogleFullNamePopupProps {
  open: boolean;
  initialName: string;
  accent?: "kontributor" | "peserta";
  onConfirm: (fullName: string) => void;
}

export function GoogleFullNamePopup({
  open,
  initialName,
  accent = "kontributor",
  onConfirm,
}: GoogleFullNamePopupProps) {
  const [fullName, setFullName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && initialName) {
      setFullName(initialName);
    }
  }, [open, initialName]);

  if (!open) return null;

  const isPeserta = accent === "peserta";
  const btnClass = isPeserta
    ? "bg-peserta hover:bg-peserta-dark text-white"
    : "bg-brand hover:bg-brand-dark text-white";
  const badgeClass = isPeserta
    ? "bg-peserta/10 text-peserta"
    : "bg-brand/10 text-brand";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = fullName.trim();
    if (trimmed.length < 3) {
      setError("Masukkan nama lengkap minimal 3 karakter sesuai identitas resmi.");
      return;
    }
    setError(null);
    onConfirm(trimmed);
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="google-fullname-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-card shadow-2xl overflow-hidden">
        <form onSubmit={handleSubmit} className="p-6 sm:p-7 space-y-5">
          <div className="flex items-start gap-3.5">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${badgeClass}`}>
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 id="google-fullname-title" className="text-base sm:text-lg font-bold text-foreground">
                Konfirmasi Nama Lengkap Resmi
              </h2>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                Anda berhasil masuk menggunakan akun Google. Pastikan nama lengkap di bawah sesuai identitas resmi karena akan dicantumkan pada{" "}
                <strong className="text-foreground">Surat Persetujuan</strong> dan{" "}
                <strong className="text-foreground">Invoice Pendaftaran</strong>.
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="google-fullname-input" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Nama Lengkap (Sesuai KTP / Identitas)
            </label>
            <input
              id="google-fullname-input"
              type="text"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Contoh: Dimas Pratama"
              autoFocus
              className="w-full h-11 px-3.5 rounded-xl border border-border bg-muted/40 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand/40"
            />
            {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}
          </div>

          <button
            type="submit"
            className={`w-full h-11 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors ${btnClass}`}
          >
            <span>Simpan &amp; Lanjutkan Pendaftaran</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

