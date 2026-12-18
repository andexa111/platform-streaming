"use client";

import React, { useEffect, useRef, useState } from "react";
import Script from "next/script";
import Link from "next/link";
import { api } from "@/lib/api";
import {
  MIDTRANS_CLIENT_KEY,
  MIDTRANS_SNAP_SCRIPT_URL,
  triggerCreatorMidtransCheckout,
} from "@/lib/midtrans-snap";
import { AlertCircle, ArrowLeft, ArrowRight, BadgeCheck, Check, CheckCircle2, Clock, CreditCard, Download, FileText, GraduationCap, Hourglass, Info, PartyPopper, RefreshCw, Send, ShieldCheck, UploadCloud, User, X, XCircle } from "lucide-react";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import { formatNowWib, usePortalTransactionStore } from "@/lib/portal-transactions";
import { cn } from "@/lib/utils";
import { LegalDocModal, type LegalDocKey } from "@/components/legal/LegalDocModal";
import { TorPdfModal } from "@/components/legal/TorPdfModal";
import { GoogleFullNamePopup } from "@/components/portal/GoogleFullNamePopup";
import { PortalOfficialDocsCard } from "@/components/portal/PortalOfficialDocsCard";
import { printPortalInvoice } from "@/lib/official-docs";

type JalurPeserta = "umum" | "pelajar";
type FormPreviewState = "default" | "filled" | "error" | "uploading";
type VerifikasiSubState = "form" | "waiting" | "rejected" | "verified";
type PaymentStatusState = "pending" | "paid" | "failed" | "expired";

const INVOICE_NO = "INV-SINEA-2026-091";

