import { api } from "./api";

export async function openProtectedPdf(endpoint: string, fallbackUrl?: string) {
  try {
    const res = await api.get(endpoint, { responseType: "blob" });
    const blob = new Blob([res.data], { type: "application/pdf" });
    const blobUrl = URL.createObjectURL(blob);
    const opened = window.open(blobUrl, "_blank", "noopener,noreferrer");
    if (!opened) {
      const link = document.createElement("a");
      link.href = blobUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
  } catch (err: any) {
    if (fallbackUrl && !fallbackUrl.includes("media.sinea.id")) {
      window.open(fallbackUrl, "_blank", "noopener,noreferrer");
      return;
    }
    const msg = err?.response?.data?.message || "Gagal membuka berkas PDF.";
    alert(typeof msg === "string" ? msg : "Gagal membuka berkas PDF.");
  }
}

