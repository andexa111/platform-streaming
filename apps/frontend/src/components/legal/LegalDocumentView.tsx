"use client";

import React, { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import {
  LegalSection,
  SINEA_COMPANY,
  SINEA_LEGAL_UPDATED_EVENT,
  TableData,
  getLegalOverrides,
  type EditableLegalSlug,
} from "@/lib/legal-docs";

function pathToLegalSlug(pathname: string): EditableLegalSlug | null {
  if (pathname.startsWith("/copyright")) return "copyright";
  if (pathname.startsWith("/terms")) return "terms";
  if (pathname.startsWith("/privacy")) return "privacy";
  if (pathname.startsWith("/refund-policy")) return "refund";
  if (pathname.startsWith("/payment-policy")) return "payment";
  return null;
}

interface LegalDocumentViewProps {
  title: string;
  subtitle: string;
  intro: string;
  sections: LegalSection[];
  tables?: Array<{
    afterSectionIndex: number;
    data: TableData;
    caption?: string;
  }>;
  showCompanyFooterBox?: boolean;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function LegalTable({ data, caption }: { data: TableData; caption?: string }) {
  return (
    <div className="my-6 overflow-x-auto rounded-xl border border-border bg-card/60">
      <table className="w-full text-left text-sm border-collapse">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-b border-border bg-muted/60">
            {data.headers.map((header) => (
              <th
                key={header}
                className="px-4 py-3 font-bold text-foreground whitespace-nowrap"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/70">
          {data.rows.map((row, rIdx) => (
            <tr key={rIdx} className="hover:bg-muted/30 transition-colors">
              {row.map((cell, cIdx) => (
                <td
                  key={cIdx}
                  className={`px-4 py-3 align-top text-muted-foreground leading-relaxed ${
                    cIdx === 0
                      ? "font-semibold text-foreground whitespace-nowrap"
                      : ""
                  }`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function LegalDocumentView({
  title,
  subtitle,
  intro: defaultIntro,
  sections: defaultSections,
  tables = [],
  showCompanyFooterBox = true,
}: LegalDocumentViewProps) {
  const pathname = usePathname();
  const legalSlug = pathToLegalSlug(pathname);
  const [intro, setIntro] = useState(defaultIntro);
  const [sections, setSections] = useState(defaultSections);

  useEffect(() => {
    const sync = () => {
      if (!legalSlug) return;
      const overrides = getLegalOverrides();
      const found = overrides[legalSlug];
      setIntro(found?.intro ?? defaultIntro);
      setSections(found?.sections ?? defaultSections);
    };
    sync();
    window.addEventListener(SINEA_LEGAL_UPDATED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SINEA_LEGAL_UPDATED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [legalSlug, defaultIntro, defaultSections]);

  const tocItems = useMemo(() => {
    const items = [
      { id: "pengantar", label: "Pengantar" },
      ...sections.map((section) => ({
        id: slugify(section.title),
        label: section.title,
      })),
    ];
    if (showCompanyFooterBox) {
      items.push({ id: "hubungi-kami", label: "Hubungi Kami" });
    }
    return items;
  }, [sections, showCompanyFooterBox]);

  const [activeId, setActiveId] = useState<string>(tocItems[0]?.id || "pengantar");

  useEffect(() => {
    const ids = tocItems.map((item) => item.id);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-110px 0px -65% 0px",
        threshold: 0.05,
      }
    );

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [tocItems]);

  const handleJump = (id: string) => {
    setActiveId(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Top Hero Banner (Midtrans-inspired navy/brand header with curved bottom edge) */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#01284d] via-[#023b73] to-[#024D94] text-white pt-28 pb-20 sm:pt-32 sm:pb-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage: "url('/patterns/portal-pattern.svg')",
            backgroundSize: "340px 340px",
          }}
        />
        <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-white mb-4">
            {title}
          </h1>
          <p className="text-sm sm:text-base text-slate-200/90 max-w-2xl leading-relaxed mb-3">
            {subtitle}
          </p>
          <p className="text-xs sm:text-sm text-sky-200/80 font-medium">
            Tanggal Efektif: {SINEA_COMPANY.lastUpdated}
          </p>
        </div>

        {/* Curved bottom transition matching reference */}
        <div
          aria-hidden="true"
          className="absolute bottom-0 left-0 right-0 h-10 sm:h-14 overflow-hidden leading-none"
        >
          <svg
            viewBox="0 0 1440 80"
            preserveAspectRatio="none"
            className="w-full h-full fill-background"
          >
            <path d="M0,32 C320,80 1120,0 1440,48 L1440,80 L0,80 Z" />
          </svg>
        </div>
      </header>

      {/* Main 2-Column Editorial Layout: Sticky Sidebar + Content */}
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-14">
        {/* Mobile Quick-Jump TOC */}
        <nav
          aria-label="Daftar isi dokumen"
          className="lg:hidden mb-8 -mx-1 px-1 overflow-x-auto pb-2"
        >
          <div className="flex items-center gap-2 w-max">
            {tocItems.map((item) => {
              const isActive = activeId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleJump(item.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors ${
                    isActive
                      ? "bg-[#024D94] text-white border-[#024D94]"
                      : "bg-card text-muted-foreground border-border hover:text-foreground"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>

        <div className="flex flex-col lg:flex-row gap-10 lg:gap-14 items-start">
          {/* Desktop Left Sticky Sidebar */}
          <aside className="hidden lg:block w-64 shrink-0 sticky top-24">
            <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-3 px-2">
              Daftar Isi
            </p>
            <nav aria-label="Navigasi bagian dokumen">
              <ul className="space-y-1 border-l border-border">
                {tocItems.map((item) => {
                  const isActive = activeId === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleJump(item.id)}
                        className={`w-full text-left pl-4 pr-2 py-1.5 text-xs uppercase tracking-wide transition-colors border-l-2 -ml-px ${
                          isActive
                            ? "border-[#0284c7] text-[#0284c7] dark:text-sky-400 dark:border-sky-400 font-bold"
                            : "border-transparent text-muted-foreground hover:text-foreground hover:border-border font-medium"
                        }`}
                      >
                        {item.label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </aside>

          {/* Right Editorial Content */}
          <main className="flex-1 min-w-0 max-w-3xl space-y-10">
            {/* Pengantar */}
            <section id="pengantar" className="scroll-mt-28 space-y-3">
              <h2 className="text-xl sm:text-2xl font-bold text-[#026AA7] dark:text-sky-400 tracking-tight uppercase">
                Pengantar
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {intro}
              </p>
            </section>

            {/* Sections */}
            {sections.map((section, idx) => {
              const sectionId = slugify(section.title);
              const sectionTables = tables.filter(
                (t) => t.afterSectionIndex === idx
              );

              return (
                <section
                  key={section.title}
                  id={sectionId}
                  className="scroll-mt-28 space-y-3.5"
                >
                  <h2 className="text-lg sm:text-xl font-bold text-[#026AA7] dark:text-sky-400 tracking-tight">
                    {section.title}
                  </h2>

                  {section.paragraphs?.map((para, pIdx) => (
                    <p
                      key={pIdx}
                      className="text-sm sm:text-base text-muted-foreground leading-relaxed"
                    >
                      {para}
                    </p>
                  ))}

                  {sectionTables.map((tbl, tIdx) => (
                    <LegalTable
                      key={tIdx}
                      data={tbl.data}
                      caption={tbl.caption}
                    />
                  ))}

                  {section.bullets && section.bullets.length > 0 && (
                    <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-muted-foreground leading-relaxed">
                      {section.bullets.map((item, bIdx) => (
                        <li key={bIdx}>{item}</li>
                      ))}
                    </ul>
                  )}

                  {section.numbered && section.numbered.length > 0 && (
                    <ol className="list-decimal pl-5 space-y-2 text-sm sm:text-base text-muted-foreground leading-relaxed">
                      {section.numbered.map((item, nIdx) => (
                        <li key={nIdx}>{item}</li>
                      ))}
                    </ol>
                  )}
                </section>
              );
            })}

            {/* Identitas Pengelola & Hubungi Kami */}
            {showCompanyFooterBox && (
              <section
                id="hubungi-kami"
                className="scroll-mt-28 pt-4 border-t border-border space-y-3"
              >
                <h2 className="text-lg sm:text-xl font-bold text-[#026AA7] dark:text-sky-400 tracking-tight">
                  Hubungi Kami
                </h2>
                <div className="p-5 sm:p-6 bg-card/60 rounded-2xl border border-border space-y-1.5">
                  <p className="text-sm font-bold text-foreground">
                    {SINEA_COMPANY.companyName}
                  </p>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    Alamat: {SINEA_COMPANY.address}
                  </p>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    Email:{" "}
                    <a
                      href={`mailto:${SINEA_COMPANY.email}`}
                      className="text-[#0284c7] dark:text-sky-400 hover:underline font-medium"
                    >
                      {SINEA_COMPANY.email}
                    </a>{" "}
                    | WhatsApp / Telepon: {SINEA_COMPANY.phone}
                  </p>
                  <p className="text-xs text-muted-foreground/80">
                    Jam Layanan: {SINEA_COMPANY.hours}
                  </p>
                </div>
              </section>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
