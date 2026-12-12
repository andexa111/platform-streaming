"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { KuratorSidebar } from "@/components/portal/KuratorSidebar";

export default function KuratorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAuthPage = pathname === "/kurator/login";

  if (isAuthPage) {
    return <main className="min-h-screen bg-background">{children}</main>;
  }

  return (
    <div className="min-h-screen bg-background flex">
      <KuratorSidebar />
      <main className="flex-1 p-6 md:p-8">{children}</main>
    </div>
  );
}
