"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Film,
  Upload,
  History,
  UserCheck,
  LogOut,
  ArrowLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { usePortalAuthStore } from "@/lib/portal-auth-store";

interface PortalSidebarProps {
  basePath: "/kontributor" | "/peserta";
  title: string;
  subtitle: string;
}

export function PortalSidebar({ basePath, title, subtitle }: PortalSidebarProps) {
  const pathname = usePathname();
  const { logoutPortal } = usePortalAuthStore();
  const isPeserta = basePath === "/peserta";

  const navItems = [
    { label: "Dashboard", href: `${basePath}/dashboard`, icon: LayoutDashboard },
    { label: "My Film", href: `${basePath}/my-film`, icon: Film },
    { label: "Submit Film", href: `${basePath}/submit`, icon: Upload },
    { label: "History", href: `${basePath}/history`, icon: History },
    { label: "Profile & Status", href: `${basePath}/profile`, icon: UserCheck },
  ];

  return (
    <aside className="w-64 shrink-0 border-r border-border bg-card min-h-screen flex flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="px-3 py-2 border-b border-border pb-4">
          <p
            className={cn(
              "text-xs font-bold uppercase tracking-widest",
              isPeserta ? "text-peserta" : "text-brand"
            )}
          >
            {subtitle}
          </p>
          <h2 className="text-lg font-bold text-foreground mt-1">{title}</h2>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
                  isActive
                    ? isPeserta
                      ? "bg-peserta text-white"
                      : "bg-brand text-white"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 pt-4 border-t border-border">
        <Link
          href="/deskripsi"
          className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Halaman Pengenalan</span>
        </Link>
        <button
          type="button"
          onClick={() => logoutPortal()}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-red-500 hover:bg-red-500/10 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar Akun</span>
        </button>
      </div>
    </aside>
  );
}
