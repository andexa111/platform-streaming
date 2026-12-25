"use client";

import React, { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { cn, slugifyFilmTitle } from "@/lib/utils";

interface ShareFilmButtonProps {
  movieId: string | number;
  title: string;
  className?: string;
  compact?: boolean;
}

/**
 * Reusable Share Film button that uses Web Share API when available
 * and falls back to copying the canonical /movies/[id] URL.
 */
export function ShareFilmButton({
  movieId,
  title,
  className,
  compact = false,
}: ShareFilmButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    if (typeof window === "undefined") return;
    const slug = slugifyFilmTitle(title);
    const shareUrl = `${window.location.origin}/movies/${slug || movieId}`;
    const shareText = `Tonton film "${title}" di Sinea.id`;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text: shareText, url: shareUrl });
        return;
      } catch (err: any) {
        if (err?.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = shareUrl;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }

    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      aria-label={`Bagikan film ${title}`}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 md:gap-2.5 rounded-full bg-card/60 hover:bg-card/90 backdrop-blur-md border border-border text-foreground font-bold transition-all hover:scale-105 active:scale-95",
        compact
          ? "px-3.5 py-2 text-xs"
          : "px-3 py-2 md:px-6 md:py-4 text-[10px] md:text-base",
        copied && "border-emerald-500/50 bg-emerald-500/15 text-emerald-500",
        className
      )}
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5 md:w-5 md:h-5 shrink-0" />
          <span>Link Disalin!</span>
        </>
      ) : (
        <>
          <Share2 className="w-3.5 h-3.5 md:w-5 md:h-5 shrink-0" />
          <span>Bagikan</span>
        </>
      )}
    </button>
  );
}

