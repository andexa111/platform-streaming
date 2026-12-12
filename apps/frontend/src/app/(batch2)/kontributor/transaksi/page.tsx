"use client";

import React from "react";
import { TransactionHistorySection } from "@/components/portal/TransactionHistorySection";

export default function KontributorTransaksiPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-foreground">
          Riwayat Transaksi
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Pantau status pembayaran aktivasi akun dan penambahan kuota film Anda.
        </p>
      </div>

      <TransactionHistorySection portal="kontributor" />
    </div>
  );
}
