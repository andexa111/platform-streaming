import React from "react";

interface PortalPlaceholderProps {
  badge: string;
  title: string;
  description: string;
}

export function PortalPlaceholder({
  badge,
  title,
  description,
}: PortalPlaceholderProps) {
  return (
    <div className="max-w-4xl space-y-4">
      <div className="inline-flex items-center px-3 py-1 rounded-full bg-brand/10 text-brand text-xs font-bold uppercase tracking-wider">
        {badge}
      </div>
      <h1 className="text-2xl md:text-3xl font-bold text-foreground">{title}</h1>
      <p className="text-sm text-muted-foreground">{description}</p>
      <div className="p-6 rounded-2xl border border-dashed border-border bg-card/50 text-xs text-muted-foreground">
        Struktur halaman siap dikembangkan.
      </div>
    </div>
  );
}
