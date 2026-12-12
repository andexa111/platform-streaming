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

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: !!Cookies.get('token'), // Initial state based on cookie presence
  isLoading: true, // Initially loading until checkAuth completes

  setAuth: (user, token) => {
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
    const cookieOptions: Cookies.CookieAttributes = { path: '/' };
    if (hostname.endsWith('sinea.id')) {
      cookieOptions.domain = '.sinea.id';
    }
    Cookies.set('token', token, cookieOptions);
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
    if (hostname.endsWith('sinea.id')) {
      cookieOptions.domain = '.sinea.id';
    }
    Cookies.remove('token', cookieOptions);
    useCoinStore.setState({ coins: 0, unlockedFilmIds: [], purchasedFilms: {} });
    set({ user: null, isAuthenticated: false, isLoading: false });
  },

  fetchProfile: async () => {
    try {
      const res = await api.get('/auth/profile');
      const user = res.data;
      if (user) {
        set({ user, isAuthenticated: true, isLoading: false });
        if (typeof user.coins === 'number') {
          useCoinStore.setState({ coins: user.coins });
        }
      }
      return user;
    } catch (error) {
      return null;
    }
  },

  checkAuth: async (fetchProfileFunc) => {
    const token = Cookies.get('token');
    if (!token) {
      set({ user: null, isAuthenticated: false, isLoading: false });
      return;
    }

    try {
      if (!get().user) {
        set({ isLoading: true });
      }
      const fetcher = fetchProfileFunc || get().fetchProfile;
      const user = await fetcher();
      if (user) {
        set({ user, isAuthenticated: true, isLoading: false });
      } else {
        throw new Error('User not found');
      }
    } catch (error) {
      const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
      const cookieOptions: Cookies.CookieAttributes = { path: '/' };
      if (hostname.endsWith('sinea.id')) {
        cookieOptions.domain = '.sinea.id';
      }
      Cookies.remove('token', cookieOptions);
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },
}));

