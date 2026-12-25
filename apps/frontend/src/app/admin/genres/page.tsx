"use client";

import React, { useState, useMemo, useEffect } from "react";
import { Icon } from "@/components/ui/Icon";
import { ButtonAction } from "@/components/ui/ButtonAction";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";

const colors = [
  "from-emerald-500/20 to-teal-500/20",
  "from-rose-500/20 to-pink-500/20",
  "from-blue-500/20 to-indigo-500/20",
  "from-amber-500/20 to-orange-500/20",
  "from-purple-500/20 to-fuchsia-500/20",
  "from-violet-500/20 to-purple-500/20",
  "from-cyan-500/20 to-blue-500/20",
  "from-neutral-500/20 to-slate-500/20"
];

const getGenreColor = (id: number) => {
  return colors[id % colors.length];
};

const Modal = ({ isOpen, onClose, title, children }: any) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-background/80 backdrop-blur-sm" onClick={onClose} />
      <div className="bg-card rounded-[2rem] w-full max-w-md shadow-2xl relative z-10 overflow-hidden animate-in zoom-in-95 duration-200 border border-border">
        <div className="p-8 border-b border-border flex items-center justify-between">
          <h3 className="text-xl font-black text-foreground uppercase italic">{title}</h3>
          <button onClick={onClose} className="p-2 hover:bg-secondary rounded-xl transition-colors">
            <Icon name="x" className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>
        <div className="p-8">{children}</div>
      </div>
    </div>
  );
};

export default function AdminGenresPage() {
  const [genres, setGenres] = useState<{ id: number; name: string; slug: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGenre, setEditingGenre] = useState<any>(null);
  const [genreName, setGenreName] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const fetchGenres = async () => {
    try {
      setLoading(true);
      const res = await api.get("/genre");
      setGenres(res.data || []);
    } catch (err) {
      console.error("Gagal mengambil data genre:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGenres();
  }, []);

  const filteredGenres = useMemo(() => {
    return genres.filter(g => g.name.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [genres, searchQuery]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!genreName.trim()) return;

    const slug = genreName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

    try {
      if (editingGenre) {
        await api.patch(`/genre/${editingGenre.id}`, { name: genreName, slug });
      } else {
        await api.post("/genre", { name: genreName, slug });
      }
      fetchGenres();
      setIsModalOpen(false);
    } catch (err: any) {
      console.error("Gagal menyimpan genre:", err);
      alert(err.response?.data?.message || "Gagal menyimpan genre");
    }
  };

  const handleOpenAdd = () => {
    setEditingGenre(null);
    setGenreName("");
    setIsModalOpen(true);
  };

  const handleOpenEdit = (genre: any) => {
    setEditingGenre(genre);
    setGenreName(genre.name);
    setIsModalOpen(true);
  };

  const handleDelete = async (genre: any) => {
    if (confirm(`Apakah Anda yakin ingin menghapus genre "${genre.name}"?`)) {
      try {
        await api.delete(`/genre/${genre.id}`);
        fetchGenres();
      } catch (err: any) {
        console.error("Gagal menghapus genre:", err);
        alert(err.response?.data?.message || "Gagal menghapus genre");
      }
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-black text-foreground tracking-tight uppercase italic">Kelola Genre</h1>
          <p className="text-muted-foreground text-sm font-medium">Tambah dan kelola genre film dengan mudah.</p>
        </div>
        <button 
          onClick={handleOpenAdd}
          className="flex items-center justify-center gap-2 px-6 py-3 bg-brand text-white rounded-xl font-bold hover:bg-brand-dark transition-all shadow-lg shadow-brand/20 active:scale-95 whitespace-nowrap"
        >
          <Icon name="tag" className="w-4 h-4" />
          <span className="uppercase tracking-widest text-xs font-black">Tambah Genre</span>
        </button>
      </div>

      {/* Toolbar */}
      <div className="relative max-w-md">
        <Icon name="search" className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input 
          type="text" 
          placeholder="Cari genre..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-11 pr-4 py-3 bg-card border border-border rounded-2xl text-sm focus:outline-none focus:border-brand shadow-sm transition-all text-foreground placeholder:text-muted-foreground"
        />
      </div>

      {/* Genre Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {/* Simple Add Card */}
        <button 
          onClick={handleOpenAdd}
          className="group border-2 border-dashed border-border rounded-[2rem] p-8 flex flex-col items-center justify-center gap-4 hover:border-brand/40 hover:bg-brand/5 transition-all text-muted-foreground hover:text-brand bg-card/50"
        >
          <div className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center group-hover:scale-110 transition-transform border border-border">
            <Icon name="plus" className="w-6 h-6" />
          </div>
          <span className="font-black uppercase tracking-widest text-[10px]">Add New Genre</span>
        </button>

        {loading ? (
          <div className="col-span-full py-12 flex flex-col items-center justify-center">
            <div className="w-8 h-8 rounded-full border-4 border-brand/30 border-t-brand animate-spin" />
            <p className="text-xs text-muted-foreground mt-2">Memuat data genre...</p>
          </div>
        ) : (
          filteredGenres.map((genre) => (
            <div 
              key={genre.id}
              className="group bg-card rounded-[2rem] border border-border p-8 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all relative overflow-hidden"
            >
              {/* Visual Accent */}
              <div className={cn("absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r", getGenreColor(genre.id))} />
              
              <div className="flex flex-col gap-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    <div className="bg-secondary w-14 h-14 rounded-2xl flex items-center justify-center border border-border shadow-inner">
                      <Icon name="tag" className="w-6 h-6 text-muted-foreground" />
                    </div>
                    <div className="space-y-1">
                      <h3 className={cn(
                        "font-black text-foreground group-hover:text-brand transition-all uppercase line-clamp-1",
                        genre.name.length > 12 ? "text-sm" : 
                        genre.name.length > 8 ? "text-base" : 
                        "text-xl"
                      )}>
                        {genre.name}
                      </h3>
                      <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                        Genre Aktif
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-2">
                  <ButtonAction 
                    onEdit={() => handleOpenEdit(genre)}
                    onDelete={() => handleDelete(genre)}
                    className="justify-between"
                  />
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal CRUD */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)}
        title={editingGenre ? `Edit Genre: ${editingGenre.name}` : "Tambah Genre Baru"}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Nama Genre</label>
            <input 
              autoFocus
              type="text" 
              placeholder="Contoh: Thriller, Action"
              value={genreName}
              onChange={(e) => setGenreName(e.target.value)}
              className="w-full px-5 py-4 bg-secondary border border-border rounded-2xl focus:outline-none focus:border-brand transition-all text-sm font-bold text-foreground placeholder:text-muted-foreground"
            />
          </div>
          
          <div className="flex gap-3 pt-2">
            <button 
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="flex-1 px-6 py-4 bg-secondary text-foreground rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-muted transition-all border border-border"
            >
              Batal
            </button>
            <button 
              type="submit"
              className="flex-1 px-6 py-4 bg-brand text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-brand/20 hover:scale-105 active:scale-95 transition-all"
            >
              {editingGenre ? "Simpan Perubahan" : "Simpan Genre"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
