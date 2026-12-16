"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface TablePaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  pageSizeOptions?: number[];
  onPageSizeChange?: (size: number) => void;
  accent?: "peserta" | "brand";
  itemLabel?: string;
}

export function TablePagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  pageSizeOptions = [10, 15, 30, 50],
  onPageSizeChange,
  accent = "brand",
  itemLabel = "data",
}: TablePaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startItem = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, totalItems);

  const activeBtnClass =
    accent === "peserta"
      ? "bg-peserta text-white border-peserta"
      : "bg-brand text-white border-brand";

  const pages = Array.from({ length: totalPages }, (_, idx) => idx + 1);

  return (
    <div className="px-5 py-3.5 border-t border-border bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
      <div className="flex flex-wrap items-center gap-3">
        {onPageSizeChange && (
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Tampilkan</span>
            <select
              aria-label="Jumlah data per halaman"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="px-2 py-1 rounded-lg border border-border bg-card text-foreground font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}
        <p className="text-muted-foreground tabular-nums">
          {totalItems === 0
            ? `Menampilkan 0 ${itemLabel}`
            : `Menampilkan ${startItem}-${endItem} dari ${totalItems} ${itemLabel}`}
        </p>
      </div>

      <div className="flex items-center gap-1.5 self-end sm:self-auto">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          aria-label="Halaman sebelumnya"
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-border bg-card text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        </button>

        {pages.map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            aria-current={page === safePage ? "page" : undefined}
            className={cn(
              "inline-flex items-center justify-center min-w-[32px] h-8 px-2 rounded-lg border text-xs font-semibold tabular-nums transition-colors",
              page === safePage
                ? activeBtnClass
                : "border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            {page}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          aria-label="Halaman berikutnya"
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-border bg-card text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
