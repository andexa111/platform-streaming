'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Building2, Search } from 'lucide-react';
import { api, getMediaUrl } from '@/lib/api';
import { SAMPLE_PUBLIC_CONTRIBUTORS, sortContributorsAlphabetically, type PublicContributor } from '@/lib/contributors-data';

export default function ContributorsPage() {
  const [items, setItems] = useState<PublicContributor[]>(SAMPLE_PUBLIC_CONTRIBUTORS);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/contributors')
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setItems(res.data);
        }
      })
      .catch(() => {
        // Fallback data sample sampai endpoint publik /contributors tersedia di backend
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = sortContributorsAlphabetically(items);
    if (!q) return sorted;
    return sorted.filter((item) => item.name.toLowerCase().includes(q));
  }, [items, search]);

  return (
    <main className="min-h-screen bg-background text-foreground pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-border pb-8">
          <div className="space-y-2.5 max-w-2xl">
            <h1 className="text-3xl md:text-5xl font-bold tracking-tight">Kontributor SINEA</h1>
          </div>

          <div className="relative w-full md:w-80 shrink-0">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama kontributor..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full border border-border bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition-colors"
            />
          </div>
        </div>

        {/* Grid Kontributor A-Z */}
        {loading ? (
          <div className="py-20 flex justify-center">
            <div className="w-9 h-9 border-4 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="py-20 text-center rounded-2xl border border-dashed border-border bg-card/40 space-y-2">
            <p className="text-base font-semibold text-foreground">Kontributor tidak ditemukan</p>
            <p className="text-sm text-muted-foreground">Coba ubah kata kunci pencarian Anda.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredItems.map((contributor) => (
              <Link
                key={contributor.id}
                href={`/contributors/${encodeURIComponent(contributor.id)}`}
                className="group bg-card border border-border rounded-2xl p-4 flex items-center gap-4 min-w-0 hover:border-brand/50 hover:shadow-lg hover:shadow-brand/10 transition-all duration-300"
              >
                <div className="w-14 h-14 rounded-xl border border-border bg-secondary/50 overflow-hidden shrink-0 flex items-center justify-center">
                  {contributor.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={getMediaUrl(contributor.logoUrl)} alt={contributor.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  ) : (
                    <Building2 className="w-6 h-6 text-muted-foreground" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm sm:text-base font-bold text-foreground group-hover:text-brand transition-colors truncate">{contributor.name}</h2>
                  <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">{contributor.films.length} film</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
