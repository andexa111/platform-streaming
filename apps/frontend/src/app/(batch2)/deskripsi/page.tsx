"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/lib/auth-store";
import { ArrowLeft, ArrowUpRight, ExternalLink, FileText, PlayCircle, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { PortalPatternBg } from "@/components/portal/PortalPatternBg";
import { TorPdfModal } from "@/components/legal/TorPdfModal";

interface TutorialConfig {
  type: "youtube" | "pdf";
  url: string;
  fileName?: string;
}

function getYoutubeEmbedUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (host === "youtube.com" || host === "m.youtube.com") {
      if (parsed.pathname.startsWith("/embed/")) {
        return trimmed;
      }
      if (parsed.pathname.startsWith("/shorts/")) {
        const id = parsed.pathname.split("/")[2];
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
      const v = parsed.searchParams.get("v");
      return v ? `https://www.youtube.com/embed/${v}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

type JalurId = "kontributor" | "peserta";

interface JalurInfo {
  id: JalurId;
  title: string;
  summary: string;
  specs: { label: string; value: string }[];
  requirements: string[];
  steps: string[];
  registerHref: string;
  registerLabel: string;
  loginHref: string;
}

const JALUR_LIST: JalurInfo[] = [
  {
    id: "kontributor",
    title: "Kontributor Sinea.id",
    summary:
      "Jalur bagi pembuat film independen yang ingin menayangkan karyanya di katalog Sinea.id selama Masa Penayangan tanpa mengikuti penjurian.",
    specs: [
      { label: "Biaya Pendaftaran", value: "Rp500.000 (kuota 2 film)" },
      { label: "Tambah Kuota", value: "Sesuai nominal pendaftaran awal" },
      { label: "Penilaian", value: "Verifikasi panitia & admin (tanpa penjurian)" },
      { label: "Dokumen Wajib", value: "KTP & persetujuan dokumen resmi" },
      { label: "Pengiriman Film", value: "Tautan Google Drive (Film Full + Trailer) & Poster" },
    ],
    requirements: [
      "Karya orisinal pembuat film dan bebas pelanggaran hak cipta, SARA, pornografi, atau ujaran kebencian.",
      "Mengunggah foto/scan KTP yang masih berlaku untuk verifikasi identitas.",
      "Membaca dan menyetujui Terms & Conditions dan Privacy Policy sebelum verifikasi.",
      "Menyiapkan folder Google Drive berisi Film Full (MP4/MOV, min. 1080p) dan Trailer dengan akses Viewer.",
      "Menyelesaikan pembayaran pendaftaran melalui penyedia layanan pembayaran resmi (payment gateway) setelah verifikasi data disetujui.",
    ],
    steps: [
      "Daftar akun & verifikasi KTP",
      "Bayar online otomatis",
      "Isi data film & tautan Google Drive",
      "Lolos verifikasi & tayang di Sinea.id",
    ],
    registerHref: "/kontributor/register",
    registerLabel: "Daftar Kontributor",
    loginHref: "/kontributor/login",
  },
  {
    id: "peserta",
    title: "Peserta Festival",
    summary:
      "Jalur bagi pembuat film kategori Umum maupun Pelajar yang ingin menayangkan karyanya di Sinea.id sekaligus mengikuti penilaian dewan juri festival.",
    specs: [
      { label: "Peserta Umum", value: "Rp200.000 (kuota 1 film · umum & mahasiswa)" },
      { label: "Peserta Pelajar", value: "Rp100.000 (kuota 1 film · SD/SMP/SMA/SMK)" },
      { label: "Tambah Kuota", value: "Sesuai nominal pendaftaran awal" },
      { label: "Dokumen Wajib", value: "KTP (Umum) atau Surat Kepala Sekolah (Pelajar)" },
      { label: "Pengiriman Film", value: "Tautan Google Drive (Film Full + Trailer) & Poster" },
    ],
    requirements: [
      "Karya orisinal peserta dan bebas pelanggaran hak cipta, SARA, pornografi, atau ujaran kebencian.",
      "Memilih kategori kepesertaan: Peserta Umum (KTP) atau Peserta Pelajar aktif (Surat Keterangan/Pendampingan Kepala Sekolah).",
      "Membaca dan menyetujui Terms & Conditions, Privacy Policy, dan Terms of Reference (ToR) sebelum verifikasi.",
      "Menyiapkan folder Google Drive berisi Film Full (MP4/MOV, min. 1080p) dan Trailer dengan akses Viewer.",
      "Menyelesaikan pembayaran pendaftaran melalui penyedia layanan pembayaran resmi (payment gateway) setelah verifikasi data disetujui.",
    ],
    steps: [
      "Pilih jalur Umum / Pelajar",
      "Verifikasi data & baca ToR (PDF)",
      "Bayar online otomatis",
      "Submit film & penilaian juri",
    ],
    registerHref: "/peserta/register",
    registerLabel: "Daftar Peserta",
    loginHref: "/peserta/login",
  },
];

export default function DeskripsiPage() {
  const router = useRouter();
  const [activeCard, setActiveCard] = useState<JalurId>("kontributor");
  const [torModalOpen, setTorModalOpen] = useState(false);
  const [tutorials, setTutorials] = useState<{
    kontributor: TutorialConfig;
    peserta: TutorialConfig;
    updatedAt?: string;
  }>({
    kontributor: { type: "youtube", url: "" },
    peserta: { type: "youtube", url: "" },
  });

  useEffect(() => {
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

  const handleBack = () => {
    const isMainAuthenticated = useAuthStore.getState().isAuthenticated;
    const homeFallback = isMainAuthenticated ? "/home" : "/";

    if (typeof window !== "undefined") {
      // 1. Jika ada query ?from=... (mis. dari web eksternal)
      const params = new URLSearchParams(window.location.search);
      const fromParam = params.get("from");
      if (
        fromParam &&
        /^https?:\/\//i.test(fromParam) &&
        !fromParam.includes("/kontributor") &&
        !fromParam.includes("/peserta") &&
        !fromParam.includes("/auth/")
      ) {
        window.location.href = fromParam;
        return;
      }
    }

    router.push(homeFallback);
  };

  return (
    <main className="relative min-h-screen bg-background text-foreground overflow-hidden">
      <PortalPatternBg />
      <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 py-10 md:py-16 space-y-10 md:space-y-12">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Kembali</span>
          </button>

          <button
            type="button"
            onClick={() => setTorModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-brand" aria-hidden="true" />
            <span>Baca ToR (PDF)</span>
          </button>
        </div>

        {/* Header */}
        <header className="max-w-2xl mx-auto text-center space-y-3">
          <h1 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight uppercase text-center text-brand">
            Pilih Jalur Partisipasi
          </h1>
          <p className="text-sm md:text-base text-muted-foreground leading-relaxed text-center">
            Pahami perbedaan biaya, kuota film, dokumen persyaratan, dan alur antara{" "}
            <strong className="text-foreground">Kontributor Sinea.id</strong> dan{" "}
            <strong className="text-foreground">Peserta Festival</strong> sebelum mendaftar.
          </p>
        </header>

        {/* Switcher untuk layar <= 1100px */}
        <div className="min-[1100px]:hidden">
          <div
            role="tablist"
            aria-label="Pilih jalur"
            className="grid grid-cols-2 p-1 rounded-xl bg-muted/60 border border-border"
          >
            {JALUR_LIST.map((item) => {
              const isActive = activeCard === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCard(item.id)}
                  className={cn(
                    "py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors",
                    isActive
                      ? "bg-brand text-white shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {item.id === "kontributor" ? "Kontributor" : "Peserta Festival"}
                </button>
              );
            })}
          </div>
        </div>

        {/* Cards: 1 card (<1100px) / 2 cards berdampingan (>=1100px) */}
        <section className="grid grid-cols-1 min-[1100px]:grid-cols-2 gap-6 lg:gap-8 items-stretch">
          {JALUR_LIST.map((item) => {
            const isVisibleOnMobile = activeCard === item.id;
            return (
              <article
                key={item.id}
                className={cn(
                  "flex flex-col justify-between rounded-2xl border border-border bg-card p-6 sm:p-8 transition-colors shadow-sm",
                  isVisibleOnMobile ? "flex" : "hidden min-[1100px]:flex"
                )}
              >
                <div className="space-y-7">
                  {/* Card Header */}
                  <div className="space-y-3 border-b border-border pb-6">
                    <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight uppercase">
                      {item.title}
                    </h2>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {item.summary}
                    </p>
                  </div>

                  {/* Ringkasan Spesifikasi */}
                  <dl className="divide-y divide-border text-sm">
                    {item.specs.map((spec) => (
                      <div
                        key={spec.label}
                        className="py-2.5 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4"
                      >
                        <dt className="text-xs uppercase tracking-wider text-muted-foreground shrink-0">
                          {spec.label}
                        </dt>
                        <dd className="text-foreground font-medium sm:text-right">
                          {spec.value}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  {/* Persyaratan */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                      Persyaratan Pendaftaran
                    </h3>
                    <ul className="space-y-2 text-sm text-foreground/90">
                      {item.requirements.map((req, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="mt-2 w-1.5 h-1.5 rounded-full bg-brand shrink-0" />
                          <span className="leading-relaxed">{req}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Tutorial & Panduan (Embed YouTube / PDF) */}
                  {(() => {
                    const tut = tutorials[item.id];
                    const embedUrl =
                      tut?.type === "youtube" && tut.url
                        ? getYoutubeEmbedUrl(tut.url)
                        : null;
                    const apiBase = String(api.defaults.baseURL || "").replace(/\/$/, "");
                    const tutorialPdfUrl =
                      tut?.type === "pdf" && tut.url
                        ? `${apiBase}/banner-ad/tutorials/${item.id}/file${tutorials.updatedAt ? `?v=${encodeURIComponent(tutorials.updatedAt)}` : ""}`
                        : null;
                    const openHref =
                      tut?.type === "pdf" ? tutorialPdfUrl : tut?.url;
                    return (
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                            Tutorial &amp; Panduan
                          </h3>
                          {openHref && (
                            <a
                              href={openHref}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:underline"
                            >
                              <span>Buka di Tab Baru</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>

                        {tut?.type === "youtube" && embedUrl ? (
                          <div className="aspect-video w-full overflow-hidden rounded-xl border border-border bg-black">
                            <iframe
                              src={embedUrl}
                              title={`Tutorial ${item.title}`}
                              className="w-full h-full"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                            />
                          </div>
                        ) : tut?.type === "pdf" && tutorialPdfUrl ? (
                          <div className="space-y-2">
                            <div className="w-full h-72 overflow-hidden rounded-xl border border-border bg-muted/30">
                              <iframe
                                src={tutorialPdfUrl}
                                title={`Panduan PDF ${item.title}`}
                                className="w-full h-full bg-white"
                              />
                            </div>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <FileText className="w-3.5 h-3.5 text-brand shrink-0" />
                              <span className="truncate">
                                {tut.fileName || "Panduan_Tutorial.pdf"}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-muted/40 border border-border/60 text-xs text-muted-foreground">
                            <PlayCircle className="w-4 h-4 text-brand shrink-0" />
                            <span>
                              Video atau dokumen panduan tutorial akan segera tersedia.
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* CTA Footer */}
                <div className="pt-7 mt-7 border-t border-border flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <Link
                    href={item.registerHref}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold transition-colors flex-1"
                  >
                    <span>{item.registerLabel}</span>
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href={item.loginHref}
                    className="inline-flex items-center justify-center px-5 py-3 rounded-xl border border-brand/30 bg-brand/10 hover:bg-brand/20 text-brand dark:border-sky-400/30 dark:bg-sky-400/10 dark:hover:bg-sky-400/20 dark:text-sky-300 text-sm font-semibold transition-colors"
                  >
                    Masuk Akun
                  </Link>
                </div>
              </article>
            );
          })}
        </section>

        {/* Catatan Penting & Tautan Kebijakan */}
        <section className="rounded-2xl border border-border bg-card/80 p-5 sm:p-6 space-y-3">
          <div className="flex items-start gap-3">
            <ShieldCheck
              className="w-5 h-5 text-brand shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
              <p>
                <strong className="text-foreground">Catatan Penting:</strong> Biaya
                Kontributor adalah biaya pendaftaran dan layanan penayangan, bukan
                investasi. Biaya pendaftaran tidak menjamin film lolos seleksi atau
                penjurian. Pembayaran diproses aman melalui penyedia layanan
                pembayaran resmi (<strong className="text-foreground">payment gateway</strong>), dan pembuat
                film tetap memegang penuh hak cipta atas karyanya.
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs font-semibold">
                <Link href="/terms" className="text-brand hover:underline">
                  Terms &amp; Conditions
                </Link>
                <Link href="/privacy" className="text-brand hover:underline">
                  Privacy Policy
                </Link>
                <Link href="/payment-policy" className="text-brand hover:underline">
                  Payment Policy
                </Link>
                <Link href="/refund-policy" className="text-brand hover:underline">
                  Refund Policy
                </Link>
                <Link href="/copyright" className="text-brand hover:underline">
                  Copyright
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>

      <TorPdfModal open={torModalOpen} onClose={() => setTorModalOpen(false)} />
    </main>
  );
}
