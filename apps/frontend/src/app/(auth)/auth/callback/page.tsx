"use client";

import React, { useEffect, useRef, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Cookies from "js-cookie";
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
  const portal = searchParams.get("portal");
  const errorParam = searchParams.get("error");
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [state, setState] = useState<"loading" | "pending" | "success" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const handledTokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (errorParam) {
      setErrorMessage(errorParam);
      setState("error");
      return;
    }

    if (isAuthenticated && !token) {
      window.location.replace("/home");
      return;
    }

    if (!token) {
      setState("error");
      return;
    }

    if (handledTokenRef.current === token) return;
    handledTokenRef.current = token;

    // Bersihkan cookie sesi lama agar tidak menimpa/konflik dengan token Google baru
    Cookies.remove("token", { path: "/" });
    Cookies.remove("portal_token", { path: "/" });
    if (typeof window !== "undefined" && window.location.hostname.endsWith("sinea.id")) {
      Cookies.remove("token", { path: "/", domain: ".sinea.id" });
      Cookies.remove("portal_token", { path: "/", domain: ".sinea.id" });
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
        const isPortalFlow =
          portal === "kontributor" ||
          portal === "peserta" ||
          role === "kontributor" ||
          role === "peserta_umum" ||
          role === "peserta_pelajar";

        if (isPortalFlow) {
          const portalRole =
            portal === "kontributor" || role === "kontributor"
              ? "kontributor"
              : role === "peserta_pelajar"
              ? "peserta_pelajar"
              : "peserta_umum";

          let portalStatus: "locked" | "waiting_payment" | "unlocked" = "locked";
          let submissionQuota = portalRole === "kontributor" ? 2 : 1;
          let onboardingStarted = false;
          let onboardingState: string | null = null;
          let fullNameFromProfile = profile.name;

          try {
            const onbRes = await api.get("/onboarding/status", {
              headers: { Authorization: `Bearer ${token}` },
            });
            const onb = onbRes.data;
            if (onb?.started) {
              onboardingStarted = true;
              onboardingState = onb.onboardingStatus;
              submissionQuota = onb.submissionQuota ?? submissionQuota;
              if (onb.fullName) fullNameFromProfile = onb.fullName;
              if (
                onb.onboardingStatus === "ACTIVE_UNLOCKED" ||
                onb.onboardingStatus === "PAID_FILLING_FORM" ||
                onb.onboardingStatus === "PENDING_FINAL_ACC"
              ) {
                portalStatus = "unlocked";
              } else if (onb.onboardingStatus === "APPROVED_FOR_PAYMENT") {
                portalStatus = "waiting_payment";
              } else {
                portalStatus = "locked";
              }
            }
          } catch {
            // Keep default locked state if onboarding status check fails
          }

          usePortalAuthStore.getState().setPortalAuth(
            {
              id: profile.id,
              name: fullNameFromProfile,
              email: profile.email,
              role: portalRole,
              status: portalStatus,
              submissionQuota,
              usedQuota: 0,
            },
            token
          );

          const base = portalRole === "kontributor" ? "/kontributor" : "/peserta";
          const dest =
            portalStatus === "unlocked"
              ? `${base}/dashboard`
              : `${base}/aktivasi${
                  !onboardingStarted
                    ? "?google=1"
                    : onboardingState === "APPROVED_FOR_PAYMENT"
                    ? "?tab=pembayaran"
                    : ""
                }`;
          window.location.replace(dest);
          return;
        }

        if (role === "kurator") {
          usePortalAuthStore.getState().setPortalAuth(
            {
              id: profile.id,
              name: profile.name,
              email: profile.email,
              role: "kurator",
              status: "unlocked",
              submissionQuota: 0,
              usedQuota: 0,
            },
            token
          );
          window.location.replace("/kurator/dashboard");
          return;
        }

        window.location.replace("/home");
      } catch (err: any) {
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          "Gagal memverifikasi sesi login.";
        setErrorMessage(msg);
        setState("error");
      }
    };

    authenticate();
  }, [token, status, portal, errorParam, isAuthenticated, setAuth]);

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
          <p className="text-sm text-muted-foreground">
            {errorMessage || "Token tidak valid atau terjadi kesalahan."}
          </p>
          <Button
            className="mt-4 h-12 px-8 rounded-xl bg-brand text-white font-bold"
            onClick={() => router.push(portal ? "/deskripsi" : "/login")}
          >
            {portal ? "Kembali ke Pilihan Jalur" : "Coba Login Lagi"}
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
