"use client";

import React, { useState } from "react";
import {
  Check,
  Film,
  LockOpen,
  Pencil,
  PlusCircle,
  X,
} from "lucide-react";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import { TambahKuotaModal } from "@/components/portal/TambahKuotaModal";

interface ProfileData {
  name: string;
  email: string;
  whatsapp: string;
  city: string;
}

export default function KontributorProfilePage() {
  const { user } = usePortalAuthStore();
  const [profile, setProfile] = useState<ProfileData>({
    name: user?.name || "Dimas Pratama",
    email: user?.email || "dimas.pratama@gmail.com",
    whatsapp: "+62 812-3456-7890",
    city: "Yogyakarta",
  });
  const [draft, setDraft] = useState<ProfileData>(profile);
  const [isEditing, setIsEditing] = useState(false);

  const [kuotaModalOpen, setKuotaModalOpen] = useState(false);
  const [totalQuota, setTotalQuota] = useState(user?.submissionQuota || 2);
  const usedQuota = user?.usedQuota ?? 1;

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
    });
    setIsEditing(false);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Top Profile Card */}
      <section
        aria-label="Identitas Kontributor"
        className="bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6"
      >
        <div className="flex items-center gap-5">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-brand to-sky-500 text-white text-2xl font-bold flex items-center justify-center shrink-0 shadow-sm">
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
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-brand border border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60 text-xs font-semibold">
                <Film className="w-3.5 h-3.5" />
                Kontributor Sinea
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60 text-xs font-semibold">
                <LockOpen className="w-3.5 h-3.5" />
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
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-brand dark:bg-sky-950/40 dark:hover:bg-sky-950/60 dark:text-sky-300 text-xs font-semibold transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-brand hover:bg-brand-dark text-white text-xs font-semibold transition-colors"
                >
                  <Check className="w-3.5 h-3.5" />
                  Simpan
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
                  Kota
                </dt>
                <dd className="text-sm font-bold text-foreground mt-1">
                  {profile.city}
                </dd>
              </div>
            </dl>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="profile-edit-name"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  Nama Lengkap
                </label>
                <input
                  id="profile-edit-name"
                  type="text"
                  value={draft.name}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, name: e.target.value }))
                  }
                  className="px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="profile-edit-email"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  Email
                </label>
                <input
                  id="profile-edit-email"
                  type="email"
                  value={draft.email}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, email: e.target.value }))
                  }
                  className="px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="profile-edit-whatsapp"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  WhatsApp
                </label>
                <input
                  id="profile-edit-whatsapp"
                  type="tel"
                  value={draft.whatsapp}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, whatsapp: e.target.value }))
                  }
                  className="px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="profile-edit-city"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  Kota
                </label>
                <input
                  id="profile-edit-city"
                  type="text"
                  value={draft.city}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, city: e.target.value }))
                  }
                  className="px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                />
              </div>
            </div>
          )}
        </section>

        {/* Card 2: Kuota Kontributor */}
        <section className="bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col gap-4 h-full">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-foreground">
              Kuota Kontributor
            </h2>
            <button
              type="button"
              onClick={() => setKuotaModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand hover:bg-brand-dark text-white text-xs font-semibold shadow-sm transition-colors"
            >
              <PlusCircle className="w-4 h-4" aria-hidden="true" />
              <span>Tambah Kuota</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-muted/50 border border-border/60 rounded-xl p-4">
              <p className="text-xs font-medium text-muted-foreground">
                Kuota Akun
              </p>
              <p className="text-xl font-bold text-foreground mt-1 tabular-nums">
                {totalQuota} Film
              </p>
            </div>
            <div className="bg-muted/50 border border-border/60 rounded-xl p-4">
              <p className="text-xs font-medium text-muted-foreground">
                Terpakai
              </p>
              <p className="text-xl font-bold text-brand mt-1 tabular-nums">
                {usedQuota} Film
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
              <span className="font-semibold text-brand tabular-nums">
                {usedQuota} dari {totalQuota} film
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-brand transition-all"
                style={{ width: `${Math.min(100, Math.round((usedQuota / Math.max(1, totalQuota)) * 100))}%` }}
              />
            </div>
          </div>
        </section>
      </div>

      {/* Modal Tambah Kuota */}
      <TambahKuotaModal
        isOpen={kuotaModalOpen}
        onClose={() => setKuotaModalOpen(false)}
        portal="kontributor"
        currentQuota={totalQuota}
        onSuccessAddQuota={(added) => setTotalQuota((prev) => prev + added)}
      />
    </div>
  );
}
