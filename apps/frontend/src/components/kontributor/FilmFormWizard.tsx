"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowRight, Check, CheckCircle2, FileText, Film, Image as ImageIcon, Info, Plus, Save, ScrollText, Send, Tag, Trash2, UploadCloud, X } from "lucide-react";
import { api } from "@/lib/api";
import { GENRES as SINEA_GENRES } from "@/constants/video-data";
import type { MyFilmItem } from "@/app/(batch2)/kontributor/my-film/page";
import { TorPdfModal } from "@/components/legal/TorPdfModal";

const STORAGE_KEY = "sinea_kontributor_my_films_v1";
const CUSTOM_GENRES_KEY = "sinea_kontributor_custom_genres_v1";

const DEFAULT_GENRE_NAMES: string[] = Array.from(new Set([...SINEA_GENRES.map((g) => g.title), "Fiksi", "Comedy", "Romance", "Thriller", "Animation"]));

interface ActorRow {
  id: string;
  name: string;
  role: string;
}

interface FilmFormState {
  title: string;
  genres: string[];
  synopsis: string;
  durationMinutes: string;
  year: string;
  language: string;
  director: string;
  productionHouse: string;
  actors: ActorRow[];
  picName: string;
  picEmail: string;
  picWhatsapp: string;
  videoFileName: string;
  videoFileSize: string;
  videoProgress: number; // 0..100
  videoUploading: boolean;
  posterFileName: string;
  posterPreviewUrl: string;
  checks: [boolean, boolean, boolean, boolean];
  agreementAccepted: boolean;
}

const STEPS = [
  { id: 1, label: "Informasi Film" },
  { id: 2, label: "Tim Produksi" },
  { id: 3, label: "Berkas" },
  { id: 4, label: "Pernyataan" },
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
    productionHouse: "",
    actors: [{ id: "actor-1", name: "", role: "" }],
    picName: "",
    picEmail: "",
    picWhatsapp: "",
    videoFileName: "",
    videoFileSize: "",
    videoProgress: 0,
    videoUploading: false,
    posterFileName: "",
    posterPreviewUrl: "",
    checks: [false, false, false, false],
    agreementAccepted: false,
  };
}

export interface FilmFormWizardProps {
  mode: "my-film" | "submit";
  editId?: string | null;
  storageKey?: string;
  agreementTitle?: string;
  onSaveComplete?: (film: MyFilmItem, asDraft: boolean) => void;
  onCancel?: () => void;
}

