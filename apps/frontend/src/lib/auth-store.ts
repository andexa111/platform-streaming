import { create } from 'zustand';
import Cookies from 'js-cookie';
import { api } from './api';

export interface User {
  id: number;
  name: string;
  email: string;
  coins?: number;
  avatar_url?: string | null;
  role: 'guest' | 'user' | 'subscriber' | 'admin' | 'superadmin' | 'kontributor' | 'peserta_umum' | 'peserta_pelajar' | 'kurator';
  email_verified_at: string | null;
  ip?: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuth: (user: User, token: string) => void;
  logout: () => void;
  fetchProfile: () => Promise<User | null>;
  checkAuth: (fetchProfileFunc?: () => Promise<User | null>) => Promise<void>;
}

import { useCoinStore } from './coin-store';

const AUTH_USER_CACHE_KEY = 'sinea_auth_user';

function readCachedUser(): User | null {
  if (typeof window === 'undefined' || !(Cookies.get('token') || Cookies.get('portal_token'))) return null;
  try {
    const raw = window.sessionStorage.getItem(AUTH_USER_CACHE_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

function writeCachedUser(user: User | null) {
  if (typeof window === 'undefined') return;
  try {
    if (user) {
      window.sessionStorage.setItem(AUTH_USER_CACHE_KEY, JSON.stringify(user));
    } else {
      window.sessionStorage.removeItem(AUTH_USER_CACHE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: !!(Cookies.get('token') || Cookies.get('portal_token')), // Initial state based on cookie presence
  isLoading: true, // Initially loading until checkAuth completes

  setAuth: (user, token) => {
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
    const cookieOptions: Cookies.CookieAttributes = { path: '/' };
    if (hostname.endsWith('sinea.id')) {
      cookieOptions.domain = '.sinea.id';
    }
    Cookies.set('token', token, cookieOptions);
    writeCachedUser(user);
    set({ user, isAuthenticated: true, isLoading: false });
    useCoinStore.setState({
      coins: typeof user.coins === 'number' ? user.coins : 0,
      unlockedFilmIds: [],
      purchasedFilms: {},
    });
  },

  logout: () => {
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
    const cookieOptions: Cookies.CookieAttributes = { path: '/' };
    Cookies.remove('token', cookieOptions);
    Cookies.remove('portal_token', cookieOptions);
    if (hostname.endsWith('sinea.id')) {
      Cookies.remove('token', { path: '/', domain: '.sinea.id' });
      Cookies.remove('portal_token', { path: '/', domain: '.sinea.id' });
    }
    writeCachedUser(null);
    useCoinStore.setState({ coins: 0, unlockedFilmIds: [], purchasedFilms: {} });
    set({ user: null, isAuthenticated: false, isLoading: false });
  },

  fetchProfile: async () => {
    try {
      const res = await api.get('/auth/profile');
      const user = res.data;
      if (user) {
        writeCachedUser(user);
        set({ user, isAuthenticated: true, isLoading: false });
        if (typeof user.coins === 'number') {
          useCoinStore.setState({ coins: user.coins });
        }
      }
      return user;
    } catch (error: any) {
      if (error?.response?.status === 401) {
        throw error;
      }
      return get().user;
    }
  },

  checkAuth: async (fetchProfileFunc) => {
    const token = Cookies.get('token') || Cookies.get('portal_token');
    if (!token) {
      writeCachedUser(null);
      set({ user: null, isAuthenticated: false, isLoading: false });
      return;
    }

    const cached = readCachedUser();
    if (cached && !get().user) {
      set({ user: cached, isAuthenticated: true, isLoading: false });
    }

    try {
      if (!get().user) {
        set({ isLoading: true });
      }
      const fetcher = fetchProfileFunc || get().fetchProfile;
      const user = await fetcher();
      if (user) {
        writeCachedUser(user);
        set({ user, isAuthenticated: true, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch (error: any) {
      const status = error?.response?.status;
      if (status === 401 || status === 403) {
        const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
        const cookieOptions: Cookies.CookieAttributes = { path: '/' };
        if (hostname.endsWith('sinea.id')) {
          cookieOptions.domain = '.sinea.id';
        }
        Cookies.remove('token', cookieOptions);
        writeCachedUser(null);
        set({ user: null, isAuthenticated: false, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    }
  },
}));

