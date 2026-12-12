import React from "react";
import Link from "next/link";
import { CreditCard, Hourglass, ShieldCheck, Wallet } from "lucide-react";
import { PortalAccountStatus } from "@/types/portal";

interface AccountStatusBannerProps {
  status: PortalAccountStatus;
}

export function AccountStatusBanner({ status }: AccountStatusBannerProps) {
  if (status === "waiting_payment") {
    return (
      <section
        role="region"
        aria-label="Status Menunggu Pembayaran"
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#FFDCC3] dark:bg-[#4D2600]/50 border border-[#D97707]/30 px-6 py-4 text-[#6E3900] dark:text-[#FFDCC3] shadow-[0_12px_28px_-8px_rgba(144,77,0,0.14)]"
      >
        <div className="flex items-center gap-4 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-full bg-[#904D00] text-white flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-semibold">
              Menunggu Pembayaran
            </h2>
            <p className="text-xs sm:text-sm opacity-90">
              Selesaikan pembayaran aktivasi akun Kontributor Sinea untuk membuka
              fitur pengajuan film.
            </p>
          </div>
        </div>
        <Link
          href="/kontributor/aktivasi"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#904D00] text-white hover:opacity-90 transition-opacity shadow-sm shrink-0 text-xs sm:text-sm font-semibold"
        >
          <Wallet className="w-4 h-4" />
          <span>Bayar Rp500.000</span>
        </Link>
      </section>
    );
  }

  if (status === "locked") {
    return (
      <section
        role="region"
        aria-label="Status Locked Menunggu Verifikasi Admin"
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#F7EDFF] dark:bg-[#3F008E]/40 border border-[#A476FF]/30 px-6 py-4 text-[#5A00C6] dark:text-[#D2BBFF] shadow-[0_12px_28px_-8px_rgba(70,0,158,0.12)]"
      >
        <div className="flex items-center gap-4 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-full bg-[#46009E] text-white flex items-center justify-center shrink-0">
            <Hourglass className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-semibold">
              Locked, menunggu verifikasi admin
            </h2>
            <p className="text-xs sm:text-sm opacity-90">
              Pembayaran dan data profil Anda sedang ditinjau oleh admin Sinea.
              Estimasi verifikasi 1×24 jam kerja.
            </p>
          </div>
        </div>
        <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-[#46009E] text-white shrink-0">
          Menunggu Verifikasi
        </span>
      </section>
    );
  }

  return (
    <section
      role="region"
      aria-label="Status Akun Unlocked"
      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#BEFFDB]/75 dark:bg-[#005236]/40 border border-[#00A572]/30 px-6 py-4 text-[#005236] dark:text-[#BEFFDB]"
    >
      <div className="flex items-center gap-4 min-w-0 flex-1">
        <div className="w-10 h-10 rounded-full bg-[#006C49] text-white flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-sm sm:text-base font-semibold">
            Akun aktif (Unlocked)
          </h2>
          <p className="text-xs sm:text-sm opacity-90">
            Akun Kontributor Sinea Anda telah terverifikasi dan siap mengajukan
            karya untuk FFAB 2027.
          </p>
        </div>
      </div>
      <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-[#006C49] text-white shrink-0">
        Aktif
      </span>
    </section>
  );
}
