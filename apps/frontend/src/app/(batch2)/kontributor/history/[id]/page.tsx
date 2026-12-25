"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Check,
  ClipboardCheck,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Link2,
  Lock,
  Pencil,
  PlayCircle,
  Plus,
  Send,
  Trash2,
  UploadCloud,
  XCircle,
} from "lucide-react";
import {
  type SubmissionHistoryItem,
  type SubmissionLogEntry,
  type SubmissionStatus,
} from "@/lib/kontributor-submissions";
import { api, getMediaUrl } from "@/lib/api";
import { compressPosterFile } from "@/lib/image-compress";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import { cn } from "@/lib/utils";

export default function KontributorSubmissionDetailPage() {
  const params = useParams<{ id: string }>();
  const { user } = usePortalAuthStore();
  const kontributorName = user?.name || "-";
  const kontributorWhatsapp = user?.phone || "-";

  const [submission, setSubmission] = useState<SubmissionHistoryItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<SubmissionStatus>("submitted");
  const [logs, setLogs] = useState<SubmissionLogEntry[]>([]);
  const [resubmitNotice, setResubmitNotice] = useState<string | null>(null);
  const [resubmitError, setResubmitError] = useState<string | null>(null);
  const [posterError, setPosterError] = useState<string | null>(null);
  const [posterLoadError, setPosterLoadError] = useState(false);
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [submittingResubmit, setSubmittingResubmit] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    genre: "Fiksi",
    year: "2026",
    durationMinutes: "15",
    language: "Bahasa Indonesia",
    synopsis: "",
    directors: [{ id: "dir-1", name: "", photoUrl: "" }],
    producers: [{ id: "prod-1", name: "", photoUrl: "" }],
    actors: [{ id: "act-1", name: "", role: "", photoUrl: "" }],
    others: [] as { id: string; name: string; role: string; photoUrl: string }[],
    productionHouse: user?.productionHouseName || "-",
    productionHouseLogoUrl: user?.productionHouseLogoUrl || "/production-house-placeholder.png",
    driveUrl: "",
    posterFileName: "Belum diunggah",
    posterPreviewUrl: "",
  });
  const posterInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    api
      .get("/creator/submissions/history")
      .then((res) => {
        if (!Array.isArray(res.data)) return;
        const found = res.data.find((s: any) => String(s.id) === String(params?.id));
        if (!found) return;

        const formattedDate = new Date(found.submittedAt).toLocaleDateString("id-ID", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });
        const mappedStatus: SubmissionStatus =
          found.status === "ACCEPTED" || found.status === "PUBLISHED"
            ? "diterima"
            : found.status === "REVISION_REQUIRED"
              ? "revisi"
              : found.status === "REJECTED"
                ? "ditolak"
                : "submitted";
        const statusLabel =
          mappedStatus === "diterima"
            ? "Diterima"
            : mappedStatus === "revisi"
              ? "Revisi"
              : mappedStatus === "ditolak"
                ? "Ditolak"
                : "Submitted";

        const mappedLogs: SubmissionLogEntry[] = Array.isArray(found.history) && found.history.length > 0
          ? found.history.map((h: any) => ({
              id: String(h.id),
              type: mappedStatus,
              label: h.status,
              date: new Date(h.createdAt).toLocaleDateString("id-ID", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              }),
              description: h.note || "Pembaruan status pengajuan.",
            }))
          : [
              {
                id: `log-${found.id}-sub`,
                type: "submitted",
                label: "Submitted",
                date: formattedDate,
                description: "Film berhasil dikirim ke sistem untuk ditinjau admin.",
              },
            ];

        const item: SubmissionHistoryItem = {
          id: String(found.id),
          code: `SUB-${new Date(found.submittedAt).getFullYear()}-${String(found.id).padStart(4, "0")}`,
          title: found.title,
          genre: found.genre || "Fiksi",
          durationMinutes: found.durationMinutes || 15,
          submittedDate: formattedDate,
          status: mappedStatus,
          statusLabel,
          synopsis: found.synopsis || "",
          director: found.director || "-",
          fileName: found.gdriveUrl || "-",
          logs: mappedLogs,
          ...(found.revisionNote
            ? { revisionNote: { round: 1, date: formattedDate, reason: found.revisionNote } }
            : {}),
        };

        const crew = found.crewData || {};
        const loadedDirectors =
          Array.isArray(crew.directors) && crew.directors.length > 0
            ? crew.directors.map((d: any, idx: number) => ({
                id: `dir-${idx + 1}`,
                name: d.name || "",
                photoUrl: d.photo_url || "",
              }))
            : found.director
              ? [{ id: "dir-1", name: found.director, photoUrl: "" }]
              : [{ id: "dir-1", name: "", photoUrl: "" }];
        const loadedProducers =
          Array.isArray(crew.producers) && crew.producers.length > 0
            ? crew.producers.map((p: any, idx: number) => ({
                id: `prod-${idx + 1}`,
                name: p.name || "",
                photoUrl: p.photo_url || "",
              }))
            : [{ id: "prod-1", name: "", photoUrl: "" }];
        const loadedActors =
          Array.isArray(crew.actors) && crew.actors.length > 0
            ? crew.actors.map((a: any, idx: number) => ({
                id: `act-${idx + 1}`,
                name: a.name || "",
                role: a.role || "",
                photoUrl: a.photo_url || "",
              }))
            : [{ id: "act-1", name: "", role: "", photoUrl: "" }];
        const loadedOthers = Array.isArray(crew.others)
          ? crew.others.map((o: any, idx: number) => ({
              id: `oth-${idx + 1}`,
              name: o.name || "",
              role: o.role || "",
              photoUrl: o.photo_url || "",
            }))
          : [];

        setSubmission(item);
        setStatus(mappedStatus);
        setLogs(mappedLogs);
        setFormData((prev) => ({
          ...prev,
          title: found.title || "",
          genre: found.genre || "Fiksi",
          year: String(found.releaseYear || 2026),
          durationMinutes: String(found.durationMinutes || 15),
          synopsis: found.synopsis || "",
          directors: loadedDirectors,
          producers: loadedProducers,
          actors: loadedActors,
          others: loadedOthers,
          driveUrl: found.gdriveUrl || "",
          posterFileName: found.posterUrl
            ? String(found.posterUrl).split("/").pop() || "Poster_Film.jpg"
            : "Belum diunggah",
          posterPreviewUrl: found.posterUrl || "",
        }));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [params?.id]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("sinea_kontributor_ph_v1");
      if (raw) {
        const parsed = JSON.parse(raw) as { name?: string; logoUrl?: string };
        setFormData((p) => ({
          ...p,
          productionHouse: parsed.name || user?.productionHouseName || p.productionHouse,
          productionHouseLogoUrl:
            parsed.logoUrl || user?.productionHouseLogoUrl || p.productionHouseLogoUrl,
        }));
        return;
      }
    } catch {
      // Ignore storage errors
    }
    if (user?.productionHouseName || user?.productionHouseLogoUrl) {
      setFormData((p) => ({
        ...p,
        productionHouse: user.productionHouseName || p.productionHouse,
        productionHouseLogoUrl: user.productionHouseLogoUrl || p.productionHouseLogoUrl,
      }));
    }
  }, [user?.productionHouseName, user?.productionHouseLogoUrl]);

  const handlePersonPhotoChange = (
    group: "directors" | "producers" | "actors",
    id: string,
    file?: File
  ) => {
    if (!file || !isEditable) return;
    const objectUrl = URL.createObjectURL(file);
    setFormData((prev) => ({
      ...prev,
      [group]: prev[group].map((item) =>
        item.id === id ? { ...item, photoUrl: objectUrl } : item
      ),
    }));
  };

  const handlePosterChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !isEditable) return;

    const allowedExts = [".jpg", ".jpeg", ".png", ".webp"];
    const lowerName = file.name.toLowerCase();
    const isValidType =
      ["image/jpeg", "image/jpg", "image/pjpeg", "image/png", "image/webp"].includes(file.type) ||
      allowedExts.some((ext) => lowerName.endsWith(ext));
    if (!isValidType) {
      const msg = "Poster harus berformat JPG, PNG, atau WebP.";
      setPosterError(msg);
      setResubmitError(msg);
      e.target.value = "";
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      const msg = "Ukuran file poster maksimal 20 MB.";
      setPosterError(msg);
      setResubmitError(msg);
      e.target.value = "";
      return;
    }

    setPosterError(null);
    setPosterLoadError(false);
    setResubmitError(null);
    const prevPosterUrl = formData.posterPreviewUrl;
    const prevPosterName = formData.posterFileName;
    const objectUrl = URL.createObjectURL(file);
    setFormData((p) => ({
      ...p,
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
        setFormData((p) => ({
          ...p,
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
      setResubmitError(fullMsg);
      setFormData((p) => ({
        ...p,
        posterFileName: prevPosterName,
        posterPreviewUrl: prevPosterUrl,
      }));
      e.target.value = "";
    } finally {
      setUploadingPoster(false);
    }
  };

  const isDiterima = status === "diterima";
  const isSubmitted = status === "submitted";
  const isRevisi = status === "revisi";
  const isDitolak = status === "ditolak";
  const isEditable = isRevisi;

  const statusLabel = isDiterima
    ? "Diterima"
    : isRevisi
      ? "Revisi"
      : isDitolak
        ? "Ditolak"
        : "Submitted";

  const revisionReason =
    submission?.revisionNote?.reason ||
    "Audio dialog pada menit 04:12-05:30 mengalami distorsi dan folder Google Drive belum menyertakan file trailer. Silakan perbaiki lalu ajukan ulang.";

  const rejectionReason =
    submission?.rejectionNote?.reason ||
    "Materi film tidak memenuhi ketentuan kurasi/teknis Sinea.id. Jatah slot film Anda tidak berkurang dan dapat digunakan kembali untuk mengajukan film lain.";

  const handleSimulateStatus = (nextStatus: SubmissionStatus) => {
    if (!submission) return;
    setStatus(nextStatus);
    setResubmitNotice(null);

    if (nextStatus === submission.status) {
      setLogs(submission.logs);
      return;
    }

    const baseSubmitted: SubmissionLogEntry = submission.logs[0] || {
      id: `log-sim-sub`,
      type: "submitted",
      label: "Submitted",
      date: submission.submittedDate,
      description: "Film berhasil dikirim ke sistem untuk ditinjau admin.",
    };

    if (nextStatus === "submitted") {
      setLogs([baseSubmitted]);
    } else if (nextStatus === "revisi") {
      setLogs([
        baseSubmitted,
        {
          id: `log-sim-rev-${Date.now()}`,
          type: "revisi",
          label: "Revisi",
          date: "Hari ini",
          description: "Admin meminta perbaikan berkas sebelum proses verifikasi dilanjutkan.",
          note: revisionReason,
        },
      ]);
    } else if (nextStatus === "diterima") {
      setLogs([
        baseSubmitted,
        {
          id: `log-sim-acc-${Date.now()}`,
          type: "diterima",
          label: "Diterima",
          date: "Hari ini",
          description: "Lolos verifikasi dan menunggu jadwal tayang di Sinea.",
        },
      ]);
    } else if (nextStatus === "ditolak") {
      setLogs([
        baseSubmitted,
        {
          id: `log-sim-rej-${Date.now()}`,
          type: "ditolak",
          label: "Ditolak",
          date: "Hari ini",
          description: "Submission ditolak oleh admin. Jatah slot film Anda tidak berkurang.",
          note: rejectionReason,
        },
      ]);
    }
  };

  const handleResubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditable || !submission || submittingResubmit) return;
    if (uploadingPoster) {
      setResubmitError("Tunggu hingga proses unggah poster selesai terlebih dahulu.");
      return;
    }
    if (!formData.title.trim()) {
      setResubmitError("Judul film wajib diisi.");
      return;
    }
    if (!formData.driveUrl.trim().startsWith("http")) {
      setResubmitError("Tautan Google Drive wajib diisi dengan URL yang valid.");
      return;
    }

    const durationNum = parseInt(formData.durationMinutes, 10);
    if (!Number.isFinite(durationNum) || durationNum < 10 || durationNum > 30) {
      setResubmitError("Durasi film kurasi Kontributor harus antara 10 hingga 30 menit.");
      return;
    }

    setResubmitError(null);
    setResubmitNotice(null);
    setSubmittingResubmit(true);

    try {
      const payload: Record<string, any> = {
        title: formData.title.trim(),
        synopsis: formData.synopsis.trim(),
        genre: formData.genre.trim(),
        releaseYear: parseInt(formData.year, 10) || 2026,
        durationMinutes: durationNum,
        gdriveUrl: formData.driveUrl.trim(),
        ...(formData.posterPreviewUrl && !formData.posterPreviewUrl.startsWith("blob:")
          ? { posterUrl: formData.posterPreviewUrl }
          : {}),
        crewData: {
          directors: formData.directors
            .filter((d) => d.name.trim())
            .map((d) => ({
              name: d.name.trim(),
              photo_url: d.photoUrl && !d.photoUrl.startsWith("blob:") ? d.photoUrl : undefined,
            })),
          producers: formData.producers
            .filter((p) => p.name.trim())
            .map((p) => ({
              name: p.name.trim(),
              photo_url: p.photoUrl && !p.photoUrl.startsWith("blob:") ? p.photoUrl : undefined,
            })),
          actors: formData.actors
            .filter((a) => a.name.trim())
            .map((a) => ({
              name: a.name.trim(),
              role: a.role.trim(),
              photo_url: a.photoUrl && !a.photoUrl.startsWith("blob:") ? a.photoUrl : undefined,
            })),
          others: formData.others
            .filter((o) => o.name.trim())
            .map((o) => ({
              name: o.name.trim(),
              role: o.role.trim(),
              photo_url: o.photoUrl && !o.photoUrl.startsWith("blob:") ? o.photoUrl : undefined,
            })),
        },
      };

      await api.patch(`/creator/submissions/${submission.id}/revise`, payload);

      setStatus("submitted");
      setLogs((prev) => [
        ...prev,
        {
          id: `log-resubmit-${Date.now()}`,
          type: "submitted",
          label: "Submitted Ulang",
          date: "Baru saja",
          description: "Data revisi dikirim kembali untuk ditinjau ulang oleh admin.",
        },
      ]);
      setResubmitNotice(
        "Revisi berhasil diajukan ulang ke server. Status kembali ke Submitted untuk ditinjau admin dan data kembali terkunci."
      );
    } catch (err: any) {
      const msg = Array.isArray(err?.response?.data?.message)
        ? err.response.data.message[0]
        : err?.response?.data?.message;
      setResubmitError(msg || "Gagal mengirim revisi ke server. Silakan coba lagi.");
    } finally {
      setSubmittingResubmit(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <div className="w-9 h-9 border-4 border-brand border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="bg-card border border-border rounded-2xl p-8 text-center space-y-4">
        <p className="text-base font-bold text-foreground">Data submission tidak ditemukan.</p>
        <Link
          href="/kontributor/history"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Kembali ke History</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Top Bar: Back */}
      <div>
        <Link
          href="/kontributor/history"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-dark transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Kembali ke History</span>
        </Link>
      </div>

      {/* Header Card */}
      <section className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-16 h-20 rounded-xl bg-gradient-to-br from-brand/15 to-sky-500/20 border border-border flex items-center justify-center shrink-0 text-brand">
            <Film className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-foreground">
                {formData.title}
              </h1>
              <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground border border-border tabular-nums shrink-0">
                {submission.code}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground tabular-nums">
              {formData.genre} • {submission.submittedDate}
            </p>
          </div>
        </div>

        <div className="shrink-0">
          <span
            className={cn(
              "inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-semibold border",
              isDiterima
                ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60"
                : isRevisi
                  ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60"
                  : isDitolak
                    ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60"
                    : "bg-[#E6F0FA] text-brand border-sky-200 dark:bg-brand/20 dark:text-[#9AC0FF] dark:border-brand/40"
            )}
          >
            {statusLabel}
          </span>
        </div>
      </section>

      {/* Dynamic Activity Log Timeline */}
      <section
        aria-label="Riwayat Status Submission"
        className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-5"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-foreground">
              Log Status Submission
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Riwayat tahapan peninjauan film berjalan secara dinamis sesuai proses yang dilalui.
            </p>
          </div>
          <span className="text-xs font-semibold text-muted-foreground tabular-nums">
            {logs.length} tahap
          </span>
        </div>

        <ol className="relative space-y-0">
          {logs.map((entry, idx) => {
            const isLast = idx === logs.length - 1;
            const iconBg =
              entry.type === "diterima"
                ? "bg-emerald-600 text-white"
                : entry.type === "revisi"
                  ? "bg-amber-500 text-white"
                  : entry.type === "ditolak"
                    ? "bg-rose-600 text-white"
                    : "bg-brand text-white";
            const ringClass = isLast
              ? entry.type === "diterima"
                ? "ring-4 ring-emerald-500/20"
                : entry.type === "revisi"
                  ? "ring-4 ring-amber-500/20"
                  : entry.type === "ditolak"
                    ? "ring-4 ring-rose-500/20"
                    : "ring-4 ring-brand/20"
              : "";

            return (
              <li key={entry.id} className="relative flex gap-4 pb-6 last:pb-0">
                {!isLast && (
                  <span
                    className="absolute left-[17px] top-9 bottom-0 w-0.5 bg-border"
                    aria-hidden="true"
                  />
                )}
                <div
                  className={cn(
                    "relative z-10 w-9 h-9 rounded-full flex items-center justify-center shrink-0 shadow-sm",
                    iconBg,
                    ringClass
                  )}
                >
                  {entry.type === "diterima" ? (
                    <PlayCircle className="w-4 h-4" aria-hidden="true" />
                  ) : entry.type === "revisi" ? (
                    <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                  ) : entry.type === "ditolak" ? (
                    <XCircle className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                  )}
                </div>

                <div className="flex-1 min-w-0 pt-0.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-foreground">
                        {entry.label}
                      </span>
                      {isLast && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-muted text-foreground">
                          Status Saat Ini
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {entry.date}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                    {entry.description}
                  </p>
                  {entry.note && (
                    <div
                      className={cn(
                        "mt-2 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed",
                        entry.type === "ditolak"
                          ? "bg-rose-50/70 border-rose-200 text-rose-900 dark:bg-rose-950/30 dark:border-rose-800/60 dark:text-rose-200"
                          : "bg-amber-50/70 border-amber-200 text-amber-900 dark:bg-amber-950/30 dark:border-amber-800/60 dark:text-amber-200"
                      )}
                    >
                      {entry.note}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Catatan Admin (HANYA muncul saat status Perlu Revisi) */}
      {isRevisi && (
        <section
          aria-live="polite"
          className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300/80 dark:border-amber-700/70 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col gap-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-amber-900 dark:text-amber-100">
                  Catatan Revisi Admin
                </h2>
                <p className="text-xs text-amber-800/80 dark:text-amber-200/80">
                  Tim Verifikasi Sinea.id
                </p>
              </div>
            </div>
            <span className="text-xs font-medium text-amber-800/80 dark:text-amber-200/80 tabular-nums">
              {submission.revisionNote?.date || submission.submittedDate}
            </span>
          </div>
          <p className="text-sm text-amber-950 dark:text-amber-100 leading-relaxed">
            {revisionReason}
          </p>
        </section>
      )}

      {/* Catatan Penolakan Admin (HANYA muncul saat status Ditolak) */}
      {isDitolak && (
        <section
          aria-live="polite"
          className="bg-rose-50/70 dark:bg-rose-950/30 border border-rose-300/80 dark:border-rose-700/70 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col gap-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-rose-500/15 text-rose-700 dark:text-rose-300 flex items-center justify-center shrink-0">
                <XCircle className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-rose-900 dark:text-rose-100">
                  Submission Ditolak
                </h2>
                <p className="text-xs text-rose-800/80 dark:text-rose-200/80">
                  Jatah slot film Anda tidak berkurang dan dapat digunakan untuk film lain.
                </p>
              </div>
            </div>
            <span className="text-xs font-medium text-rose-800/80 dark:text-rose-200/80 tabular-nums">
              {submission.rejectionNote?.date || submission.submittedDate}
            </span>
          </div>
          <p className="text-sm text-rose-950 dark:text-rose-100 leading-relaxed">
            {rejectionReason}
          </p>
        </section>
      )}

      {resubmitError && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-5 py-3.5 text-xs sm:text-sm font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{resubmitError}</span>
        </div>
      )}

      {resubmitNotice && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-3.5 text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2.5">
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{resubmitNotice}</span>
        </div>
      )}

      {/* Detail Lengkap Informasi Film (Terkunci saat Verifikasi/Tayang, Terbuka saat Revisi) */}
      <form
        onSubmit={handleResubmit}
        className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-foreground">
              Detail Informasi Film
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isEditable
                ? "Seluruh form terbuka untuk diperbaiki sesuai catatan revisi admin."
                : "Seluruh data film terkunci selama proses verifikasi dan penayangan."}
            </p>
          </div>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border",
              isEditable
                ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60"
                : "bg-muted text-muted-foreground border-border"
            )}
          >
            {isEditable ? (
              <>
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Dapat Diedit</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Terkunci</span>
              </>
            )}
          </span>
        </div>

        {/* Bagian 1: Informasi Film */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            1. Informasi Film
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5 md:col-span-2">
              <label htmlFor="detail-title" className="text-xs font-semibold text-foreground">
                Judul Film
              </label>
              <input
                id="detail-title"
                type="text"
                disabled={!isEditable}
                value={formData.title}
                onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground disabled:bg-muted/50 disabled:text-muted-foreground disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="detail-genre" className="text-xs font-semibold text-foreground">
                Genre
              </label>
              <input
                id="detail-genre"
                type="text"
                disabled={!isEditable}
                value={formData.genre}
                onChange={(e) => setFormData((p) => ({ ...p, genre: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground disabled:bg-muted/50 disabled:text-muted-foreground disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="detail-year" className="text-xs font-semibold text-foreground">
                  Tahun Produksi
                </label>
                <input
                  id="detail-year"
                  type="text"
                  inputMode="numeric"
                  disabled={!isEditable}
                  value={formData.year}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, year: e.target.value.replace(/\D/g, "").slice(0, 4) }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground disabled:bg-muted/50 disabled:text-muted-foreground disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="detail-duration" className="text-xs font-semibold text-foreground">
                  Durasi (Menit)
                </label>
                <input
                  id="detail-duration"
                  type="text"
                  inputMode="numeric"
                  disabled={!isEditable}
                  value={formData.durationMinutes}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, durationMinutes: e.target.value.replace(/\D/g, "") }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground disabled:bg-muted/50 disabled:text-muted-foreground disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
              </div>
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label htmlFor="detail-language" className="text-xs font-semibold text-foreground">
                Bahasa
              </label>
              <input
                id="detail-language"
                type="text"
                disabled={!isEditable}
                value={formData.language}
                onChange={(e) => setFormData((p) => ({ ...p, language: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground disabled:bg-muted/50 disabled:text-muted-foreground disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label htmlFor="detail-synopsis" className="text-xs font-semibold text-foreground">
                Sinopsis
              </label>
              <textarea
                id="detail-synopsis"
                rows={3}
                disabled={!isEditable}
                value={formData.synopsis}
                onChange={(e) => setFormData((p) => ({ ...p, synopsis: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground disabled:bg-muted/50 disabled:text-muted-foreground disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand resize-y"
              />
            </div>
          </div>
        </div>

        {/* Bagian 2: Tim Produksi & Kontak Kontributor */}
        <div className="space-y-5 border-t border-border pt-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            2. Tim Produksi &amp; Data Kontributor
          </h3>

          {/* Rumah Produksi (Otomatis dari Profil Kontributor) */}
          <div className="rounded-xl border border-border bg-muted/30 p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              {formData.productionHouseLogoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={formData.productionHouseLogoUrl}
                  alt={formData.productionHouse || "Logo Rumah Produksi"}
                  className="w-12 h-12 rounded-xl object-cover border border-border bg-background shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl border border-border bg-background flex items-center justify-center text-muted-foreground shrink-0">
                  <Building2 className="w-5 h-5" aria-hidden="true" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Rumah Produksi (dari Profil)
                </p>
                <p className="text-sm font-bold text-foreground truncate">
                  {formData.productionHouse || "Belum diisi"}
                </p>
              </div>
            </div>
            <Link
              href="/kontributor/profile"
              className="text-xs font-semibold text-brand hover:underline shrink-0"
            >
              Profil
            </Link>
          </div>

          {/* Sutradara (Maks. 2) dengan Foto */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground">
                Sutradara (Maks. 2)
              </span>
              {isEditable && formData.directors.length < 2 && (
                <button
                  type="button"
                  onClick={() =>
                    setFormData((p) => ({
                      ...p,
                      directors: [
                        ...p.directors,
                        { id: `dir-${Date.now()}`, name: "", photoUrl: "" },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Tambah Sutradara</span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {formData.directors.map((dir, idx) => (
                <div
                  key={dir.id}
                  className="flex items-center gap-3 p-3 rounded-xl border border-border bg-muted/20"
                >
                  <label
                    className={cn(
                      "relative w-12 h-12 rounded-full border border-border bg-muted flex items-center justify-center overflow-hidden shrink-0",
                      isEditable ? "cursor-pointer hover:opacity-85" : "cursor-default"
                    )}
                    title={isEditable ? "Ganti foto sutradara" : dir.name}
                  >
                    {dir.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={dir.photoUrl}
                        alt={dir.name || `Sutradara ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
                    )}
                    {isEditable && (
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handlePersonPhotoChange("directors", dir.id, e.target.files?.[0])
                        }
                      />
                    )}
                  </label>
                  <div className="flex-1 min-w-0">
                    <input
                      type="text"
                      disabled={!isEditable}
                      value={dir.name}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          directors: p.directors.map((item) =>
                            item.id === dir.id ? { ...item, name: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder={`Nama Sutradara ${idx + 1}`}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm text-foreground disabled:bg-muted/50 disabled:text-muted-foreground disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand/30"
                    />
                  </div>
                  {isEditable && formData.directors.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((p) => ({
                          ...p,
                          directors: p.directors.filter((item) => item.id !== dir.id),
                        }))
                      }
                      className="p-1.5 text-muted-foreground hover:text-rose-600 transition-colors"
                      aria-label="Hapus sutradara"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Produser dengan Foto */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground">
                Produser
              </span>
              {isEditable && (
                <button
                  type="button"
                  onClick={() =>
                    setFormData((p) => ({
                      ...p,
                      producers: [
                        ...p.producers,
                        { id: `prod-${Date.now()}`, name: "", photoUrl: "" },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Tambah Produser</span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {formData.producers.map((prod, idx) => (
                <div
                  key={prod.id}
                  className="flex items-center gap-3 p-3 rounded-xl border border-border bg-muted/20"
                >
                  <label
                    className={cn(
                      "relative w-12 h-12 rounded-full border border-border bg-muted flex items-center justify-center overflow-hidden shrink-0",
                      isEditable ? "cursor-pointer hover:opacity-85" : "cursor-default"
                    )}
                    title={isEditable ? "Ganti foto produser" : prod.name}
                  >
                    {prod.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={prod.photoUrl}
                        alt={prod.name || `Produser ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
                    )}
                    {isEditable && (
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handlePersonPhotoChange("producers", prod.id, e.target.files?.[0])
                        }
                      />
                    )}
                  </label>
                  <div className="flex-1 min-w-0">
                    <input
                      type="text"
                      disabled={!isEditable}
                      value={prod.name}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          producers: p.producers.map((item) =>
                            item.id === prod.id ? { ...item, name: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder={`Nama Produser ${idx + 1}`}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm text-foreground disabled:bg-muted/50 disabled:text-muted-foreground disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand/30"
                    />
                  </div>
                  {isEditable && formData.producers.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((p) => ({
                          ...p,
                          producers: p.producers.filter((item) => item.id !== prod.id),
                        }))
                      }
                      className="p-1.5 text-muted-foreground hover:text-rose-600 transition-colors"
                      aria-label="Hapus produser"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Aktor / Pemeran dengan Foto */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground">
                Aktor / Pemeran
              </span>
              {isEditable && (
                <button
                  type="button"
                  onClick={() =>
                    setFormData((p) => ({
                      ...p,
                      actors: [
                        ...p.actors,
                        { id: `act-${Date.now()}`, name: "", role: "", photoUrl: "" },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Tambah Aktor</span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {formData.actors.map((actor, idx) => (
                <div
                  key={actor.id}
                  className="flex items-center gap-3 p-3 rounded-xl border border-border bg-muted/20"
                >
                  <label
                    className={cn(
                      "relative w-12 h-12 rounded-full border border-border bg-muted flex items-center justify-center overflow-hidden shrink-0",
                      isEditable ? "cursor-pointer hover:opacity-85" : "cursor-default"
                    )}
                    title={isEditable ? "Ganti foto aktor" : actor.name}
                  >
                    {actor.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={actor.photoUrl}
                        alt={actor.name || `Aktor ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
                    )}
                    {isEditable && (
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handlePersonPhotoChange("actors", actor.id, e.target.files?.[0])
                        }
                      />
                    )}
                  </label>
                  <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      disabled={!isEditable}
                      value={actor.name}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          actors: p.actors.map((item) =>
                            item.id === actor.id ? { ...item, name: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder={`Nama Aktor ${idx + 1}`}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm text-foreground disabled:bg-muted/50 disabled:text-muted-foreground disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand/30"
                    />
                    <input
                      type="text"
                      disabled={!isEditable}
                      value={actor.role}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          actors: p.actors.map((item) =>
                            item.id === actor.id ? { ...item, role: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="Peran"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm text-foreground disabled:bg-muted/50 disabled:text-muted-foreground disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand/30"
                    />
                  </div>
                  {isEditable && formData.actors.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((p) => ({
                          ...p,
                          actors: p.actors.filter((item) => item.id !== actor.id),
                        }))
                      }
                      className="p-1.5 text-muted-foreground hover:text-rose-600 transition-colors"
                      aria-label="Hapus aktor"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className="space-y-1.5">
              <label htmlFor="detail-kontributor-name" className="text-xs font-semibold text-foreground">
                Nama Kontributor <span className="text-muted-foreground font-normal">(dari Profil)</span>
              </label>
              <input
                id="detail-kontributor-name"
                type="text"
                disabled
                value={kontributorName}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-muted/50 text-sm text-muted-foreground cursor-not-allowed"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="detail-kontributor-wa" className="text-xs font-semibold text-foreground">
                WhatsApp Kontributor <span className="text-muted-foreground font-normal">(dari Profil)</span>
              </label>
              <input
                id="detail-kontributor-wa"
                type="tel"
                disabled
                value={kontributorWhatsapp}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-muted/50 text-sm text-muted-foreground cursor-not-allowed"
              />
            </div>
          </div>
        </div>

        {/* Bagian 3: Berkas (Link Google Drive Film Full & Trailer + Poster) */}
        <div className="space-y-4 border-t border-border pt-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            3. Berkas Film &amp; Poster
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5 md:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="detail-drive" className="text-xs font-semibold text-foreground">
                  Tautan Google Drive (Film Full &amp; Trailer)
                </label>
                {formData.driveUrl && (
                  <a
                    href={formData.driveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                  >
                    <span>Buka Drive</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
              <div className="relative">
                <Link2 className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  id="detail-drive"
                  type="url"
                  disabled={!isEditable}
                  value={formData.driveUrl}
                  onChange={(e) => setFormData((p) => ({ ...p, driveUrl: e.target.value }))}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground disabled:bg-muted/50 disabled:text-muted-foreground disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
              </div>
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-xs font-semibold text-foreground block">
                Poster Film
              </label>

              <div className="flex flex-col sm:flex-row items-start gap-4 rounded-2xl border border-border bg-muted/25 p-4">
                {/* Preview Poster */}
                <div className="w-28 sm:w-32 aspect-[2/3] rounded-xl overflow-hidden border border-border bg-muted shrink-0 shadow-sm flex items-center justify-center">
                  {formData.posterPreviewUrl && !posterLoadError ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={getMediaUrl(formData.posterPreviewUrl)}
                      alt={`Poster ${formData.title}`}
                      onError={() => {
                        setPosterLoadError(true);
                        setPosterError(
                          "Poster sudah tersimpan, tetapi preview gambar gagal dimuat di browser."
                        );
                      }}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center p-2 gap-1 text-muted-foreground">
                      <Film className="w-6 h-6 opacity-50" />
                      <span className="text-[10px] font-medium">
                        {posterLoadError ? "Gagal muat preview" : "Belum ada poster"}
                      </span>
                    </div>
                  )}
                </div>

                {/* Info & Upload Ganti Poster saat Revisi */}
                <div className="flex-1 min-w-0 flex flex-col justify-between gap-3 w-full">
                  <div>
                    <p className="text-sm font-semibold text-foreground truncate">
                      {uploadingPoster ? "Mengunggah poster ke server..." : formData.posterFileName}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Format JPG, PNG, atau WebP · Rasio portrait 2:3 (maks. 20 MB)
                    </p>
                  </div>

                  {posterError && (
                    <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{posterError}</span>
                    </div>
                  )}

                  {isEditable && (
                    <>
                      <input
                        ref={posterInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handlePosterChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={uploadingPoster}
                        onClick={() => posterInputRef.current?.click()}
                        className="border-2 border-dashed border-border hover:border-brand/60 rounded-xl p-4 bg-background hover:bg-sky-50/40 dark:hover:bg-sky-950/20 flex flex-col items-center justify-center text-center gap-1.5 transition-colors w-full disabled:opacity-50"
                      >
                        <UploadCloud className="w-5 h-5 text-brand" aria-hidden="true" />
                        <span className="text-xs font-semibold text-foreground">
                          {uploadingPoster ? "Sedang mengunggah poster..." : "Klik untuk mengganti gambar poster"}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          JPG, PNG, atau WebP, maks. 20 MB
                        </span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tombol Ajukan Ulang (HANYA muncul saat status Perlu Revisi) */}
        {isEditable && (
          <div className="pt-4 border-t border-border flex justify-end">
            <button
              type="submit"
              disabled={uploadingPoster || submittingResubmit}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-50"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{submittingResubmit ? "Mengirim Revisi..." : "Ajukan Ulang"}</span>
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