export function FilmFormWizard({
  mode,
  editId = null,
  storageKey = STORAGE_KEY,
  agreementTitle = "Form Agreement Kontributor Sinea",
  onSaveComplete,
  onCancel,
}: FilmFormWizardProps) {
  const [step, setStep] = useState<number>(1);
  const [form, setForm] = useState<FilmFormState>(createDefaultForm);
  const [availableGenres, setAvailableGenres] = useState<string[]>(DEFAULT_GENRE_NAMES);
  const [genreQuery, setGenreQuery] = useState("");
  const [genreDropdownOpen, setGenreDropdownOpen] = useState(false);
  const [agreementModalOpen, setAgreementModalOpen] = useState(false);
  const [torModalOpen, setTorModalOpen] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const uploadTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const posterInputRef = useRef<HTMLInputElement | null>(null);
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

  // Load existing film when editing (?edit=...)
  useEffect(() => {
    if (!editId) return;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return;
      const list = JSON.parse(raw) as MyFilmItem[];
      const target = list.find((item) => item.id === editId);
      if (!target) return;
      const targetGenres = target.genres && target.genres.length > 0 ? target.genres : target.genre ? [target.genre] : [];
      if (targetGenres.length > 0) {
        setAvailableGenres((prev) => Array.from(new Set([...prev, ...targetGenres])));
      }
      setForm((prev) => ({
        ...prev,
        title: target.title || "",
        genres: targetGenres,
        synopsis: target.synopsis || "Sinopsis film pendek fiksi karya kontributor SINEA.",
        durationMinutes: String(target.durationMinutes || 15),
        year: String(target.year || 2025),
        language: target.language || "Bahasa Indonesia",
        director: target.director || "",
        productionHouse: target.productionHouse || "",
      }));
    } catch {
      // Ignore storage errors
    }
  }, [editId]);

  useEffect(() => {
    return () => {
      if (uploadTimerRef.current) {
        clearInterval(uploadTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!agreementModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAgreementModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [agreementModalOpen]);

  const durationMinutesNum = Number(form.durationMinutes) || 0;
  const durationInvalid = form.durationMinutes.trim() !== "" && durationMinutesNum < 10;

  const completeness = useMemo(() => {
    let score = 0;
    const total = 11;
    if (form.title.trim()) score += 1;
    if (form.genres.length > 0) score += 1;
    if (form.synopsis.trim()) score += 1;
    if (durationMinutesNum >= 10) score += 1;
    if (form.director.trim()) score += 1;
    if (form.productionHouse.trim()) score += 1;
    if (form.actors.some((a) => a.name.trim())) score += 1;
    if (form.picName.trim() && form.picEmail.trim()) score += 1;
    if (form.videoFileName && form.videoProgress >= 100) score += 1;
    if (form.posterFileName) score += 1;
    if (form.checks.every(Boolean) && form.agreementAccepted) score += 1;
    return Math.round((score / total) * 100);
  }, [form, durationMinutesNum]);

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

  const startSimulatedVideoUpload = (fileName: string, fileSize: string) => {
    if (uploadTimerRef.current) {
      clearInterval(uploadTimerRef.current);
    }
    setForm((prev) => ({
      ...prev,
      videoFileName: fileName,
      videoFileSize: fileSize,
      videoProgress: 12,
      videoUploading: true,
    }));

    uploadTimerRef.current = setInterval(() => {
      setForm((prev) => {
        if (!prev.videoUploading) return prev;
        const next = Math.min(100, prev.videoProgress + 22);
        if (next >= 100) {
          if (uploadTimerRef.current) clearInterval(uploadTimerRef.current);
          return {
            ...prev,
            videoProgress: 100,
            videoUploading: false,
          };
        }
        return { ...prev, videoProgress: next };
      });
    }, 350);
  };

  const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    startSimulatedVideoUpload(file.name, `${sizeMb} MB`);
  };

  const handleCancelVideoUpload = () => {
    if (uploadTimerRef.current) {
      clearInterval(uploadTimerRef.current);
    }
    setForm((prev) => ({
      ...prev,
      videoFileName: "",
      videoFileSize: "",
      videoProgress: 0,
      videoUploading: false,
    }));
  };

  const handlePosterFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setForm((prev) => ({
      ...prev,
      posterFileName: file.name,
      posterPreviewUrl: objectUrl,
    }));
  };

  const addActorRow = () => {
    setForm((prev) => ({
      ...prev,
      actors: [...prev.actors, { id: `actor-${Date.now()}`, name: "", role: "" }],
    }));
  };

  const removeActorRow = (id: string) => {
    setForm((prev) => ({
      ...prev,
      actors: prev.actors.length > 1 ? prev.actors.filter((a) => a.id !== id) : prev.actors,
    }));
  };

  const updateActorRow = (id: string, field: "name" | "role", value: string) => {
    setForm((prev) => ({
      ...prev,
      actors: prev.actors.map((a) => (a.id === id ? { ...a, [field]: value } : a)),
    }));
  };

  const saveFilmToStorage = (asDraft: boolean) => {
    const selectedGenres = form.genres.length > 0 ? form.genres : ["Drama"];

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
      director: form.director.trim() || undefined,
      productionHouse: form.productionHouse.trim() || undefined,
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
    if (step === 1) {
      if (!form.title.trim()) {
        setValidationError("Judul film wajib diisi terlebih dahulu.");
        return;
      }
      if (form.genres.length === 0) {
        setValidationError("Pilih atau buat minimal 1 tag genre film.");
        return;
      }
      if (durationMinutesNum < 10) {
        setValidationError("Durasi minimal 10 menit.");
        return;
      }
      if (!/^\d{4}$/.test(form.year)) {
        setValidationError("Tahun produksi harus berupa 4 digit angka (contoh: 2026).");
        return;
      }
    }
    if (step < 4) {
      setStep((s) => s + 1);
      scrollToTop();
    } else {
      if (!form.checks.every(Boolean) || !form.agreementAccepted) {
        setValidationError("Harap centang seluruh pernyataan hak cipta dan setujui Form Agreement Kontributor Sinea.");
        return;
      }
      saveFilmToStorage(false);
    }
  };

  return (
    <div ref={topAnchorRef} className={mode === "my-film" ? "flex flex-col gap-6 pb-24" : "flex flex-col gap-5"}>
      {/* Horizontal 4-Step Stepper */}
      <div className="bg-card border border-border rounded-2xl p-3.5 sm:p-4 shadow-sm">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
          {STEPS.map((item) => {
            const isActive = step === item.id;
            const isDone = step > item.id;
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
                    : isDone
                      ? "border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300"
                      : "border-border bg-background/60 text-muted-foreground hover:text-foreground hover:bg-muted/50"
                }`}
              >
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${isActive ? "bg-brand text-white" : isDone ? "bg-emerald-500 text-white" : "bg-muted text-muted-foreground"}`}>
                  {isDone ? <Check className="w-3.5 h-3.5" /> : item.id}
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

            {/* Genre Film (Searchable Tag Input Combobox) */}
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

            {/* Sinopsis */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="film-synopsis" className="text-sm font-semibold text-foreground">
                  Sinopsis
                </label>
                <span className="text-xs text-muted-foreground">{form.synopsis.length}/500 karakter</span>
              </div>
              <textarea
                id="film-synopsis"
                rows={4}
                maxLength={500}
                value={form.synopsis}
                onChange={(e) => setForm((p) => ({ ...p, synopsis: e.target.value }))}
                placeholder="Ceritakan ringkasan alur cerita film Anda (maksimal 500 karakter)..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand resize-none"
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
                    max={180}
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
                {durationInvalid ? <p className="text-xs font-medium text-rose-600 dark:text-rose-400">Durasi minimal 10 menit</p> : <p className="text-xs text-muted-foreground">Durasi 10–20 menit, termasuk judul dan kredit.</p>}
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
          <div className="flex flex-col gap-5">
            <div className="border-b border-border pb-3.5">
              <h2 className="text-base sm:text-lg font-bold text-foreground">2. Tim Produksi</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Lengkapi informasi sutradara, rumah produksi, pemeran, dan kontak penanggung jawab.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="director-name" className="text-sm font-semibold text-foreground">
                  Sutradara / Tim
                </label>
                <input
                  id="director-name"
                  type="text"
                  value={form.director}
                  onChange={(e) => setForm((p) => ({ ...p, director: e.target.value }))}
                  placeholder="Nama sutradara atau kolektif"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="production-house" className="text-sm font-semibold text-foreground">
                  Rumah Produksi (PH)
                </label>
                <input
                  id="production-house"
                  type="text"
                  value={form.productionHouse}
                  onChange={(e) => setForm((p) => ({ ...p, productionHouse: e.target.value }))}
                  placeholder="Nama rumah produksi / komunitas"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
              </div>
            </div>

            {/* Daftar Aktor */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-foreground">Daftar Aktor</label>
                <button type="button" onClick={addActorRow} className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark transition-colors">
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Aktor
                </button>
              </div>

              <div className="flex flex-col gap-2.5">
                {form.actors.map((actor, idx) => (
                  <div key={actor.id} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2.5 items-center">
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
                    <button
                      type="button"
                      onClick={() => removeActorRow(actor.id)}
                      disabled={form.actors.length === 1}
                      title="Hapus baris aktor"
                      className="p-2.5 rounded-xl border border-border bg-background text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 disabled:opacity-40 disabled:pointer-events-none transition-colors justify-self-start sm:justify-self-auto"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Kontak Penanggung Jawab */}
            <div className="border-t border-border pt-4 flex flex-col gap-3">
              <h3 className="text-sm font-bold text-foreground">Kontak Penanggung Jawab</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <input
                  type="text"
                  value={form.picName}
                  onChange={(e) => setForm((p) => ({ ...p, picName: e.target.value }))}
                  placeholder="Nama lengkap PIC"
                  className="px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
                <input
                  type="email"
                  value={form.picEmail}
                  onChange={(e) => setForm((p) => ({ ...p, picEmail: e.target.value }))}
                  placeholder="Email aktif PIC"
                  className="px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
                <input
                  type="tel"
                  value={form.picWhatsapp}
                  onChange={(e) => setForm((p) => ({ ...p, picWhatsapp: e.target.value }))}
                  placeholder="No. WhatsApp (08...)"
                  className="px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: BERKAS */}
        {step === 3 && (
          <div className="flex flex-col gap-5">
            <div className="border-b border-border pb-3.5">
              <h2 className="text-base sm:text-lg font-bold text-foreground">3. Berkas</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Unggah master video film (MP4/MOV, min. 1080p) dan poster resmi karya Anda.</p>
            </div>

            {/* File Film Upload */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-foreground">File Film</label>
                {!form.videoFileName && (
                  <button type="button" onClick={() => startSimulatedVideoUpload("Layar_di_Ujung_Senja_Master_1080p.mp4", "842.5 MB")} className="text-xs font-semibold text-brand hover:underline">
                    Simulasikan Unggah Video
                  </button>
                )}
              </div>

              <input ref={videoInputRef} type="file" accept="video/*" onChange={handleVideoFileChange} className="hidden" />

              {!form.videoFileName ? (
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="border-2 border-dashed border-border hover:border-brand/60 rounded-2xl p-7 flex flex-col items-center justify-center text-center bg-muted/20 hover:bg-sky-50/40 dark:hover:bg-sky-950/20 transition-colors cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-brand flex items-center justify-center mb-3">
                    <UploadCloud className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-semibold text-foreground">Klik untuk memilih atau seret file film ke sini</p>
                  <p className="text-xs text-muted-foreground mt-1">Format MP4 / MOV • Resolusi minimal 1920x1080 (Full HD)</p>
                </button>
              ) : (
                <div className="border border-border rounded-2xl p-4 sm:p-5 bg-muted/25 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-brand/10 text-brand flex items-center justify-center shrink-0">
                        <Film className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-semibold text-foreground truncate">{form.videoFileName}</p>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              form.videoUploading ? "bg-sky-100 text-brand dark:bg-sky-950/50 dark:text-sky-300" : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                            }`}
                          >
                            {form.videoUploading ? "Sedang Mengunggah" : "Terunggah"}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">{form.videoFileSize}</p>
                      </div>
                    </div>

                    <button type="button" onClick={handleCancelVideoUpload} className="text-xs font-semibold text-rose-600 hover:text-rose-700 px-2.5 py-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors shrink-0">
                      {form.videoUploading ? "Batalkan" : "Hapus"}
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all duration-300 ${form.videoProgress >= 100 ? "bg-emerald-500" : "bg-brand"}`} style={{ width: `${form.videoProgress}%` }} />
                    </div>
                    <span className="text-xs font-bold text-foreground w-10 text-right">{form.videoProgress}%</span>
                  </div>
                </div>
              )}
            </div>

            {/* Poster Film Upload */}
            <div className="flex flex-col gap-3 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-foreground">Poster Film</label>
                {!form.posterFileName && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        posterFileName: "Poster_Resmi_Film.jpg",
                      }))
                    }
                    className="text-xs font-semibold text-brand hover:underline"
                  >
                    Gunakan Poster Contoh
                  </button>
                )}
              </div>

              <input ref={posterInputRef} type="file" accept="image/*" onChange={handlePosterFileChange} className="hidden" />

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
                  <p className="text-xs text-muted-foreground mt-1">JPG atau PNG • Maksimal 5 MB</p>
                </button>
              ) : (
                <div className="border border-border rounded-2xl p-4 bg-muted/25 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    {form.posterPreviewUrl ? (
                      <img src={form.posterPreviewUrl} alt="Preview poster film" className="w-14 h-20 object-cover rounded-xl border border-border shrink-0" />
                    ) : (
                      <div className="w-14 h-20 rounded-xl bg-gradient-to-br from-brand to-sky-500 text-white flex flex-col items-center justify-center shrink-0 shadow-sm">
                        <Film className="w-5 h-5" />
                        <span className="text-[9px] font-bold mt-1 uppercase tracking-wider">Poster</span>
                      </div>
                    )}
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 mb-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Terunggah
                      </span>
                      <p className="text-sm font-semibold text-foreground truncate">{form.posterFileName}</p>
                    </div>
                  </div>

                  <button type="button" onClick={() => posterInputRef.current?.click()} className="px-3.5 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors shrink-0">
                    Ganti Poster
                  </button>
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
              onClick={() => saveFilmToStorage(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs sm:text-sm font-semibold text-foreground transition-colors"
            >
              <Save className="w-4 h-4" />
              Simpan Draft
            </button>
          )}

          <button type="button" onClick={handleNext} className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-brand hover:bg-brand-dark text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors">
            {step < 4 ? (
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
                3. <strong>Kualitas &amp; Kelayakan Konten:</strong> Kontributor menjamin bahwa berkas film yang diunggah memiliki resolusi minimal Full HD (1080p), durasi 10–20 menit termasuk kredit, dan memiliki subtitle Bahasa Indonesia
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
