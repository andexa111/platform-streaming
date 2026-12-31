"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { FileText, Mail, MapPin, Phone } from "lucide-react";
import {
  SINEA_COMPANY,
  SINEA_LEGAL_UPDATED_EVENT,
  fetchSineaCompany,
  getSineaCompany,
  type SineaCompanyConfig,
} from "@/lib/legal-docs";
import { TorPdfModal } from "@/components/legal/TorPdfModal";

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

const platformLinks = [
  { href: "/public", label: "Beranda" },
  { href: "/movies", label: "Katalog Film" },
  { href: "/deskripsi", label: "Program & Pendaftaran" },
  { href: "/help", label: "Pusat Bantuan" },
];

const legalLinks = [
  { href: "/copyright", label: "Copyright" },
  { href: "/terms", label: "Terms & Conditions" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/refund-policy", label: "Refund Policy" },
  { href: "/payment-policy", label: "Payment Policy" },
];

function Footer() {
  const [torModalOpen, setTorModalOpen] = useState(false);
  const [company, setCompany] = useState<SineaCompanyConfig>({
    ...SINEA_COMPANY,
  });

  useEffect(() => {
    const sync = () => setCompany(getSineaCompany());
    sync();
    fetchSineaCompany().then((comp) => setCompany(comp));
    window.addEventListener(SINEA_LEGAL_UPDATED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SINEA_LEGAL_UPDATED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const whatsappUrl = `https://wa.me/${company.phone.replace(/^0/, "62")}?text=${encodeURIComponent(
    "Halo Sinea.id, saya ingin bertanya mengenai layanan Sinea.id."
  )}`;
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    company.address
  )}`;
  const instagramUrl = company.instagramUrl || SINEA_COMPANY.instagramUrl;

  return (
    <>
      <footer className="relative overflow-hidden border-t border-white/10 bg-[#0b1322] text-slate-200">
        {/* Subtle decorative background pattern */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: "url('/patterns/portal-pattern.svg')",
            backgroundSize: "320px 320px",
          }}
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#024D94]/20 via-transparent to-black/30" />

        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 pt-12 pb-8 md:pt-16 md:pb-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
            {/* Kolom 1: Brand, Penjelasan & Sosmed */}
            <div className="lg:col-span-4 space-y-5">
              <Link href="/public" className="inline-flex items-center gap-3">
                <span className="inline-flex items-center rounded-full bg-white px-3.5 py-1.5 shadow-sm">
                  <img src="/sinea-logo-horizontal.png" alt="Sinea.id" className="h-6 w-auto object-contain" />
                </span>
              </Link>

              <p className="text-sm text-slate-300/90 leading-relaxed max-w-sm">{company.shortDescription}</p>

              <div className="flex items-center gap-2.5 pt-1">
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram Sinea.id"
                  className="w-9 h-9 rounded-full border border-white/15 bg-white/5 hover:bg-white/15 hover:border-white/30 flex items-center justify-center text-slate-200 transition-colors"
                >
                  <InstagramIcon className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Kolom 2: Platform / Layanan */}
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-sm font-bold tracking-wide text-amber-300">Platform</h2>
              <ul className="space-y-2.5 text-sm">
                {platformLinks.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-slate-300 hover:text-white transition-colors">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Kolom 3: Legal & Kebijakan (+ ToR PDF paling bawah) */}
            <div className="lg:col-span-3 space-y-4">
              <h2 className="text-sm font-bold tracking-wide text-amber-300">Legal &amp; Kebijakan</h2>
              <ul className="space-y-2.5 text-sm">
                {legalLinks.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-slate-300 hover:text-white transition-colors">
                      {link.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <button type="button" onClick={() => setTorModalOpen(true)} className="inline-flex items-center gap-1.5 text-slate-300 hover:text-amber-300 transition-colors text-left">
                    <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Terms of Reference</span>
                  </button>
                </li>
              </ul>
            </div>

            {/* Kolom 4: Kontak & Identitas Bisnis */}
            <div className="lg:col-span-3 space-y-4">
              <h2 className="text-sm font-bold tracking-wide text-amber-300">Kontak</h2>
              <div className="space-y-4 text-sm">
                <a href={`mailto:${company.email}`} className="flex items-start gap-3 group">
                  <span className="w-9 h-9 rounded-lg border border-amber-300/30 bg-amber-300/10 flex items-center justify-center shrink-0 text-amber-300 group-hover:bg-amber-300/20 transition-colors">
                    <Mail className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-slate-400">Email Dukungan</span>
                    <span className="block text-slate-200 group-hover:text-white break-all">{company.email}</span>
                  </span>
                </a>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-3 group"
                >
                  <span className="w-9 h-9 rounded-lg border border-amber-300/30 bg-amber-300/10 flex items-center justify-center shrink-0 text-amber-300 group-hover:bg-amber-300/20 transition-colors">
                    <Phone className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-slate-400">WhatsApp / Telepon</span>
                    <span className="block text-slate-200 group-hover:text-white transition-colors">{company.phone}</span>
                  </span>
                </a>

                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-3 group"
                >
                  <span className="w-9 h-9 rounded-lg border border-amber-300/30 bg-amber-300/10 flex items-center justify-center shrink-0 text-amber-300 group-hover:bg-amber-300/20 transition-colors">
                    <MapPin className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-slate-400">{company.companyName}</span>
                    <span className="block text-xs text-slate-300 group-hover:text-white leading-relaxed transition-colors">{company.address}</span>
                  </span>
                </a>
              </div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="mt-10 pt-6 border-t border-white/10 text-center">
            <p className="text-xs text-slate-400">
              &copy; 2026 <span className="font-semibold text-white">{company.brandName}</span> &middot; {company.companyName}. All Rights Reserved.
            </p>
          </div>
        </div>
      </footer>

      <TorPdfModal open={torModalOpen} onClose={() => setTorModalOpen(false)} />
    </>
  );
}

export default Footer;
