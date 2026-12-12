"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, ArrowRight, BadgeCheck, Check, CheckCircle2, Clock, Copy, Download, FileText, GraduationCap, Hourglass, Info, PartyPopper, RefreshCw, Send, ShieldCheck, UploadCloud, User } from "lucide-react";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import { cn } from "@/lib/utils";
import { LegalDocModal, type LegalDocKey } from "@/components/legal/LegalDocModal";
import { TorPdfModal } from "@/components/legal/TorPdfModal";

type JalurPeserta = "umum" | "pelajar";
type FormPreviewState = "default" | "filled" | "error" | "uploading";
type VerifikasiSubState = "form" | "waiting" | "rejected" | "verified";
type PaymentStatusState = "waiting" | "verifying" | "success";

const REKENING_NO = "1370 0192 8475 2";

export default function PesertaAktivasiPage() {
  const { updatePortalUser } = usePortalAuthStore();

  // Default langsung di Step 2 (Verifikasi Data - Umum) sesuai alur awal setelah daftar
  const [step, setStep] = useState<1 | 2 | 3>(2);
  const [jalur, setJalur] = useState<JalurPeserta>("umum");
  const [verifikasiState, setVerifikasiState] = useState<VerifikasiSubState>("form");
  const [formPreviewState, setFormPreviewState] = useState<FormPreviewState>("filled");

  // Form fields (Umum & Pelajar)
  const [nama, setNama] = useState("Dimas Pratama");
  const [whatsapp, setWhatsapp] = useState("081234567890");
  const [sekolah, setSekolah] = useState("SMA Negeri 3 Yogyakarta");
  const [jenjang, setJenjang] = useState<"SD" | "SMP" | "SMA" | "SMK">("SMA");
  const [docName, setDocName] = useState("ktp_dimas_pratama.jpg");
  const [docSize, setDocSize] = useState("1,4 MB");
  const [uploadProgress, setUploadProgress] = useState(68);
  const [fieldErrors, setFieldErrors] = useState<{
    nama?: string;
    whatsapp?: string;
    sekolah?: string;
    doc?: string;
    agreement?: string;
  }>({});
  const [agreeVerifikasi, setAgreeVerifikasi] = useState(false);

  // Payment step state
  const [paymentMethod, setPaymentMethod] = useState<"bank" | "qris">("bank");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatusState>("waiting");
  const [copied, setCopied] = useState(false);
  const [proofFileName, setProofFileName] = useState("");
  const [proofFileSize, setProofFileSize] = useState("");
  const [agreedToPayment, setAgreedToPayment] = useState(false);
  const [paymentAgreementError, setPaymentAgreementError] = useState("");

  // Shared legal & ToR modals
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocKey | null>(null);
  const [torModalOpen, setTorModalOpen] = useState(false);

  const docInputRef = useRef<HTMLInputElement | null>(null);
  const proofInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (uploadTimerRef.current) clearInterval(uploadTimerRef.current);
    };
  }, []);

  const priceLabel = jalur === "pelajar" ? "Rp100.000" : "Rp200.000";
  const jalurTitle = jalur === "pelajar" ? "Peserta Pelajar" : "Peserta Umum";

  const handleSelectJalur = (next: JalurPeserta) => {
    setJalur(next);
    setFieldErrors({});
    if (next === "pelajar") {
      setNama(formPreviewState === "default" ? "" : "Nadia Kusuma");
      setWhatsapp(formPreviewState === "default" ? "" : "081298765432");
      setSekolah(formPreviewState === "default" ? "" : "SMA Negeri 3 Yogyakarta");
      setDocName(formPreviewState === "default" ? "" : "surat_keterangan_sman3_yk.pdf");
      setDocSize(formPreviewState === "default" ? "" : "840 KB");
    } else {
      setNama(formPreviewState === "default" ? "" : "Dimas Pratama");
      setWhatsapp(formPreviewState === "default" ? "" : "081234567890");
      setDocName(formPreviewState === "default" ? "" : "ktp_dimas_pratama.jpg");
      setDocSize(formPreviewState === "default" ? "" : "1,4 MB");
    }
  };

  const applyFormPreviewState = (state: FormPreviewState) => {
    if (uploadTimerRef.current) clearInterval(uploadTimerRef.current);
    setFormPreviewState(state);
    setFieldErrors({});

    if (state === "default") {
      setNama("");
      setWhatsapp("");
      setSekolah("");
      setDocName("");
      setDocSize("");
      return;
    }

    if (state === "filled") {
      if (jalur === "pelajar") {
        setNama("Nadia Kusuma");
        setSekolah("SMA Negeri 3 Yogyakarta");
        setWhatsapp("081298765432");
        setDocName("surat_keterangan_sman3_yk.pdf");
        setDocSize("840 KB");
      } else {
        setNama("Dimas Pratama");
        setWhatsapp("081234567890");
        setDocName("ktp_dimas_pratama.jpg");
        setDocSize("1,4 MB");
      }
      return;
    }

    if (state === "error") {
      setNama("");
      setWhatsapp("0812");
      setDocName("");
      setFieldErrors({
        nama: jalur === "umum" ? "Nama lengkap wajib diisi sesuai KTP." : "Nama lengkap wajib diisi.",
        whatsapp: "Masukkan nomor WhatsApp aktif.",
        sekolah: jalur === "pelajar" ? "Nama sekolah wajib diisi." : undefined,
        doc: jalur === "umum" ? "Foto KTP wajib diunggah." : "Surat Keterangan Sekolah wajib diunggah.",
      });
      return;
    }

    // uploading
    setNama(jalur === "pelajar" ? "Nadia Kusuma" : "Dimas Pratama");
    setWhatsapp(jalur === "pelajar" ? "081298765432" : "081234567890");
    setDocName(jalur === "pelajar" ? "surat_keterangan_sman3_yk.pdf" : "ktp_dimas_pratama.jpg");
    setDocSize(jalur === "pelajar" ? "840 KB" : "1,4 MB");
    setUploadProgress(68);
  };

  const handleDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (uploadTimerRef.current) clearInterval(uploadTimerRef.current);

    const sizeText = file.size >= 1024 * 1024 ? `${(file.size / (1024 * 1024)).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`;

    setDocName(file.name);
    setDocSize(sizeText);
    setFormPreviewState("uploading");
    setUploadProgress(20);
    setFieldErrors((prev) => ({ ...prev, doc: undefined }));

    uploadTimerRef.current = setInterval(() => {
      setUploadProgress((prev) => {
        const next = Math.min(100, prev + 25);
        if (next >= 100) {
          if (uploadTimerRef.current) clearInterval(uploadTimerRef.current);
          setFormPreviewState("filled");
        }
        return next;
      });
    }, 300);
  };

  const handleSubmitVerification = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: typeof fieldErrors = {};
    if (!nama.trim()) {
      errors.nama = jalur === "umum" ? "Nama lengkap wajib diisi sesuai KTP." : "Nama lengkap wajib diisi.";
    }
    if (!whatsapp.trim() || whatsapp.replace(/\D/g, "").length < 9) {
      errors.whatsapp = "Masukkan nomor WhatsApp aktif.";
    }
    if (jalur === "pelajar" && !sekolah.trim()) {
      errors.sekolah = "Nama sekolah wajib diisi.";
    }
    if (!docName) {
      errors.doc = jalur === "umum" ? "Foto KTP wajib diunggah." : "Surat Keterangan Sekolah wajib diunggah.";
    }
    if (!agreeVerifikasi) {
      errors.agreement = "Anda wajib menyetujui Terms & Conditions, Privacy Policy, dan ToR sebelum mengirim.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setVerifikasiState("waiting");
    updatePortalUser({ status: "locked" });
  };

  const handleCopyRekening = async () => {
    try {
      await navigator.clipboard.writeText(REKENING_NO.replace(/\s+/g, ""));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeText = file.size >= 1024 * 1024 ? `${(file.size / (1024 * 1024)).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`;
    setProofFileName(file.name);
    setProofFileSize(sizeText);
  };

  const handleSendPaymentProof = () => {
    if (!agreedToPayment) {
      setPaymentAgreementError("Anda wajib menyetujui Payment Policy dan Refund Policy sebelum mengirim bukti pembayaran.");
      return;
    }
    setPaymentAgreementError("");
    setPaymentStatus("verifying");
    updatePortalUser({ status: "waiting_payment" });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Top Bar Back Link + Page Title */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/peserta/dashboard" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Kembali ke Dashboard</span>
          </Link>

          {/* Switcher Jalur cepat agar mudah dicek backend/tim */}
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-muted/70 border border-border">
            <button
              type="button"
              onClick={() => handleSelectJalur("umum")}
              className={cn("px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors", jalur === "umum" ? "bg-peserta text-white shadow-sm" : "text-muted-foreground hover:text-foreground")}
            >
              Jalur Umum
            </button>
            <button
              type="button"
              onClick={() => handleSelectJalur("pelajar")}
              className={cn("px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors", jalur === "pelajar" ? "bg-peserta text-white shadow-sm" : "text-muted-foreground hover:text-foreground")}
            >
              Jalur Pelajar
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-foreground">{step === 3 ? "Pembayaran Pendaftaran" : "Aktivasi Akun Peserta"}</h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              {step === 1
                ? "Pilih kategori kepesertaan Anda sebelum melakukan verifikasi data."
                : step === 2
                  ? `Jalur ${jalurTitle} • ${jalur === "umum" ? "Lengkapi data diri dan unggah foto KTP Anda." : "Lengkapi data sekolah dan surat keterangan resmi."}`
                  : "Selesaikan pembayaran untuk mengaktifkan akun Peserta Anda."}
            </p>
          </div>

          {step === 2 && verifikasiState === "form" && (
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Preview Status Form">
              {(
                [
                  { id: "default", label: "Default" },
                  { id: "filled", label: "Terisi" },
                  { id: "error", label: "Error" },
                  { id: "uploading", label: "Mengunggah" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => applyFormPreviewState(item.id)}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-xs font-semibold transition-colors shadow-sm",
                    formPreviewState === item.id ? "bg-peserta text-white" : "bg-card border border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Horizontal 3-Step Stepper */}
        <div className="bg-card border border-border rounded-2xl p-3.5 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {[
            { id: 1 as const, label: "Pilih Jalur" },
            { id: 2 as const, label: "Verifikasi Data" },
            { id: 3 as const, label: "Pembayaran" },
          ].map((item) => {
            const isActive = step === item.id;
            const isDone = step > item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setStep(item.id)}
                className={cn(
                  "flex items-center gap-3 rounded-xl p-3 text-left transition-colors",
                  isActive ? "bg-sky-50/80 dark:bg-sky-950/40 ring-1 ring-peserta text-peserta" : isDone ? "bg-muted/50 text-foreground" : "bg-muted/35 text-muted-foreground hover:text-foreground",
                )}
              >
                <span className={cn("w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0", isActive || isDone ? "bg-peserta text-white" : "bg-muted text-muted-foreground")}>
                  {isDone ? <Check className="w-4 h-4" aria-hidden="true" /> : item.id}
                </span>
                <span className="text-xs sm:text-sm font-semibold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP 1: PILIH JALUR */}
      {step === 1 && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {(
            [
              {
                id: "umum" as const,
                title: "Peserta Umum",
                price: "Rp200.000",
                desc: "Untuk sineas umum, komunitas film, atau rumah produksi independen.",
                doc: "Wajib mengunggah foto/scan KTP yang masih berlaku.",
                Icon: User,
              },
              {
                id: "pelajar" as const,
                title: "Peserta Pelajar",
                price: "Rp100.000",
                desc: "Khusus siswa/siswi aktif jenjang SD, SMP, SMA, atau SMK.",
                doc: "Wajib mengunggah Surat Keterangan Sekolah resmi.",
                Icon: GraduationCap,
              },
            ] as const
          ).map((item) => {
            const selected = jalur === item.id;
            const Icon = item.Icon;
            return (
              <article
                key={item.id}
                className={cn("bg-card border rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-5 transition-all", selected ? "border-peserta ring-2 ring-peserta/20" : "border-border hover:border-peserta/40")}
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-peserta flex items-center justify-center">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="text-lg font-bold text-peserta tabular-nums">{item.price}</span>
                  </div>
                  <h2 className="text-lg font-bold text-foreground">{item.title}</h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                  <p className="text-xs font-medium text-foreground bg-muted/60 rounded-xl px-3.5 py-2.5">{item.doc}</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    handleSelectJalur(item.id);
                    setVerifikasiState("form");
                    setStep(2);
                  }}
                  className={cn(
                    "w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors",
                    selected ? "bg-peserta hover:bg-peserta-dark text-white" : "border border-border bg-background hover:bg-muted text-foreground",
                  )}
                >
                  <span>Pilih {item.title}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </article>
            );
          })}
        </section>
      )}

      {/* STEP 2: VERIFIKASI DATA */}
      {step === 2 && (
        <>
          {/* Switcher Status Verifikasi agar tim backend bisa cek Waiting / Rejected / Verified */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-card border border-border/70 text-xs">
            <span className="text-muted-foreground font-semibold">Simulasi Status Verifikasi:</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "form", label: "Isi Form" },
                  { id: "waiting", label: "Menunggu Verifikasi" },
                  { id: "rejected", label: "Dokumen Ditolak" },
                  { id: "verified", label: "Terverifikasi" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setVerifikasiState(item.id)}
                  className={cn("px-2.5 py-1 rounded-lg font-semibold transition-colors", verifikasiState === item.id ? "bg-peserta text-white" : "bg-muted text-muted-foreground hover:text-foreground")}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {verifikasiState === "form" && (
            <form onSubmit={handleSubmitVerification} className="bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col gap-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="peserta-nama" className="text-sm font-semibold text-foreground">
                    {jalur === "umum" ? "Nama Lengkap (sesuai KTP)" : "Nama Lengkap"}
                  </label>
                  <input
                    id="peserta-nama"
                    type="text"
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder={jalur === "umum" ? "Masukkan nama lengkap sesuai KTP" : "Masukkan nama lengkap siswa"}
                    className={cn(
                      "rounded-xl border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2",
                      fieldErrors.nama ? "border-rose-500 focus:ring-rose-500/25" : "border-border focus:ring-peserta/25 focus:border-peserta",
                    )}
                  />
                  {fieldErrors.nama && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{fieldErrors.nama}</p>}
                </div>

                {jalur === "pelajar" && (
                  <>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="peserta-sekolah" className="text-sm font-semibold text-foreground">
                        Nama Sekolah
                      </label>
                      <input
                        id="peserta-sekolah"
                        type="text"
                        value={sekolah}
                        onChange={(e) => setSekolah(e.target.value)}
                        placeholder="Masukkan nama sekolah"
                        className={cn(
                          "rounded-xl border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2",
                          fieldErrors.sekolah ? "border-rose-500 focus:ring-rose-500/25" : "border-border focus:ring-peserta/25 focus:border-peserta",
                        )}
                      />
                      {fieldErrors.sekolah && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{fieldErrors.sekolah}</p>}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="peserta-jenjang" className="text-sm font-semibold text-foreground">
                        Jenjang
                      </label>
                      <select
                        id="peserta-jenjang"
                        value={jenjang}
                        onChange={(e) => setJenjang(e.target.value as "SD" | "SMP" | "SMA" | "SMK")}
                        className="rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-peserta/25 focus:border-peserta"
                      >
                        <option value="SD">SD</option>
                        <option value="SMP">SMP</option>
                        <option value="SMA">SMA</option>
                        <option value="SMK">SMK</option>
                      </select>
                    </div>
                  </>
                )}

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="peserta-wa" className="text-sm font-semibold text-foreground">
                    Nomor WhatsApp
                  </label>
                  <input
                    id="peserta-wa"
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="Contoh: 081234567890"
                    className={cn(
                      "rounded-xl border bg-background px-3.5 py-2.5 text-sm text-foreground tabular-nums placeholder:text-muted-foreground focus:outline-none focus:ring-2",
                      fieldErrors.whatsapp ? "border-rose-500 focus:ring-rose-500/25" : "border-border focus:ring-peserta/25 focus:border-peserta",
                    )}
                  />
                  {fieldErrors.whatsapp && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{fieldErrors.whatsapp}</p>}
                </div>
              </div>

              {/* Upload Dokumen (Foto KTP / Surat Keterangan Sekolah) */}
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-foreground">{jalur === "umum" ? "Foto KTP" : "Surat Keterangan Sekolah"}</span>
                  {jalur === "pelajar" && (
                    <button type="button" onClick={() => alert("Template Surat Keterangan Sekolah akan diunduh dari backend.")} className="inline-flex items-center gap-1 text-xs font-semibold text-peserta hover:underline">
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Unduh Template</span>
                    </button>
                  )}
                </div>

                <input ref={docInputRef} type="file" accept={jalur === "umum" ? "image/*" : ".pdf,image/*"} onChange={handleDocUpload} className="hidden" />

                {formPreviewState === "uploading" ? (
                  <div className="rounded-xl bg-muted/45 border border-border p-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-sm font-semibold">
                      <span className="text-foreground truncate">Mengunggah {docName}...</span>
                      <span className="text-peserta tabular-nums">{uploadProgress}%</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-muted overflow-hidden">
                      <div className="h-full bg-peserta rounded-full transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
                    </div>
                  </div>
                ) : docName && formPreviewState === "filled" ? (
                  <div className="rounded-xl bg-muted/45 border border-border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-peserta flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">{docName}</p>
                        <p className="text-xs text-emerald-700 dark:text-emerald-300 tabular-nums mt-0.5">Siap dikirim • {docSize}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => docInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold text-peserta transition-colors shrink-0"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{jalur === "umum" ? "Ganti Foto" : "Ganti Berkas"}</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => docInputRef.current?.click()}
                    className={cn(
                      "border-2 border-dashed rounded-xl p-8 bg-muted/25 hover:bg-sky-50/40 dark:hover:bg-sky-950/20 flex flex-col items-center text-center gap-2 transition-colors",
                      fieldErrors.doc ? "border-rose-500" : "border-border hover:border-peserta/50",
                    )}
                  >
                    <div className="w-11 h-11 rounded-full bg-sky-50 dark:bg-sky-950/40 text-peserta flex items-center justify-center">
                      <UploadCloud className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <p className="text-sm font-semibold text-foreground">{jalur === "umum" ? "Seret & lepas foto KTP di sini, atau pilih berkas" : "Seret & lepas surat keterangan di sini, atau pilih berkas"}</p>
                    <p className="text-xs text-muted-foreground">{jalur === "umum" ? "Format JPG atau PNG, maksimal 5 MB" : "Format PDF atau JPG, maksimal 5 MB"}</p>
                  </button>
                )}

                {fieldErrors.doc && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{fieldErrors.doc}</p>}

                <p className="text-xs sm:text-sm text-muted-foreground">
                  {jalur === "umum"
                    ? "Pastikan foto KTP terlihat jelas, tidak buram atau terpotong, dan seluruh teks dapat terbaca."
                    : "Surat keterangan wajib ditandatangani oleh kepala sekolah atau pembina dan dibubuhi stempel resmi sekolah."}
                </p>

                <div className="flex items-center gap-1.5 text-peserta">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <p className="text-xs font-semibold">Data Anda hanya digunakan untuk verifikasi</p>
                </div>
              </div>

              {/* Safeguard Agreement: Terms & Conditions, Privacy Policy, dan ToR (PDF) */}
              <div className="rounded-xl border border-border bg-muted/35 p-4 space-y-2.5">
                <label htmlFor="peserta-agree-verifikasi" className="flex items-start gap-3 cursor-pointer">
                  <input
                    id="peserta-agree-verifikasi"
                    type="checkbox"
                    checked={agreeVerifikasi}
                    onChange={(e) => {
                      setAgreeVerifikasi(e.target.checked);
                      if (e.target.checked) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          agreement: undefined,
                        }));
                      }
                    }}
                    className="mt-0.5 h-4 w-4 rounded border-border accent-peserta shrink-0"
                  />
                  <span className="text-xs sm:text-sm text-foreground leading-relaxed">
                    Saya telah membaca dan menyetujui{" "}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setActiveLegalDoc("terms");
                      }}
                      className="font-semibold text-peserta hover:underline"
                    >
                      Terms &amp; Conditions
                    </button>
                    ,{" "}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setActiveLegalDoc("privacy");
                      }}
                      className="font-semibold text-peserta hover:underline"
                    >
                      Privacy Policy
                    </button>
                    , serta{" "}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setTorModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-peserta hover:underline"
                    >
                      <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Terms of Reference</span>
                    </button>
                    .
                  </span>
                </label>
                {fieldErrors.agreement && <p className="text-xs font-medium text-rose-600 dark:text-rose-400 pl-7">{fieldErrors.agreement}</p>}
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 text-peserta text-xs sm:text-sm font-semibold transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Kembali</span>
                </button>

                <button type="submit" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors">
                  <span>Kirim untuk Verifikasi</span>
                  <Send className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </form>
          )}

          {verifikasiState === "waiting" && (
            <section className="bg-card border border-border rounded-2xl p-8 shadow-sm flex flex-col items-center text-center gap-4">
              <div className="w-14 h-14 rounded-full bg-[#F3EEFF] dark:bg-[#2E1065]/50 text-[#5B21B6] dark:text-[#DDD6FE] flex items-center justify-center">
                <Hourglass className="w-7 h-7" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground">Dokumen Sedang Diverifikasi</h2>
                <p className="text-sm text-muted-foreground max-w-md mt-1 leading-relaxed">
                  Tim panitia festival sedang memeriksa data dan dokumen ({docName || "berkas verifikasi"}) Anda. Setelah terverifikasi, tahap pembayaran akan terbuka.
                </p>
              </div>
              <button type="button" onClick={() => setVerifikasiState("verified")} className="px-4 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors">
                Simulasikan Lolos Verifikasi
              </button>
            </section>
          )}

          {verifikasiState === "rejected" && (
            <section className="bg-card border border-rose-200 dark:border-rose-800/60 rounded-2xl p-8 shadow-sm flex flex-col items-center text-center gap-4">
              <div className="w-14 h-14 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <AlertCircle className="w-7 h-7" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground">Verifikasi Dokumen Ditolak</h2>
                <p className="text-sm text-muted-foreground max-w-md mt-1 leading-relaxed">Dokumen kurang jelas atau belum sesuai persyaratan jalur {jalurTitle}. Silakan unggah ulang dokumen yang valid.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setVerifikasiState("form");
                  applyFormPreviewState("default");
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold shadow-sm transition-colors"
              >
                <UploadCloud className="w-4 h-4" aria-hidden="true" />
                <span>Unggah Ulang Dokumen</span>
              </button>
            </section>
          )}

          {verifikasiState === "verified" && (
            <section className="bg-card border border-emerald-200 dark:border-emerald-800/60 rounded-2xl p-8 shadow-sm flex flex-col items-center text-center gap-4">
              <div className="w-14 h-14 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
                <BadgeCheck className="w-7 h-7" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground">Dokumen Terverifikasi</h2>
                <p className="text-sm text-muted-foreground max-w-md mt-1 leading-relaxed">Data identitas jalur {jalurTitle} telah disetujui. Lanjutkan ke tahap pembayaran pendaftaran untuk mengaktifkan akun Anda.</p>
              </div>
              <button type="button" onClick={() => setStep(3)} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-sm font-semibold shadow-sm transition-colors">
                <span>Lanjut ke Pembayaran</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </section>
          )}
        </>
      )}

      {/* STEP 3: PEMBAYARAN PESERTA */}
      {step === 3 && (
        <div className="flex flex-col gap-6">
          {/* Summary Card */}
          <section className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <p className="text-base sm:text-lg font-bold text-foreground">
                Biaya Pendaftaran {jalurTitle}, 1 film, {priceLabel}
              </p>
              <div className="flex items-center gap-1.5 text-muted-foreground text-xs sm:text-sm">
                <Info className="w-4 h-4 text-peserta shrink-0" aria-hidden="true" />
                <span>Biaya dibayar per film dan tidak dapat dikembalikan</span>
              </div>
            </div>
            <span className="text-2xl font-bold text-peserta tabular-nums shrink-0">{priceLabel}</span>
          </section>

          {/* Two-Column Payment Instructions & Upload Proof */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Left: Payment Instructions */}
            <section className="bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col gap-5 h-full">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-foreground">Instruksi Pembayaran</h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("bank")}
                    className={cn("px-3 py-1.5 rounded-full text-xs font-semibold transition-colors", paymentMethod === "bank" ? "bg-peserta text-white" : "bg-muted text-muted-foreground hover:text-foreground")}
                  >
                    Transfer Bank
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("qris")}
                    className={cn("px-3 py-1.5 rounded-full text-xs font-semibold transition-colors", paymentMethod === "qris" ? "bg-peserta text-white" : "bg-muted text-muted-foreground hover:text-foreground")}
                  >
                    QRIS
                  </button>
                </div>
              </div>

              {paymentMethod === "bank" ? (
                <div className="flex flex-col gap-4">
                  <div className="bg-muted/50 border border-border/60 rounded-xl p-4 flex flex-col gap-2">
                    <p className="text-xs font-medium text-muted-foreground">Bank Mandiri • a.n. SINEA Festival Film</p>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-lg sm:text-xl font-bold text-foreground tabular-nums">{REKENING_NO}</span>
                      <button type="button" onClick={handleCopyRekening} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/40 text-peserta hover:bg-sky-100 text-xs font-semibold transition-colors">
                        {copied ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                        <span>{copied ? "Tersalin" : "Salin"}</span>
                      </button>
                    </div>
                  </div>
                  <ol className="flex flex-col gap-1.5 text-xs sm:text-sm text-muted-foreground list-decimal list-inside leading-relaxed">
                    <li>Transfer sesuai nominal tepat hingga tiga digit terakhir.</li>
                    <li>Simpan tangkapan layar atau struk bukti transfer.</li>
                    <li>Unggah bukti pembayaran pada panel di sebelah kanan.</li>
                  </ol>
                </div>
              ) : (
                <div className="flex flex-col items-center text-center gap-3 bg-muted/45 border border-border/60 rounded-xl p-5">
                  <div className="w-36 h-36 bg-white rounded-xl p-3 shadow-sm flex items-center justify-center">
                    <svg width="112" height="112" viewBox="0 0 112 112" fill="none" role="img" aria-label="Kode QRIS Pembayaran SINEA">
                      <rect x="4" y="4" width="32" height="32" rx="4" stroke="#0B1C30" strokeWidth="6" />
                      <rect x="14" y="14" width="12" height="12" fill="#0B1C30" />
                      <rect x="76" y="4" width="32" height="32" rx="4" stroke="#0B1C30" strokeWidth="6" />
                      <rect x="86" y="14" width="12" height="12" fill="#0B1C30" />
                      <rect x="4" y="76" width="32" height="32" rx="4" stroke="#0B1C30" strokeWidth="6" />
                      <rect x="14" y="86" width="12" height="12" fill="#0B1C30" />
                      <rect x="46" y="10" width="10" height="10" fill="#0B1C30" />
                      <rect x="46" y="28" width="10" height="10" fill="#0B1C30" />
                      <rect x="46" y="46" width="20" height="20" rx="3" fill="#024D94" />
                      <rect x="12" y="48" width="12" height="12" fill="#0B1C30" />
                      <rect x="76" y="48" width="12" height="12" fill="#0B1C30" />
                      <rect x="76" y="76" width="14" height="14" fill="#0B1C30" />
                      <rect x="94" y="94" width="14" height="14" fill="#0B1C30" />
                      <rect x="48" y="80" width="12" height="12" fill="#0B1C30" />
                    </svg>
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground">Pindai kode QRIS di atas melalui aplikasi e-wallet atau mobile banking Anda.</p>
                </div>
              )}
            </section>

            {/* Right: Upload Proof & Status Area */}
            <section className="bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-5 h-full">
              <div className="flex flex-col gap-4">
                <h2 className="text-lg font-bold text-foreground">Unggah Bukti Pembayaran</h2>

                <input ref={proofInputRef} type="file" accept="image/*,.pdf" onChange={handleProofUpload} className="hidden" />

                <button
                  type="button"
                  onClick={() => proofInputRef.current?.click()}
                  className="border-2 border-dashed border-border hover:border-peserta/50 rounded-xl p-6 bg-muted/25 hover:bg-sky-50/40 dark:hover:bg-sky-950/20 flex flex-col items-center text-center gap-2 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-sky-50 dark:bg-sky-950/40 text-peserta flex items-center justify-center">
                    <UploadCloud className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-foreground">{proofFileName ? `${proofFileName} (${proofFileSize})` : "Pilih atau seret bukti transfer"}</p>
                  <p className="text-xs text-muted-foreground">JPG, PNG, atau PDF maksimal 5 MB</p>
                </button>

                {/* 3-State Status Area */}
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">Status Pembayaran</span>
                    <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Simulasi Status Pembayaran">
                      {(
                        [
                          { id: "waiting", label: "Menunggu Pembayaran" },
                          { id: "verifying", label: "Verifikasi" },
                          { id: "success", label: "Berhasil" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setPaymentStatus(opt.id);
                            if (opt.id === "success") {
                              updatePortalUser({ status: "unlocked" });
                            }
                          }}
                          className={cn("px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors", paymentStatus === opt.id ? "bg-peserta text-white" : "bg-muted text-muted-foreground hover:text-foreground")}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div
                    className={cn(
                      "rounded-xl p-3.5 flex items-center gap-2.5 text-sm font-semibold",
                      paymentStatus === "waiting"
                        ? "bg-[#FFF4E5] text-[#7C3F00] dark:bg-[#4A2800]/50 dark:text-[#FFD8A8]"
                        : paymentStatus === "verifying"
                          ? "bg-[#F3EEFF] text-[#4C1D95] dark:bg-[#2E1065]/45 dark:text-[#DDD6FE]"
                          : "bg-[#ECFDF5] text-[#065F46] dark:bg-[#064E3B]/40 dark:text-[#A7F3D0]",
                    )}
                  >
                    {paymentStatus === "waiting" ? (
                      <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : paymentStatus === "verifying" ? (
                      <Hourglass className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>{paymentStatus === "waiting" ? "Menunggu Pembayaran" : paymentStatus === "verifying" ? "Menunggu Verifikasi Pembayaran" : "Berhasil"}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-muted/35 p-3.5 space-y-2">
                <label htmlFor="peserta-agree-payment" className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    id="peserta-agree-payment"
                    type="checkbox"
                    checked={agreedToPayment}
                    onChange={(e) => {
                      setAgreedToPayment(e.target.checked);
                      if (e.target.checked) setPaymentAgreementError("");
                    }}
                    className="mt-0.5 h-4 w-4 rounded border-border accent-peserta shrink-0"
                  />
                  <span className="text-xs text-foreground leading-relaxed">
                    Saya menyetujui{" "}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setActiveLegalDoc("payment");
                      }}
                      className="font-semibold text-peserta hover:underline"
                    >
                      Payment Policy
                    </button>{" "}
                    dan{" "}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setActiveLegalDoc("refund");
                      }}
                      className="font-semibold text-peserta hover:underline"
                    >
                      Refund Policy
                    </button>
                    .
                  </span>
                </label>
                {paymentAgreementError && <p className="text-xs font-medium text-rose-600 dark:text-rose-400 pl-6">{paymentAgreementError}</p>}
              </div>

              <button
                type="button"
                onClick={handleSendPaymentProof}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-sm font-semibold shadow-sm transition-colors"
              >
                <UploadCloud className="w-4 h-4" aria-hidden="true" />
                <span>Kirim Bukti Pembayaran</span>
              </button>
            </section>
          </div>

          {/* Celebratory Success Card */}
          {paymentStatus === "success" && (
            <section className="bg-[#ECFDF5] dark:bg-[#064E3B]/40 border border-[#10B981]/30 rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-[#047857] text-white flex items-center justify-center shrink-0">
                  <PartyPopper className="w-7 h-7" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-[#065F46] dark:text-[#A7F3D0]">Akun Anda aktif</h2>
                  <p className="text-xs sm:text-sm text-[#065F46]/90 dark:text-[#A7F3D0]/90 mt-0.5">Pembayaran terkonfirmasi. Anda kini dapat mengelola film dan mengirim submission.</p>
                </div>
              </div>

              <Link href="/peserta/dashboard" className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white text-sm font-semibold shadow-sm transition-colors shrink-0">
                <span>Buka Dashboard</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </section>
          )}
        </div>
      )}

      <LegalDocModal docType={activeLegalDoc} onClose={() => setActiveLegalDoc(null)} />
      <TorPdfModal open={torModalOpen} onClose={() => setTorModalOpen(false)} />
    </div>
  );
}
