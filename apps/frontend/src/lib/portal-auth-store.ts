import { create } from 'zustand';
import Cookies from 'js-cookie';
import { PortalAccountStatus, PortalRole, PortalUser } from '@/types/portal';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';

const PORTAL_TOKEN_KEY = 'portal_token';
const MAIN_TOKEN_KEY = 'token';

interface PortalAuthState {
  user: PortalUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  previewStatus: PortalAccountStatus;
  setPreviewStatus: (status: PortalAccountStatus) => void;
  setPortalAuth: (user: PortalUser, token: string) => void;
  updatePortalUser: (partial: Partial<PortalUser>) => void;
  hydratePortalAuth: () => Promise<void>;
  logoutPortal: () => void;
  getDashboardBasePath: (role?: PortalRole) => string;
}

export const usePortalAuthStore = create<PortalAuthState>((set, get) => ({
  user: null,
  isAuthenticated: !!(Cookies.get(PORTAL_TOKEN_KEY) || Cookies.get(MAIN_TOKEN_KEY)),
  isLoading: false,
  previewStatus: 'locked',

  setPreviewStatus: (status) => set({ previewStatus: status }),

  setPortalAuth: (user, token) => {
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
    const cookieOptions: Cookies.CookieAttributes = { path: '/' };
    if (hostname.endsWith('sinea.id')) {
      cookieOptions.domain = '.sinea.id';
    }
    Cookies.set(PORTAL_TOKEN_KEY, token, cookieOptions);
    set({ user, isAuthenticated: true, isLoading: false });
  },

  updatePortalUser: (partial) => {
    const current = get().user;
    if (!current) {
      if (partial.status) {
        set({ previewStatus: partial.status });
      }
      return;
    }
    set({ user: { ...current, ...partial } });
  },

  hydratePortalAuth: async () => {
    const hasToken = !!(Cookies.get(PORTAL_TOKEN_KEY) || Cookies.get(MAIN_TOKEN_KEY));
    if (!hasToken || get().isLoading) return;

    set({ isLoading: true });
    try {
      const [profRes, onbRes] = await Promise.all([
        api.get('/auth/profile'),
        api.get('/onboarding/status').catch(() => null),
      ]);
      const p = profRes.data;
      const onb = onbRes?.data;
      const cp = onb?.started ? onb : p?.creatorProfile;
      const rawRole = cp?.roleTarget || p?.role;

      if (
        rawRole === 'kontributor' ||
        rawRole === 'peserta_umum' ||
        rawRole === 'peserta_pelajar' ||
        rawRole === 'kurator'
      ) {
        const onboardingStatus = cp?.onboardingStatus;
        let status: PortalAccountStatus = 'locked';
        if (
          rawRole === 'kurator' ||
          onboardingStatus === 'ACTIVE_UNLOCKED' ||
          onboardingStatus === 'PAID_FILLING_FORM' ||
          onboardingStatus === 'PENDING_FINAL_ACC'
        ) {
          status = 'unlocked';
        } else if (onboardingStatus === 'APPROVED_FOR_PAYMENT') {
          status = 'waiting_payment';
        }

        const defaultQuota = rawRole === 'kontributor' ? 2 : 1;
        set({
          user: {
            id: p.id,
            name: cp?.fullName || p.name,
            email: p.email,
            phone: cp?.phone || undefined,
            schoolName: cp?.schoolName || undefined,
            productionHouseName: cp?.phName || undefined,
            role: rawRole,
            status,
            submissionQuota: (cp?.submissionQuota ?? defaultQuota) + (cp?.extraSlots ?? 0),
            usedQuota: cp?.usedQuota ?? p?.usedQuota ?? 0,
          },
          isAuthenticated: true,
          isLoading: false,
        });
        return;
      }
    } catch {
      // Ignore hydration errors (token expired handled by axios interceptor)
    }
    set({ isLoading: false });
  },

  logoutPortal: () => {
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
    const cookieOptions: Cookies.CookieAttributes = { path: '/' };
    Cookies.remove(PORTAL_TOKEN_KEY, cookieOptions);
    Cookies.remove(MAIN_TOKEN_KEY, cookieOptions);
    if (hostname.endsWith('sinea.id')) {
      Cookies.remove(PORTAL_TOKEN_KEY, { path: '/', domain: '.sinea.id' });
      Cookies.remove(MAIN_TOKEN_KEY, { path: '/', domain: '.sinea.id' });
    }
    try {
      useAuthStore.getState().logout();
    } catch {
      // ignore if main auth store is empty
    }
    set({ user: null, isAuthenticated: false, isLoading: false, previewStatus: 'locked' });
  },

  getDashboardBasePath: (role) => {
    const activeRole = role ?? get().user?.role;
    if (activeRole === 'kontributor') return '/kontributor';
    if (activeRole === 'kurator') return '/kurator';
    return '/peserta';
  },
}));
