"use client";
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import {
  ADMIN_NAV_GROUP_ICONS,
  NAV_LINKS,
  type AdminNavGroup,
  type AdminNavLink,
} from "@/config/navigation";
import { useAuthStore } from "@/lib/auth-store";
import { cn } from "@/lib/utils";
import { useReportStore } from "@/lib/report-store";

interface AdminSidebarProps {
  isOpen: boolean;
  isCollapsed: boolean;
  onClose: () => void;
  onToggleCollapse: () => void;
}

type NavEntry =
  | { kind: "link"; item: AdminNavLink }
  | { kind: "group"; name: AdminNavGroup; icon: string; items: AdminNavLink[] };

function isLinkActive(pathname: string, href: string): boolean {
  if (href === "/admin" || href === "/superadmin") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminSidebar({ isOpen, isCollapsed, onClose, onToggleCollapse }: AdminSidebarProps) {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const unreadCount = useReportStore((s) => s.unreadCount);

  // Pilih menu berdasarkan role user
  const links = user?.role === "superadmin" ? NAV_LINKS.adminSuper : NAV_LINKS.adminBasic;

  // Susun urutan top-level link & grup dropdown sesuai urutan config
  const navEntries = useMemo<NavEntry[]>(() => {
    const entries: NavEntry[] = [];
    const groupMap = new Map<AdminNavGroup, AdminNavLink[]>();

    for (const item of links) {
      if (!item.group) {
        entries.push({ kind: "link", item });
        continue;
      }
      let bucket = groupMap.get(item.group);
      if (!bucket) {
        bucket = [];
        groupMap.set(item.group, bucket);
        entries.push({
          kind: "group",
          name: item.group,
          icon: ADMIN_NAV_GROUP_ICONS[item.group],
          items: bucket,
        });
      }
      bucket.push(item);
    }
    return entries;
  }, [links]);

  // Buka otomatis grup yang berisi halaman aktif
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const entry of navEntries) {
      if (
        entry.kind === "group" &&
        entry.items.some((child) => isLinkActive(pathname, child.href))
      ) {
        initial[entry.name] = true;
      }
    }
    return initial;
  });

  useEffect(() => {
    for (const entry of navEntries) {
      if (
        entry.kind === "group" &&
        entry.items.some((child) => isLinkActive(pathname, child.href))
      ) {
        setOpenGroups((prev) => (prev[entry.name] ? prev : { ...prev, [entry.name]: true }));
      }
    }
  }, [pathname, navEntries]);

  const toggleGroup = (name: AdminNavGroup) => {
    setOpenGroups((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const closeOnMobile = () => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) onClose();
  };

  const [truncatedBubble, setTruncatedBubble] = useState<{
    text: string;
    top: number;
    left: number;
  } | null>(null);

  useEffect(() => {
    setTruncatedBubble(null);
  }, [pathname, isCollapsed]);

  const handleNavLinkEnter = (
    e: React.MouseEvent<HTMLAnchorElement>,
    name: string
  ) => {
    if (isCollapsed) return;
    const labelEl = e.currentTarget.querySelector("[data-nav-label]") as HTMLElement | null;
    if (labelEl && labelEl.scrollWidth > labelEl.clientWidth) {
      const rect = e.currentTarget.getBoundingClientRect();
      setTruncatedBubble({
        text: name,
        top: rect.top + rect.height / 2,
        left: rect.right + 10,
      });
    } else {
      setTruncatedBubble(null);
    }
  };

  const handleNavLinkLeave = () => {
    setTruncatedBubble(null);
  };

  const renderSingleLink = (link: AdminNavLink, nested = false) => {
    const active = isLinkActive(pathname, link.href);
    const isReportLink = link.href.includes("/reports");
    const hasReportUnread = isReportLink && unreadCount > 0;

    return (
      <Link
        key={link.href}
        href={link.href}
        className={cn(
          "relative flex items-center rounded-xl transition-all duration-200 group overflow-hidden",
          nested ? "h-10" : "h-11",
          active
            ? "bg-brand text-white font-semibold shadow-md shadow-brand/20"
            : "text-muted-foreground hover:text-foreground hover:bg-secondary/80",
          isCollapsed
            ? "justify-center px-0 w-12 h-11 mx-auto"
            : nested
              ? "gap-3 px-3.5"
              : "gap-3.5 px-4"
        )}
        onClick={closeOnMobile}
        onMouseEnter={(e) => handleNavLinkEnter(e, link.name)}
        onMouseLeave={handleNavLinkLeave}
        title={isCollapsed ? link.name : ""}
      >
        {active && !isCollapsed && !nested && (
          <div className="absolute left-0 w-1 h-6 bg-white rounded-r-full" />
        )}

        <div className="relative flex items-center justify-center">
          <Icon
            name={link.icon as any}
            className={cn(
              "transition-transform duration-200 flex-shrink-0",
              nested ? "w-4 h-4" : "w-5 h-5",
              active ? "text-white" : "text-brand/85 group-hover:text-brand group-hover:scale-105"
            )}
          />
          {isCollapsed && hasReportUnread && (
            <span className="absolute -top-2 -right-2.5 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-black flex items-center justify-center animate-pulse border-2 border-card shadow-md">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </div>

        {!isCollapsed && (
          <span
            className={cn(
              "tracking-wide leading-none flex items-center justify-between flex-1 truncate",
              nested ? "text-[13px]" : "text-sm font-medium"
            )}
          >
            <span data-nav-label className="truncate">{link.name}</span>
            {hasReportUnread && (
              <span className="ml-2 px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-black animate-pulse shadow-sm shadow-red-500/30 flex items-center gap-1 shrink-0">
                <Icon name="bell" className="w-2.5 h-2.5" />
                {unreadCount}
              </span>
            )}
          </span>
        )}
      </Link>
    );
  };

  return (
    <>
      {/* Mobile Overlay */}
      <div
        className={cn(
          "fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity duration-300 lg:hidden",
          isOpen ? "opacity-100 visible" : "opacity-0 invisible"
        )}
        onClick={onClose}
      />

      {/* Sidebar Container */}
      <aside
        className={cn(
          "fixed top-0 left-0 h-full bg-card border-r border-border shadow-xl z-50 transition-all duration-300 transform lg:translate-x-0 lg:static",
          isOpen ? "translate-x-0" : "-translate-x-full",
          isCollapsed ? "w-24" : "w-72"
        )}
      >
        <div className="flex flex-col h-full relative">
          {/* Collapse Toggle Button (Desktop Only) */}
          <button
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
            className="hidden lg:flex absolute -right-4 top-10 w-8 h-8 bg-blue-600 text-white rounded-full items-center justify-center shadow-lg hover:bg-blue-700 transition-all z-10"
          >
            <Icon
              name={isCollapsed ? "chevron-right" : "chevron-left"}
              className="w-5 h-5"
            />
          </button>

          <div className={cn("flex flex-col h-full p-5", isCollapsed ? "items-center px-3" : "")}>
            {/* Logo Section */}
            <div
              className={cn(
                "flex items-center justify-between mb-7 px-2 mt-1",
                isCollapsed ? "justify-center" : ""
              )}
            >
              {!isCollapsed ? (
                <Link href="/admin" className="flex items-center gap-3 group" onClick={onClose}>
                  <img
                    src="/SINEA - Logo Horisontal.webp?v=3"
                    alt="SINEA"
                    className="h-10 w-auto object-contain brightness-[1.6] contrast-[1.2] group-hover:scale-105 transition-transform"
                  />
                  <span className="px-2 py-0.5 rounded-md bg-brand/5 border border-brand/10 text-[10px] font-bold text-brand uppercase tracking-widest">
                    {user?.role === "superadmin" ? "Super" : "Admin"}
                  </span>
                </Link>
              ) : (
                <Link href="/admin" className="flex items-center justify-center w-full" onClick={onClose}>
                  <img
                    src="/SINEA - Logo Vertikal.webp?v=3"
                    alt="SINEA"
                    className="h-12 w-auto object-contain brightness-[1.6] contrast-[1.2] hover:scale-110 transition-transform"
                  />
                </Link>
              )}
              <button
                className="lg:hidden p-2 text-muted-foreground hover:text-foreground"
                onClick={onClose}
                aria-label="Tutup menu"
              >
                <Icon name="x" className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation Menu */}
            <nav className="flex-1 space-y-1.5 relative overflow-y-auto pr-1.5 sidebar-scrollbar">
              {isCollapsed
                ? links.map((link) => renderSingleLink(link, false))
                : navEntries.map((entry) => {
                    if (entry.kind === "link") {
                      return renderSingleLink(entry.item, false);
                    }

                    const isExpanded = Boolean(openGroups[entry.name]);
                    const hasActiveChild = entry.items.some((child) =>
                      isLinkActive(pathname, child.href)
                    );
                    const hasGroupUnread =
                      entry.items.some((child) => child.href.includes("/reports")) &&
                      unreadCount > 0;

                    return (
                      <div key={entry.name} className="space-y-1">
                        <button
                          type="button"
                          onClick={() => toggleGroup(entry.name)}
                          aria-expanded={isExpanded}
                          className={cn(
                            "w-full h-11 px-4 rounded-xl flex items-center justify-between gap-3 transition-all duration-200 group",
                            hasActiveChild
                              ? "bg-brand/10 text-foreground font-semibold"
                              : "text-muted-foreground hover:text-foreground hover:bg-secondary/70"
                          )}
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <Icon
                              name={entry.icon as any}
                              className={cn(
                                "w-5 h-5 flex-shrink-0 transition-transform duration-200",
                                hasActiveChild
                                  ? "text-brand"
                                  : "text-brand/85 group-hover:text-brand group-hover:scale-105"
                              )}
                            />
                            <span className="text-sm font-semibold tracking-wide truncate">
                              {entry.name}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {!isExpanded && hasGroupUnread && (
                              <span className="px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-black leading-none">
                                {unreadCount > 9 ? "9+" : unreadCount}
                              </span>
                            )}
                            <Icon
                              name="chevron-down"
                              className={cn(
                                "w-4 h-4 text-muted-foreground transition-transform duration-200",
                                isExpanded ? "rotate-180 text-brand" : ""
                              )}
                            />
                          </div>
                        </button>

                        {isExpanded && (
                          <div className="ml-6 pl-3 border-l border-border/80 space-y-1 py-0.5">
                            {entry.items.map((child) => renderSingleLink(child, true))}
                          </div>
                        )}
                      </div>
                    );
                  })}
            </nav>

            {/* Sidebar Footer */}
            <div className={cn("pt-4 mt-2 border-t border-border", isCollapsed ? "flex justify-center" : "")}>
              <Link
                href="/"
                className={cn(
                  "flex items-center bg-red-500 text-white hover:bg-red-600 rounded-xl transition-all group shadow-lg shadow-red-200/50",
                  isCollapsed ? "w-12 h-12 justify-center" : "gap-3 px-5 py-3"
                )}
                title={isCollapsed ? "Exit Dashboard" : ""}
              >
                <Icon name="logout" className="w-5 h-5 group-hover:scale-110 transition-transform" />
                {!isCollapsed && <span className="text-sm font-bold">Exit Dashboard</span>}
              </Link>
            </div>
          </div>
        </div>
      </aside>
      {/* Floating bubble khusus saat label menu sidebar terpotong (...) */}
      {truncatedBubble && (
        <div
          role="tooltip"
          style={{
            top: `${truncatedBubble.top}px`,
            left: `${truncatedBubble.left}px`,
          }}
          className="fixed -translate-y-1/2 z-[60] pointer-events-none px-3 py-1.5 rounded-lg bg-foreground text-background text-xs font-semibold shadow-xl whitespace-nowrap animate-in fade-in zoom-in-95 duration-150"
        >
          {truncatedBubble.text}
        </div>
      )}
    </>
  );
}
