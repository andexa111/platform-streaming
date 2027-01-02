"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, Building2, Check, CheckCircle2, ExternalLink, FileText, Film, Image as ImageIcon, Info, Link2, Lock, Plus, Receipt, Save, ScrollText, Send, Tag, Trash2, UploadCloud, X } from "lucide-react";
import { api, getMediaUrl } from "@/lib/api";
import { openProtectedPdf } from "@/lib/pdf-viewer";
import { compressPosterFile } from "@/lib/image-compress";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import { GENRES as SINEA_GENRES } from "@/constants/video-data";
import type { MyFilmItem } from "@/app/(batch2)/kontributor/my-film/page";
import { TorPdfModal } from "@/components/legal/TorPdfModal";
import { PaymentProofUploadField } from "@/components/portal/PaymentProofUploadField";
import { isMidtransTestAccount } from "@/lib/midtrans-snap";

const STORAGE_KEY = "sinea_kontributor_my_films_v1";
const CUSTOM_GENRES_KEY = "sinea_kontributor_custom_genres_v1";
const KONTRIBUTOR_PH_STORAGE_KEY = "sinea_kontributor_ph_v1";

const DEFAULT_GENRE_NAMES: string[] = Array.from(new Set([...SINEA_GENRES.map((g) => g.title), "Fiksi", "Comedy", "Romance", "Thriller", "Animation"]));
// Genre tetap untuk Peserta sesuai ketentuan ToR Festival
const PESERTA_FIXED_GENRES: string[] = ["Fiksi"];

interface CrewMemberRow {
  id: string;
  name: string;
  photo_url: string;
}

interface ActorRow {
  id: string;
  name: string;
  role: string;
  photo_url?: string;
}

interface FilmFormState {
  title: string;
  genres: string[];
  synopsis: string;
  durationMinutes: string;
  year: string;
  language: string;
  director: string;
  directors: CrewMemberRow[];
  producers: CrewMemberRow[];
  productionHouse: string;
  productionHouseLogoUrl: string;
  actors: ActorRow[];
  others: ActorRow[];
  driveUrl: string;
  posterFileName: string;
  posterPreviewUrl: string;
  checks: [boolean, boolean, boolean, boolean];
  originalityDocName: string;
  originalityDocUrl: string;
  agreementAccepted: boolean;
  paymentProofName: string;
  paymentProofUrl: string;
}

const BASE_STEPS = [
  { id: 1, label: "Informasi Film" },
  { id: 2, label: "Tim Produksi" },
  { id: 3, label: "Berkas" },
  { id: 4, label: "Pernyataan" },
] as const;

const SUBMIT_STEPS = [
  ...BASE_STEPS,
  { id: 5, label: "Bukti Pembayaran" },
] as const;

const LANGUAGES = ["Bahasa Indonesia", "Bahasa Jawa", "Bahasa Sunda", "Bahasa Daerah Lainnya", "Bahasa Inggris", "Lainnya"];

const COPYRIGHT_STATEMENTS = [
  "Saya menyatakan bahwa karya film ini adalah karya orisinal dan tidak melanggar hak cipta pihak mana pun.",
  "Seluruh musik, efek suara, dan aset visual yang digunakan telah memiliki izin resmi atau lisensi yang sah.",
  "Film ini tidak mengandung unsur SARA, pornografi, ujaran kebencian, maupun konten yang melanggar hukum di Indonesia.",
  "Saya bersedia karya ini dikurasi dan ditayangkan secara eksklusif di platform streaming SINEA apabila dinyatakan lolos.",
] as const;

function createDefaultForm(): FilmFormState {
  return {
    title: "",
    genres: [],
    synopsis: "",
    durationMinutes: "15",
    year: "2026",
    language: "Bahasa Indonesia",
    director: "",
    directors: [{ id: "dir-1", name: "", photo_url: "" }],
    producers: [{ id: "prod-1", name: "", photo_url: "" }],
    productionHouse: "",
    productionHouseLogoUrl: "",
    actors: [{ id: "actor-1", name: "", role: "", photo_url: "" }],
    others: [{ id: "other-1", name: "", role: "", photo_url: "" }],
    driveUrl: "",
    posterFileName: "",
    posterPreviewUrl: "",
    checks: [false, false, false, false],
    originalityDocName: "",
    originalityDocUrl: "",
    agreementAccepted: false,
    paymentProofName: "",
    paymentProofUrl: "",
  };
}

export interface FilmFormWizardProps {
  mode: "my-film" | "submit";
  variant?: "kontributor" | "peserta";
  editId?: string | null;
  storageKey?: string;
  agreementTitle?: string;
  onSaveComplete?: (film: MyFilmItem, asDraft: boolean) => void;
  onCancel?: () => void;
}

