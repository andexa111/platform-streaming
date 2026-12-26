import axios from 'axios';
import Cookies from 'js-cookie';

const RAW_API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

function getClientBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'sinea.id' || host === 'www.sinea.id') {
      return '/api';
    }
  }
  return RAW_API_URL;
}

const API_URL = getClientBaseUrl();

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

function isPortalPath(): boolean {
  if (typeof window === 'undefined') return false;
  const p = window.location.pathname;
  return (
    p.startsWith('/kontributor') ||
    p.startsWith('/peserta') ||
    p.startsWith('/kurator')
  );
}

// Request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const hasExplicitAuth =
      config.headers &&
      (config.headers.Authorization || (config.headers as any).authorization);
    const token = isPortalPath()
      ? Cookies.get('portal_token') || Cookies.get('token')
      : Cookies.get('token') || Cookies.get('portal_token');
    if (token && config.headers && !hasExplicitAuth) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (config.data instanceof FormData && config.headers) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear only the token belonging to the current area so admin and portal sessions do not wipe each other
      const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
      const cookieOptions: Cookies.CookieAttributes = { path: '/' };
      if (hostname.endsWith('sinea.id')) {
        cookieOptions.domain = '.sinea.id';
      }
      if (isPortalPath()) {
        Cookies.remove('portal_token', cookieOptions);
      } else {
        Cookies.remove('token', cookieOptions);
      }
    }
    return Promise.reject(error);
  }
);

export const getMediaUrl = (url: string | null | undefined): string => {
  if (!url) return '';
  // Return local frontend assets directly
  if (url.startsWith('/') && !url.startsWith('/uploads/')) {
    return url;
  }
  if (url.startsWith('/') || url.startsWith('uploads/')) {
    const cleanUrl = url.startsWith('/') ? url : `/${url}`;
    return `${API_URL}${cleanUrl}`;
  }
  if (url.includes('localhost:3001')) {
    return url.replace('http://localhost:3001', API_URL);
  }
  if (
    typeof window !== 'undefined' &&
    (window.location.hostname === 'sinea.id' || window.location.hostname === 'www.sinea.id') &&
    url.startsWith('https://api.sinea.id/')
  ) {
    return url.replace('https://api.sinea.id', '/api');
  }
  return url;
};