export default function PesertaAktivasiPage() {
  const { user, updatePortalUser } = usePortalAuthStore();
  const { upsertTransaction } = usePortalTransactionStore();

  // Default langsung di Step 2 (Verifikasi Data - Umum) sesuai alur awal setelah daftar
  const [step, setStep] = useState<1 | 2 | 3>(2);
  const [jalur, setJalur] = useState<JalurPeserta>("umum");
  const [verifikasiState, setVerifikasiState] = useState<VerifikasiSubState>("form");
  const [formPreviewState, setFormPreviewState] = useState<FormPreviewState>("default");

  // Form fields (Umum & Pelajar)
  const [nama, setNama] = useState(user?.name || "");
  const [whatsapp, setWhatsapp] = useState(user?.phone || "");
  const [sekolah, setSekolah] = useState(user?.schoolName || "");
  const [jenjang, setJenjang] = useState<"SD" | "SMP" | "SMA" | "SMK">("SMA");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [docName, setDocName] = useState("");
  const [googleNamePopupOpen, setGoogleNamePopupOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("google") === "1") {
        setGoogleNamePopupOpen(true);
      }
    }
  }, []);

  useEffect(() => {
    api
      .get("/onboarding/status")
      .then((res) => {
        const d = res.data;
        if (!d?.started) return;
        if (d.fullName) setNama(d.fullName);
        if (d.phone) setWhatsapp(d.phone);
        if (d.schoolName) setSekolah(d.schoolName);
        if (d.roleTarget === "peserta_pelajar") setJalur("pelajar");
        if (d.roleTarget === "peserta_umum") setJalur("umum");

        if (d.onboardingStatus === "PENDING_DOCS") {
          setStep(2);
          setVerifikasiState("waiting");
        } else if (d.onboardingStatus === "REJECTED") {
          setStep(2);
          setVerifikasiState("rejected");
        } else if (d.onboardingStatus === "APPROVED_FOR_PAYMENT") {
          setVerifikasiState("verified");
          setStep(3);
        } else if (
          d.onboardingStatus === "PAID_FILLING_FORM" ||
          d.onboardingStatus === "PENDING_FINAL_ACC"
        ) {
          setVerifikasiState("verified");
          setPaymentStatus("paid");
          setStep(3);
        } else if (d.onboardingStatus === "ACTIVE_UNLOCKED") {
          updatePortalUser({ status: "unlocked" });
        }
      })
      .catch(() => {
        // fallback to local preview state
      });
  }, []);
  const [docSize, setDocSize] = useState("");
  const [uploadProgress, setUploadProgress] = useState(68);
  const [fieldErrors, setFieldErrors] = useState<{
    nama?: string;
    whatsapp?: string;
    sekolah?: string;
    doc?: string;
    agreement?: string;
  }>({});
  const [agreeVerifikasi, setAgreeVerifikasi] = useState(false);
  const [readDocs, setReadDocs] = useState({
    terms: false,
    privacy: false,
    tor: false,
  });
  const readCount = Number(readDocs.terms) + Number(readDocs.privacy) + Number(readDocs.tor);
  const allDocsRead = readDocs.terms && readDocs.privacy && readDocs.tor;

  // Payment step state (Midtrans)
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatusState>("pending");
  const [readPaymentDocs, setReadPaymentDocs] = useState({
    payment: false,
    refund: false,
  });
  const paymentReadCount = Number(readPaymentDocs.payment) + Number(readPaymentDocs.refund);
  const allPaymentDocsRead = readPaymentDocs.payment && readPaymentDocs.refund;
  const [agreedToPayment, setAgreedToPayment] = useState(false);
  const [midtransModalOpen, setMidtransModalOpen] = useState(false);
  const [paymentResultModal, setPaymentResultModal] = useState<"paid" | "failed" | null>(null);

  // Shared legal & ToR modals
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocKey | null>(null);
  const [torModalOpen, setTorModalOpen] = useState(false);

  const docInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (uploadTimerRef.current) clearInterval(uploadTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!midtransModalOpen && !paymentResultModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMidtransModalOpen(false);
        setPaymentResultModal(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [midtransModalOpen, paymentResultModal]);

  const priceAmount = jalur === "pelajar" ? 100000 : 200000;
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

    setSelectedFile(file);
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

  const handleSubmitVerification = async (e: React.FormEvent) => {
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
    if (!allDocsRead || !agreeVerifikasi) {
      errors.agreement = "Anda wajib membaca dan menyetujui Terms & Conditions, Privacy Policy, dan ToR sebelum mengirim.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    try {
      await api.post("/onboarding/profile", {
        fullName: nama.trim(),
        phone: whatsapp.trim(),
        schoolName: jalur === "pelajar" ? sekolah.trim() : undefined,
        roleTarget: jalur === "pelajar" ? "peserta_pelajar" : "peserta_umum",
      });
      await api.post("/onboarding/accept-tos", { agreed: true });
      if (selectedFile) {
        const fd = new FormData();
        fd.append(jalur === "pelajar" ? "supporting" : "ktp", selectedFile);
        await api.post("/onboarding/upload-documents", fd);
      }
    } catch (err: any) {
      if (err?.response?.status && err.response.status !== 401) {
        const msg = Array.isArray(err.response?.data?.message)
          ? err.response.data.message[0]
          : err.response?.data?.message;
        if (msg) {
          setFieldErrors({ doc: msg });
          return;
        }
      }
      // Allow UI preview state transition in offline/demo mode
    }
    setVerifikasiState("waiting");
    updatePortalUser({ status: "locked" });
  };

  const handlePayWithMidtrans = async () => {
    if (!allPaymentDocsRead || !agreedToPayment) return;
    upsertTransaction({
      id: `tx-${INVOICE_NO}`,
      invoiceNo: INVOICE_NO,
      portal: "peserta",
      type: "aktivasi",
      title: `Aktivasi Akun - ${jalurTitle}`,
      quotaAdded: 1,
      amount: priceAmount,
      status: "pending",
      paymentMethod: "Midtrans (VA / QRIS / E-Wallet)",
      createdAt: formatNowWib(),
    });
    try {
      const opened = await triggerCreatorMidtransCheckout({
        onSuccess: () => handleSimulateMidtransResult("paid"),
        onPending: () => handleSimulateMidtransResult("pending"),
        onError: () => handleSimulateMidtransResult("failed"),
      });
      if (opened) return;
    } catch {
      // Fallback to preview modal if unauthenticated or gateway unavailable
    }
    setMidtransModalOpen(true);
  };

  const handleSimulateMidtransResult = (status: PaymentStatusState) => {
    setPaymentStatus(status);
    setMidtransModalOpen(false);
    upsertTransaction({
      id: `tx-${INVOICE_NO}`,
      invoiceNo: INVOICE_NO,
      portal: "peserta",
      type: "aktivasi",
      title: `Aktivasi Akun - ${jalurTitle}`,
      quotaAdded: 1,
      amount: priceAmount,
      status,
      paymentMethod: "Midtrans (VA / QRIS / E-Wallet)",
      createdAt: formatNowWib(),
      paidAt: status === "paid" ? formatNowWib() : undefined,
    });
    if (status === "paid") {
      updatePortalUser({ status: "unlocked" });
      setPaymentResultModal("paid");
    } else if (status === "failed") {
      setPaymentResultModal("failed");
    } else if (status === "pending") {
      updatePortalUser({ status: "waiting_payment" });
      setPaymentResultModal(null);
    } else {
      setPaymentResultModal(null);
    }
  };

  if (user?.status === "unlocked" && !paymentResultModal) {
    return (
      <div className="max-w-xl mx-auto py-10">
        <section className="bg-card border border-border rounded-3xl p-8 shadow-sm flex flex-col items-center text-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#ECFDF5] dark:bg-[#064E3B]/50 text-[#047857] dark:text-[#A7F3D0] flex items-center justify-center">
            <BadgeCheck className="w-7 h-7" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">Akun Anda Sudah Aktif</h1>
            <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
              Aktivasi akun Peserta sudah selesai. Anda tidak perlu melakukan verifikasi atau pembayaran awal lagi. Untuk menambah kuota film atau melihat invoice, buka Dashboard atau Riwayat Transaksi.
            </p>
          </div>
          <div className="w-full grid grid-cols-2 gap-2.5 pt-2">
            <Link
              href="/peserta/transaksi"
              className="inline-flex items-center justify-center px-3 py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-foreground text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
            >
              Riwayat Transaksi
            </Link>
            <Link
              href="/peserta/dashboard"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-xs sm:text-sm font-semibold whitespace-nowrap shadow-sm transition-colors"
            >
              <span>Buka Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Script
        src={MIDTRANS_SNAP_SCRIPT_URL}
        data-client-key={MIDTRANS_CLIENT_KEY}
        strategy="lazyOnload"
      />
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

                <input ref={docInputRef} type="file" accept=".pdf,image/*" onChange={handleDocUpload} className="hidden" />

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

              {/* Safeguard Agreement: Wajib Baca 3 Dokumen (Terms, Privacy, ToR PDF) */}
              <div className="rounded-2xl border border-border bg-muted/30 p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-foreground">Dokumen Wajib</h3>
                  <span
                    className={cn(
                      "px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums",
                      allDocsRead ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-amber-500/15 text-amber-700 dark:text-amber-300",
                    )}
                  >
                    {readCount}/3 dibaca
                  </span>
                </div>

                <div className="space-y-2">
                  {[
                    {
                      key: "terms" as const,
                      label: "Terms & Conditions",
                      read: readDocs.terms,
                      buttonLabel: readDocs.terms ? "Lihat" : "Baca",
                      onOpen: () => setActiveLegalDoc("terms"),
                    },
                    {
                      key: "privacy" as const,
                      label: "Privacy Policy",
                      read: readDocs.privacy,
                      buttonLabel: readDocs.privacy ? "Lihat" : "Baca",
                      onOpen: () => setActiveLegalDoc("privacy"),
                    },
                    {
                      key: "tor" as const,
                      label: "Terms of Reference (PDF)",
                      read: readDocs.tor,
                      buttonLabel: readDocs.tor ? "Lihat" : "Baca",
                      onOpen: () => setTorModalOpen(true),
                    },
                  ].map((doc) => (
                    <div
                      key={doc.key}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors",
                        doc.read ? "border-emerald-500/30 bg-emerald-500/5" : "border-border bg-card",
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={cn(
                            "w-7 h-7 rounded-lg flex items-center justify-center shrink-0",
                            doc.read ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-muted text-muted-foreground",
                          )}
                        >
                          {doc.read ? <Check className="w-4 h-4" aria-hidden="true" /> : <FileText className="w-4 h-4" aria-hidden="true" />}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span className="text-xs sm:text-sm font-semibold text-foreground">{doc.label}</span>
                          {doc.read && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                              Dibaca
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={doc.onOpen}
                        className={cn(
                          "px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0",
                          doc.read ? "border border-border bg-background hover:bg-muted text-foreground" : "bg-peserta hover:bg-peserta-dark text-white",
                        )}
                      >
                        {doc.buttonLabel}
                      </button>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-border/70 space-y-1.5">
                  <label htmlFor="peserta-agree-verifikasi" className={cn("flex items-start gap-3", allDocsRead ? "cursor-pointer" : "cursor-not-allowed opacity-60")}>
                    <input
                      id="peserta-agree-verifikasi"
                      type="checkbox"
                      disabled={!allDocsRead}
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
                      className="mt-0.5 h-4 w-4 rounded border-border accent-peserta shrink-0 disabled:cursor-not-allowed"
                    />
                    <span className="text-xs sm:text-sm text-foreground leading-relaxed">
                      Saya menyetujui <strong>Terms &amp; Conditions</strong>, <strong>Privacy Policy</strong>, dan <strong>ToR</strong>.
                    </span>
                  </label>
                  {!allDocsRead && <p className="text-[11px] text-muted-foreground pl-7">Baca ketiga dokumen di atas terlebih dahulu.</p>}
                  {fieldErrors.agreement && <p className="text-xs font-medium text-rose-600 dark:text-rose-400 pl-7">{fieldErrors.agreement}</p>}
                </div>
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

                <button
                  type="submit"
                  disabled={!allDocsRead || !agreeVerifikasi}
                  title={!allDocsRead ? "Baca 3 dokumen wajib dulu" : !agreeVerifikasi ? "Centang persetujuan dulu" : undefined}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span>Kirim Verifikasi</span>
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

      {/* STEP 3: PEMBAYARAN PESERTA (MIDTRANS) */}
      {step === 3 && (
        <div className="flex flex-col gap-6">
          {/* Status Switcher Simulasi Midtrans (Pending / Paid / Failed / Expired) */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-card border border-border/70 text-xs">
            <span className="text-muted-foreground font-medium">Simulasi Status Midtrans:</span>
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Simulasi Status Pembayaran Midtrans">
              {(
                [
                  { id: "pending", label: "Pending" },
                  { id: "paid", label: "Paid" },
                  { id: "failed", label: "Failed" },
                  { id: "expired", label: "Expired" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSimulateMidtransResult(opt.id)}
                  className={cn(
                    "px-2.5 py-1 rounded-lg font-semibold transition-colors",
                    paymentStatus === opt.id ? "bg-peserta text-white" : "bg-muted text-muted-foreground hover:text-foreground",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Ringkasan Tagihan & Status Midtrans */}
            <section className="lg:col-span-5 bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col gap-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Ringkasan Tagihan</span>
                  <h2 className="text-lg font-bold text-foreground mt-0.5">{jalurTitle}</h2>
                </div>
                <span className="font-mono text-xs text-muted-foreground bg-muted px-2.5 py-1 rounded-lg">{INVOICE_NO}</span>
              </div>

              <div className="rounded-xl border border-border/80 bg-muted/30 p-4 space-y-2.5 text-xs sm:text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Kategori</span>
                  <span className="font-semibold text-foreground">{jalurTitle}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Kuota Film</span>
                  <span className="font-semibold text-foreground">1 Film</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Batas Pembayaran</span>
                  <span className="font-semibold text-foreground">72 Jam</span>
                </div>
                <div className="border-t border-border pt-2.5 mt-1 flex items-center justify-between gap-2">
                  <span className="font-bold text-foreground">Total Tagihan</span>
                  <span className="text-xl font-bold text-peserta tabular-nums">{priceLabel}</span>
                </div>
              </div>

              {/* Status Badge */}
              <div
                className={cn(
                  "rounded-xl p-3.5 flex items-start gap-2.5 text-xs sm:text-sm",
                  paymentStatus === "pending"
                    ? "bg-[#E6F0FA] text-brand dark:bg-brand/20 dark:text-[#9AC0FF]"
                    : paymentStatus === "paid"
                      ? "bg-[#ECFDF5] text-[#065F46] dark:bg-[#064E3B]/40 dark:text-[#A7F3D0]"
                      : paymentStatus === "failed"
                        ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
                        : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
                )}
              >
                {paymentStatus === "pending" ? (
                  <Clock className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                ) : paymentStatus === "paid" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                ) : paymentStatus === "failed" ? (
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div>
                  <p className="font-bold">
                    {paymentStatus === "pending"
                      ? "Pending - Menunggu Pembayaran"
                      : paymentStatus === "paid"
                        ? "Paid - Pembayaran Terkonfirmasi"
                        : paymentStatus === "failed"
                          ? "Failed - Pembayaran Gagal"
                          : "Expired - Tagihan Kedaluwarsa"}
                  </p>
                  <p className="text-xs opacity-90 mt-0.5">
                    {paymentStatus === "pending"
                      ? "Selesaikan pembayaran melalui Midtrans sebelum batas waktu 72 jam."
                      : paymentStatus === "paid"
                        ? "Konfirmasi Midtrans diterima. Akun peserta Anda sudah aktif."
                        : paymentStatus === "failed"
                          ? "Transaksi tidak dapat diproses. Silakan coba bayar kembali."
                          : "Batas waktu 72 jam telah berakhir. Buat tagihan ulang untuk membayar."}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2 text-xs text-muted-foreground leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-peserta shrink-0 mt-0.5" aria-hidden="true" />
                <span>Pembayaran diproses aman oleh Midtrans (VA Bank, QRIS, E-Wallet, Kartu). Status terverifikasi otomatis tanpa unggah bukti manual.</span>
              </div>
            </section>

            {/* Right: Wajib Baca Payment & Refund Policy + Tombol Bayar Midtrans */}
            <section className="lg:col-span-7 bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col gap-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-foreground">Pembayaran via Midtrans</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">Baca Payment Policy dan Refund Policy sebelum melanjutkan pembayaran.</p>
                </div>
                <span
                  className={cn(
                    "px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums shrink-0",
                    allPaymentDocsRead ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-amber-500/15 text-amber-700 dark:text-amber-300",
                  )}
                >
                  {paymentReadCount}/2 dibaca
                </span>
              </div>

              {/* 2-Doc Read Checklist */}
              <div className="space-y-2">
                {[
                  {
                    key: "payment" as const,
                    label: "Payment Policy",
                    read: readPaymentDocs.payment,
                    onOpen: () => setActiveLegalDoc("payment"),
                  },
                  {
                    key: "refund" as const,
                    label: "Refund Policy",
                    read: readPaymentDocs.refund,
                    onOpen: () => setActiveLegalDoc("refund"),
                  },
                ].map((doc) => (
                  <div
                    key={doc.key}
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors",
                      doc.read ? "border-emerald-500/30 bg-emerald-500/5" : "border-border bg-muted/20",
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={cn(
                          "w-7 h-7 rounded-lg flex items-center justify-center shrink-0",
                          doc.read ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-muted text-muted-foreground",
                        )}
                      >
                        {doc.read ? <Check className="w-4 h-4" aria-hidden="true" /> : <FileText className="w-4 h-4" aria-hidden="true" />}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="text-xs sm:text-sm font-semibold text-foreground">{doc.label}</span>
                        {doc.read && <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">Dibaca</span>}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={doc.onOpen}
                      className={cn(
                        "px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0",
                        doc.read ? "border border-border bg-background hover:bg-muted text-foreground" : "bg-peserta hover:bg-peserta-dark text-white",
                      )}
                    >
                      {doc.read ? "Lihat" : "Baca"}
                    </button>
                  </div>
                ))}
              </div>

              {/* Checkbox Persetujuan Akhir */}
              <div className="rounded-xl border border-border bg-muted/30 p-3.5 space-y-1.5">
                <label htmlFor="peserta-agree-payment" className={cn("flex items-start gap-2.5", allPaymentDocsRead ? "cursor-pointer" : "cursor-not-allowed opacity-60")}>
                  <input
                    id="peserta-agree-payment"
                    type="checkbox"
                    disabled={!allPaymentDocsRead}
                    checked={agreedToPayment}
                    onChange={(e) => setAgreedToPayment(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-border accent-peserta shrink-0 disabled:cursor-not-allowed"
                  />
                  <span className="text-xs sm:text-sm text-foreground leading-relaxed">
                    Saya menyetujui <strong>Payment Policy</strong> dan <strong>Refund Policy</strong>.
                  </span>
                </label>
                {!allPaymentDocsRead && <p className="text-[11px] text-muted-foreground pl-6">Baca kedua dokumen di atas terlebih dahulu.</p>}
              </div>

              {/* Action Button sesuai Status Midtrans */}
              {paymentStatus === "paid" ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      printPortalInvoice({
                        invoiceNumber: INVOICE_NO,
                        status: "paid",
                        statusLabel: "PAID (LUNAS)",
                        issuedDate: new Date().toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "long",
                          year: "numeric",
                        }),
                        paidDate: new Date().toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "long",
                          year: "numeric",
                        }),
                        customerName: nama || user?.name || "Peserta FFAB",
                        customerEmail: user?.email || "-",
                        customerPhone: whatsapp || user?.phone || undefined,
                        schoolName: jalur === "pelajar" ? sekolah : undefined,
                        packageName:
                          jalur === "pelajar"
                            ? "Paket Pendaftaran Peserta Pelajar Festival Film FFAB (Kuota 1 Slot Film)"
                            : "Paket Pendaftaran Peserta Umum Festival Film FFAB (Kuota 1 Slot Film)",
                        amount: priceAmount,
                      })
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-foreground text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                    <span>Unduh Invoice</span>
                  </button>
                  <Link
                    href="/peserta/dashboard"
                    className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white text-xs sm:text-sm font-semibold whitespace-nowrap shadow-sm transition-colors"
                  >
                    <span>Buka Dashboard</span>
                    <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                  </Link>
                </div>
              ) : paymentStatus === "expired" ? (
                <button
                  type="button"
                  onClick={() => setPaymentStatus("pending")}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  <span>Buat Tagihan Ulang</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!allPaymentDocsRead || !agreedToPayment}
                  onClick={handlePayWithMidtrans}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <CreditCard className="w-4 h-4" aria-hidden="true" />
                  <span>{paymentStatus === "failed" ? "Coba Lagi" : "Bayar Sekarang"}</span>
                </button>
              )}
            </section>
          </div>
        </div>
      )}

      {/* Modal Hasil Pembayaran Midtrans (Paid & Failed) */}
      {paymentResultModal && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="payment-result-modal-title"
          onClick={() => setPaymentResultModal(null)}
        >
          <div
            className="w-full max-w-md bg-background border border-border rounded-3xl p-6 sm:p-7 shadow-2xl flex flex-col items-center text-center gap-4 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPaymentResultModal(null)}
              aria-label="Tutup modal hasil pembayaran"
              className="absolute top-4 right-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>

            {paymentResultModal === "paid" ? (
              <>
                <div className="w-14 h-14 rounded-2xl bg-[#ECFDF5] dark:bg-[#064E3B]/50 text-[#047857] dark:text-[#A7F3D0] flex items-center justify-center">
                  <PartyPopper className="w-7 h-7" aria-hidden="true" />
                </div>
                <div>
                  <h3 id="payment-result-modal-title" className="text-lg sm:text-xl font-bold text-foreground">
                    Pembayaran Berhasil
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1.5 leading-relaxed">
                    Pembayaran <strong className="text-foreground">{priceLabel}</strong> ({INVOICE_NO}) telah terkonfirmasi Midtrans. Akun peserta Anda sekarang aktif.
                  </p>
                </div>
                <div className="w-full grid grid-cols-2 gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      printPortalInvoice({
                        invoiceNumber: INVOICE_NO,
                        status: "paid",
                        statusLabel: "PAID (LUNAS)",
                        issuedDate: new Date().toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "long",
                          year: "numeric",
                        }),
                        paidDate: new Date().toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "long",
                          year: "numeric",
                        }),
                        customerName: nama || user?.name || "Peserta FFAB",
                        customerEmail: user?.email || "-",
                        customerPhone: whatsapp || user?.phone || undefined,
                        schoolName: jalur === "pelajar" ? sekolah : undefined,
                        packageName:
                          jalur === "pelajar"
                            ? "Paket Pendaftaran Peserta Pelajar Festival Film FFAB (Kuota 1 Slot Film)"
                            : "Paket Pendaftaran Peserta Umum Festival Film FFAB (Kuota 1 Slot Film)",
                        amount: priceAmount,
                      })
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-foreground text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Unduh Invoice</span>
                  </button>
                  <Link
                    href="/peserta/dashboard"
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white text-xs sm:text-sm font-semibold whitespace-nowrap shadow-sm transition-colors"
                  >
                    <span>Buka Dashboard</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </Link>
                </div>
              </>
            ) : (
              <>
                <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                  <XCircle className="w-7 h-7" aria-hidden="true" />
                </div>
                <div>
                  <h3 id="payment-result-modal-title" className="text-lg sm:text-xl font-bold text-foreground">
                    Pembayaran Gagal
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1.5 leading-relaxed">
                    Transaksi tidak dapat diproses oleh Midtrans. Saldo Anda tidak terpotong, silakan coba bayar kembali.
                  </p>
                </div>
                <div className="w-full grid grid-cols-2 gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setPaymentResultModal(null)}
                    className="inline-flex items-center justify-center px-3 py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-foreground text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentResultModal(null);
                      setMidtransModalOpen(true);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-xs sm:text-sm font-semibold whitespace-nowrap shadow-sm transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Coba Lagi</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Simulasi Popup Midtrans Snap (untuk testing sebelum integrasi snapToken backend) */}
      {midtransModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="midtrans-snap-title"
          onClick={() => setMidtransModalOpen(false)}
        >
          <div className="w-full max-w-md bg-background border border-border rounded-2xl shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="bg-peserta text-white px-5 py-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-white/80 font-semibold">Midtrans Snap (Simulasi)</p>
                <h3 id="midtrans-snap-title" className="text-base font-bold">
                  {priceLabel} · {jalurTitle}
                </h3>
              </div>
              <button type="button" onClick={() => setMidtransModalOpen(false)} aria-label="Tutup popup Midtrans" className="p-1.5 rounded-lg hover:bg-white/15 transition-colors">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="rounded-xl bg-muted/50 border border-border p-3.5 text-xs space-y-1 text-muted-foreground">
                <p>
                  <strong className="text-foreground">Invoice:</strong> {INVOICE_NO}
                </p>
                <p>
                  <strong className="text-foreground">Metode:</strong> Virtual Account (BCA, BNI, BRI, Mandiri, Permata), QRIS, GoPay, OVO, DANA, ShopeePay, Kartu.
                </p>
              </div>
              <p className="text-xs text-muted-foreground">Pilih hasil transaksi untuk simulasi callback Midtrans:</p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleSimulateMidtransResult("paid")}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                >
                  Berhasil (Paid)
                </button>
                <button
                  type="button"
                  onClick={() => handleSimulateMidtransResult("pending")}
                  className="px-4 py-2.5 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-xs font-semibold transition-colors"
                >
                  Pending
                </button>
                <button
                  type="button"
                  onClick={() => handleSimulateMidtransResult("failed")}
                  className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors"
                >
                  Gagal (Failed)
                </button>
                <button
                  type="button"
                  onClick={() => handleSimulateMidtransResult("expired")}
                  className="px-4 py-2.5 rounded-xl bg-slate-600 hover:bg-slate-700 text-white text-xs font-semibold transition-colors"
                >
                  Expired
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="mt-6">
          <PortalOfficialDocsCard portal="peserta" />
        </div>
      )}

      <GoogleFullNamePopup
        open={googleNamePopupOpen}
        initialName={user?.name || nama}
        accent="peserta"
        onConfirm={(confirmedName) => {
          setNama(confirmedName);
          updatePortalUser({ name: confirmedName });
          setGoogleNamePopupOpen(false);
          if (typeof window !== "undefined") {
            const url = new URL(window.location.href);
            url.searchParams.delete("google");
            window.history.replaceState({}, "", url.toString());
          }
        }}
      />

      <LegalDocModal
        docType={activeLegalDoc}
        onClose={() => setActiveLegalDoc(null)}
        requireScrollToBottom={activeLegalDoc === "terms" || activeLegalDoc === "privacy" || activeLegalDoc === "payment" || activeLegalDoc === "refund"}
        onConfirmRead={
          activeLegalDoc === "terms"
            ? () => {
                setReadDocs((prev) => ({ ...prev, terms: true }));
                setTimeout(() => setActiveLegalDoc("privacy"), 160);
              }
            : activeLegalDoc === "privacy"
              ? () => {
                  setReadDocs((prev) => ({ ...prev, privacy: true }));
                  setTimeout(() => setTorModalOpen(true), 160);
                }
              : activeLegalDoc === "payment"
                ? () => {
                    setReadPaymentDocs((prev) => ({ ...prev, payment: true }));
                    setTimeout(() => setActiveLegalDoc("refund"), 160);
                  }
                : activeLegalDoc === "refund"
                  ? () => {
                      setReadPaymentDocs((prev) => ({ ...prev, refund: true }));
                      setAgreedToPayment(true);
                    }
                  : undefined
        }
      />
      <TorPdfModal
        open={torModalOpen}
        onClose={() => setTorModalOpen(false)}
        title="Juknis & Terms of Reference (ToR) Festival FFAB"
        onConfirmRead={() => {
          setReadDocs((prev) => ({ ...prev, tor: true }));
          setAgreeVerifikasi(true);
        }}
      />
    </div>
  );
}
