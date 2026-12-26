"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/lib/auth-store";
import { api } from "@/lib/api";

export function AuthStateProvider({ children }: { children: React.ReactNode }) {
  const checkAuth = useAuthStore((state) => state.checkAuth);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get("/auth/profile");
        return response.data;
      } catch (error: any) {
        if (!error?.response) {
          // Retry once on transient network / HTTP2 glitch
          await new Promise((r) => setTimeout(r, 350));
          try {
            const retryRes = await api.get("/auth/profile");
            return retryRes.data;
          } catch (retryErr: any) {
            if (retryErr?.response?.status === 401 || retryErr?.response?.status === 403) {
              throw retryErr;
            }
            return useAuthStore.getState().user;
          }
        }
        if (error?.response?.status === 401 || error?.response?.status === 403) {
          throw error;
        }
        return useAuthStore.getState().user;
      }
    };

    checkAuth(fetchProfile);
  }, [checkAuth]);

  return <>{children}</>;
}
