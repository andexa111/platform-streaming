"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerSchema, RegisterInput } from "@lalakon/shared";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";

import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/Input";
import AuthLayout from "@/components/layout/AuthLayout";

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [agreedTerms, setAgreedTerms] = useState(false);

  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  React.useEffect(() => {
    if (isAuthenticated) {
      router.replace("/home");
    }
  }, [isAuthenticated, router]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
  });

  if (isAuthenticated) return null;

  const onSubmit = async (data: RegisterInput) => {
    if (!agreedTerms) {
      setError("Anda wajib menyetujui Terms & Conditions dan Privacy Policy.");
      return;
    }
    try {
      setError(null);
      setSuccess(null);

      const { confirmPassword, ...payload } = data;
      await api.post("/auth/register", payload);

      setSuccess("Pendaftaran berhasil! Mengalihkan ke halaman login...");

      // Optionally redirect to login after a few seconds
      setTimeout(() => {
        router.push("/login");
      }, 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || "Registrasi gagal. Email mungkin sudah terdaftar.");
    }
  };

  return (
    <AuthLayout mode="register">
      <div className="w-full max-w-[440px] mx-auto p-10 bg-card border border-border rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="space-y-2 mb-8">
          <h2 className="text-2xl font-bold text-foreground">Buat akun baru</h2>
          <p className="text-sm text-muted-foreground">Bergabunglah sekarang untuk menemukan berbagai film eksklusif pilihan.</p>
        </div>

        {error && <div className="p-3 mb-6 bg-red-500/10 text-red-500 rounded-xl text-xs font-medium border border-red-500/20">{error}</div>}

        {success && <div className="p-3 mb-6 bg-emerald-500/10 text-emerald-500 rounded-xl text-xs font-medium border border-emerald-500/20">{success}</div>}

        {/* Registration Form */}
        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-3">
            <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest ml-1">Nama Lengkap</label>
            <Input type="text" placeholder="Masukkan nama lengkap Anda" className="bg-muted/50 border-border text-foreground focus:bg-muted/70 placeholder:text-muted-foreground/50 h-12" {...register("name")} />
            {errors.name && <p className="text-[10px] text-red-500 ml-1">{errors.name.message}</p>}
          </div>

          <div className="space-y-3">
            <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest ml-1">Alamat Email</label>
            <Input type="email" placeholder="email@contoh.com" className="bg-muted/50 border-border text-foreground focus:bg-muted/70 placeholder:text-muted-foreground/50 h-12" {...register("email")} />
            {errors.email && <p className="text-[10px] text-red-500 ml-1">{errors.email.message}</p>}
          </div>

          <div className="space-y-3">
            <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest ml-1">Kata Sandi</label>
            <div className="relative group">
              <Input
                type={showPassword ? "text" : "password"}
                placeholder="Buat kata sandi Anda"
                className="bg-muted/50 border-border text-foreground focus:bg-muted/70 placeholder:text-muted-foreground/50 h-12 pr-12"
                {...register("password")}
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                <Icon name={showPassword ? "eye-off" : "eye"} className="w-4 h-4" />
              </button>
            </div>
            {errors.password && <p className="text-[10px] text-red-500 ml-1">{errors.password.message}</p>}
          </div>

          <div className="space-y-3">
            <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest ml-1">Konfirmasi Kata Sandi</label>
            <div className="relative group">
              <Input
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Konfirmasi kata sandi Anda"
                className="bg-muted/50 border-border text-foreground focus:bg-muted/70 placeholder:text-muted-foreground/50 h-12 pr-12"
                {...register("confirmPassword")}
              />
              <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                <Icon name={showConfirmPassword ? "eye-off" : "eye"} className="w-4 h-4" />
              </button>
            </div>
            {errors.confirmPassword && <p className="text-[10px] text-red-500 ml-1">{errors.confirmPassword.message}</p>}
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
                className="mt-0.5 h-4 w-4 rounded border-border accent-brand shrink-0"
              />
              <span>
                Saya menyetujui{" "}
                <Link
                  href="/terms"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-brand hover:underline"
                >
                  Terms &amp; Conditions
                </Link>{" "}
                dan{" "}
                <Link
                  href="/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-brand hover:underline"
                >
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
          </div>

          <Button
            disabled={isSubmitting || !!success}
            className="w-full h-12 rounded-xl bg-brand hover:brightness-110 text-white font-bold text-base mt-6 transition-all border-0 ring-0 hover:scale-[1.02] disabled:opacity-70 disabled:cursor-not-allowed"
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
          className="w-full h-12 rounded-xl border-border bg-muted/50 text-foreground hover:text-brand hover:bg-muted/70 hover:border-border/80 gap-3 font-semibold transition-all hover:scale-[1.02]"
          onClick={() => (window.location.href = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/auth/google`)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
            <path d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z" fill="#FBBC05" />
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
          </svg>
          Daftar dengan Google
        </Button>

        {/* Switch to Login */}
        <p className="text-center text-sm text-muted-foreground mt-8">
          Sudah punya akun?{" "}
          <Link href="/login" className="font-semibold text-brand hover:brightness-125 transition-colors">
            Masuk
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
