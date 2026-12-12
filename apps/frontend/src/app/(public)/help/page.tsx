"use client";

import React, { useEffect, useState } from "react";
import { Building2, ChevronDown, Clock, Mail, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/lib/auth-store";
import { Icon } from "@/components/ui/Icon";
import { api } from "@/lib/api";
import { HELP_FAQS, SINEA_COMPANY } from "@/lib/legal-docs";

export default function HelpPage() {
  const { user: authUser } = useAuthStore();

  const [name, setName] = useState(authUser?.name || "");
  const [email, setEmail] = useState(authUser?.email || "");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  useEffect(() => {
    if (authUser?.name && !name) setName(authUser.name);
    if (authUser?.email && !email) setEmail(authUser.email);
  }, [authUser, name, email]);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Nama wajib diisi.");
      return;
    }
    if (!email.trim()) {
      setError("Email wajib diisi.");
      return;
    }
    if (!message.trim()) {
      setError("Pesan tidak boleh kosong.");
      return;
    }

    setError("");
    setLoading(true);
    setSuccess(false);

    try {
      await api.post("/support", {
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
      });
      setSuccess(true);
      setMessage("");
    } catch (err: any) {
      console.error(err);
      setError(
        err?.response?.data?.message ||
          "Gagal mengirim laporan. Silakan coba lagi beberapa saat lagi."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-24 px-4 sm:px-6 max-w-4xl min-h-screen space-y-12">
      <div className="text-center">
        <h1 className="text-3xl md:text-4xl font-black text-foreground tracking-tight mb-4">
          Pusat Bantuan &amp; Hubungi Kami
        </h1>
        <p className="text-muted-foreground max-w-xl mx-auto text-sm md:text-base">
          Punya kendala pendaftaran, pembayaran, atau penayangan film? Hubungi tim
          dukungan kami atau cek pertanyaan yang sering diajukan di bawah ini.
        </p>
      </div>

      {/* Kontak & Identitas Bisnis */}
      <section
        aria-label="Kontak dan Identitas Bisnis"
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        <div className="bg-card/50 dark:bg-neutral-900/50 backdrop-blur-xl p-6 rounded-2xl border border-border space-y-3">
          <div className="flex items-center gap-2.5 text-foreground font-bold">
            <Building2 className="w-5 h-5 text-brand shrink-0" aria-hidden="true" />
            <span>Identitas Bisnis</span>
          </div>
          <p className="text-sm font-semibold text-foreground">
            {SINEA_COMPANY.companyName}
          </p>
          <p className="text-xs sm:text-sm text-muted-foreground flex items-start gap-2 leading-relaxed">
            <MapPin className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" aria-hidden="true" />
            <span>{SINEA_COMPANY.address}</span>
          </p>
        </div>

        <div className="bg-card/50 dark:bg-neutral-900/50 backdrop-blur-xl p-6 rounded-2xl border border-border space-y-3">
          <div className="flex items-center gap-2.5 text-foreground font-bold">
            <Phone className="w-5 h-5 text-brand shrink-0" aria-hidden="true" />
            <span>Kontak &amp; Jam Layanan</span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-2">
            <Mail className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden="true" />
            <a
              href={`mailto:${SINEA_COMPANY.email}`}
              className="text-brand hover:underline font-medium"
            >
              {SINEA_COMPANY.email}
            </a>
          </p>
          <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-2">
            <Phone className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden="true" />
            <span>WhatsApp / Telepon: {SINEA_COMPANY.phone}</span>
          </p>
          <p className="text-xs sm:text-sm text-muted-foreground flex items-start gap-2 leading-relaxed">
            <Clock className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" aria-hidden="true" />
            <span>{SINEA_COMPANY.hours}</span>
          </p>
        </div>
      </section>

      {/* Formulir Kontak */}
      <section
        aria-label="Formulir Kontak"
        className="bg-card/40 dark:bg-neutral-900/40 backdrop-blur-xl p-6 md:p-10 rounded-[2rem] border border-border shadow-2xl"
      >
        <h2 className="text-xl font-bold text-foreground mb-6">
          Kirim Pesan ke Tim Dukungan
        </h2>
        <form onSubmit={handleEmailSubmit} className="space-y-6">
          {success && (
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 rounded-2xl text-xs md:text-sm font-semibold flex items-center gap-2.5">
              <Icon name="check" className="w-5 h-5 shrink-0" />
              <span>
                Laporan Anda telah berhasil terkirim via email ke Sinea Support!
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2.5">
              <label
                htmlFor="help-name"
                className="block text-xs font-bold text-muted-foreground uppercase tracking-[0.2em] ml-1"
              >
                Nama
              </label>
              <input
                id="help-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Masukkan nama lengkap Anda"
                disabled={loading}
                className="w-full h-14 bg-background dark:bg-neutral-950/50 border border-border rounded-2xl text-foreground px-5 font-medium focus:border-brand/50 focus:ring-1 focus:ring-brand/20 transition-all outline-none"
              />
            </div>

            <div className="space-y-2.5">
              <label
                htmlFor="help-email"
                className="block text-xs font-bold text-muted-foreground uppercase tracking-[0.2em] ml-1"
              >
                Email
              </label>
              <input
                id="help-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                disabled={loading}
                className="w-full h-14 bg-background dark:bg-neutral-950/50 border border-border rounded-2xl text-foreground px-5 font-medium focus:border-brand/50 focus:ring-1 focus:ring-brand/20 transition-all outline-none"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <label
              htmlFor="help-message"
              className="block text-xs font-bold text-muted-foreground uppercase tracking-[0.2em] ml-1"
            >
              Pesan / Laporan
            </label>
            <textarea
              id="help-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tuliskan keluhan, pertanyaan, atau saran Anda di sini..."
              className="w-full min-h-[180px] bg-background dark:bg-neutral-950/50 border border-border rounded-2xl text-foreground focus:border-brand/50 focus:ring-1 focus:ring-brand/20 transition-all p-5 resize-y outline-none"
              disabled={loading}
            />
            {error && <p className="text-red-500 text-sm ml-1 mt-1">{error}</p>}
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              disabled={loading}
              className="w-full h-14 rounded-2xl bg-brand hover:bg-brand-dark text-white font-black uppercase tracking-widest shadow-lg shadow-brand/20 transition-all hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>{loading ? "Mengirim..." : "Kirim Pesan"}</span>
              {!loading && <Icon name="arrow-right" className="w-5 h-5" />}
            </Button>
          </div>
        </form>
      </section>

      {/* Pertanyaan yang Sering Diajukan (FAQ) */}
      <section aria-label="Pertanyaan yang Sering Diajukan" className="space-y-5">
        <div className="text-center md:text-left">
          <h2 className="text-2xl font-black text-foreground tracking-tight">
            Pertanyaan yang Sering Diajukan (FAQ)
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Jawaban cepat seputar menonton gratis, pendaftaran pembuat film,
            pembayaran, dan hak cipta.
          </p>
        </div>

        <div className="space-y-3">
          {HELP_FAQS.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={faq.question}
                className="rounded-2xl border border-border bg-card/40 dark:bg-neutral-900/40 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-sm sm:text-base text-foreground hover:bg-muted/40 transition-colors"
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 pt-1 text-sm text-muted-foreground leading-relaxed border-t border-border/50">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
