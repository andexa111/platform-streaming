"use client";

import React, { useRef, useState } from "react";
import {
  Award,
  BadgeCheck,
  Check,
  FileText,
  FileUp,
  Film,
  GraduationCap,
  IdCard,
  LockOpen,
  Pencil,
  User,
  X,
} from "lucide-react";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import { cn } from "@/lib/utils";

type JalurPeserta = "pelajar" | "umum";

interface ProfileData {
  name: string;
  email: string;
  whatsapp: string;
  city: string;
  schoolName: string;
  schoolLevel: "SD" | "SMP" | "SMA" | "SMK";
}

export default function PesertaProfilePage() {
  const { user } = usePortalAuthStore();
  const [jalur, setJalur] = useState<JalurPeserta>("pelajar");

  const [profile, setProfile] = useState<ProfileData>({
    name: user?.name || "Dimas Pratama",
    email: user?.email || "peserta@sinea.id",
    whatsapp: "+62 812-3456-7890",
    city: "Yogyakarta",
    schoolName: "SMA Negeri 3 Yogyakarta",
    schoolLevel: "SMA",
  });
  const [draft, setDraft] = useState<ProfileData>(profile);
  const [isEditing, setIsEditing] = useState(false);

  const [ktpName, setKtpName] = useState("ktp_dimas_pratama.jpg");
  const [ktpSize, setKtpSize] = useState("1,4 MB");
  const [suratName, setSuratName] = useState("surat_keterangan_sman3_yk.pdf");
  const [suratSize, setSuratSize] = useState("840 KB");
  const docInputRef = useRef<HTMLInputElement | null>(null);

  const initials = profile.name
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  const handleStartEdit = () => {
    setDraft(profile);
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    setProfile({
      name: draft.name.trim() || profile.name,
      email: draft.email.trim() || profile.email,
      whatsapp: draft.whatsapp.trim() || profile.whatsapp,
      city: draft.city.trim() || profile.city,
      schoolName: draft.schoolName.trim() || profile.schoolName,
      schoolLevel: draft.schoolLevel,
    });
    setIsEditing(false);
  };

  const handleDocChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeText =
      file.size >= 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`
        : `${Math.max(1, Math.round(file.size / 1024))} KB`;
    if (jalur === "pelajar") {
      setSuratName(file.name);
      setSuratSize(sizeText);
    } else {
      setKtpName(file.name);
      setKtpSize(sizeText);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Preview switcher Jalur Pelajar / Umum */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 rounded-xl bg-card/70 border border-border/60 text-xs">
        <span className="text-muted-foreground font-medium">
          Preview Jalur Peserta:
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setJalur("pelajar")}
            className={cn(
              "px-2.5 py-1 rounded-lg font-semibold transition-colors",
              jalur === "pelajar"
                ? "bg-peserta text-white"
                : "bg-muted text-muted-foreground hover:text-foreground"
            )}
          >
            Peserta Pelajar
          </button>
          <button
            type="button"
            onClick={() => setJalur("umum")}
            className={cn(
              "px-2.5 py-1 rounded-lg font-semibold transition-colors",
              jalur === "umum"
                ? "bg-peserta text-white"
                : "bg-muted text-muted-foreground hover:text-foreground"
            )}
          >
            Peserta Umum
          </button>
        </div>
      </div>

      {/* Top Profile Card */}
      <section
        aria-label="Identitas Peserta"
        className="bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6"
      >
        <div className="flex items-center gap-5">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-peserta to-sky-500 text-white text-2xl font-bold flex items-center justify-center shrink-0 shadow-sm">
            {initials || "DP"}
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-foreground truncate">
              {profile.name}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5 truncate">
              {profile.email}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-peserta border border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60 text-xs font-semibold">
                {jalur === "pelajar" ? (
                  <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <User className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {jalur === "pelajar" ? "Peserta Pelajar" : "Peserta Umum"}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60 text-xs font-semibold">
                <LockOpen className="w-3.5 h-3.5" aria-hidden="true" />
                Unlocked
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Detail Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Card 1: Data Diri */}
        <section className="bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col gap-4 h-full">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-foreground">Data Diri</h2>
            {!isEditing ? (
              <button
                type="button"
                onClick={handleStartEdit}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-peserta dark:bg-sky-950/40 dark:hover:bg-sky-950/60 dark:text-sky-300 text-xs font-semibold transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Edit</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Batal</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-xs font-semibold transition-colors"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Simpan</span>
                </button>
              </div>
            )}
          </div>

          {!isEditing ? (
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="bg-muted/50 border border-border/60 rounded-xl p-4">
                <dt className="text-xs font-medium text-muted-foreground">
                  Nama Lengkap
                </dt>
                <dd className="text-sm font-bold text-foreground mt-1">
                  {profile.name}
                </dd>
              </div>
              <div className="bg-muted/50 border border-border/60 rounded-xl p-4">
                <dt className="text-xs font-medium text-muted-foreground">
                  Email
                </dt>
                <dd className="text-sm font-semibold text-foreground mt-1 truncate">
                  {profile.email}
                </dd>
              </div>
              <div className="bg-muted/50 border border-border/60 rounded-xl p-4">
                <dt className="text-xs font-medium text-muted-foreground">
                  WhatsApp
                </dt>
                <dd className="text-sm font-bold text-foreground mt-1 tabular-nums">
                  {profile.whatsapp}
                </dd>
              </div>
              <div className="bg-muted/50 border border-border/60 rounded-xl p-4">
                <dt className="text-xs font-medium text-muted-foreground">
                  {jalur === "pelajar" ? "Sekolah" : "Kota"}
                </dt>
                <dd className="text-sm font-bold text-foreground mt-1">
                  {jalur === "pelajar"
                    ? `${profile.schoolName} (${profile.schoolLevel})`
                    : profile.city}
                </dd>
              </div>
            </dl>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="peserta-profile-name"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  Nama Lengkap
                </label>
                <input
                  id="peserta-profile-name"
                  type="text"
                  value={draft.name}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, name: e.target.value }))
                  }
                  className="px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-peserta/25 focus:border-peserta"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="peserta-profile-email"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  Email
                </label>
                <input
                  id="peserta-profile-email"
                  type="email"
                  value={draft.email}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, email: e.target.value }))
                  }
                  className="px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-peserta/25 focus:border-peserta"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="peserta-profile-wa"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  WhatsApp
                </label>
                <input
                  id="peserta-profile-wa"
                  type="tel"
                  value={draft.whatsapp}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, whatsapp: e.target.value }))
                  }
                  className="px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-peserta/25 focus:border-peserta"
                />
              </div>
              {jalur === "pelajar" ? (
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="peserta-profile-school"
                    className="text-xs font-semibold text-muted-foreground"
                  >
                    Nama Sekolah
                  </label>
                  <input
                    id="peserta-profile-school"
                    type="text"
                    value={draft.schoolName}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, schoolName: e.target.value }))
                    }
                    className="px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-peserta/25 focus:border-peserta"
                  />
                </div>
              ) : (
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="peserta-profile-city"
                    className="text-xs font-semibold text-muted-foreground"
                  >
                    Kota
                  </label>
                  <input
                    id="peserta-profile-city"
                    type="text"
                    value={draft.city}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, city: e.target.value }))
                    }
                    className="px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-peserta/25 focus:border-peserta"
                  />
                </div>
              )}
            </div>
          )}
        </section>

        {/* Card 2: Dokumen */}
        <section className="bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col gap-4 h-full">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-foreground">Dokumen</h2>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60 text-xs font-semibold">
              <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Terverifikasi
            </span>
          </div>

          <input
            ref={docInputRef}
            type="file"
            accept={jalur === "pelajar" ? ".pdf,image/*" : "image/*,.pdf"}
            onChange={handleDocChange}
            className="hidden"
          />

          <div className="bg-muted/50 border border-border/60 rounded-xl p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-sky-50 text-peserta dark:bg-sky-950/40 dark:text-sky-300 flex items-center justify-center shrink-0">
                {jalur === "pelajar" ? (
                  <FileText className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <IdCard className="w-5 h-5" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-foreground">
                  {jalur === "pelajar"
                    ? "Surat Keterangan Sekolah"
                    : "KTP Peserta"}
                </p>
                <p className="text-xs text-muted-foreground truncate tabular-nums mt-0.5">
                  {jalur === "pelajar"
                    ? `${suratName} • ${suratSize}`
                    : `${ktpName} • ${ktpSize}`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => docInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-peserta hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors shrink-0"
            >
              <FileUp className="w-4 h-4" aria-hidden="true" />
              <span>Perbarui</span>
            </button>
          </div>

          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Dokumen identitas digunakan untuk verifikasi kepesertaan festival
            dan penerbitan sertifikat resmi Peserta Sinea.
          </p>
        </section>

        {/* Card 3: Kuota Peserta */}
        <section className="bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col gap-4 h-full">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-foreground">
              Kuota Peserta
            </h2>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-peserta border border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60 text-xs font-semibold">
              <Film className="w-3.5 h-3.5" aria-hidden="true" />
              {jalur === "pelajar" ? "Jalur Pelajar" : "Jalur Umum"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-muted/50 border border-border/60 rounded-xl p-4">
              <p className="text-xs font-medium text-muted-foreground">
                Kuota Akun
              </p>
              <p className="text-xl font-bold text-foreground mt-1 tabular-nums">
                1 Film
              </p>
            </div>
            <div className="bg-muted/50 border border-border/60 rounded-xl p-4">
              <p className="text-xs font-medium text-muted-foreground">
                Terpakai
              </p>
              <p className="text-xl font-bold text-peserta mt-1 tabular-nums">
                1 Film
              </p>
            </div>
            <div className="bg-muted/50 border border-border/60 rounded-xl p-4">
              <p className="text-xs font-medium text-muted-foreground">
                Tanggal Aktivasi
              </p>
              <p className="text-sm font-bold text-foreground mt-1.5 tabular-nums">
                10 Okt 2026
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-muted-foreground">
                Penggunaan Kuota
              </span>
              <span className="font-semibold text-peserta tabular-nums">
                1 dari 1 film
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-muted overflow-hidden">
              <div className="h-full w-full rounded-full bg-peserta" />
            </div>
          </div>
        </section>

        {/* Card 4: Sertifikat (Empty State) */}
        <section className="bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col gap-4 h-full">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-foreground">Sertifikat</h2>
          </div>

          <div className="bg-muted/45 border border-border/60 rounded-xl p-8 flex flex-col items-center justify-center text-center gap-3 flex-1">
            <div className="w-12 h-12 rounded-full bg-card border border-border text-muted-foreground flex items-center justify-center shadow-sm">
              <Award className="w-6 h-6" aria-hidden="true" />
            </div>
            <p className="text-sm text-muted-foreground max-w-xs leading-relaxed">
              Sertifikat tersedia setelah proses seleksi festival selesai
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
