import { create } from 'zustand';
import Cookies from 'js-cookie';
import { PortalAccountStatus, PortalRole, PortalUser } from '@/types/portal';

const PORTAL_TOKEN_KEY = 'portal_token';

interface PortalAuthState {
  user: PortalUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  previewStatus: PortalAccountStatus;
  setPreviewStatus: (status: PortalAccountStatus) => void;
  setPortalAuth: (user: PortalUser, token: string) => void;
  updatePortalUser: (partial: Partial<PortalUser>) => void;
  logoutPortal: () => void;
  getDashboardBasePath: (role?: PortalRole) => string;
}

export const usePortalAuthStore = create<PortalAuthState>((set, get) => ({
  user: null,
  isAuthenticated: !!Cookies.get(PORTAL_TOKEN_KEY),
  isLoading: false,
  previewStatus: 'unlocked',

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

  logoutPortal: () => {
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
    const cookieOptions: Cookies.CookieAttributes = { path: '/' };
    if (hostname.endsWith('sinea.id')) {
      cookieOptions.domain = '.sinea.id';
    }
    Cookies.remove(PORTAL_TOKEN_KEY, cookieOptions);
    set({ user: null, isAuthenticated: false, isLoading: false });
  },

  getDashboardBasePath: (role) => {
    const activeRole = role ?? get().user?.role;
    if (activeRole === 'kontributor') return '/kontributor';
    if (activeRole === 'kurator') return '/kurator';
    return '/peserta';
  },
}));
