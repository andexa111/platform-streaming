"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import AuthLayout from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/Icon";

function CallbackContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const status = searchParams.get("status");
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [state, setState] = useState<"loading" | "pending" | "success" | "error">("loading");
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    if (isAuthenticated && !token) {
      window.location.replace("/home");
      return;
    }

    if (!token) {
      setState("error");
      return;
    }

    // Token received — fetch profile and set auth
    const authenticate = async () => {
      try {
        const res = await api.get("/auth/profile", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const profile = res.data;
        setAuth(profile, token);
        setState("success");

        const role = profile?.role;
        if (role === "kontributor" || role === "peserta_umum" || role === "peserta_pelajar" || role === "kurator") {
          usePortalAuthStore.getState().setPortalAuth(
            {
              id: profile.id,
              name: profile.name,
              email: profile.email,
              role,
              status: "waiting_payment",
              submissionQuota: role === "kontributor" ? 2 : 1,
              usedQuota: 0,
            },
            token
          );
          const dest =
            role === "kontributor"
              ? "/kontributor/dashboard"
              : role === "kurator"
              ? "/kurator/dashboard"
              : "/peserta/dashboard";
          window.location.replace(dest);
          return;
        }

        window.location.replace("/home");
      } catch {
        setState("error");
      }
    };

    authenticate();
  }, [token, status, isAuthenticated, setAuth]);

  if (isAuthenticated && !token) return null;

  return (
    <div className="w-full max-w-[440px] mx-auto p-10 bg-card border border-border rounded-2xl shadow-2xl text-center space-y-6">
      {state === "loading" && (
        <>
          <div className="w-16 h-16 mx-auto border-4 border-brand border-t-transparent rounded-full animate-spin" />
          <h2 className="text-xl font-bold text-foreground">Memproses login...</h2>
        </>
      )}


      {state === "success" && (
        <>
          <div className="w-20 h-20 mx-auto bg-emerald-500/10 rounded-full flex items-center justify-center">
            <span className="text-4xl">✅</span>
          </div>
          <h2 className="text-2xl font-bold text-foreground">Login Berhasil!</h2>
          <p className="text-sm text-muted-foreground">Mengalihkan ke halaman utama...</p>
        </>
      )}

      {state === "error" && (
        <>
          <div className="w-20 h-20 mx-auto bg-red-500/10 rounded-full flex items-center justify-center">
            <Icon name="x" className="w-10 h-10 text-red-500" />
          </div>
          <h2 className="text-2xl font-bold text-foreground">Login Gagal</h2>
          <p className="text-sm text-muted-foreground">Token tidak valid atau terjadi kesalahan.</p>
          <Button
            className="mt-4 h-12 px-8 rounded-xl bg-brand text-white font-bold"
            onClick={() => router.push("/login")}
          >
            Coba Login Lagi
          </Button>
        </>
      )}
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <AuthLayout mode="login">
      <Suspense fallback={
        <div className="flex justify-center py-10">
          <div className="w-16 h-16 border-4 border-brand border-t-transparent rounded-full animate-spin" />
        </div>
      }>
        <CallbackContent />
      </Suspense>
    </AuthLayout>
  );
}
