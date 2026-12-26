"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { KontributorSidebar } from "@/components/kontributor/KontributorSidebar";
import { KontributorHeader } from "@/components/kontributor/KontributorHeader";
import { PortalLockGate } from "@/components/portal/PortalLockGate";
import { usePortalAuthStore } from "@/lib/portal-auth-store";

export default function KontributorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, hydratePortalAuth } = usePortalAuthStore();

  useEffect(() => {
    if (!user) {
      hydratePortalAuth();
    }
  }, [user, hydratePortalAuth]);
  const isAuthPage =
    pathname === "/kontributor/login" || pathname === "/kontributor/register";

  if (isAuthPage) {
    return <main className="min-h-screen bg-background">{children}</main>;
  }

  return (
    <div className="min-h-screen bg-[#F2F6FC] dark:bg-background text-foreground flex flex-col lg:flex-row">
      <KontributorSidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />
      <main className="flex-1 min-w-0 p-5 sm:p-6 lg:p-7 flex flex-col gap-6">
        <KontributorHeader
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={() => setSidebarCollapsed((v) => !v)}
          mobileMenuOpen={mobileMenuOpen}
          onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
        />
        <PortalLockGate portal="kontributor" sidebarCollapsed={sidebarCollapsed}>
          {children}
        </PortalLockGate>
      </main>
    </div>
  );
}
