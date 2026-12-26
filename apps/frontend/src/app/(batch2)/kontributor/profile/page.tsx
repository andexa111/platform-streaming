"use client";

import React, { useState } from "react";
import { api } from "@/lib/api";
import {
  Building2,
  Check,
  Film,
  Image as ImageIcon,
  LockOpen,
  Pencil,
  PlusCircle,
  X,
} from "lucide-react";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import { TambahKuotaModal } from "@/components/portal/TambahKuotaModal";

const KONTRIBUTOR_PH_STORAGE_KEY = "sinea_kontributor_ph_v1";

interface ProfileData {
  name: string;
  email: string;
  whatsapp: string;
  city: string;
  productionHouseName: string;
  productionHouseLogoUrl: string;
}

export default function KontributorProfilePage() {
  const { user, updatePortalUser } = usePortalAuthStore();
  const [profile, setProfile] = useState<ProfileData>(() => {
    let savedPhName = user?.productionHouseName || "";
    let savedPhLogo = user?.productionHouseLogoUrl || "";
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(KONTRIBUTOR_PH_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as { name?: string; logoUrl?: string };
          if (!savedPhName && parsed.name) savedPhName = parsed.name;
          if (!savedPhLogo && parsed.logoUrl) savedPhLogo = parsed.logoUrl;
        }
      } catch {
        // ignore
      }
    }
    return {
      name: user?.name || "",
      email: user?.email || "",
      whatsapp: user?.phone || "",
      city: "",
      productionHouseName: savedPhName || "",
      productionHouseLogoUrl: savedPhLogo || "",
    };
  });
  const [draft, setDraft] = useState<ProfileData>(profile);
  const [isEditing, setIsEditing] = useState(false);

  React.useEffect(() => {
    if (!user) return;
    setProfile((prev) => ({
      ...prev,
      name: user.name || prev.name,
      email: user.email || prev.email,
      whatsapp: user.phone || prev.whatsapp,
      productionHouseName: user.productionHouseName || prev.productionHouseName,
    }));
  }, [user]);

  const [kuotaModalOpen, setKuotaModalOpen] = useState(false);
  const [totalQuota, setTotalQuota] = useState(user?.submissionQuota || 2);
  const [usedQuota, setUsedQuota] = useState(user?.usedQuota ?? 0);
  const [activatedAt, setActivatedAt] = useState<string>("-");

  React.useEffect(() => {
    api
      .get("/creator/profile")
      .then((res) => {
        const d = res.data;
        if (!d) return;
        if (d.totalQuota !== undefined) setTotalQuota(d.totalQuota);
        if (d.usedQuota !== undefined) setUsedQuota(d.usedQuota);
        if (d.activatedAt) {
          setActivatedAt(
            new Date(d.activatedAt).toLocaleDateString("id-ID", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })
          );
        }
        setProfile((prev) => ({
          ...prev,
          name: d.fullName || prev.name,
          whatsapp: d.phone && d.phone !== "-" ? d.phone : prev.whatsapp,
          productionHouseName: d.phName || prev.productionHouseName,
        }));
        if (d.phName) {
          updatePortalUser({ productionHouseName: d.phName });
        }
      })
      .catch(() => {
        // ignore
      });
  }, [updatePortalUser]);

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

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (result) {
        setDraft((p) => ({ ...p, productionHouseLogoUrl: result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveEdit = async () => {
    const nextProfile: ProfileData = {
      name: draft.name.trim() || profile.name,
      email: draft.email.trim() || profile.email,
      whatsapp: draft.whatsapp.trim() || profile.whatsapp,
      city: draft.city.trim() || profile.city,
      productionHouseName: draft.productionHouseName.trim(),
      productionHouseLogoUrl: draft.productionHouseLogoUrl,
    };
    setProfile(nextProfile);
    if (user) {
      updatePortalUser({
        name: nextProfile.name,
        phone: nextProfile.whatsapp,
        productionHouseName: nextProfile.productionHouseName,
        productionHouseLogoUrl: nextProfile.productionHouseLogoUrl,
      });
    }
    try {
      window.localStorage.setItem(
        KONTRIBUTOR_PH_STORAGE_KEY,
        JSON.stringify({
          name: nextProfile.productionHouseName,
          logoUrl: nextProfile.productionHouseLogoUrl,
        })
      );
    } catch {
      // ignore storage errors
    }
    setIsEditing(false);
    try {
      await api.patch("/creator/profile", {
        fullName: nextProfile.name,
        phone: nextProfile.whatsapp,
        phName: nextProfile.productionHouseName,
      });
    } catch {
      // local state & storage already updated
    }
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
              <div className="bg-muted/50 border border-border/60 rounded-xl p-4 sm:col-span-2 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-muted-foreground">
                    Rumah Produksi (Production House)
                  </dt>
                  <dd className="text-sm font-bold text-foreground mt-1 truncate">
                    {profile.productionHouseName || "Belum diisi"}
                  </dd>
                </div>
                {profile.productionHouseLogoUrl ? (
                  <div className="w-12 h-12 rounded-xl border border-border bg-card overflow-hidden shrink-0 flex items-center justify-center p-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={profile.productionHouseLogoUrl}
                      alt={`Logo ${profile.productionHouseName || "Rumah Produksi"}`}
                      className="w-full h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="w-12 h-12 rounded-xl border border-dashed border-border bg-card flex items-center justify-center shrink-0 text-muted-foreground">
                    <Building2 className="w-5 h-5" aria-hidden="true" />
                  </div>
                )}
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

              <div className="flex flex-col gap-2 sm:col-span-2 pt-2 border-t border-border/70">
                <label
                  htmlFor="profile-edit-ph-name"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  Nama Rumah Produksi (Production House)
                </label>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <input
                    id="profile-edit-ph-name"
                    type="text"
                    value={draft.productionHouseName}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        productionHouseName: e.target.value,
                      }))
                    }
                    placeholder="Contoh: Pesisir Sinema"
                    className="flex-1 px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                  />
                  <div className="flex items-center gap-2.5 shrink-0">
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors">
                      <ImageIcon className="w-3.5 h-3.5 text-brand" aria-hidden="true" />
                      <span>
                        {draft.productionHouseLogoUrl ? "Ganti Logo" : "Upload Logo"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleLogoUpload}
                      />
                    </label>
                    {draft.productionHouseLogoUrl && (
                      <div className="w-10 h-10 rounded-xl border border-border bg-card overflow-hidden flex items-center justify-center p-1">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={draft.productionHouseLogoUrl}
                          alt="Preview Logo PH"
                          className="w-full h-full object-contain"
                        />
                      </div>
                    )}
                  </div>
                </div>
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
                {activatedAt}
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
