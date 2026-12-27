"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import { api, getMediaUrl } from "@/lib/api";
import { compressPosterFile } from "@/lib/image-compress";
import axios from "axios";
import { useRouter } from "next/navigation";
import { GENRES } from "@/constants/video-data";

const STEPS = [
  { id: 1, name: "Informasi Dasar", icon: "film" },
  { id: 2, name: "Aset & Video", icon: "image" },
  { id: 3, name: "Review & Simpan", icon: "monitor-play" },
];

const PESERTA_CATEGORY_CURATING = "Film dalam Masa Kurasi";
const PESERTA_CATEGORY_PASSED = "Film Lolos Kurasi";

function getPesertaAutoCategory(s: any): string | null {
  if (!s || s.ownerRole === "kontributor") return null;
  return s.curationPassed ? PESERTA_CATEGORY_PASSED : PESERTA_CATEGORY_CURATING;
}

export default function AddMoviePage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  // Form State
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    producers: [{ name: "", photo_url: "" }] as { name: string; photo_url: string }[],
    genreIds: [] as number[],
    genreNames: [] as string[],
    categories: [] as string[],
    release_year: "",
    coin_price: "0",
    video_id: "",
    trailer_url: "",
    poster_url: "",
    production_houses: [{ name: "", logo_url: "" }] as { name: string; logo_url: string }[],
    is_published: false,
    directors: [{ name: "", photo_url: "" }] as { name: string; photo_url: string }[],
    actors: [{ name: "", photo_url: "" }] as { name: string; photo_url: string }[],
    others: [{ name: "", role: "", photo_url: "" }] as { name: string; role: string; photo_url: string }[],
  });

  const [genreInput, setGenreInput] = useState("");
  const [categoryInput, setCategoryInput] = useState("");
  const [genresList, setGenresList] = useState<{ id: number; name: string }[]>([]);
  const [readySubmissions, setReadySubmissions] = useState<any[]>([]);
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string>("");
  const [sourceTab, setSourceTab] = useState<"kontributor" | "peserta">("kontributor");
  const [pesertaLevelFilter, setPesertaLevelFilter] = useState<"all" | "administrasi" | "kurasi">("all");

  const kontributorSubmissions = React.useMemo(
    () => readySubmissions.filter((s) => s.ownerRole === "kontributor"),
    [readySubmissions]
  );

  const pesertaSubmissions = React.useMemo(
    () => readySubmissions.filter((s) => s.ownerRole !== "kontributor"),
    [readySubmissions]
  );

  const pesertaAdminSubmissions = React.useMemo(
    () => pesertaSubmissions.filter((s) => !s.curationPassed),
    [pesertaSubmissions]
  );

  const pesertaKurasiSubmissions = React.useMemo(
    () => pesertaSubmissions.filter((s) => Boolean(s.curationPassed)),
    [pesertaSubmissions]
  );

  const filteredPesertaSubmissions = React.useMemo(() => {
    if (pesertaLevelFilter === "administrasi") return pesertaAdminSubmissions;
    if (pesertaLevelFilter === "kurasi") return pesertaKurasiSubmissions;
    return pesertaSubmissions;
  }, [pesertaLevelFilter, pesertaAdminSubmissions, pesertaKurasiSubmissions, pesertaSubmissions]);

  const selectedSubmission = React.useMemo(
    () => readySubmissions.find((s) => String(s.id) === selectedSubmissionId) || null,
    [readySubmissions, selectedSubmissionId]
  );

  const lockedPesertaCategory = getPesertaAutoCategory(selectedSubmission);

  const applySubmissionToForm = React.useCallback((s: any) => {
    setSelectedSubmissionId(String(s.id));
    setSourceTab(s.ownerRole === "kontributor" ? "kontributor" : "peserta");
    const parsedGenres = s.genre
      ? String(s.genre)
          .split(",")
          .map((g: string) => g.trim())
          .filter(Boolean)
      : [];
    const autoCategory = getPesertaAutoCategory(s);
    setFormData((prev) => {
      const customCategories = prev.categories.filter(
        (c) =>
          c.toLowerCase() !== PESERTA_CATEGORY_CURATING.toLowerCase() &&
          c.toLowerCase() !== PESERTA_CATEGORY_PASSED.toLowerCase()
      );
      const nextCategories = autoCategory
        ? [autoCategory, ...customCategories]
        : customCategories;

      const phName =
        s.creator?.phName ||
        (s.ownerRole === "peserta_pelajar" ? s.creator?.schoolName : "") ||
        "";

      return {
        ...prev,
        title: s.title || "",
        description: s.synopsis || "",
        release_year: s.releaseYear ? String(s.releaseYear) : "",
        poster_url: s.posterUrl || "",
        trailer_url: s.trailerUrl || "",
        genreIds: [],
        genreNames: parsedGenres,
        categories: nextCategories,
        directors:
          Array.isArray(s.crewData?.directors) && s.crewData.directors.length > 0
            ? s.crewData.directors.map((d: any) => ({ name: d.name || "", photo_url: d.photo_url || "" }))
            : s.director
            ? [{ name: s.director, photo_url: "" }]
            : [{ name: "", photo_url: "" }],
        producers:
          Array.isArray(s.crewData?.producers) && s.crewData.producers.length > 0
            ? s.crewData.producers.map((p: any) => ({ name: p.name || "", photo_url: p.photo_url || "" }))
            : [{ name: "", photo_url: "" }],
        actors:
          Array.isArray(s.crewData?.actors) && s.crewData.actors.length > 0
            ? s.crewData.actors.map((a: any) => ({ name: a.name || "", photo_url: a.photo_url || "" }))
            : [{ name: "", photo_url: "" }],
        others:
          Array.isArray(s.crewData?.others) && s.crewData.others.length > 0
            ? s.crewData.others.map((o: any) => ({ name: o.name || "", role: o.role || "", photo_url: o.photo_url || "" }))
            : [{ name: "", role: "", photo_url: "" }],
        production_houses: phName
          ? [{ name: phName, logo_url: "" }]
          : [{ name: "", logo_url: "" }],
        is_published: true,
      };
    });
  }, []);

  const clearSubmissionSelection = (targetTab?: "kontributor" | "peserta") => {
    setSelectedSubmissionId("");
    if (targetTab) setSourceTab(targetTab);
    setFormData((prev) => ({
      ...prev,
      categories: prev.categories.filter(
        (c) =>
          c.toLowerCase() !== PESERTA_CATEGORY_CURATING.toLowerCase() &&
          c.toLowerCase() !== PESERTA_CATEGORY_PASSED.toLowerCase()
      ),
    }));
  };

  React.useEffect(() => {
    Promise.allSettled([
      api.get("/admin/creator/submissions"),
      api.get("/admin/creator/peserta-submissions"),
    ])
      .then(([kontributorRes, pesertaRes]) => {
        const kontributorData =
          kontributorRes.status === "fulfilled" && Array.isArray(kontributorRes.value.data)
            ? kontributorRes.value.data
            : [];
        const pesertaData =
          pesertaRes.status === "fulfilled" && Array.isArray(pesertaRes.value.data)
            ? pesertaRes.value.data
            : [];

        const mergedMap = new Map<number, any>();
        for (const item of [...kontributorData, ...pesertaData]) {
          if (item && typeof item.id === "number") {
            mergedMap.set(item.id, item);
          }
        }

        const ready = Array.from(mergedMap.values()).filter(
          (s: any) =>
            !s.publishedFilmId &&
            (s.ownerRole === "kontributor"
              ? s.status === "ACCEPTED"
              : Boolean(s.adminPassed || s.curationPassed || s.status === "ACCEPTED"))
        );

        setReadySubmissions(ready);
        if (typeof window !== "undefined") {
          const params = new URLSearchParams(window.location.search);
          const subIdParam = params.get("submissionId");
          if (subIdParam) {
            const matched = ready.find(
              (s: any) => String(s.id) === String(subIdParam)
            );
            if (matched) applySubmissionToForm(matched);
          } else if (
            ready.filter((s) => s.ownerRole === "kontributor").length === 0 &&
            ready.filter((s) => s.ownerRole !== "kontributor").length > 0
          ) {
            setSourceTab("peserta");
          }
        }
      })
      .catch(() => {});
  }, [applySubmissionToForm]);
  const [categoriesList, setCategoriesList] = useState<{ id: number; name: string }[]>([]);

  React.useEffect(() => {
    api.get("/genre").then((res) => setGenresList(res.data)).catch(console.error);
    api.get("/category").then((res) => setCategoriesList(res.data)).catch(console.error);
  }, []);

  const updateField = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handlePhotoUpload = async (file: File): Promise<string> => {
    const data = new FormData();
    data.append("file", file);
    try {
      const res = await api.post("/upload/image", data);
      return res.data.url;
    } catch (err: any) {
      console.error("Gagal upload foto:", err);
      alert(err.response?.data?.message || "Gagal mengunggah foto. Pastikan formatnya jpg/png/webp.");
      return "";
    }
  };

  const commitPendingGenre = () => {
    const val = genreInput.trim();
    if (!val) return { genreIds: formData.genreIds, genreNames: formData.genreNames };

    const existing = genresList.find(g => g.name.toLowerCase() === val.toLowerCase());
    if (existing) {
      const nextIds = formData.genreIds.includes(existing.id)
        ? formData.genreIds
        : [...formData.genreIds, existing.id];
      updateField("genreIds", nextIds);
      setGenreInput("");
      return { genreIds: nextIds, genreNames: formData.genreNames };
    } else {
      const nextNames = formData.genreNames.includes(val)
        ? formData.genreNames
        : [...formData.genreNames, val];
      updateField("genreNames", nextNames);
      setGenreInput("");
      return { genreIds: formData.genreIds, genreNames: nextNames };
    }
  };

  const handleAddGenre = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitPendingGenre();
    }
  };

  const handleSelectGenreDropdown = (genreId: number) => {
    if (!formData.genreIds.includes(genreId)) {
      updateField("genreIds", [...formData.genreIds, genreId]);
    }
  };

  const handleRemoveGenreId = (idToRemove: number) => {
    updateField("genreIds", formData.genreIds.filter(id => id !== idToRemove));
  };

  const handleRemoveGenreName = (nameToRemove: string) => {
    updateField("genreNames", formData.genreNames.filter(name => name !== nameToRemove));
  };

  const commitPendingCategory = () => {
    const newCat = categoryInput.trim();
    if (!newCat) return formData.categories;
    if (
      lockedPesertaCategory &&
      (newCat.toLowerCase() === PESERTA_CATEGORY_CURATING.toLowerCase() ||
        newCat.toLowerCase() === PESERTA_CATEGORY_PASSED.toLowerCase())
    ) {
      setCategoryInput("");
      return formData.categories;
    }
    const exists = formData.categories.some(c => c.toLowerCase() === newCat.toLowerCase());
    const nextCats = exists ? formData.categories : [...formData.categories, newCat];
    if (!exists) {
      updateField("categories", nextCats);
    }
    setCategoryInput("");
    return nextCats;
  };

  const handleAddCategory = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitPendingCategory();
    }
  };

  const handleRemoveCategory = (catToRemove: string) => {
    if (
      lockedPesertaCategory &&
      catToRemove.toLowerCase() === lockedPesertaCategory.toLowerCase()
    ) {
      return;
    }
    updateField("categories", formData.categories.filter(c => c !== catToRemove));
  };

  const handleSelectCategoryDropdown = (catName: string) => {
    if (
      lockedPesertaCategory &&
      (catName.toLowerCase() === PESERTA_CATEGORY_CURATING.toLowerCase() ||
        catName.toLowerCase() === PESERTA_CATEGORY_PASSED.toLowerCase())
    ) {
      return;
    }
    if (!formData.categories.includes(catName)) {
      updateField("categories", [...formData.categories, catName]);
    }
  };

  const nextStep = () => {
    commitPendingGenre();
    commitPendingCategory();
    setCurrentStep((prev) => Math.min(prev + 1, 3));
  };
  const prevStep = () => setCurrentStep((prev) => Math.max(prev - 1, 1));

  const [uploadingTrailer, setUploadingTrailer] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [selectedVideoFile, setSelectedVideoFile] = useState<File | null>(null);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [videoUploadProgress, setVideoUploadProgress] = useState(0);

  const handleImageUpload = async (file: File, field: "poster_url" | "production_house_logo") => {
    const uploadFile = field === "poster_url" ? await compressPosterFile(file) : file;
    const formData = new FormData();
    formData.append("file", uploadFile);

    try {
      const res = await api.post("/upload/poster", formData);
      updateField(field, res.data.url);
    } catch (err: any) {
      console.error(`Gagal upload ${field}:`, err);
      alert(err.response?.data?.message || `Gagal mengunggah gambar. Pastikan formatnya jpg/png/webp dan ukuran maks 100MB.`);
    }
  };

  const handleTrailerUpload = async (file: File) => {
    setUploadingTrailer(true);
    setUploadProgress(0);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await api.post("/upload/trailer", formData, {
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(percentCompleted);
          }
        }
      });
      updateField("trailer_url", res.data.url);
    } catch (err: any) {
      console.error("Gagal upload trailer:", err);
      alert(err.response?.data?.message || "Gagal mengunggah trailer. Pastikan formatnya video (mp4/webm) dan ukuran maks 100MB.");
    } finally {
      setUploadingTrailer(false);
    }
  };

  const handleSubmit = async () => {
    setIsSaving(true);
    setError("");

    try {
      const { genreIds: finalGenreIds, genreNames: finalGenreNames } = commitPendingGenre();
      const pendingCategories = commitPendingCategory();
      const finalCategories = lockedPesertaCategory
        ? [
            lockedPesertaCategory,
            ...pendingCategories.filter(
              (c) =>
                c.toLowerCase() !== PESERTA_CATEGORY_CURATING.toLowerCase() &&
                c.toLowerCase() !== PESERTA_CATEGORY_PASSED.toLowerCase()
            ),
          ]
        : pendingCategories;
      const cleanDirectors = formData.directors.filter(d => d.name.trim() !== "");
      const cleanActors = formData.actors.filter(a => a.name.trim() !== "");
      const cleanProducers = formData.producers.filter(p => p.name.trim() !== "");

      const payload: any = {
        title: formData.title,
        description: formData.description || undefined,
        producer: cleanProducers.map(p => p.name).join(', ') || undefined,
        directorsInput: cleanDirectors.length > 0 ? cleanDirectors : undefined,
        actorsInput: cleanActors.length > 0 ? cleanActors : undefined,
        producersInput: cleanProducers.length > 0 ? cleanProducers : undefined,
        genreIds: finalGenreIds.length > 0 ? finalGenreIds : undefined,
        genreNames: finalGenreNames.length > 0 ? finalGenreNames : undefined,
        categoryNames: finalCategories.length > 0 ? finalCategories : undefined,
        release_year: formData.release_year ? parseInt(formData.release_year) : undefined,
        coin_price: formData.coin_price !== "" && formData.coin_price !== undefined ? parseInt(formData.coin_price) : 0,
        video_id: formData.video_id || undefined,
        trailer_url: formData.trailer_url || undefined,
        poster_url: formData.poster_url || undefined,
        productionHousesInput: formData.production_houses.filter(ph => ph.name.trim() !== "").length > 0
          ? formData.production_houses.filter(ph => ph.name.trim() !== "")
          : undefined,
        is_published: formData.is_published,
      };

      let newFilm: any;
      if (selectedSubmissionId) {
        const res = await api.post(
          `/admin/creator/submissions/${selectedSubmissionId}/publish`,
          {
            video_id:
              formData.video_id ||
              (selectedVideoFile ? "pending-upload" : "pending-upload"),
            coin_price: 0,
          }
        );
        newFilm = res.data?.film || res.data;
        if (newFilm?.id) {
          await api.patch(`/films/${newFilm.id}`, payload);
        }
      } else {
        const res = await api.post("/films", payload);
        newFilm = res.data;
      }

      // Unggah video jika dipilih
      if (selectedVideoFile) {
        setUploadingVideo(true);
        setVideoUploadProgress(0);

        // 1. Dapatkan presigned URL dari backend
        const presignedRes = await api.get(`/films/${newFilm.id}/presigned-upload`, {
          params: { contentType: selectedVideoFile.type }
        });
        const { upload_url } = presignedRes.data;

        // 2. Upload file langsung ke Cloudflare R2 via presigned URL (menggunakan axios mentah agar tidak memicu auth interceptor default)
        try {
          await axios.put(upload_url, selectedVideoFile, {
            headers: {
              "Content-Type": selectedVideoFile.type,
            },
            onUploadProgress: (progressEvent) => {
              if (progressEvent.total) {
                const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                setVideoUploadProgress(percentCompleted);
              }
            }
          });

          // 3. Memicu backend untuk mendownload dan memproses HLS di background
          await api.post(`/films/${newFilm.id}/process-uploaded-video`);
        } catch (uploadErr) {
          console.warn("R2 presigned upload failed, attempting direct upload fallback to backend:", uploadErr);
          
          // Fallback: upload langsung ke backend
          const formDataObj = new FormData();
          formDataObj.append("file", selectedVideoFile);
          
          await api.post(`/films/${newFilm.id}/upload-video`, formDataObj, {
            headers: {
              "Content-Type": "multipart/form-data",
            },
            onUploadProgress: (progressEvent) => {
              if (progressEvent.total) {
                const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                setVideoUploadProgress(percentCompleted);
              }
            }
          });
        }
      }

      alert("Film berhasil ditambahkan!");
      router.push("/admin/movies");
    } catch (err: any) {
      console.error("Gagal menyimpan film:", err);
      setError(err.response?.data?.message || "Gagal menyimpan film atau mengunggah video. Coba lagi.");
    } finally {
      setIsSaving(false);
      setUploadingVideo(false);
    }
  };

  const isStep1Valid = formData.title.trim().length > 0;

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-700">
      {/* Back Link */}
      <Link href="/admin/movies" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors group px-2">
        <Icon name="chevron-right" className="w-4 h-4 rotate-180 group-hover:-translate-x-1 transition-transform" />
        <span className="text-xs font-black uppercase tracking-widest">Kembali Ke Katalog</span>
      </Link>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Left: Stepper Indicator */}
        <div className="lg:w-72 space-y-2">
          {STEPS.map((step) => (
            <button
              key={step.id}
              onClick={() => step.id <= currentStep && setCurrentStep(step.id)}
              className={cn(
                "w-full flex items-center gap-4 p-4 rounded-2xl transition-all border text-left",
                currentStep === step.id
                  ? "bg-brand text-white border-brand shadow-lg shadow-brand/20"
                  : step.id < currentStep
                    ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20 cursor-pointer"
                    : "bg-card text-foreground border-border",
              )}
            >
              <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", currentStep === step.id ? "bg-white/20" : step.id < currentStep ? "bg-emerald-500/20" : "bg-secondary")}>
                {step.id < currentStep ? <span className="text-emerald-500 font-bold">✓</span> : <Icon name={step.icon as any} className="w-5 h-5" />}
              </div>
              <div className="leading-tight">
                <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Step 0{step.id}</p>
                <p className="text-sm font-bold">{step.name}</p>
              </div>
            </button>
          ))}

          <div className="p-6 bg-brand/5 rounded-2xl border border-brand/20 mt-10">
            <p className="text-xs text-brand leading-relaxed font-medium">
              Film akan disimpan sebagai <strong>Draft</strong> kecuali kamu aktifkan &quot;Publish&quot; di step terakhir.
            </p>
          </div>
        </div>

        {/* Right: Form Content */}
        <div className="flex-1 bg-card rounded-[2rem] border border-border p-8 shadow-sm h-fit">
          {/* Step 1: Basic Info */}
          {currentStep === 1 && (
            <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
              <div className="space-y-2 border-b border-border pb-4 mb-8">
                <h2 className="text-2xl font-black text-foreground uppercase italic">Informasi Film</h2>
                <p className="text-muted-foreground text-sm font-medium">Berikan judul dan rincian deskriptif untuk film ini.</p>
              </div>

              <div className="rounded-2xl border border-brand/30 bg-brand/5 p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-black uppercase tracking-wider text-brand">
                      Ambil Data dari Inputan Portal
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Pilih sumber film dari Kontributor (Diterima/ACC) atau Peserta FFAB (Lolos Administrasi &amp; Lolos Kurasi).
                    </p>
                  </div>
                  {selectedSubmissionId && (
                    <button
                      type="button"
                      onClick={() => clearSubmissionSelection()}
                      className="self-start sm:self-auto px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-secondary text-[11px] font-bold text-foreground transition-colors"
                    >
                      Reset ke Input Manual
                    </button>
                  )}
                </div>

                {/* 2 Tabs: Kontributor & Peserta */}
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-background/80 border border-border">
                  <button
                    type="button"
                    onClick={() => {
                      if (sourceTab !== "kontributor") {
                        clearSubmissionSelection("kontributor");
                      }
                    }}
                    className={cn(
                      "px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2",
                      sourceTab === "kontributor"
                        ? "bg-brand text-white shadow-sm"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                    )}
                  >
                    <span>Kontributor</span>
                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded-full text-[10px] font-black tabular-nums",
                        sourceTab === "kontributor"
                          ? "bg-white/20 text-white"
                          : "bg-secondary text-foreground"
                      )}
                    >
                      {kontributorSubmissions.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (sourceTab !== "peserta") {
                        clearSubmissionSelection("peserta");
                      }
                    }}
                    className={cn(
                      "px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2",
                      sourceTab === "peserta"
                        ? "bg-brand text-white shadow-sm"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                    )}
                  >
                    <span>Peserta</span>
                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded-full text-[10px] font-black tabular-nums",
                        sourceTab === "peserta"
                          ? "bg-white/20 text-white"
                          : "bg-secondary text-foreground"
                      )}
                    >
                      {pesertaSubmissions.length}
                    </span>
                  </button>
                </div>

                {sourceTab === "kontributor" ? (
                  <div className="space-y-2.5">
                    {kontributorSubmissions.length > 0 ? (
                      <select
                        value={
                          selectedSubmission?.ownerRole === "kontributor"
                            ? selectedSubmissionId
                            : ""
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          if (!val) {
                            clearSubmissionSelection("kontributor");
                            return;
                          }
                          const found = kontributorSubmissions.find(
                            (s: any) => String(s.id) === val
                          );
                          if (found) applySubmissionToForm(found);
                        }}
                        className="w-full px-4 py-2.5 bg-background border border-border rounded-xl text-sm font-semibold text-foreground focus:outline-none focus:border-brand"
                      >
                        <option value="">-- Pilih Film Kontributor yang Sudah Diterima (ACC) --</option>
                        {kontributorSubmissions.map((s: any) => (
                          <option key={s.id} value={String(s.id)}>
                            {s.title} — {s.creator?.phName || s.creator?.fullName || s.creator?.user?.name || "-"}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="px-4 py-3 rounded-xl border border-dashed border-border bg-background/60 text-xs text-muted-foreground">
                        Belum ada film Kontributor berstatus Diterima (ACC) yang menunggu diunggah ke katalog. Anda tetap bisa input film secara manual di bawah.
                      </div>
                    )}
                    <p className="text-[11px] text-muted-foreground">
                      Film Kontributor mendapat masa tayang otomatis <strong>7 bulan (210 hari)</strong> sejak dipublikasikan. Kategori bisa diatur bebas sesuai section beranda.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Filter 2 Level Peserta */}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPesertaLevelFilter("all")}
                        className={cn(
                          "px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-all",
                          pesertaLevelFilter === "all"
                            ? "bg-foreground text-background border-foreground"
                            : "bg-background text-muted-foreground border-border hover:text-foreground"
                        )}
                      >
                        Semua ({pesertaSubmissions.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPesertaLevelFilter("administrasi");
                          if (selectedSubmission && selectedSubmission.curationPassed) {
                            clearSubmissionSelection("peserta");
                          }
                        }}
                        className={cn(
                          "px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-all inline-flex items-center gap-1.5",
                          pesertaLevelFilter === "administrasi"
                            ? "bg-amber-500 text-white border-amber-500"
                            : "bg-background text-amber-600 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/10"
                        )}
                      >
                        <span>Lolos Administrasi</span>
                        <span className="tabular-nums">({pesertaAdminSubmissions.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPesertaLevelFilter("kurasi");
                          if (selectedSubmission && !selectedSubmission.curationPassed) {
                            clearSubmissionSelection("peserta");
                          }
                        }}
                        className={cn(
                          "px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-all inline-flex items-center gap-1.5",
                          pesertaLevelFilter === "kurasi"
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-background text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10"
                        )}
                      >
                        <span>Lolos Kurasi</span>
                        <span className="tabular-nums">({pesertaKurasiSubmissions.length})</span>
                      </button>
                    </div>

                    {filteredPesertaSubmissions.length > 0 ? (
                      <select
                        value={
                          selectedSubmission && selectedSubmission.ownerRole !== "kontributor"
                            ? selectedSubmissionId
                            : ""
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          if (!val) {
                            clearSubmissionSelection("peserta");
                            return;
                          }
                          const found = pesertaSubmissions.find(
                            (s: any) => String(s.id) === val
                          );
                          if (found) applySubmissionToForm(found);
                        }}
                        className="w-full px-4 py-2.5 bg-background border border-border rounded-xl text-sm font-semibold text-foreground focus:outline-none focus:border-brand"
                      >
                        <option value="">-- Pilih Film Peserta FFAB --</option>
                        {pesertaLevelFilter === "all" ? (
                          <>
                            {pesertaAdminSubmissions.length > 0 && (
                              <optgroup label="Level 1: Lolos Administrasi → Kategori: Film dalam Masa Kurasi">
                                {pesertaAdminSubmissions.map((s: any) => (
                                  <option key={s.id} value={String(s.id)}>
                                    [Lolos Administrasi] {s.title} — {s.creator?.fullName || s.creator?.user?.name || "-"} ({s.ownerRole === "peserta_pelajar" ? "Pelajar" : "Umum"})
                                  </option>
                                ))}
                              </optgroup>
                            )}
                            {pesertaKurasiSubmissions.length > 0 && (
                              <optgroup label="Level 2: Lolos Kurasi → Kategori: Film Lolos Kurasi">
                                {pesertaKurasiSubmissions.map((s: any) => (
                                  <option key={s.id} value={String(s.id)}>
                                    [Lolos Kurasi] {s.title} — {s.creator?.fullName || s.creator?.user?.name || "-"} ({s.ownerRole === "peserta_pelajar" ? "Pelajar" : "Umum"})
                                  </option>
                                ))}
                              </optgroup>
                            )}
                          </>
                        ) : (
                          filteredPesertaSubmissions.map((s: any) => (
                            <option key={s.id} value={String(s.id)}>
                              [{s.curationPassed ? "Lolos Kurasi" : "Lolos Administrasi"}] {s.title} — {s.creator?.fullName || s.creator?.user?.name || "-"} ({s.ownerRole === "peserta_pelajar" ? "Pelajar" : "Umum"})
                            </option>
                          ))
                        )}
                      </select>
                    ) : (
                      <div className="px-4 py-3 rounded-xl border border-dashed border-border bg-background/60 text-xs text-muted-foreground">
                        {pesertaSubmissions.length === 0
                          ? "Belum ada film Peserta yang Lolos Administrasi / Lolos Kurasi dan menunggu diunggah ke katalog."
                          : `Tidak ada film Peserta pada level ${
                              pesertaLevelFilter === "administrasi" ? "Lolos Administrasi" : "Lolos Kurasi"
                            }.`}
                      </div>
                    )}

                    {selectedSubmission && selectedSubmission.ownerRole !== "kontributor" ? (
                      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-background/90 px-3.5 py-2.5 text-xs">
                        <span className="font-semibold text-muted-foreground">Status Film:</span>
                        <span
                          className={cn(
                            "px-2.5 py-0.5 rounded-full font-bold text-[11px]",
                            selectedSubmission.curationPassed
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                              : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                          )}
                        >
                          {selectedSubmission.curationPassed ? "Lolos Kurasi" : "Lolos Administrasi"}
                        </span>
                        <span className="text-muted-foreground">→ Kategori Otomatis:</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-brand/15 text-brand font-bold text-[11px]">
                          {lockedPesertaCategory}
                        </span>
                      </div>
                    ) : (
                      <p className="text-[11px] text-muted-foreground">
                        Kategori film Peserta otomatis mengikuti status kurasinya: <strong>Lolos Administrasi</strong> → <em>Film dalam Masa Kurasi</em>, dan <strong>Lolos Kurasi</strong> → <em>Film Lolos Kurasi</em>.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2 md:col-span-2">
                  <label className="text-xs font-black uppercase text-foreground">Judul Film *</label>
                  <input
                    type="text"
                    placeholder="Contoh: Bersandiwara di Balik Layar"
                    className="w-full px-5 py-3.5 bg-secondary border border-border rounded-2xl focus:outline-none focus:border-brand transition-all text-sm text-foreground placeholder:text-muted-foreground"
                    value={formData.title}
                    onChange={(e) => updateField("title", e.target.value)}
                  />
                </div>

                {/* Directors Section */}
                <div className="space-y-4 md:col-span-2">
                  <label className="text-xs font-black uppercase text-foreground">Sutradara (Maks. 2)</label>
                  <div className="space-y-3">
                    {formData.directors.map((director, index) => (
                      <div key={index} className="flex flex-col md:flex-row items-stretch md:items-center gap-4 p-4 bg-secondary/35 border border-border/50 rounded-2xl">
                        <div className="flex-1">
                          <input
                            type="text"
                            placeholder={`Nama sutradara ${index + 1}`}
                            className="w-full px-5 py-3.5 bg-secondary border border-border rounded-2xl focus:outline-none focus:border-brand transition-all text-sm text-foreground placeholder:text-muted-foreground"
                            value={director.name}
                            onChange={(e) => {
                              const newDirs = [...formData.directors];
                              newDirs[index].name = e.target.value;
                              updateField("directors", newDirs);
                            }}
                          />
                        </div>
                        <div className="flex items-center gap-3">
                          <label className="cursor-pointer flex-shrink-0">
                            <div className="h-[54px] px-5 bg-secondary border border-border rounded-2xl flex items-center gap-2 hover:border-brand transition-all text-xs font-black uppercase tracking-wider text-muted-foreground hover:text-foreground">
                              <Icon name="image" className="w-4 h-4" />
                              {director.photo_url ? "Ganti Foto" : "Upload Foto"}
                            </div>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  const url = await handlePhotoUpload(file);
                                  const newDirs = [...formData.directors];
                                  newDirs[index].photo_url = url;
                                  updateField("directors", newDirs);
                                }
                              }}
                            />
                          </label>
                          {director.photo_url && (
                            <div className="w-[54px] h-[54px] rounded-2xl border border-border overflow-hidden bg-secondary flex-shrink-0">
                              <img src={getMediaUrl(director.photo_url)} alt="Sutradara" className="w-full h-full object-cover" />
                            </div>
                          )}
                          {formData.directors.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                updateField("directors", formData.directors.filter((_, i) => i !== index));
                              }}
                              className="p-3.5 hover:bg-red-500/10 text-muted-foreground hover:text-red-500 rounded-2xl transition-colors border border-transparent hover:border-red-500/20"
                            >
                              <Icon name="trash" className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                    {formData.directors.length < 2 && (
                      <button
                        type="button"
                        onClick={() => {
                          updateField("directors", [...formData.directors, { name: "", photo_url: "" }]);
                        }}
                        className="flex items-center gap-2 px-4 py-2.5 bg-secondary hover:bg-muted border border-border rounded-xl text-xs font-black uppercase tracking-wider transition-all"
                      >
                        <Icon name="plus" className="w-3.5 h-3.5" />
                        Tambah Sutradara
                      </button>
                    )}
                  </div>
                </div>

                {/* Producers Section */}
                <div className="space-y-4 md:col-span-2">
                  <label className="text-xs font-black uppercase text-foreground">Produser</label>
                  <div className="space-y-3">
                    {formData.producers.map((producer, index) => (
                      <div key={index} className="flex flex-col md:flex-row items-stretch md:items-center gap-4 p-4 bg-secondary/35 border border-border/50 rounded-2xl">
                        <div className="flex-1">
                          <input
                            type="text"
                            placeholder={`Nama produser ${index + 1}`}
                            className="w-full px-5 py-3.5 bg-secondary border border-border rounded-2xl focus:outline-none focus:border-brand transition-all text-sm text-foreground placeholder:text-muted-foreground"
                            value={producer.name}
                            onChange={(e) => {
                              const newProds = [...formData.producers];
                              newProds[index].name = e.target.value;
                              updateField("producers", newProds);
                            }}
                          />
                        </div>
                        <div className="flex items-center gap-3">
                          <label className="cursor-pointer flex-shrink-0">
                            <div className="h-[54px] px-5 bg-secondary border border-border rounded-2xl flex items-center gap-2 hover:border-brand transition-all text-xs font-black uppercase tracking-wider text-muted-foreground hover:text-foreground">
                              <Icon name="image" className="w-4 h-4" />
                              {producer.photo_url ? "Ganti Foto" : "Upload Foto"}
                            </div>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  const url = await handlePhotoUpload(file);
                                  const newProds = [...formData.producers];
                                  newProds[index].photo_url = url;
                                  updateField("producers", newProds);
                                }
                              }}
                            />
                          </label>
                          {producer.photo_url && (
                            <div className="w-[54px] h-[54px] rounded-2xl border border-border overflow-hidden bg-secondary flex-shrink-0">
                              <img src={getMediaUrl(producer.photo_url)} alt="Produser" className="w-full h-full object-cover" />
                            </div>
                          )}
                          {formData.producers.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                updateField("producers", formData.producers.filter((_, i) => i !== index));
                              }}
                              className="p-3.5 hover:bg-red-500/10 text-muted-foreground hover:text-red-500 rounded-2xl transition-colors border border-transparent hover:border-red-500/20"
                            >
                              <Icon name="trash" className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        updateField("producers", [...formData.producers, { name: "", photo_url: "" }]);
                      }}
                      className="flex items-center gap-2 px-4 py-2.5 bg-secondary hover:bg-muted border border-border rounded-xl text-xs font-black uppercase tracking-wider transition-all"
                    >
                      <Icon name="plus" className="w-3.5 h-3.5" />
                      Tambah Produser
                    </button>
                  </div>
                </div>

                {/* Actors Section */}
                <div className="space-y-4 md:col-span-2">
                  <label className="text-xs font-black uppercase text-foreground">Aktor / Pemeran</label>
                  <div className="space-y-3">
                    {formData.actors.map((actor, index) => (
                      <div key={index} className="flex flex-col md:flex-row items-stretch md:items-center gap-4 p-4 bg-secondary/35 border border-border/50 rounded-2xl">
                        <div className="flex-1">
                          <input
                            type="text"
                            placeholder={`Nama aktor ${index + 1}`}
                            className="w-full px-5 py-3.5 bg-secondary border border-border rounded-2xl focus:outline-none focus:border-brand transition-all text-sm text-foreground placeholder:text-muted-foreground"
                            value={actor.name}
                            onChange={(e) => {
                              const newActs = [...formData.actors];
                              newActs[index].name = e.target.value;
                              updateField("actors", newActs);
                            }}
                          />
                        </div>
                        <div className="flex items-center gap-3">
                          <label className="cursor-pointer flex-shrink-0">
                            <div className="h-[54px] px-5 bg-secondary border border-border rounded-2xl flex items-center gap-2 hover:border-brand transition-all text-xs font-black uppercase tracking-wider text-muted-foreground hover:text-foreground">
                              <Icon name="image" className="w-4 h-4" />
                              {actor.photo_url ? "Ganti Foto" : "Upload Foto"}
                            </div>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  const url = await handlePhotoUpload(file);
                                  const newActs = [...formData.actors];
                                  newActs[index].photo_url = url;
                                  updateField("actors", newActs);
                                }
                              }}
                            />
                          </label>
                          {actor.photo_url && (
                            <div className="w-[54px] h-[54px] rounded-2xl border border-border overflow-hidden bg-secondary flex-shrink-0">
                              <img src={getMediaUrl(actor.photo_url)} alt="Aktor" className="w-full h-full object-cover" />
                            </div>
                          )}
                          {formData.actors.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                updateField("actors", formData.actors.filter((_, i) => i !== index));
                              }}
                              className="p-3.5 hover:bg-red-500/10 text-muted-foreground hover:text-red-500 rounded-2xl transition-colors border border-transparent hover:border-red-500/20"
                            >
                              <Icon name="trash" className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        updateField("actors", [...formData.actors, { name: "", photo_url: "" }]);
                      }}
                      className="flex items-center gap-2 px-4 py-2.5 bg-secondary hover:bg-muted border border-border rounded-xl text-xs font-black uppercase tracking-wider transition-all"
                    >
                      <Icon name="plus" className="w-3.5 h-3.5" />
                      Tambah Aktor
                    </button>
                  </div>
                </div>

                {/* Others Section (Kru & Peran Lainnya di Luar Aktor) */}
                <div className="space-y-4 md:col-span-2">
                  <label className="text-xs font-black uppercase text-foreground">Others (Kru &amp; Peran Lainnya)</label>
                  <div className="space-y-3">
                    {formData.others.map((other, index) => (
                      <div key={index} className="flex flex-col md:flex-row items-stretch md:items-center gap-4 p-4 bg-secondary/35 border border-border/50 rounded-2xl">
                        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            placeholder={`Nama kru ${index + 1}`}
                            className="w-full px-5 py-3.5 bg-secondary border border-border rounded-2xl focus:outline-none focus:border-brand transition-all text-sm text-foreground placeholder:text-muted-foreground"
                            value={other.name}
                            onChange={(e) => {
                              const next = [...formData.others];
                              next[index].name = e.target.value;
                              updateField("others", next);
                            }}
                          />
                          <input
                            type="text"
                            placeholder="Peran (misal: Editor, Cameraman, Music)"
                            className="w-full px-5 py-3.5 bg-secondary border border-border rounded-2xl focus:outline-none focus:border-brand transition-all text-sm text-foreground placeholder:text-muted-foreground"
                            value={other.role}
                            onChange={(e) => {
                              const next = [...formData.others];
                              next[index].role = e.target.value;
                              updateField("others", next);
                            }}
                          />
                        </div>
                        <div className="flex items-center gap-3">
                          <label className="cursor-pointer flex-shrink-0">
                            <div className="h-[54px] px-5 bg-secondary border border-border rounded-2xl flex items-center gap-2 hover:border-brand transition-all text-xs font-black uppercase tracking-wider text-muted-foreground hover:text-foreground">
                              <Icon name="image" className="w-4 h-4" />
                              {other.photo_url ? "Ganti Foto" : "Upload Foto"}
                            </div>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  const url = await handlePhotoUpload(file);
                                  const next = [...formData.others];
                                  next[index].photo_url = url;
                                  updateField("others", next);
                                }
                              }}
                            />
                          </label>
                          {other.photo_url && (
                            <div className="w-[54px] h-[54px] rounded-2xl border border-border overflow-hidden bg-secondary flex-shrink-0">
                              <img src={getMediaUrl(other.photo_url)} alt="Kru" className="w-full h-full object-cover" />
                            </div>
                          )}
                          {formData.others.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                updateField("others", formData.others.filter((_, i) => i !== index));
                              }}
                              className="p-3.5 hover:bg-red-500/10 text-muted-foreground hover:text-red-500 rounded-2xl transition-colors border border-transparent hover:border-red-500/20"
                            >
                              <Icon name="trash" className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        updateField("others", [...formData.others, { name: "", role: "", photo_url: "" }]);
                      }}
                      className="flex items-center gap-2 px-4 py-2.5 bg-secondary hover:bg-muted border border-border rounded-xl text-xs font-black uppercase tracking-wider transition-all"
                    >
                      <Icon name="plus" className="w-3.5 h-3.5" />
                      Tambah Peran Lain
                    </button>
                  </div>
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-xs font-black uppercase text-foreground">Genre</label>
                  <div className="p-3 bg-secondary border border-border rounded-2xl focus-within:border-brand transition-all space-y-3">
                    {/* Selected genre tags */}
                    {(formData.genreIds.length > 0 || formData.genreNames.length > 0) && (
                      <div className="flex flex-wrap gap-2">
                        {formData.genreIds.map((id) => {
                          const gName = genresList.find((g) => g.id === id)?.name || `ID: ${id}`;
                          return (
                            <span key={`id-${id}`} className="inline-flex items-center gap-1 px-3 py-1.5 bg-brand text-white rounded-xl text-xs font-bold">
                              {gName}
                              <button type="button" onClick={() => handleRemoveGenreId(id)} className="hover:text-red-400 ml-1 transition-colors">
                                <Icon name="x" className="w-3 h-3" />
                              </button>
                            </span>
                          );
                        })}
                        {formData.genreNames.map((name) => (
                          <span key={`name-${name}`} className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-600 text-white rounded-xl text-xs font-bold">
                            {name} (Baru)
                            <button type="button" onClick={() => handleRemoveGenreName(name)} className="hover:text-red-400 ml-1 transition-colors">
                              <Icon name="x" className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                    
                    <div className="flex flex-col md:flex-row gap-2">
                      <div className="relative flex-1">
                        <select
                          className="w-full px-4 py-2 bg-card border border-border rounded-xl focus:outline-none focus:border-brand transition-all text-xs appearance-none pr-10 text-foreground"
                          value=""
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val) handleSelectGenreDropdown(parseInt(val));
                          }}
                        >
                          <option value="">Pilih dari daftar...</option>
                          {genresList
                            .filter((g) => !formData.genreIds.includes(g.id))
                            .map((g) => (
                              <option key={g.id} value={g.id.toString()}>
                                {g.name}
                              </option>
                            ))}
                        </select>
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-foreground">
                          <Icon name="chevron-down" className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="flex-[1.5] flex gap-2">
                        <input
                          type="text"
                          placeholder="Atau ketik genre baru lalu tekan Enter..."
                          className="flex-1 px-4 py-2 bg-card border border-border rounded-xl focus:outline-none focus:border-brand transition-all text-xs text-foreground placeholder:text-muted-foreground"
                          value={genreInput}
                          onChange={(e) => setGenreInput(e.target.value)}
                          onKeyDown={handleAddGenre}
                        />
                        <button
                          type="button"
                          onClick={commitPendingGenre}
                          className="px-3.5 py-2 bg-card hover:bg-brand hover:text-white border border-border rounded-xl text-xs font-bold transition-colors whitespace-nowrap"
                        >
                          + Tambah
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
                 <div className="space-y-2 md:col-span-2">
                  <label className="text-xs font-black uppercase text-foreground">Kategori (Tags Section Beranda)</label>
                  {lockedPesertaCategory && (
                    <div className="px-3.5 py-2 rounded-xl border border-brand/30 bg-brand/5 text-xs text-brand font-medium">
                      Status film Peserta: <strong>{selectedSubmission?.curationPassed ? "Lolos Kurasi" : "Lolos Administrasi"}</strong> — kategori otomatis ditetapkan ke <strong>{lockedPesertaCategory}</strong>.
                    </div>
                  )}
                  <div className="p-3 bg-secondary border border-border rounded-2xl focus-within:border-brand transition-all space-y-3">
                    {formData.categories.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {formData.categories.map((cat) => {
                          const isLockedAuto =
                            Boolean(lockedPesertaCategory) &&
                            cat.toLowerCase() === lockedPesertaCategory!.toLowerCase();
                          return (
                            <span
                              key={cat}
                              className={cn(
                                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white",
                                isLockedAuto ? "bg-emerald-600" : "bg-brand"
                              )}
                            >
                              {cat}
                              {isLockedAuto ? (
                                <span className="px-1.5 py-0.5 rounded bg-white/20 text-[10px] font-black uppercase tracking-wider">
                                  Otomatis
                                </span>
                              ) : (
                                <button type="button" onClick={() => handleRemoveCategory(cat)} className="hover:text-red-400 ml-1 transition-colors">
                                  <Icon name="x" className="w-3 h-3" />
                                </button>
                              )}
                            </span>
                          );
                        })}
                      </div>
                    )}
                    <div className="flex flex-col md:flex-row gap-2">
                      <div className="relative flex-1">
                        <select
                          className="w-full px-4 py-2 bg-card border border-border rounded-xl focus:outline-none focus:border-brand transition-all text-xs appearance-none pr-10 text-foreground"
                          value=""
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val) handleSelectCategoryDropdown(val);
                          }}
                        >
                          <option value="">Pilih dari daftar...</option>
                          {categoriesList
                            .filter((c) => {
                              if (formData.categories.includes(c.name)) return false;
                              if (
                                lockedPesertaCategory &&
                                (c.name.toLowerCase() === PESERTA_CATEGORY_CURATING.toLowerCase() ||
                                  c.name.toLowerCase() === PESERTA_CATEGORY_PASSED.toLowerCase())
                              ) {
                                return false;
                              }
                              return true;
                            })
                            .map((c) => (
                              <option key={c.id} value={c.name}>
                                {c.name}
                              </option>
                            ))}
                        </select>
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-foreground">
                          <Icon name="chevron-down" className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="flex-[1.5] flex gap-2">
                        <input
                          type="text"
                          placeholder="Atau ketik kategori baru lalu tekan Enter..."
                          className="flex-1 px-4 py-2 bg-card border border-border rounded-xl focus:outline-none focus:border-brand transition-all text-xs text-foreground placeholder:text-muted-foreground"
                          value={categoryInput}
                          onChange={(e) => setCategoryInput(e.target.value)}
                          onKeyDown={handleAddCategory}
                        />
                        <button
                          type="button"
                          onClick={commitPendingCategory}
                          className="px-3.5 py-2 bg-card hover:bg-brand hover:text-white border border-border rounded-xl text-xs font-bold transition-colors whitespace-nowrap"
                        >
                          + Tambah
                        </button>
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Kategori menentukan di Section Beranda mana film ini tampil (cocokkan dengan pengaturan di menu Home Sections).
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black uppercase text-foreground">Tahun Rilis</label>
                  <input
                    type="number"
                    placeholder="2026"
                    className="w-full px-5 py-3.5 bg-secondary border border-border rounded-2xl focus:outline-none focus:border-brand transition-all text-sm text-foreground placeholder:text-muted-foreground"
                    value={formData.release_year}
                    onChange={(e) => updateField("release_year", e.target.value)}
                  />
                </div>

                {/* Production Houses Section */}
                <div className="space-y-4 md:col-span-2">
                  <label className="text-xs font-black uppercase text-foreground">Rumah Produksi (Production House)</label>
                  <div className="space-y-3">
                    {formData.production_houses.map((ph, index) => (
                      <div key={index} className="flex flex-col md:flex-row items-stretch md:items-center gap-4 p-4 bg-secondary/35 border border-border/50 rounded-2xl">
                        <div className="flex-1">
                          <input
                            type="text"
                            placeholder={`Nama Rumah Produksi ${index + 1}`}
                            className="w-full px-5 py-3.5 bg-secondary border border-border rounded-2xl focus:outline-none focus:border-brand transition-all text-sm text-foreground placeholder:text-muted-foreground"
                            value={ph.name}
                            onChange={(e) => {
                              const newPHs = [...formData.production_houses];
                              newPHs[index].name = e.target.value;
                              updateField("production_houses", newPHs);
                            }}
                          />
                        </div>
                        <div className="flex items-center gap-3">
                          <label className="cursor-pointer flex-shrink-0">
                            <div className="h-[54px] px-5 bg-secondary border border-border rounded-2xl flex items-center gap-2 hover:border-brand transition-all text-xs font-black uppercase tracking-wider text-muted-foreground hover:text-foreground">
                              <Icon name="image" className="w-4 h-4" />
                              {ph.logo_url ? "Ganti Logo" : "Upload Logo"}
                            </div>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  const url = await handlePhotoUpload(file);
                                  const newPHs = [...formData.production_houses];
                                  newPHs[index].logo_url = url;
                                  updateField("production_houses", newPHs);
                                }
                              }}
                            />
                          </label>
                          {ph.logo_url && (
                            <div className="w-[54px] h-[54px] rounded-2xl border border-border overflow-hidden bg-secondary flex-shrink-0 flex items-center justify-center">
                              <img src={getMediaUrl(ph.logo_url)} alt="Logo" className="w-full h-full object-contain p-2" />
                            </div>
                          )}
                          {formData.production_houses.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                updateField("production_houses", formData.production_houses.filter((_, i) => i !== index));
                              }}
                              className="p-3.5 hover:bg-red-500/10 text-muted-foreground hover:text-red-500 rounded-2xl transition-colors border border-transparent hover:border-red-500/20"
                            >
                              <Icon name="trash" className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        updateField("production_houses", [...formData.production_houses, { name: "", logo_url: "" }]);
                      }}
                      className="flex items-center gap-2 px-4 py-2.5 bg-secondary hover:bg-muted border border-border rounded-xl text-xs font-black uppercase tracking-wider transition-all"
                    >
                      <Icon name="plus" className="w-3.5 h-3.5" />
                      Tambah Rumah Produksi
                    </button>
                  </div>
                </div>

                <div className="space-y-2 md:col-span-2">
                  <label className="text-xs font-black uppercase text-foreground">Sinopsis / Deskripsi</label>
                  <textarea
                    rows={4}
                    placeholder="Tuliskan jalan cerita film secara singkat tetapi menarik..."
                    className="w-full px-5 py-4 bg-secondary border border-border rounded-2xl focus:outline-none focus:border-brand transition-all text-sm resize-none text-foreground placeholder:text-muted-foreground"
                    value={formData.description}
                    onChange={(e) => updateField("description", e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Assets & Video */}
          {currentStep === 2 && (
            <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
              <div className="space-y-2 border-b border-border pb-4 mb-8">
                <h2 className="text-2xl font-black text-foreground uppercase italic">Aset & Video</h2>
                <p className="text-muted-foreground text-sm font-medium">Masukkan URL poster dari Bunny Storage dan Video ID dari Bunny Stream.</p>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase text-foreground">Poster Film</label>
                  <label className="block cursor-pointer">
                    <div className="w-full px-5 py-3.5 bg-secondary border border-border border-dashed rounded-2xl flex items-center gap-3 hover:border-brand transition-all">
                      <Icon name="image" className="w-5 h-5 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">
                        {formData.poster_url ? "Ganti Poster" : "Klik untuk upload poster..."}
                      </span>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageUpload(file, "poster_url");
                      }}
                    />
                  </label>
                  <p className="text-xs text-muted-foreground">Upload poster film (rekomendasi portrait 2:3) · <span className="font-semibold">Maks. 100MB</span></p>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black uppercase text-foreground">Video Utama Film (Local MP4)</label>
                  <div className="flex flex-col gap-3">
                    <label className="block cursor-pointer">
                      <div className="w-full px-5 py-3.5 bg-secondary border border-border border-dashed rounded-2xl flex flex-col gap-2 hover:border-brand transition-all">
                        <div className="flex items-center gap-3">
                          {uploadingVideo ? (
                            <div className="w-5 h-5 border-2 border-brand border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Icon name="film" className="w-5 h-5 text-muted-foreground" />
                          )}
                          <span className="text-sm text-muted-foreground">
                            {uploadingVideo
                              ? `Sedang mengunggah video utama (${videoUploadProgress}%)...`
                              : selectedVideoFile
                              ? `File terpilih: ${selectedVideoFile.name}`
                              : "Klik untuk memilih video utama (.mp4)..."}
                          </span>
                        </div>
                        {uploadingVideo && (
                          <div className="w-full h-1.5 bg-neutral-200 dark:bg-neutral-800 rounded-full overflow-hidden mt-1">
                            <div className="h-full bg-brand transition-all duration-300" style={{ width: `${videoUploadProgress}%` }} />
                          </div>
                        )}
                      </div>
                      <input
                        type="file"
                        accept="video/mp4"
                        className="hidden"
                        disabled={uploadingVideo}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) setSelectedVideoFile(file);
                        }}
                      />
                    </label>
                  </div>
                  <p className="text-xs text-muted-foreground">Pilih file MP4 terkompresi. Sistem akan melakukan segmentasi HLS secara otomatis di VPS.</p>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black uppercase text-foreground">Video Trailer Film (Local MP4/WebM)</label>
                  <div className="flex flex-col gap-3">
                    <label className="block cursor-pointer">
                      <div className="w-full px-5 py-3.5 bg-secondary border border-border border-dashed rounded-2xl flex flex-col gap-2 hover:border-brand transition-all">
                        <div className="flex items-center gap-3">
                          {uploadingTrailer ? (
                            <div className="w-5 h-5 border-2 border-brand border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Icon name="film" className="w-5 h-5 text-muted-foreground" />
                          )}
                          <span className="text-sm text-muted-foreground">
                            {uploadingTrailer ? `Sedang mengunggah (${uploadProgress}%)...` : formData.trailer_url ? "Ganti Trailer Video" : "Klik untuk upload trailer (maks. 100MB)..."}
                          </span>
                        </div>
                        {uploadingTrailer && (
                          <div className="w-full h-1.5 bg-neutral-200 dark:bg-neutral-800 rounded-full overflow-hidden mt-1">
                            <div className="h-full bg-brand transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
                          </div>
                        )}
                      </div>
                      <input
                        type="file"
                        accept="video/*"
                        className="hidden"
                        disabled={uploadingTrailer}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleTrailerUpload(file);
                        }}
                      />
                    </label>
                    {formData.trailer_url && (
                      <div className="p-4 bg-secondary border border-border rounded-2xl">
                        <p className="text-[10px] font-black uppercase text-foreground mb-2">Trailer Terunggah</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono break-all bg-card p-2 rounded border border-border">
                          <span className="truncate flex-1">{getMediaUrl(formData.trailer_url)}</span>
                        </div>
                        <video src={getMediaUrl(formData.trailer_url)} controls className="w-full max-h-48 rounded-lg mt-3 bg-black" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Preview */}
                {formData.poster_url && (
                  <div className="mt-6 p-4 bg-secondary rounded-2xl border border-border">
                    <p className="text-xs font-black uppercase text-foreground mb-3">Preview Poster</p>
                    <div className="w-32 h-48 rounded-xl overflow-hidden border border-border shadow-sm">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={getMediaUrl(formData.poster_url)} alt="Poster preview" className="w-full h-full object-cover" />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 3: Review */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
              <div className="space-y-2 border-b border-border pb-4 mb-8">
                <h2 className="text-2xl font-black text-foreground uppercase italic">Review & Simpan</h2>
                <p className="text-muted-foreground text-sm font-medium">Periksa kembali data film sebelum menyimpan.</p>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    {[
                      { label: "Judul", value: formData.title },
                      { label: "Rumah Produksi", value: formData.production_houses.map(ph => ph.name).filter(Boolean).join(", ") },
                      { label: "Sutradara", value: formData.directors.map(d => d.name).filter(Boolean).join(", ") },
                      { label: "Produser", value: formData.producers.map(p => p.name).filter(Boolean).join(", ") },
                      { label: "Aktor", value: formData.actors.map(a => a.name).filter(Boolean).join(", ") },
                      {
                        label: "Genre",
                        value: [
                          ...formData.genreIds.map((id) => genresList.find((g) => g.id === id)?.name).filter(Boolean),
                          ...formData.genreNames.map((name) => `${name} (Baru)`),
                        ].join(", "),
                      },
                      { label: "Kategori", value: formData.categories.join(", ") },
                      { label: "Tahun Rilis", value: formData.release_year },
                      { label: "Video Utama", value: selectedVideoFile ? selectedVideoFile.name : formData.video_id },
                      { label: "Trailer ID", value: formData.trailer_url },
                    ].map((item) => (
                       <div key={item.label} className="p-4 bg-secondary rounded-xl border border-border">
                        <p className="text-[10px] font-black uppercase text-foreground tracking-widest">{item.label}</p>
                        <p className="text-sm font-bold text-foreground mt-1 truncate">{item.value || <span className="text-muted-foreground">—</span>}</p>
                      </div>
                    ))}
                </div>

                 {formData.description && (
                  <div className="p-4 bg-secondary rounded-xl border border-border">
                    <p className="text-[10px] font-black uppercase text-foreground tracking-widest">Sinopsis</p>
                    <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{formData.description}</p>
                  </div>
                )}

                 {formData.poster_url && (
                  <div className="p-4 bg-secondary rounded-xl border border-border">
                    <p className="text-[10px] font-black uppercase text-foreground tracking-widest mb-3">Poster</p>
                    <div className="w-24 h-36 rounded-lg overflow-hidden border border-border">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={getMediaUrl(formData.poster_url)} alt="Poster" className="w-full h-full object-cover" />
                    </div>
                  </div>
                )}

                {/* Publish Toggle */}
                <div className="p-6 bg-amber-500/10 rounded-2xl border border-amber-500/20 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center flex-shrink-0">
                      <Icon name="warning" className="w-5 h-5 text-amber-500" />
                    </div>
                    <div>
                      <p className="text-sm font-black text-foreground uppercase tracking-tight">Langsung Publish ke Publik?</p>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        Jika diaktifkan, film akan langsung dapat diakses oleh semua pengguna. 
                        Pastikan metadata dan aset sudah benar.
                      </p>
                    </div>
                  </div>
                  <button onClick={() => updateField("is_published", !formData.is_published)} className={cn("relative w-14 h-7 rounded-full transition-all flex-shrink-0", formData.is_published ? "bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.4)]" : "bg-muted")}>
                    <div className={cn("absolute top-0.5 w-6 h-6 bg-white rounded-full shadow-md transition-all", formData.is_published ? "left-7" : "left-0.5")} />
                  </button>
                </div>

                {error && <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">{error}</div>}
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
           <div className="mt-12 pt-8 border-t border-border flex items-center justify-between">
            <button
              onClick={prevStep}
              disabled={currentStep === 1 || isSaving || uploadingVideo}
              className={cn("px-8 py-3.5 rounded-2xl font-bold text-sm transition-all", currentStep === 1 || isSaving || uploadingVideo ? "opacity-30 cursor-not-allowed" : "hover:bg-secondary text-foreground")}
            >
              Kembali
            </button>

            {currentStep < 3 ? (
               <button
                onClick={nextStep}
                disabled={currentStep === 1 && !isStep1Valid}
                className={cn(
                  "px-10 py-3.5 bg-foreground text-background rounded-2xl font-bold text-sm transition-all shadow-xl shadow-background/10",
                  currentStep === 1 && !isStep1Valid ? "opacity-30 cursor-not-allowed" : "hover:scale-105 active:scale-95",
                )}
              >
                Selanjutnya
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={isSaving || uploadingVideo}
                className={cn("px-12 py-3.5 bg-brand text-white rounded-2xl font-black text-sm transition-all shadow-xl shadow-brand/20", isSaving || uploadingVideo ? "opacity-50 cursor-not-allowed" : "hover:scale-105 active:scale-95")}
              >
                {uploadingVideo ? `Mengunggah Video (${videoUploadProgress}%)` : isSaving ? "Menyimpan..." : "Simpan Film"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
