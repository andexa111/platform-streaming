"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { FilmFormWizard } from "@/components/kontributor/FilmFormWizard";

function TambahFilmPesertaContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Link
          href="/peserta/my-film"
          className="inline-flex items-center gap-2 self-start px-3.5 py-2 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Kembali ke My Film</span>
        </Link>

        <div>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-foreground">
            {editId ? "Edit Film" : "Tambah Film"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Lengkapi data karya film Anda ke dalam bank data My Film.
          </p>
        </div>
      </div>

      <FilmFormWizard
        mode="my-film"
        variant="peserta"
        editId={editId}
        storageKey="sinea_peserta_my_films_v1"
        agreementTitle="Form Agreement Peserta Festival Sinea"
        onSaveComplete={(_, asDraft) => {
          if (!asDraft) {
            router.push("/peserta/my-film");
          }
        }}
      />
    </div>
  );
}

export default function PesertaTambahFilmPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-card border border-border rounded-2xl p-8 text-sm text-muted-foreground">
          Memuat formulir Tambah Film...
        </div>
      }
    >
      <TambahFilmPesertaContent />
    </Suspense>
  );
}
