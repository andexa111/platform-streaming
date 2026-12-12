"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, FileText, X } from "lucide-react";
import {
  PAYMENT_FEES_TABLE,
  PAYMENT_INTRO,
  PAYMENT_SECTIONS,
  PAYMENT_STATUS_TABLE,
  PRIVACY_COLLECTED_TABLE,
  PRIVACY_INTRO,
  PRIVACY_SECTIONS,
  REFUND_INTRO,
  REFUND_SECTIONS,
  TERMS_INTRO,
  TERMS_SECTIONS,
  type LegalSection,
  type TableData,
} from "@/lib/legal-docs";

export type LegalDocKey = "terms" | "privacy" | "payment" | "refund";

interface LegalDocModalProps {
  docType: LegalDocKey | null;
  onClose: () => void;
  onConfirmRead?: () => void;
  requireScrollToBottom?: boolean;
}

const DOC_CONFIG: Record<
  LegalDocKey,
  {
    title: string;
    intro: string;
    sections: LegalSection[];
    tables?: Array<{ afterSectionIndex: number; data: TableData }>;
  }
> = {
  terms: {
    title: "Terms & Conditions",
    intro: TERMS_INTRO,
    sections: TERMS_SECTIONS,
  },
  privacy: {
    title: "Privacy Policy",
    intro: PRIVACY_INTRO,
    sections: PRIVACY_SECTIONS,
    tables: [{ afterSectionIndex: 0, data: PRIVACY_COLLECTED_TABLE }],
  },
  payment: {
    title: "Payment Policy",
    intro: PAYMENT_INTRO,
    sections: PAYMENT_SECTIONS,
    tables: [
      { afterSectionIndex: 1, data: PAYMENT_FEES_TABLE },
      { afterSectionIndex: 3, data: PAYMENT_STATUS_TABLE },
    ],
  },
  refund: {
    title: "Refund Policy",
    intro: REFUND_INTRO,
    sections: REFUND_SECTIONS,
  },
};

export function LegalDocModal({
  docType,
  onClose,
  onConfirmRead,
  requireScrollToBottom = false,
}: LegalDocModalProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [reachedBottom, setReachedBottom] = useState(false);

  useEffect(() => {
    if (!docType) return;
    setReachedBottom(!requireScrollToBottom);

    const checkInitialScroll = () => {
      const el = scrollContainerRef.current;
      if (!el) return;
      if (el.scrollHeight <= el.clientHeight + 24) {
        setReachedBottom(true);
      }
    };
    const timer = setTimeout(checkInitialScroll, 50);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [docType, onClose, requireScrollToBottom]);

  if (!docType) return null;

  const doc = DOC_CONFIG[docType];

  const handleScroll = () => {
    if (!requireScrollToBottom || reachedBottom) return;
    const el = scrollContainerRef.current;
    if (!el) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 24) {
      setReachedBottom(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-doc-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] bg-background border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-border bg-muted/40">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-peserta/10 text-peserta flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2
              id="legal-doc-modal-title"
              className="text-base sm:text-lg font-bold text-foreground truncate"
            >
              {doc.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={`Tutup ${doc.title}`}
            className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-5 py-5 space-y-5 text-sm"
        >
          <p className="text-foreground/90 leading-relaxed">{doc.intro}</p>

          {doc.sections.map((section, idx) => {
            const sectionTables =
              doc.tables?.filter((t) => t.afterSectionIndex === idx) ?? [];
            return (
              <div key={section.title} className="space-y-2">
                <h3 className="text-sm sm:text-base font-bold text-foreground">
                  {section.title}
                </h3>
                {section.paragraphs?.map((para, pIdx) => (
                  <p
                    key={pIdx}
                    className="text-muted-foreground leading-relaxed"
                  >
                    {para}
                  </p>
                ))}
                {sectionTables.map((tbl, tIdx) => (
                  <div
                    key={tIdx}
                    className="my-3 overflow-x-auto rounded-xl border border-border"
                  >
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-muted/60 border-b border-border">
                          {tbl.data.headers.map((h) => (
                            <th key={h} className="px-3 py-2 font-bold">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/70">
                        {tbl.data.rows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className="px-3 py-2 text-muted-foreground align-top"
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
                {section.bullets && (
                  <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground leading-relaxed">
                    {section.bullets.map((b, bIdx) => (
                      <li key={bIdx}>{b}</li>
                    ))}
                  </ul>
                )}
                {section.numbered && (
                  <ol className="list-decimal pl-5 space-y-1.5 text-muted-foreground leading-relaxed">
                    {section.numbered.map((n, nIdx) => (
                      <li key={nIdx}>{n}</li>
                    ))}
                  </ol>
                )}
              </div>
            );
          })}
        </div>

        <div className="px-5 py-3.5 border-t border-border bg-muted/30 flex flex-wrap items-center justify-between gap-3">
          {onConfirmRead ? (
            <>
              <p className="text-xs text-muted-foreground">
                {reachedBottom
                  ? "Dokumen selesai dibaca."
                  : "Scroll ke bawah untuk melanjutkan."}
              </p>
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs sm:text-sm font-semibold text-foreground transition-colors"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  disabled={!reachedBottom}
                  onClick={() => {
                    onConfirmRead();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Selesai</span>
                </button>
              </div>
            </>
          ) : (
            <div className="ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-xs sm:text-sm font-semibold transition-colors"
              >
                Tutup
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