export function FilmFormWizard({
  mode,
  variant = "kontributor",
  editId = null,
  storageKey = STORAGE_KEY,
  agreementTitle = "Form Agreement Kontributor Sinea",
  onSaveComplete,
  onCancel,
}: FilmFormWizardProps) {
  const { user } = usePortalAuthStore();
  const isKontributor = variant === "kontributor";
  const phStorageKey = isKontributor ? KONTRIBUTOR_PH_STORAGE_KEY : "sinea_peserta_ph_v1";
  const profilePath = isKontributor ? "/kontributor/profile" : "/peserta/profile";
  const wipStorageKey = `${storageKey}_wip_${editId || "new"}`;
  const [wipHydrated, setWipHydrated] = useState(false);
  const [step, setStep] = useState<number>(1);
  const [form, setForm] = useState<FilmFormState>(() => ({
    ...createDefaultForm(),
    genres: variant === "peserta" ? [...PESERTA_FIXED_GENRES] : [],
  }));
  const [availableGenres, setAvailableGenres] = useState<string[]>(DEFAULT_GENRE_NAMES);
  const [genreQuery, setGenreQuery] = useState("");
  const [genreDropdownOpen, setGenreDropdownOpen] = useState(false);
  const [agreementModalOpen, setAgreementModalOpen] = useState(false);
  const [torModalOpen, setTorModalOpen] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [posterError, setPosterError] = useState<string | null>(null);
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [uploadingOriginalityDoc, setUploadingOriginalityDoc] = useState(false);
  const [uploadingPaymentProof, setUploadingPaymentProof] = useState(false);
  const [savedBackendId, setSavedBackendId] = useState<string | null>(
    editId && /^\d+$/.test(String(editId)) ? String(editId) : null
  );
  const requirePaymentProof = mode === "submit" && !isMidtransTestAccount(user?.email);
  const activeSteps = requirePaymentProof ? SUBMIT_STEPS : BASE_STEPS;
  const totalSteps = activeSteps.length;

  const posterInputRef = useRef<HTMLInputElement | null>(null);
  const originalityDocInputRef = useRef<HTMLInputElement | null>(null);
  const genreBoxRef = useRef<HTMLDivElement | null>(null);
  const genreInputRef = useRef<HTMLInputElement | null>(null);
  const topAnchorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (genreBoxRef.current && !genreBoxRef.current.contains(e.target as Node)) {
        setGenreDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Sync genre options with SINEA /genre API and locally created genres
  useEffect(() => {
    let active = true;
    const loadGenres = async () => {
      const merged = new Set<string>(DEFAULT_GENRE_NAMES);
      try {
        const savedCustom = window.localStorage.getItem(CUSTOM_GENRES_KEY);
        if (savedCustom) {
          const parsed = JSON.parse(savedCustom) as string[];
          if (Array.isArray(parsed)) {
            parsed.forEach((g) => {
              if (typeof g === "string" && g.trim()) merged.add(g.trim());
            });
          }
        }
      } catch {
        // Ignore storage errors
      }

      try {
        const res = await api.get("/genre");
        const apiGenres = Array.isArray(res.data) ? res.data : [];
        apiGenres.forEach((g: { name?: string }) => {
          if (g?.name?.trim()) merged.add(g.name.trim());
        });
      } catch {
        // Fallback silently to default SINEA genres
      }

      if (active) {
        setAvailableGenres(Array.from(merged));
      }
    };

    loadGenres();
    return () => {
      active = false;
    };
  }, []);

  // Load existing film when editing (?edit=...) — from backend API first, fallback to localStorage
  useEffect(() => {
    if (!editId) return;
    let active = true;

    const applyTarget = (
      target: Partial<MyFilmItem> & {
        releaseYear?: number;
        gdriveUrl?: string;
        durationMinutes?: number;
        crewData?: {
          directors?: { name: string; photo_url?: string }[];
          producers?: { name: string; photo_url?: string }[];
          actors?: { name: string; role?: string; photo_url?: string }[];
          others?: { name: string; role?: string; photo_url?: string }[];
        };
      }
    ) => {
      if (!active) return;
      const crew = target.crewData || {};
      const resolvedDirectors =
        target.directors && target.directors.length > 0
          ? target.directors
          : crew.directors || [];
      const resolvedProducers =
        target.producers && target.producers.length > 0
          ? target.producers
          : crew.producers || [];
      const resolvedActors =
        target.actors && target.actors.length > 0
          ? target.actors
          : crew.actors || [];
      const resolvedOthers =
        target.others && target.others.length > 0
          ? target.others
          : crew.others || [];

      const targetGenres =
        target.genres && target.genres.length > 0
          ? target.genres
          : target.genre
          ? String(target.genre).split(",").map((g) => g.trim()).filter(Boolean)
          : [];
      if (targetGenres.length > 0) {
        setAvailableGenres((prev) => Array.from(new Set([...prev, ...targetGenres])));
      }
      const targetDirectors: CrewMemberRow[] =
        resolvedDirectors.length > 0
          ? resolvedDirectors.map((d, idx) => ({
              id: `dir-${idx + 1}`,
              name: d.name || "",
              photo_url: d.photo_url || "",
            }))
          : target.director
          ? [{ id: "dir-1", name: target.director, photo_url: "" }]
          : [{ id: "dir-1", name: "", photo_url: "" }];

      const targetProducers: CrewMemberRow[] =
        resolvedProducers.length > 0
          ? resolvedProducers.map((p, idx) => ({
              id: `prod-${idx + 1}`,
              name: p.name || "",
              photo_url: p.photo_url || "",
            }))
          : [{ id: "prod-1", name: "", photo_url: "" }];

      const targetActors: ActorRow[] =
        resolvedActors.length > 0
          ? resolvedActors.map((a, idx) => ({
              id: `actor-${idx + 1}`,
              name: a.name || "",
              role: a.role || "",
              photo_url: a.photo_url || "",
            }))
          : [{ id: "actor-1", name: "", role: "", photo_url: "" }];

      const targetOthers: ActorRow[] =
        resolvedOthers.length > 0
          ? resolvedOthers.map((o, idx) => ({
              id: `other-${idx + 1}`,
              name: o.name || "",
              role: o.role || "",
              photo_url: o.photo_url || "",
            }))
          : [{ id: "other-1", name: "", role: "", photo_url: "" }];

      setForm((prev) => ({
        ...prev,
        title: target.title || "",
        genres: !isKontributor ? [...PESERTA_FIXED_GENRES] : targetGenres,
        synopsis: target.synopsis || "",
        durationMinutes: String(target.durationMinutes || 15),
        year: String(target.year || target.releaseYear || 2026),
        language: target.language || "Bahasa Indonesia",
        director: target.director || "",
        directors: targetDirectors,
        producers: targetProducers,
        actors: targetActors,
        others: targetOthers,
        productionHouse: target.productionHouse || prev.productionHouse || "",
        productionHouseLogoUrl: target.productionHouseLogoUrl || prev.productionHouseLogoUrl || "",
        posterPreviewUrl: target.posterUrl || prev.posterPreviewUrl || "",
        posterFileName:
          (target as any).posterFileName ||
          (target.posterUrl ? String(target.posterUrl).split("/").pop() || "Poster_Film.jpg" : prev.posterFileName || ""),
        driveUrl: target.driveUrl || target.gdriveUrl || "",
        originalityDocUrl: target.originalityDocUrl || "",
        originalityDocName: target.originalityDocName || (target.originalityDocUrl ? "Surat_Originalitas.pdf" : ""),
      }));
    };

    const loadTarget = async () => {
      // Skip overwriting if user has unsaved WIP edits (e.g. just came back from Profile)
      try {
        const wipRaw = window.sessionStorage.getItem(wipStorageKey);
        if (wipRaw) {
          const wipParsed = JSON.parse(wipRaw);
          if (wipParsed?.hasUserEdits) return;
        }
      } catch {
        // ignore
      }

      // 1. Try backend /creator/my-films first
      if (/^\d+$/.test(String(editId))) {
        try {
          const res = await api.get("/creator/my-films");
          if (Array.isArray(res.data)) {
            const dbTarget = res.data.find((item: any) => String(item.id) === String(editId));
            if (dbTarget) {
              applyTarget(dbTarget);
              return;
            }
          }
        } catch {
          // fallback to localStorage below
        }
      }

      // 2. Fallback to localStorage
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (!raw) return;
        const list = JSON.parse(raw) as MyFilmItem[];
        const target = list.find((item) => String(item.id) === String(editId));
        if (target) applyTarget(target);
      } catch {
        // Ignore storage errors
      }
    };

    loadTarget();
    return () => {
      active = false;
    };
  }, [editId, storageKey, wipStorageKey, isKontributor]);

  // Restore unsaved work-in-progress form & step (e.g. after visiting Profile)
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(wipStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          step?: number;
          form?: Partial<FilmFormState>;
          savedBackendId?: string | null;
        };
        if (parsed.form) {
          setForm((prev) => ({
            ...prev,
            ...parsed.form,
            // Rumah Produksi selalu mengikuti data terbaru dari Profil (jangan tertimpa snapshot kosong sebelum ke Profil)
            productionHouse: prev.productionHouse || parsed.form?.productionHouse || "",
            productionHouseLogoUrl:
              prev.productionHouseLogoUrl || parsed.form?.productionHouseLogoUrl || "",
            genres: !isKontributor
              ? [...PESERTA_FIXED_GENRES]
              : parsed.form?.genres || prev.genres,
          }));
        }
        if (typeof parsed.step === "number" && parsed.step >= 1 && parsed.step <= 4) {
          setStep(parsed.step);
        }
        if (parsed.savedBackendId) {
          setSavedBackendId(parsed.savedBackendId);
        }
      }
    } catch {
      // Ignore storage errors
    } finally {
      setWipHydrated(true);
    }
  }, [wipStorageKey, isKontributor]);

  // Sync Rumah Produksi from user profile, localStorage, and backend /creator/profile
  useEffect(() => {
    let active = true;
    const syncProductionHouse = async () => {
      let phName = user?.productionHouseName || "";
      let phLogo = user?.productionHouseLogoUrl || "";
      try {
        const raw = window.localStorage.getItem(phStorageKey);
        if (raw) {
          const parsed = JSON.parse(raw) as { name?: string; logoUrl?: string };
          if (!phName && parsed.name) phName = parsed.name;
          if (!phLogo && parsed.logoUrl) phLogo = parsed.logoUrl;
        }
      } catch {
        // Ignore storage errors
      }

      if (!phName) {
        try {
          const res = await api.get("/creator/profile");
          if (res.data?.phName) {
            phName = res.data.phName;
          }
        } catch {
          // ignore
        }
      }

      if (!active) return;
      if (phName || phLogo) {
        setForm((prev) => ({
          ...prev,
          productionHouse: phName || prev.productionHouse,
          productionHouseLogoUrl: phLogo || prev.productionHouseLogoUrl,
        }));
      }
    };

    syncProductionHouse();
    return () => {
      active = false;
    };
  }, [phStorageKey, wipHydrated, user?.productionHouseName, user?.productionHouseLogoUrl]);

  // Auto-save work-in-progress form & step so navigating to Profile never loses input
  useEffect(() => {
    if (!wipHydrated) return;
    const hasUserEdits = Boolean(
      form.title.trim() ||
        form.synopsis.trim() ||
        form.driveUrl.trim() ||
        form.posterPreviewUrl ||
        form.originalityDocUrl ||
        form.paymentProofUrl ||
        step > 1
    );
    if (!hasUserEdits) return;
    try {
      window.sessionStorage.setItem(
        wipStorageKey,
        JSON.stringify({ step, form, savedBackendId, hasUserEdits })
      );
    } catch {
      // Ignore storage errors
    }
  }, [wipHydrated, wipStorageKey, step, form, savedBackendId]);

  useEffect(() => {
    if (!agreementModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAgreementModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [agreementModalOpen]);

  const durationMinutesNum = Number(form.durationMinutes) || 0;
  const durationInvalid = form.durationMinutes.trim() !== "" && (durationMinutesNum < 10 || durationMinutesNum > 30);

  const isValidDriveUrl = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return false;
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  };

  const completeness = useMemo(() => {
    let score = 0;
    const total = requirePaymentProof ? 12 : 11;
    if (form.title.trim()) score += 1;
    if (!isKontributor || form.genres.length > 0) score += 1;
    if (form.synopsis.trim()) score += 1;
    if (durationMinutesNum >= 10 && durationMinutesNum <= 30) score += 1;
    const hasDirector = form.directors.some((d) => d.name.trim());
    if (hasDirector) score += 1;
    score += 1; // Rumah produksi diambil dari profil
    if (form.actors.some((a) => a.name.trim())) score += 1;
    if (isValidDriveUrl(form.driveUrl)) score += 1;
    if (form.posterFileName) score += 1;
    if (form.originalityDocName || form.originalityDocUrl) score += 1;
    if (form.checks.every(Boolean) && form.agreementAccepted) score += 1;
    if (requirePaymentProof && form.paymentProofUrl && !form.paymentProofUrl.startsWith("blob:")) {
      score += 1;
    }
    return Math.round((score / total) * 100);
  }, [form, durationMinutesNum, isKontributor, requirePaymentProof]);

  const filteredGenreOptions = useMemo(() => {
    const q = genreQuery.trim().toLowerCase();
    return availableGenres.filter((g) => {
      const alreadySelected = form.genres.some((sel) => sel.toLowerCase() === g.toLowerCase());
      if (alreadySelected) return false;
      if (!q) return true;
      return g.toLowerCase().includes(q);
    });
  }, [availableGenres, form.genres, genreQuery]);

  const trimmedGenreQuery = genreQuery.trim().replace(/\s+/g, " ");
  const hasExactGenreMatch = useMemo(() => {
    if (!trimmedGenreQuery) return true;
    const lower = trimmedGenreQuery.toLowerCase();
    return availableGenres.some((g) => g.toLowerCase() === lower);
  }, [availableGenres, trimmedGenreQuery]);

  const removeGenreTag = (genreName: string) => {
    setForm((prev) => ({
      ...prev,
      genres: prev.genres.filter((g) => g.toLowerCase() !== genreName.toLowerCase()),
    }));
  };

  const selectOrCreateGenre = (rawName: string) => {
    const cleaned = rawName.trim().replace(/\s+/g, " ");
    if (!cleaned) return;
    const formatted = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    const existingMatch = availableGenres.find((g) => g.toLowerCase() === formatted.toLowerCase());
    const finalName = existingMatch || formatted;

    if (!existingMatch) {
      const nextAvailable = [...availableGenres, finalName];
      setAvailableGenres(nextAvailable);
      try {
        const customOnly = nextAvailable.filter((g) => !DEFAULT_GENRE_NAMES.includes(g));
        window.localStorage.setItem(CUSTOM_GENRES_KEY, JSON.stringify(customOnly));
      } catch {
        // Ignore storage errors
      }
    }

    setForm((prev) => {
      const alreadySelected = prev.genres.some((g) => g.toLowerCase() === finalName.toLowerCase());
      return alreadySelected ? prev : { ...prev, genres: [...prev.genres, finalName] };
    });
    setGenreQuery("");
    setGenreDropdownOpen(true);
    genreInputRef.current?.focus();
  };

  const handlePosterFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedExts = [".jpg", ".jpeg", ".png", ".webp"];
    const lowerName = file.name.toLowerCase();
    const isValidType =
      ["image/jpeg", "image/jpg", "image/pjpeg", "image/png", "image/webp"].includes(file.type) ||
      allowedExts.some((ext) => lowerName.endsWith(ext));
    if (!isValidType) {
      const msg = "Poster harus berformat JPG, PNG, atau WebP.";
      setPosterError(msg);
      setValidationError(msg);
      e.target.value = "";
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      const msg = "Ukuran file poster maksimal 20 MB.";
      setPosterError(msg);
      setValidationError(msg);
      e.target.value = "";
      return;
    }

    setPosterError(null);
    setValidationError(null);
    const objectUrl = URL.createObjectURL(file);
    setForm((prev) => ({
      ...prev,
      posterFileName: file.name,
      posterPreviewUrl: objectUrl,
    }));

    setUploadingPoster(true);
    try {
      const uploadFile = await compressPosterFile(file);
      const fd = new FormData();
      fd.append("poster", uploadFile);
      const res = await api.post("/creator/upload-poster", fd);
      if (res.data?.posterUrl) {
        setForm((prev) => ({
          ...prev,
          posterFileName: uploadFile.name,
          posterPreviewUrl: res.data.posterUrl,
        }));
      } else {
        throw new Error("URL poster tidak diterima dari server.");
      }
    } catch (err: any) {
      const status = err?.response?.status;
      const serverMsg = Array.isArray(err?.response?.data?.message)
        ? err.response.data.message[0]
        : typeof err?.response?.data?.message === "string"
        ? err.response.data.message
        : "";
      const detail = serverMsg || err?.message || "Gagal menghubungi server.";
      const fullMsg = `Gagal mengunggah poster${status ? ` (HTTP ${status})` : ""}: ${detail}`;
      setPosterError(fullMsg);
      setValidationError(fullMsg);
      setForm((prev) => ({
        ...prev,
        posterFileName: "",
        posterPreviewUrl: "",
      }));
      e.target.value = "";
    } finally {
      setUploadingPoster(false);
    }
  };

  const handleOriginalityDocChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setValidationError("Surat Originalitas harus berformat PDF (.pdf).");
      e.target.value = "";
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setValidationError("Ukuran file Surat Originalitas maksimal 20 MB.");
      e.target.value = "";
      return;
    }

    setValidationError(null);
    const objectUrl = URL.createObjectURL(file);
    setForm((prev) => ({
      ...prev,
      originalityDocName: file.name,
      originalityDocUrl: objectUrl,
    }));

    setUploadingOriginalityDoc(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await api.post("/creator/upload-originality-doc", fd);
      if (res.data?.originalityDocUrl) {
        setForm((prev) => ({
          ...prev,
          originalityDocUrl: res.data.originalityDocUrl,
        }));
      } else {
        throw new Error("URL surat originalitas tidak diterima dari server.");
      }
    } catch (err: any) {
      const msg = Array.isArray(err?.response?.data?.message)
        ? err.response.data.message[0]
        : err?.response?.data?.message;
      setValidationError(msg || "Gagal mengunggah Surat Originalitas ke server. Coba lagi.");
      setForm((prev) => ({
        ...prev,
        originalityDocName: "",
        originalityDocUrl: "",
      }));
      e.target.value = "";
    } finally {
      setUploadingOriginalityDoc(false);
    }
  };

  const handleCrewPhotoUpload = async (file: File, onDone: (url: string) => void) => {
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await api.post("/upload/image", fd);
      if (res.data?.url) {
        onDone(res.data.url);
        return;
      }
    } catch {
      // Fallback to local data URL for offline/preview mode
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onDone(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const addActorRow = () => {
    setForm((prev) => ({
      ...prev,
      actors: [...prev.actors, { id: `actor-${Date.now()}`, name: "", role: "", photo_url: "" }],
    }));
  };

  const removeActorRow = (id: string) => {
    setForm((prev) => ({
      ...prev,
      actors: prev.actors.length > 1 ? prev.actors.filter((a) => a.id !== id) : prev.actors,
    }));
  };

  const updateActorRow = (id: string, field: "name" | "role" | "photo_url", value: string) => {
    setForm((prev) => ({
      ...prev,
      actors: prev.actors.map((a) => (a.id === id ? { ...a, [field]: value } : a)),
    }));
  };

  const addOtherRow = () => {
    setForm((prev) => ({
      ...prev,
      others: [...prev.others, { id: `other-${Date.now()}`, name: "", role: "", photo_url: "" }],
    }));
  };

  const removeOtherRow = (id: string) => {
    setForm((prev) => ({
      ...prev,
      others: prev.others.length > 1 ? prev.others.filter((o) => o.id !== id) : prev.others,
    }));
  };

  const updateOtherRow = (id: string, field: "name" | "role" | "photo_url", value: string) => {
    setForm((prev) => ({
      ...prev,
      others: prev.others.map((o) => (o.id === id ? { ...o, [field]: value } : o)),
    }));
  };

  const saveFilmToStorage = async (asDraft: boolean) => {
    const selectedGenres = !isKontributor
      ? [...PESERTA_FIXED_GENRES]
      : form.genres.length > 0
        ? form.genres
        : ["Drama"];
    const cleanDirectors = form.directors.filter((d) => d.name.trim() !== "").map(({ name, photo_url }) => ({ name: name.trim(), photo_url }));
    const cleanProducers = form.producers.filter((p) => p.name.trim() !== "").map(({ name, photo_url }) => ({ name: name.trim(), photo_url }));
    const cleanActors = form.actors.filter((a) => a.name.trim() !== "").map(({ name, role, photo_url }) => ({ name: name.trim(), role: role.trim(), photo_url }));
    const cleanOthers = form.others.filter((o) => o.name.trim() !== "").map(({ name, role, photo_url }) => ({ name: name.trim(), role: role.trim(), photo_url }));

    const finalStatus: MyFilmItem["status"] = mode === "submit" && !asDraft ? "Sudah Disubmit" : asDraft ? "Draft" : completeness >= 90 ? "Lengkap" : "Draft";

    const newItem: MyFilmItem = {
      id: editId || `film-${Date.now()}`,
      title: form.title.trim() || "Film Tanpa Judul",
      genre: selectedGenres[0],
      genres: selectedGenres,
      year: Number(form.year) || 2026,
      durationMinutes: Math.max(1, durationMinutesNum || 15),
      completeness: asDraft ? Math.max(25, completeness) : Math.max(85, completeness),
      status: finalStatus,
      language: form.language,
      synopsis: form.synopsis.trim(),
      director: cleanDirectors.map((d) => d.name).join(", ") || undefined,
      directors: cleanDirectors,
      producers: cleanProducers,
      actors: cleanActors,
      others: cleanOthers,
      productionHouse: form.productionHouse.trim() || undefined,
      productionHouseLogoUrl: form.productionHouseLogoUrl || undefined,
      driveUrl: form.driveUrl.trim() || undefined,
      posterUrl:
        form.posterPreviewUrl && !form.posterPreviewUrl.startsWith("blob:")
          ? form.posterPreviewUrl
          : undefined,
      originalityDocUrl:
        form.originalityDocUrl && !form.originalityDocUrl.startsWith("blob:")
          ? form.originalityDocUrl
          : undefined,
      originalityDocName: form.originalityDocName || undefined,
      paymentProofUrl:
        form.paymentProofUrl && !form.paymentProofUrl.startsWith("blob:")
          ? form.paymentProofUrl
          : undefined,
      paymentProofName: form.paymentProofName || undefined,
      updatedAt: "Baru saja",
    };

    try {
      const raw = window.localStorage.getItem(storageKey);
      const list: MyFilmItem[] = raw ? JSON.parse(raw) : [];
      const existsIdx = list.findIndex((f) => f.id === newItem.id);
      const updated = existsIdx >= 0 ? list.map((f, idx) => (idx === existsIdx ? newItem : f)) : [newItem, ...list];
      window.localStorage.setItem(storageKey, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }

    if (mode === "my-film") {
      try {
        const targetId =
          savedBackendId ||
          (/^\d+$/.test(String(newItem.id)) ? String(newItem.id) : null);
        const payload = {
          title: newItem.title,
          synopsis: newItem.synopsis,
          durationMinutes: newItem.durationMinutes,
          genre: newItem.genre,
          releaseYear: newItem.year,
          gdriveUrl: newItem.driveUrl || "",
          posterUrl: newItem.posterUrl,
          originalityDocUrl: newItem.originalityDocUrl,
          crewData: {
            directors: cleanDirectors,
            producers: cleanProducers,
            actors: cleanActors,
            others: cleanOthers,
          },
        };
        if (targetId) {
          await api.patch(`/creator/my-films/${targetId}`, payload);
          newItem.id = targetId;
        } else {
          const saved = await api.post("/creator/my-films", payload);
          if (saved.data?.id) {
            const createdId = String(saved.data.id);
            newItem.id = createdId;
            setSavedBackendId(createdId);
          }
        }
      } catch (err: any) {
        const msg = Array.isArray(err?.response?.data?.message)
          ? err.response.data.message[0]
          : err?.response?.data?.message;
        setValidationError(
          msg || "Gagal menyimpan film ke server. Pastikan sesi login masih aktif dan koneksi lancar."
        );
        return;
      }
    }

    if (!asDraft) {
      try {
        window.sessionStorage.removeItem(wipStorageKey);
      } catch {
        // Ignore storage errors
      }
    }

    if (asDraft) {
      setStatusNotice("Draft film berhasil disimpan ke My Film.");
      setTimeout(() => setStatusNotice(null), 3500);
    }

    onSaveComplete?.(newItem, asDraft);
  };

  const scrollToTop = () => {
    if (mode === "my-film") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      topAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleNext = () => {
    setValidationError(null);
    if (uploadingPoster || uploadingOriginalityDoc || uploadingPaymentProof) {
      setValidationError("Tunggu hingga proses unggah berkas selesai terlebih dahulu.");
      return;
    }
    if (step === 1) {
      if (!form.title.trim()) {
        setValidationError("Judul film wajib diisi terlebih dahulu.");
        return;
      }
      if (isKontributor && form.genres.length === 0) {
        setValidationError("Pilih atau buat minimal 1 tag genre film.");
        return;
      }
      if (durationMinutesNum < 10 || durationMinutesNum > 30) {
        setValidationError("Durasi film kurasi Kontributor harus antara 10 hingga 30 menit.");
        return;
      }
      if (!/^\d{4}$/.test(form.year)) {
        setValidationError("Tahun produksi harus berupa 4 digit angka (contoh: 2026).");
        return;
      }
    }
    if (step === 3) {
      if (!form.driveUrl.trim()) {
        setValidationError("Tautan Google Drive (Film Full & Trailer) wajib diisi.");
        return;
      }
      if (!isValidDriveUrl(form.driveUrl)) {
        setValidationError("Masukkan tautan Google Drive yang valid (diawali https://).");
        return;
      }
    }
    if (step === 4) {
      if (!form.checks.every(Boolean)) {
        setValidationError("Harap centang seluruh pernyataan hak cipta terlebih dahulu.");
        return;
      }
      if (!form.originalityDocName && !form.originalityDocUrl) {
        setValidationError("Harap unggah Surat Originalitas dalam format PDF.");
        return;
      }
      if (!form.agreementAccepted) {
        setValidationError(`Harap setujui ${agreementTitle} terlebih dahulu.`);
        return;
      }
      if (requirePaymentProof) {
        setStep(5);
        scrollToTop();
        return;
      }
      saveFilmToStorage(false);
      return;
    }
    if (step < totalSteps) {
      setStep((s) => s + 1);
      scrollToTop();
      return;
    }

    // Final step in submit mode (Step 5: Bukti Pembayaran)
    if (!form.title.trim()) {
      setStep(1);
      setValidationError("Judul film wajib diisi terlebih dahulu.");
      return;
    }
    if (!isValidDriveUrl(form.driveUrl)) {
      setStep(3);
      setValidationError("Tautan Google Drive (Film Full & Trailer) wajib diisi.");
      return;
    }
    if (!form.checks.every(Boolean)) {
      setStep(4);
      setValidationError("Harap centang seluruh pernyataan hak cipta terlebih dahulu.");
      return;
    }
    if (!form.originalityDocName && !form.originalityDocUrl) {
      setStep(4);
      setValidationError("Harap unggah Surat Originalitas dalam format PDF.");
      return;
    }
    if (!form.agreementAccepted) {
      setStep(4);
      setValidationError(`Harap setujui ${agreementTitle} terlebih dahulu.`);
      return;
    }
    if (requirePaymentProof && (!form.paymentProofUrl || form.paymentProofUrl.startsWith("blob:"))) {
      setValidationError("Harap unggah bukti pembayaran terlebih dahulu sebelum mengirim submission.");
      return;
    }
    saveFilmToStorage(false);
  };

  return (
    <div ref={topAnchorRef} className={mode === "my-film" ? "flex flex-col gap-6 pb-24" : "flex flex-col gap-5"}>
      {/* Horizontal Stepper */}
      <div className="bg-card border border-border rounded-2xl p-3.5 sm:p-4 shadow-sm">
        <div
          className={
            requirePaymentProof
              ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5"
              : "grid grid-cols-2 md:grid-cols-4 gap-2.5"
          }
        >
          {activeSteps.map((item) => {
            const isActive = step === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setValidationError(null);
                  setStep(item.id);
                }}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all ${
                  isActive
                    ? "border-brand bg-sky-50/70 dark:bg-sky-950/40 text-brand shadow-sm"
                    : "border-border bg-background/60 text-muted-foreground hover:text-foreground hover:bg-muted/50"
                }`}
              >
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${isActive ? "bg-brand text-white" : "bg-muted text-muted-foreground"}`}>
                  {item.id}
                </span>
                <span className="text-xs font-semibold truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Notices */}
      {statusNotice && (
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusNotice}</span>
        </div>
      )}

      {validationError && (
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-sm font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Step Panels */}
      <div className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-sm">
        {/* STEP 1: INFORMASI FILM */}
        {step === 1 && (
          <div className="flex flex-col gap-5">
            <div className="border-b border-border pb-3.5">
              <h2 className="text-base sm:text-lg font-bold text-foreground">1. Informasi Film</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Isi identitas dasar karya film pendek Anda.</p>
            </div>

            {/* Judul Film */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="film-title" className="text-sm font-semibold text-foreground">
                Judul Film <span className="text-rose-500">*</span>
              </label>
              <input
                id="film-title"
                type="text"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="Contoh: Layar di Ujung Senja"
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            {/* Genre Film */}
            {isKontributor ? (
              <div className="flex flex-col gap-1.5" ref={genreBoxRef}>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="film-genre-input" className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                    <Tag className="w-4 h-4 text-brand" />
                    Genre Film <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-xs text-muted-foreground">{form.genres.length} genre dipilih</span>
                </div>

                <div className="relative">
                  <div
                    onClick={() => {
                      setGenreDropdownOpen(true);
                      genreInputRef.current?.focus();
                    }}
                    className={`min-h-[44px] w-full px-3 py-1.5 rounded-xl border bg-background flex flex-wrap items-center gap-1.5 cursor-text transition-colors ${
                      genreDropdownOpen ? "border-brand ring-2 ring-brand/25" : "border-border hover:border-muted-foreground/50"
                    }`}
                  >
                    {form.genres.map((g) => (
                      <span key={g} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand text-white text-xs font-semibold">
                        {g}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeGenreTag(g);
                          }}
                          className="hover:bg-white/20 rounded p-0.5 transition-colors"
                          aria-label={`Hapus genre ${g}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}

                    <input
                      id="film-genre-input"
                      ref={genreInputRef}
                      type="text"
                      value={genreQuery}
                      onFocus={() => setGenreDropdownOpen(true)}
                      onChange={(e) => {
                        setGenreQuery(e.target.value);
                        setGenreDropdownOpen(true);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          if (trimmedGenreQuery) {
                            if (filteredGenreOptions.length > 0 && !hasExactGenreMatch) {
                              selectOrCreateGenre(trimmedGenreQuery);
                            } else if (filteredGenreOptions.length > 0) {
                              selectOrCreateGenre(filteredGenreOptions[0]);
                            } else {
                              selectOrCreateGenre(trimmedGenreQuery);
                            }
                          }
                        } else if (e.key === "Backspace" && !genreQuery && form.genres.length > 0) {
                          removeGenreTag(form.genres[form.genres.length - 1]);
                        } else if (e.key === "Escape") {
                          setGenreDropdownOpen(false);
                        }
                      }}
                      placeholder={form.genres.length === 0 ? "Ketik untuk mencari atau membuat genre baru..." : "Tambah genre..."}
                      className="flex-1 min-w-[160px] py-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                    />
                  </div>

                  {genreDropdownOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 z-30 bg-card border border-border rounded-xl shadow-lg max-h-56 overflow-y-auto py-1.5">
                      {filteredGenreOptions.map((genreName) => (
                        <button
                          key={genreName}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            selectOrCreateGenre(genreName);
                          }}
                          className="w-full px-3.5 py-2 text-left text-sm text-foreground hover:bg-muted/70 flex items-center justify-between transition-colors"
                        >
                          <span>{genreName}</span>
                          <span className="text-[11px] font-medium text-muted-foreground">Pilih genre</span>
                        </button>
                      ))}

                      {trimmedGenreQuery && !hasExactGenreMatch && (
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            selectOrCreateGenre(trimmedGenreQuery);
                          }}
                          className="w-full px-3.5 py-2 text-left text-sm font-semibold text-brand hover:bg-sky-50/80 dark:hover:bg-sky-950/40 flex items-center gap-2 transition-colors border-t border-border/60"
                        >
                          <Plus className="w-4 h-4 shrink-0" />
                          <span>Buat genre baru &ldquo;{trimmedGenreQuery}&rdquo;</span>
                        </button>
                      )}

                      {filteredGenreOptions.length === 0 && (!trimmedGenreQuery || hasExactGenreMatch) && (
                        <div className="px-3.5 py-2.5 text-xs text-muted-foreground">{trimmedGenreQuery ? "Genre tersebut sudah dipilih." : "Semua genre yang tersedia sudah dipilih. Ketik untuk membuat genre baru."}</div>
                      )}
                    </div>
                  )}
                </div>

                <p className="text-xs text-muted-foreground">Ketik nama genre untuk mencari dari daftar SINEA, atau tekan Enter untuk membuat genre baru.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                    <Tag className="w-4 h-4 text-brand" />
                    Genre Film
                  </label>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                    <Lock className="w-3.5 h-3.5" />
                    Ditetapkan oleh ToR
                  </span>
                </div>

                <div className="min-h-[44px] w-full px-3.5 py-2 rounded-xl border border-border bg-muted/40 flex flex-wrap items-center gap-2 select-none cursor-not-allowed">
                  {PESERTA_FIXED_GENRES.map((g) => (
                    <span
                      key={g}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-brand/90 text-white text-xs font-semibold"
                    >
                      <Lock className="w-3 h-3" />
                      {g}
                    </span>
                  ))}
                </div>

                <p className="text-xs text-muted-foreground">
                  Genre film peserta sudah ditentukan secara tetap sesuai ketentuan ToR Festival dan tidak dapat diubah.
                </p>
              </div>
            )}

            {/* Sinopsis */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="film-synopsis" className="text-sm font-semibold text-foreground">
                  Sinopsis
                </label>
                <span className="text-xs text-muted-foreground">{form.synopsis.length} karakter</span>
              </div>
              <textarea
                id="film-synopsis"
                rows={4}
                value={form.synopsis}
                onChange={(e) => setForm((p) => ({ ...p, synopsis: e.target.value }))}
                placeholder="Ceritakan ringkasan alur cerita film Anda..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand resize-y"
              />
            </div>

            {/* Durasi & Tahun Produksi */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="film-duration-minutes" className="text-sm font-semibold text-foreground">
                  Durasi <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="film-duration-minutes"
                    type="number"
                    min={0}
                    max={30}
                    value={form.durationMinutes}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        durationMinutes: e.target.value,
                      }))
                    }
                    className={`w-full px-3.5 py-2.5 pr-16 rounded-xl border bg-background text-sm text-foreground focus:outline-none focus:ring-2 ${
                      durationInvalid ? "border-rose-500 focus:ring-rose-500/25" : "border-border focus:ring-brand/30 focus:border-brand"
                    }`}
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">menit</span>
                </div>
                {durationInvalid ? <p className="text-xs font-medium text-rose-600 dark:text-rose-400">Durasi harus antara 10–30 menit</p> : <p className="text-xs text-muted-foreground">Durasi 10–30 menit (maksimal 30 menit), termasuk judul dan kredit.</p>}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="film-year" className="text-sm font-semibold text-foreground">
                  Tahun Produksi <span className="text-rose-500">*</span>
                </label>
                <input
                  id="film-year"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={form.year}
                  onChange={(e) => {
                    const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 4);
                    setForm((p) => ({ ...p, year: digitsOnly }));
                  }}
                  placeholder="Contoh: 2026"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
                <p className="text-xs text-muted-foreground">Hanya angka 4 digit (contoh: 2025 atau 2026).</p>
              </div>
            </div>

            {/* Bahasa Utama Film */}
            <div className="flex flex-col gap-2">
              <label htmlFor="film-language" className="text-sm font-semibold text-foreground">
                Bahasa Utama Film
              </label>
              <select
                id="film-language"
                value={form.language}
                onChange={(e) => setForm((p) => ({ ...p, language: e.target.value }))}
                className="w-full md:w-1/2 px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>

              <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-sky-50/80 dark:bg-sky-950/35 border border-sky-200/80 dark:border-sky-800/60 text-xs sm:text-sm text-sky-900 dark:text-sky-200 mt-1">
                <Info className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                <span>Jika bukan Bahasa Indonesia, wajib ada subtitle Indonesia.</span>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: TIM PRODUKSI */}
        {step === 2 && (
          <div className="flex flex-col gap-6">
            <div className="border-b border-border pb-3.5">
              <h2 className="text-base sm:text-lg font-bold text-foreground">2. Tim Produksi</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Lengkapi data sutradara, produser, dan pemeran beserta foto seperti format katalog Admin. Rumah produksi diambil otomatis dari profil Anda.
              </p>
            </div>

            <>
                {/* Rumah Produksi (Otomatis dari Profil) */}
                <div className="rounded-2xl border border-border bg-muted/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {form.productionHouseLogoUrl ? (
                      <div className="w-12 h-12 rounded-xl border border-border bg-card overflow-hidden shrink-0 flex items-center justify-center p-1">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={form.productionHouseLogoUrl}
                          alt={`Logo ${form.productionHouse || "Rumah Produksi"}`}
                          className="w-full h-full object-contain"
                        />
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-xl border border-dashed border-border bg-card flex items-center justify-center shrink-0 text-muted-foreground">
                        <Building2 className="w-5 h-5" aria-hidden="true" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Rumah Produksi (Dari Profil)
                      </p>
                      <p className="text-sm font-bold text-foreground mt-0.5 truncate">
                        {form.productionHouse || "Belum diatur di Profil"}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={profilePath}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground shrink-0 transition-colors self-start sm:self-auto"
                  >
                    <span>Atur di Profil</span>
                    <ExternalLink className="w-3.5 h-3.5 text-brand" aria-hidden="true" />
                  </Link>
                </div>

                {/* Sutradara (Maks. 2) */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold text-foreground">Sutradara (Maks. 2)</label>
                    {form.directors.length < 2 && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            directors: [...p.directors, { id: `dir-${Date.now()}`, name: "", photo_url: "" }],
                          }))
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Tambah Sutradara
                      </button>
                    )}
                  </div>

                  <div className="space-y-3">
                    {form.directors.map((director, idx) => (
                      <div key={director.id} className="flex flex-col md:flex-row items-stretch md:items-center gap-3 p-3.5 bg-muted/25 border border-border rounded-2xl">
                        <input
                          type="text"
                          value={director.name}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              directors: p.directors.map((d) => (d.id === director.id ? { ...d, name: e.target.value } : d)),
                            }))
                          }
                          placeholder={`Nama sutradara ${idx + 1}`}
                          className="flex-1 px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                        />
                        <div className="flex items-center gap-2.5">
                          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors shrink-0">
                            <ImageIcon className="w-4 h-4 text-brand" aria-hidden="true" />
                            <span>{director.photo_url ? "Ganti Foto" : "Upload Foto"}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleCrewPhotoUpload(file, (url) =>
                                    setForm((p) => ({
                                      ...p,
                                      directors: p.directors.map((d) => (d.id === director.id ? { ...d, photo_url: url } : d)),
                                    }))
                                  );
                                }
                              }}
                            />
                          </label>
                          {director.photo_url && (
                            <div className="w-10 h-10 rounded-xl border border-border overflow-hidden bg-muted shrink-0">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={director.photo_url} alt={`Foto ${director.name || "Sutradara"}`} className="w-full h-full object-cover" />
                            </div>
                          )}
                          {form.directors.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setForm((p) => ({
                                  ...p,
                                  directors: p.directors.filter((d) => d.id !== director.id),
                                }))
                              }
                              title="Hapus sutradara"
                              className="p-2.5 rounded-xl border border-border bg-background text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Produser */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold text-foreground">Produser</label>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          producers: [...p.producers, { id: `prod-${Date.now()}`, name: "", photo_url: "" }],
                        }))
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Produser
                    </button>
                  </div>

                  <div className="space-y-3">
                    {form.producers.map((producer, idx) => (
                      <div key={producer.id} className="flex flex-col md:flex-row items-stretch md:items-center gap-3 p-3.5 bg-muted/25 border border-border rounded-2xl">
                        <input
                          type="text"
                          value={producer.name}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              producers: p.producers.map((pr) => (pr.id === producer.id ? { ...pr, name: e.target.value } : pr)),
                            }))
                          }
                          placeholder={`Nama produser ${idx + 1}`}
                          className="flex-1 px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                        />
                        <div className="flex items-center gap-2.5">
                          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors shrink-0">
                            <ImageIcon className="w-4 h-4 text-brand" aria-hidden="true" />
                            <span>{producer.photo_url ? "Ganti Foto" : "Upload Foto"}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleCrewPhotoUpload(file, (url) =>
                                    setForm((p) => ({
                                      ...p,
                                      producers: p.producers.map((pr) => (pr.id === producer.id ? { ...pr, photo_url: url } : pr)),
                                    }))
                                  );
                                }
                              }}
                            />
                          </label>
                          {producer.photo_url && (
                            <div className="w-10 h-10 rounded-xl border border-border overflow-hidden bg-muted shrink-0">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={producer.photo_url} alt={`Foto ${producer.name || "Produser"}`} className="w-full h-full object-cover" />
                            </div>
                          )}
                          {form.producers.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setForm((p) => ({
                                  ...p,
                                  producers: p.producers.filter((pr) => pr.id !== producer.id),
                                }))
                              }
                              title="Hapus produser"
                              className="p-2.5 rounded-xl border border-border bg-background text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Aktor / Pemeran */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold text-foreground">Aktor / Pemeran</label>
                    <button type="button" onClick={addActorRow} className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark transition-colors">
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Aktor
                    </button>
                  </div>

                  <div className="space-y-3">
                    {form.actors.map((actor, idx) => (
                      <div key={actor.id} className="flex flex-col md:flex-row items-stretch md:items-center gap-3 p-3.5 bg-muted/25 border border-border rounded-2xl">
                        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            value={actor.name}
                            onChange={(e) => updateActorRow(actor.id, "name", e.target.value)}
                            placeholder={`Nama aktor ${idx + 1}`}
                            className="px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                          />
                          <input
                            type="text"
                            value={actor.role}
                            onChange={(e) => updateActorRow(actor.id, "role", e.target.value)}
                            placeholder="Peran / karakter"
                            className="px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                          />
                        </div>
                        <div className="flex items-center gap-2.5">
                          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors shrink-0">
                            <ImageIcon className="w-4 h-4 text-brand" aria-hidden="true" />
                            <span>{actor.photo_url ? "Ganti Foto" : "Upload Foto"}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleCrewPhotoUpload(file, (url) => updateActorRow(actor.id, "photo_url", url));
                                }
                              }}
                            />
                          </label>
                          {actor.photo_url && (
                            <div className="w-10 h-10 rounded-xl border border-border overflow-hidden bg-muted shrink-0">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={actor.photo_url} alt={`Foto ${actor.name || "Aktor"}`} className="w-full h-full object-cover" />
                            </div>
                          )}
                          {form.actors.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeActorRow(actor.id)}
                              title="Hapus baris aktor"
                              className="p-2.5 rounded-xl border border-border bg-background text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Others (Peran Lainnya di Luar Aktor) */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-sm font-semibold text-foreground">Others (Kru &amp; Peran Lainnya)</label>
                      <p className="text-xs text-muted-foreground">Opsional: isi jika ada peran lain di luar aktor (misal: Cameraman, Audio Director, Editor, dll).</p>
                    </div>
                    <button type="button" onClick={addOtherRow} className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark transition-colors shrink-0">
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Peran Lain
                    </button>
                  </div>

                  <div className="space-y-3">
                    {form.others.map((other, idx) => (
                      <div key={other.id} className="flex flex-col md:flex-row items-stretch md:items-center gap-3 p-3.5 bg-muted/25 border border-border rounded-2xl">
                        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            value={other.name}
                            onChange={(e) => updateOtherRow(other.id, "name", e.target.value)}
                            placeholder={`Nama kru ${idx + 1}`}
                            className="px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                          />
                          <input
                            type="text"
                            value={other.role}
                            onChange={(e) => updateOtherRow(other.id, "role", e.target.value)}
                            placeholder="Peran (misal: Cameraman, Audio Director)"
                            className="px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                          />
                        </div>
                        <div className="flex items-center gap-2.5">
                          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors shrink-0">
                            <ImageIcon className="w-4 h-4 text-brand" aria-hidden="true" />
                            <span>{other.photo_url ? "Ganti Foto" : "Upload Foto"}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleCrewPhotoUpload(file, (url) => updateOtherRow(other.id, "photo_url", url));
                                }
                              }}
                            />
                          </label>
                          {other.photo_url && (
                            <div className="w-10 h-10 rounded-xl border border-border overflow-hidden bg-muted shrink-0">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={other.photo_url} alt={`Foto ${other.name || "Kru"}`} className="w-full h-full object-cover" />
                            </div>
                          )}
                          {form.others.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeOtherRow(other.id)}
                              title="Hapus baris kru"
                              className="p-2.5 rounded-xl border border-border bg-background text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
          </div>
        )}

        {/* STEP 3: BERKAS */}
        {step === 3 && (
          <div className="flex flex-col gap-5">
            <div className="border-b border-border pb-3.5">
              <h2 className="text-base sm:text-lg font-bold text-foreground">3. Berkas</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Masukkan tautan Google Drive berisi film full dan trailer, serta unggah poster resmi karya Anda.</p>
            </div>

            {/* Link Google Drive (Film Full & Trailer) */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="film-drive-url" className="text-sm font-semibold text-foreground">
                  Tautan Google Drive (Film Full &amp; Trailer) <span className="text-rose-500">*</span>
                </label>
                {isValidDriveUrl(form.driveUrl) && (
                  <a
                    href={form.driveUrl.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                  >
                    <span>Cek Link</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>

              <div className="relative">
                <Link2 className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  id="film-drive-url"
                  type="url"
                  value={form.driveUrl}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, driveUrl: e.target.value }));
                    if (validationError) setValidationError(null);
                  }}
                  placeholder="https://drive.google.com/drive/folders/..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
              </div>

              <div className="rounded-xl border border-sky-200/80 dark:border-sky-800/60 bg-sky-50/60 dark:bg-sky-950/25 p-3.5 flex items-start gap-2.5 text-xs text-muted-foreground leading-relaxed">
                <Info className="w-4 h-4 text-brand shrink-0 mt-0.5" aria-hidden="true" />
                <ul className="list-disc pl-4 space-y-1">
                  <li>
                    Folder Google Drive wajib berisi <strong className="text-foreground">Film Full</strong> (MP4/MOV, min. 1080p) dan <strong className="text-foreground">Trailer</strong>.
                  </li>
                  <li>
                    Pastikan izin akses folder diatur ke <strong className="text-foreground">Siapa saja yang memiliki link dapat melihat (Viewer)</strong>.
                  </li>
                </ul>
              </div>
            </div>

            {/* Poster Film Upload */}
            <div className="flex flex-col gap-3 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-foreground">Poster Film</label>
              </div>

              <input ref={posterInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePosterFileChange} className="hidden" />

              {!form.posterFileName ? (
                <button
                  type="button"
                  onClick={() => posterInputRef.current?.click()}
                  className="border-2 border-dashed border-border hover:border-brand/60 rounded-2xl p-6 flex flex-col items-center justify-center text-center bg-muted/20 hover:bg-sky-50/40 dark:hover:bg-sky-950/20 transition-colors cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-brand flex items-center justify-center mb-2.5">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-semibold text-foreground">Unggah Poster Film (Rasio 2:3)</p>
                  <p className="text-xs text-muted-foreground mt-1">JPG, PNG, atau WebP • Maksimal 20 MB</p>
                </button>
              ) : (
                <div className="border border-border rounded-2xl p-4 bg-muted/25 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    {form.posterPreviewUrl ? (
                      <img src={getMediaUrl(form.posterPreviewUrl)} alt="Preview poster film" className="w-14 h-20 object-cover rounded-xl border border-border shrink-0" />
                    ) : (
                      <div className="w-14 h-20 rounded-xl bg-gradient-to-br from-brand to-sky-500 text-white flex flex-col items-center justify-center shrink-0 shadow-sm">
                        <Film className="w-5 h-5" />
                        <span className="text-[9px] font-bold mt-1 uppercase tracking-wider">Poster</span>
                      </div>
                    )}
                    <div className="min-w-0">
                      {uploadingPoster ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 mb-1">
                          Mengunggah...
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 mb-1">
                          <CheckCircle2 className="w-3 h-3" />
                          Terunggah
                        </span>
                      )}
                      <p className="text-sm font-semibold text-foreground truncate">{form.posterFileName}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={uploadingPoster}
                    onClick={() => posterInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors shrink-0 disabled:opacity-50"
                  >
                    {uploadingPoster ? "Mengunggah..." : "Ganti Poster"}
                  </button>
                </div>
              )}
              {posterError && (
                <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{posterError}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 4: PERNYATAAN */}
        {step === 4 && (
          <div className="flex flex-col gap-5">
            <div className="border-b border-border pb-3.5">
              <h2 className="text-base sm:text-lg font-bold text-foreground">4. Pernyataan &amp; Hak Cipta</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Pastikan seluruh pernyataan orisinalitas dan Form Agreement telah disetujui.</p>
            </div>

            <div className="flex flex-col gap-2.5">
              {COPYRIGHT_STATEMENTS.map((text, idx) => (
                <label key={idx} className="flex items-start gap-3 p-3.5 rounded-xl border border-border bg-background/60 hover:bg-muted/35 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={form.checks[idx]}
                    onChange={(e) => {
                      const next = [...form.checks] as [boolean, boolean, boolean, boolean];
                      next[idx] = e.target.checked;
                      setForm((p) => ({ ...p, checks: next }));
                    }}
                    className="mt-0.5 w-4 h-4 rounded border-border text-brand focus:ring-brand"
                  />
                  <span className="text-sm text-foreground leading-relaxed">{text}</span>
                </label>
              ))}
            </div>

            {/* Surat Originalitas (PDF) */}
            <div className="rounded-2xl border border-border bg-background/60 p-5 flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-foreground">
                    Surat Originalitas Karya (PDF) <span className="text-rose-500">*</span>
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Unggah surat pernyataan orisinalitas karya yang telah ditandatangani dalam format PDF (maks. 20 MB).
                  </p>
                </div>
              </div>

              <input
                ref={originalityDocInputRef}
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleOriginalityDocChange}
                className="hidden"
              />

              {!form.originalityDocName && !form.originalityDocUrl ? (
                <button
                  type="button"
                  onClick={() => originalityDocInputRef.current?.click()}
                  className="border-2 border-dashed border-border hover:border-brand/60 rounded-2xl p-6 flex flex-col items-center justify-center text-center bg-muted/20 hover:bg-sky-50/40 dark:hover:bg-sky-950/20 transition-colors cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-brand flex items-center justify-center mb-2.5">
                    <UploadCloud className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-semibold text-foreground">Unggah Surat Originalitas (PDF)</p>
                  <p className="text-xs text-muted-foreground mt-1">Format PDF • Maksimal 20 MB</p>
                </button>
              ) : (
                <div className="border border-border rounded-2xl p-4 bg-muted/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 border border-rose-200/70 dark:border-rose-800/50">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 mb-1">
                        <CheckCircle2 className="w-3 h-3" />
                        {uploadingOriginalityDoc ? "Mengunggah..." : "Terunggah (PDF)"}
                      </span>
                      <p className="text-sm font-semibold text-foreground truncate">
                        {form.originalityDocName || "Surat_Originalitas.pdf"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {form.originalityDocUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          openProtectedPdf(
                            `/creator/originality-doc?url=${encodeURIComponent(form.originalityDocUrl)}`,
                            form.originalityDocUrl
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-brand transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Lihat PDF
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => originalityDocInputRef.current?.click()}
                      disabled={uploadingOriginalityDoc}
                      className="px-3.5 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors disabled:opacity-50"
                    >
                      Ganti PDF
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Form Agreement Kontributor Sinea Card */}
            <div className="rounded-2xl border border-sky-200 dark:border-sky-800/60 bg-sky-50/70 dark:bg-sky-950/30 p-5 flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand text-white flex items-center justify-center shrink-0">
                    <ScrollText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">{agreementTitle}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">Ketentuan distribusi, bagi hasil, dan hak penayangan karya di platform SINEA.</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => setTorModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5 text-brand" />
                    Juknis &amp; ToR (PDF)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAgreementModalOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-brand/30 bg-card hover:bg-muted text-xs font-semibold text-brand transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Baca Form Agreement
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-3 pt-2 border-t border-sky-200/70 dark:border-sky-800/50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.agreementAccepted}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      agreementAccepted: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 rounded border-border text-brand focus:ring-brand"
                />
                <span className="text-sm font-semibold text-foreground">Saya menyetujui form agreement</span>
              </label>
            </div>
          </div>
        )}

        {/* STEP 5: BUKTI PEMBAYARAN (ONLY IN SUBMIT MODE FOR NON-MIDTRANS USERS) */}
        {requirePaymentProof && step === 5 && (
          <div className="flex flex-col gap-5">
            <div className="border-b border-border pb-3.5">
              <h2 className="text-base sm:text-lg font-bold text-foreground">5. Bukti Pembayaran</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Unggah bukti transfer pembayaran sebelum mengirimkan submission film Anda untuk verifikasi admin.
              </p>
            </div>

            <div
              className={
                isKontributor
                  ? "rounded-2xl border border-sky-200/80 dark:border-sky-800/60 bg-sky-50/70 dark:bg-sky-950/30 p-4 flex items-start gap-3"
                  : "rounded-2xl border border-sky-200/80 dark:border-peserta/40 bg-sky-50/70 dark:bg-peserta/15 p-4 flex items-start gap-3"
              }
            >
              <div
                className={
                  isKontributor
                    ? "w-9 h-9 rounded-xl bg-brand text-white flex items-center justify-center shrink-0"
                    : "w-9 h-9 rounded-xl bg-peserta text-white flex items-center justify-center shrink-0"
                }
              >
                <Receipt className="w-4 h-4" />
              </div>
              <div className="text-xs text-muted-foreground leading-relaxed space-y-1">
                <p className="font-bold text-foreground text-sm">
                  {isKontributor ? "Konfirmasi Pembayaran Kontributor" : "Konfirmasi Pembayaran Peserta Festival"}
                </p>
                <p>
                  Lampirkan foto struk/screenshot mutasi transfer atau bukti pembayaran dalam format{" "}
                  <strong className="text-foreground">JPG, PNG, WebP, atau PDF</strong> (maks. 20 MB).
                  Pastikan nominal, tanggal transaksi, dan nama pengirim terlihat jelas agar mudah diverifikasi oleh admin.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-background/60 p-5 flex flex-col gap-3">
              <div>
                <h3 className="text-sm font-bold text-foreground">
                  Upload Bukti Pembayaran <span className="text-rose-500">*</span>
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Berkas akan tersimpan aman di penyimpanan cloud SINEA (R2) untuk diperiksa oleh tim verifikasi.
                </p>
              </div>

              <PaymentProofUploadField
                variant={variant}
                fileName={form.paymentProofName}
                fileUrl={form.paymentProofUrl}
                uploading={uploadingPaymentProof}
                onUploadingChange={setUploadingPaymentProof}
                onChange={({ fileName, fileUrl }) =>
                  setForm((prev) => ({
                    ...prev,
                    paymentProofName: fileName,
                    paymentProofUrl: fileUrl,
                  }))
                }
                onError={(msg) => setValidationError(msg)}
              />
            </div>
          </div>
        )}
      </div>

      {/* Bottom Action Bar */}
      <div
        className={
          mode === "my-film"
            ? "sticky bottom-3 z-20 bg-card/95 backdrop-blur-md border border-border rounded-2xl p-4 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            : "bg-card border border-border rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        }
      >
        <div className="flex items-center gap-3 min-w-[200px]">
          <div className="flex-1 sm:w-40 h-2.5 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-brand rounded-full transition-all duration-300" style={{ width: `${completeness}%` }} />
          </div>
          <span className="text-xs font-semibold text-foreground whitespace-nowrap">Data {completeness}% lengkap</span>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5">
          {mode === "submit" && onCancel && (
            <button type="button" onClick={onCancel} className="px-4 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs sm:text-sm font-semibold text-foreground transition-colors">
              Batal
            </button>
          )}

          {step > 1 && (
            <button
              type="button"
              onClick={() => {
                setValidationError(null);
                setStep((s) => s - 1);
              }}
              className="px-4 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs sm:text-sm font-semibold text-foreground transition-colors"
            >
              Sebelumnya
            </button>
          )}

          {mode === "my-film" && (
            <button
              type="button"
              disabled={uploadingPoster || uploadingOriginalityDoc}
              onClick={() => saveFilmToStorage(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs sm:text-sm font-semibold text-foreground transition-colors disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              Simpan Draft
            </button>
          )}

          <button
            type="button"
            disabled={uploadingPoster || uploadingOriginalityDoc || uploadingPaymentProof}
            onClick={handleNext}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-brand hover:bg-brand-dark text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors disabled:opacity-50"
          >
            {step < totalSteps ? (
              <>
                Lanjut
                <ArrowRight className="w-4 h-4" />
              </>
            ) : mode === "submit" ? (
              <>
                <Send className="w-4 h-4" />
                Kirim Submission
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                Simpan Film
              </>
            )}
          </button>
        </div>
      </div>

      {/* Scrollable Agreement Modal */}
      {agreementModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4" role="dialog" aria-modal="true" aria-labelledby="agreement-modal-title">
          <div className="w-full max-w-2xl bg-card border border-border rounded-2xl shadow-xl flex flex-col max-h-[85vh]">
            <div className="px-6 py-4 border-b border-border flex items-center justify-between gap-4">
              <h3 id="agreement-modal-title" className="text-base sm:text-lg font-bold text-foreground">
                {agreementTitle}
              </h3>
              <button type="button" onClick={() => setAgreementModalOpen(false)} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors" aria-label="Tutup perjanjian">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto text-sm text-muted-foreground leading-relaxed space-y-4">
              <p className="text-foreground font-semibold">Perjanjian Lisensi &amp; Penayangan Karya Film Pendek SINEA</p>
              <p>
                1. <strong>Kepemilikan Hak Cipta:</strong> Hak cipta penuh atas karya film tetap menjadi milik Kontributor/Pembuat Film. SINEA tidak mengambil alih kepemilikan hak cipta karya Anda.
              </p>
              <p>
                2. <strong>Hak Penayangan:</strong> Dengan menyetujui perjanjian ini dan lolos proses kurasi, Kontributor memberikan hak kepada SINEA untuk menayangkan karya film tersebut di platform streaming SINEA selama periode
                penayangan aktif.
              </p>
              <p>
                3. <strong>Kualitas &amp; Kelayakan Konten:</strong> Kontributor menjamin bahwa berkas film yang diunggah memiliki resolusi minimal Full HD (1080p), durasi 10–30 menit termasuk kredit, dan memiliki subtitle Bahasa Indonesia
                apabila dialog utama tidak menggunakan Bahasa Indonesia.
              </p>
              <p>
                4. <strong>Proses Kurasi:</strong> Pengajuan film melalui kuota slot akan dinilai secara objektif oleh tim Kurator SINEA. Kontributor dapat memantau status pengajuan dan catatan kurasi pada menu Submit Film.
              </p>
              <p>
                5. <strong>Penyimpanan Bank Data:</strong> Menyimpan karya di menu My Film sebagai draft atau lengkap tidak mengurangi kuota slot pengajuan Anda hingga Anda secara eksplisit menekan tombol Submit Film.
              </p>
            </div>

            <div className="px-6 py-4 border-t border-border flex items-center justify-end gap-2.5">
              <button type="button" onClick={() => setAgreementModalOpen(false)} className="px-4 py-2 rounded-xl border border-border bg-background hover:bg-muted text-sm font-semibold text-foreground transition-colors">
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  setForm((p) => ({ ...p, agreementAccepted: true }));
                  setAgreementModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold shadow-sm transition-colors"
              >
                Setujui &amp; Tutup
              </button>
            </div>
          </div>
        </div>
      )}
      <TorPdfModal
        open={torModalOpen}
        onClose={() => setTorModalOpen(false)}
        title="Juknis & Terms of Reference (ToR) Sinea.id"
      />
    </div>
  );
}
