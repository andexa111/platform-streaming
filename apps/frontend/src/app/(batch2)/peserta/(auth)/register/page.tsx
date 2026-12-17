"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerSchema, RegisterInput } from "@lalakon/shared";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { api } from "@/lib/api";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/Input";
import { PortalPatternBg } from "@/components/portal/PortalPatternBg";

// Endpoint registrasi khusus Peserta FFAB (sesuaikan dengan backend jika berbeda)
const PESERTA_REGISTER_ENDPOINT = "/peserta/auth/register";

export default function PesertaRegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [agreedTerms, setAgreedTerms] = useState(false);

  const router = useRouter();
  const { isAuthenticated, user } = usePortalAuthStore();

  const isPeserta = user?.role === "peserta_umum" || user?.role === "peserta_pelajar";

  useEffect(() => {
    if (isAuthenticated && isPeserta) {
      router.replace("/peserta/dashboard");
    }
  }, [isAuthenticated, isPeserta, router]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
  });

  if (isAuthenticated && isPeserta) return null;

  const onSubmit = async (data: RegisterInput) => {
    if (!agreedTerms) {
      setError("Anda wajib menyetujui Terms & Conditions dan Privacy Policy.");
      return;
    }
    try {
      setError(null);
      setSuccess(null);

      const { confirmPassword, ...payload } = data;
      await api.post(PESERTA_REGISTER_ENDPOINT, payload);

      setSuccess("Pendaftaran berhasil! Mengalihkan ke halaman login...");

      setTimeout(() => {
        router.push("/peserta/login");
      }, 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || "Registrasi gagal. Email mungkin sudah terdaftar.");
    }
  };

  return (
    <div className="relative min-h-screen bg-background text-foreground flex flex-col justify-center items-center px-5 py-12 overflow-hidden">
      <PortalPatternBg />

      <div className="relative z-10 w-full max-w-[440px] space-y-6">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <Link href="/deskripsi" className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali</span>
          </Link>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/SINEA - Logo Horisontal.webp?v=3" alt="SINEA" className="h-8 w-auto object-contain dark:brightness-[1.5]" />
        </div>

        {/* Main Card */}
        <div className="rounded-2xl border border-border bg-card shadow-xl overflow-hidden">
          {/* Top Accent Line */}
          <div className="h-1.5 w-full" />

          <div className="p-7 sm:p-9 space-y-6">
            {/* Header */}
            <div className="space-y-2">
              <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight uppercase text-peserta text-center">Daftar Akun Peserta</h1>
            </div>

            {error && <div className="p-3 bg-red-500/10 text-red-500 rounded-xl text-xs font-medium border border-red-500/20">{error}</div>}

            {success && <div className="p-3 bg-emerald-500/10 text-emerald-500 rounded-xl text-xs font-medium border border-emerald-500/20">{success}</div>}

            {/* Form */}
            <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
              <div className="space-y-2">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Nama Lengkap</label>
                <Input type="text" placeholder="Masukkan nama lengkap Anda" className="bg-muted/40 border-border text-foreground focus:bg-muted/60 placeholder:text-muted-foreground/50 h-11 rounded-xl" {...register("name")} />
                {errors.name && <p className="text-[11px] text-red-500">{errors.name.message}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Alamat Email</label>
                <Input type="email" placeholder="email@contoh.com" className="bg-muted/40 border-border text-foreground focus:bg-muted/60 placeholder:text-muted-foreground/50 h-11 rounded-xl" {...register("email")} />
                {errors.email && <p className="text-[11px] text-red-500">{errors.email.message}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Kata Sandi</label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder="Buat kata sandi Anda"
                    className="bg-muted/40 border-border text-foreground focus:bg-muted/60 placeholder:text-muted-foreground/50 h-11 rounded-xl pr-11"
                    {...register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && <p className="text-[11px] text-red-500">{errors.password.message}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Konfirmasi Kata Sandi</label>
                <div className="relative">
                  <Input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Konfirmasi kata sandi Anda"
                    className="bg-muted/40 border-border text-foreground focus:bg-muted/60 placeholder:text-muted-foreground/50 h-11 rounded-xl pr-11"
                    {...register("confirmPassword")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? "Sembunyikan konfirmasi kata sandi" : "Lihat konfirmasi kata sandi"}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.confirmPassword && <p className="text-[11px] text-red-500">{errors.confirmPassword.message}</p>}
              </div>

              <div className="pt-1">
                <label className="flex items-start gap-2.5 cursor-pointer text-xs text-muted-foreground leading-relaxed">
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => {
                      setAgreedTerms(e.target.checked);
                      if (e.target.checked && error?.includes("Terms")) {
                        setError(null);
                      }
                    }}
                    className="mt-0.5 h-4 w-4 rounded border-border accent-peserta shrink-0"
                  />
                  <span>
                    Saya menyetujui{" "}
                    <Link
                      href="/terms"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-peserta hover:underline"
                    >
                      Terms &amp; Conditions
                    </Link>{" "}
                    dan{" "}
                    <Link
                      href="/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-peserta hover:underline"
                    >
                      Privacy Policy
                    </Link>
                    .
                  </span>
                </label>
              </div>

              <Button
                type="submit"
                disabled={isSubmitting || !!success}
                className="w-full h-11 rounded-xl bg-peserta hover:bg-peserta-dark text-white font-semibold text-sm mt-2 transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isSubmitting ? "Memproses..." : "Daftar Sekarang"}
              </Button>
            </form>

            {/* Divider */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-[10px] uppercase tracking-widest">
                <span className="bg-card px-4 text-muted-foreground font-bold">Atau</span>
              </div>
            </div>

            {/* Google Signup */}
            <Button
              type="button"
              variant="outline"
              className="w-full h-12 rounded-xl border-border bg-muted/50 text-foreground hover:bg-muted/70 hover:text-peserta hover:border-border/80 gap-3 font-semibold transition-all hover:scale-[1.02]"
              onClick={() => (window.location.href = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/auth/google?portal=peserta`)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
              </svg>
              Daftar dengan Google
            </Button>

            {/* Footer Links */}
            <div className="pt-4 border-t border-border space-y-2 text-center text-xs text-muted-foreground">
              <p>
                Sudah punya akun Peserta?{" "}
                <Link href="/peserta/login" className="font-semibold text-peserta hover:underline">
                  Masuk
                </Link>
              </p>
              <p>
                Ingin menayangkan film di SINEA?{" "}
                <Link href="/kontributor/register" className="font-medium text-foreground hover:underline">
                  Daftar sebagai Kontributor
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
