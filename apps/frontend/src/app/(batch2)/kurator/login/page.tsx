'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2, LogIn } from 'lucide-react';
import { api } from '@/lib/api';
import { KURATOR_ACCOUNTS, setActiveKuratorId } from '@/lib/kurator-store';
import { usePortalAuthStore } from '@/lib/portal-auth-store';

export default function KuratorLoginPage() {
  const router = useRouter();
  const { setPortalAuth, updatePortalUser } = usePortalAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Masukkan email dan kata sandi kurator terlebih dahulu.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/auth/login', {
        email: trimmedEmail,
        password,
      });

      const userData = res.data?.user;
      const token = res.data?.access_token || res.data?.accessToken;
      if (
        userData?.role &&
        userData.role !== 'kurator' &&
        userData.role !== 'admin' &&
        userData.role !== 'superadmin'
      ) {
        setError('Akun ini tidak memiliki akses panel Kurator.');
        setLoading(false);
        return;
      }

      const matched =
        KURATOR_ACCOUNTS.find((k) =>
          trimmedEmail.toLowerCase().includes(k.id.replace('-', ''))
        ) || KURATOR_ACCOUNTS[0];

      setActiveKuratorId(matched.id);
      const portalUser = {
        id: userData?.id || 101,
        name: userData?.name || matched.name,
        email: userData?.email || trimmedEmail,
        role: 'kurator' as const,
        status: 'unlocked' as const,
        submissionQuota: 0,
        usedQuota: 0,
      };

      if (token) {
        setPortalAuth(portalUser, token);
      } else {
        updatePortalUser(portalUser);
      }

      router.push('/kurator/dashboard');
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        setError('Email atau kata sandi kurator tidak sesuai.');
        setLoading(false);
        return;
      }

      // Fallback preview mode jika backend belum terhubung
      const matched = KURATOR_ACCOUNTS.find((k) => trimmedEmail.toLowerCase().includes(k.id.replace('-', ''))) || KURATOR_ACCOUNTS[0];

      setActiveKuratorId(matched.id);
      updatePortalUser({
        id: 101,
        name: matched.name,
        email: trimmedEmail,
        role: 'kurator',
        status: 'unlocked',
        submissionQuota: 0,
        usedQuota: 0,
      });

      router.push('/kurator/dashboard');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-background flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-5">
        <Link href="/home" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Kembali ke Beranda</span>
        </Link>

        <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-2 text-center">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">Masuk Kurator</h1>
            <p className="text-xs sm:text-sm text-muted-foreground">Gunakan akun kurator resmi untuk verifikasi peserta dan penilaian film.</p>
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="kurator-email" className="text-xs font-semibold text-foreground">
                Email Kurator
              </label>
              <input
                id="kurator-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="kurator@sinea.id"
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-peserta/30 focus:border-peserta"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="kurator-password" className="text-xs font-semibold text-foreground">
                Kata Sandi
              </label>
              <div className="relative">
                <input
                  id="kurator-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-peserta/30 focus:border-peserta"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Memproses...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span>Masuk ke Dashboard</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
