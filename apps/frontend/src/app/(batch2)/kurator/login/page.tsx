import { PortalPlaceholder } from "@/components/portal/PortalPlaceholder";

export default function KuratorLoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <PortalPlaceholder
        badge="Panel Kurator FFAB"
        title="Login Admin / Kurator Peserta"
        description="Halaman masuk khusus panitia verifikasi peserta dan 3 kurator festival FFAB."
      />
    </div>
  );
}
