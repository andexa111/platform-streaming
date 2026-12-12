import React from "react";
import { cn } from "@/lib/utils";

interface PortalPatternBgProps {
  className?: string;
}

/**
 * Pattern geometris tipis untuk background halaman portal (Deskripsi, Kontributor, Peserta).
 */
export function PortalPatternBg({ className }: PortalPatternBgProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none select-none absolute inset-0 z-0 opacity-[0.045] dark:opacity-[0.04]",
        className
      )}
      style={{
        backgroundImage: "url('/patterns/portal-pattern.svg')",
        backgroundRepeat: "repeat",
        backgroundSize: "380px 380px",
      }}
    />
  );
}
