import { api } from "@/lib/api";

export const ISSUER_COMPANY = "PT. GARAM SERTA TERANG";
export const ISSUER_BRAND = "SINEA.ID";
export const ISSUER_ADDRESS =
  "JALAN KELAPA SAWIT V/6, PERUM MEGAWON RT. 002 RW. 004, MEGAWON, JATI, KAB. KUDUS, JAWA TENGAH";

export interface ProfessionalInvoiceParams {
  invoiceNumber: string;
  status: "paid" | "pending";
  statusLabel: string;
  issuedDate: string;
  paidDate?: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  schoolName?: string | null;
  packageName: string;
  serviceNote?: string;
  amount: number;
}

export function buildProfessionalInvoiceHtml(p: ProfessionalInvoiceParams): string {
  const isPaid = p.status === "paid";
  const formattedAmount = `Rp ${p.amount.toLocaleString("id-ID")}`;

  return `
    <div style="font-family: 'Segoe UI', Arial, Helvetica, sans-serif; max-width: 780px; margin: 0 auto; background: #ffffff; color: #0f172a; border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #0b1c30 0%, #024d94 100%); color: #ffffff; padding: 28px 32px; display: flex; justify-content: space-between; align-items: flex-start;">
        <div>
          <div style="font-size: 11px; letter-spacing: 0.18em; text-transform: uppercase; color: #93c5fd; font-weight: 700;">Official Payment Receipt &amp; Invoice</div>
          <h1 style="margin: 6px 0 0; font-size: 28px; font-weight: 800; letter-spacing: 0.04em;">INVOICE</h1>
          <p style="margin: 6px 0 0; font-size: 13px; color: #e2e8f0;">No. Invoice: <strong style="color: #ffffff;">${p.invoiceNumber}</strong></p>
        </div>
        <div style="text-align: right;">
          <div style="font-size: 20px; font-weight: 800; letter-spacing: 0.08em;">${ISSUER_BRAND}</div>
          <div style="font-size: 12px; color: #cbd5e1; margin-top: 2px;">${ISSUER_COMPANY}</div>
          <div style="margin-top: 12px;">
            <span style="display: inline-block; padding: 6px 14px; border-radius: 9999px; font-size: 11px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; background: ${isPaid ? "#10b981" : "#f59e0b"}; color: #ffffff;">
              ${p.statusLabel}
            </span>
          </div>
        </div>
      </div>

      <div style="padding: 28px 32px;">
        <div style="display: flex; justify-content: space-between; gap: 24px; padding-bottom: 22px; border-bottom: 1px solid #e2e8f0; margin-bottom: 24px; font-size: 13px; line-height: 1.6;">
          <div style="flex: 1;">
            <div style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: #64748b; font-weight: 700; margin-bottom: 6px;">Diterbitkan Oleh (Pihak Pertama)</div>
            <div style="font-weight: 700; font-size: 14px; color: #0f172a;">${ISSUER_COMPANY}</div>
            <div style="color: #334155; font-size: 12px; margin-top: 2px;">Pengelola Platform ${ISSUER_BRAND}</div>
            <div style="color: #475569; font-size: 12px; margin-top: 4px;">${ISSUER_ADDRESS}</div>
          </div>
          <div style="flex: 1;">
            <div style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: #64748b; font-weight: 700; margin-bottom: 6px;">Ditagihkan Kepada (Pihak Kedua)</div>
            <div style="font-weight: 700; font-size: 14px; color: #0f172a;">${p.customerName}</div>
            <div style="color: #334155; font-size: 12px; margin-top: 2px;">${p.customerEmail}</div>
            ${p.customerPhone ? `<div style="color: #475569; font-size: 12px; margin-top: 2px;">WhatsApp: ${p.customerPhone}</div>` : ""}
            ${p.schoolName ? `<div style="color: #475569; font-size: 12px; margin-top: 2px;">Instansi/Sekolah: ${p.schoolName}</div>` : ""}
          </div>
          <div style="min-width: 170px; text-align: right;">
            <div style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: #64748b; font-weight: 700; margin-bottom: 6px;">Detail Tanggal</div>
            <div style="font-size: 12px; color: #334155;">Tanggal Terbit:<br /><strong>${p.issuedDate}</strong></div>
            ${p.paidDate ? `<div style="font-size: 12px; color: #047857; margin-top: 8px;">Tanggal Lunas:<br /><strong>${p.paidDate}</strong></div>` : ""}
          </div>
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 13px;">
          <thead>
            <tr style="background: #f8fafc; border-top: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1;">
              <th style="padding: 12px 14px; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #475569;">Deskripsi Layanan / Paket</th>
              <th style="padding: 12px 14px; text-align: center; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #475569;">Qty</th>
              <th style="padding: 12px 14px; text-align: right; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #475569;">Harga Satuan</th>
              <th style="padding: 12px 14px; text-align: right; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #475569;">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding: 16px 14px; border-bottom: 1px solid #e2e8f0;">
                <div style="font-weight: 700; color: #0f172a;">${p.packageName}</div>
                <div style="font-size: 12px; color: #64748b; margin-top: 3px;">${p.serviceNote || "Biaya pendaftaran resmi &amp; aktivasi portal SINEA.ID"}</div>
              </td>
              <td style="padding: 16px 14px; border-bottom: 1px solid #e2e8f0; text-align: center;">1</td>
              <td style="padding: 16px 14px; border-bottom: 1px solid #e2e8f0; text-align: right;">${formattedAmount}</td>
              <td style="padding: 16px 14px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: 700;">${formattedAmount}</td>
            </tr>
          </tbody>
        </table>

        <div style="display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; margin-top: 12px;">
          <div style="flex: 1; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; font-size: 12px; color: #475569; line-height: 1.55;">
            <strong style="color: #0f172a;">Catatan Pembayaran:</strong><br />
            Pembayaran diproses secara elektronik melalui payment gateway resmi mitra SINEA.ID. Simpan invoice ini sebagai bukti transaksi yang sah.
          </div>
          <div style="width: 260px; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; background: #f8fafc;">
            <div style="display: flex; justify-content: space-between; font-size: 12px; color: #475569; margin-bottom: 8px;">
              <span>Subtotal</span>
              <span>${formattedAmount}</span>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 12px; color: #475569; padding-bottom: 10px; border-bottom: 1px solid #cbd5e1;">
              <span>Biaya Admin</span>
              <span>Rp 0</span>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 15px; font-weight: 800; color: #024d94; padding-top: 10px;">
              <span>TOTAL</span>
              <span>${formattedAmount}</span>
            </div>
          </div>
        </div>

        <div style="margin-top: 28px; padding-top: 16px; border-top: 1px dashed #cbd5e1; display: flex; justify-content: space-between; align-items: center; font-size: 11px; color: #64748b;">
          <span>Dokumen ini diterbitkan secara elektronik oleh ${ISSUER_COMPANY} dan sah tanpa tanda tangan basah.</span>
          <strong style="color: #0f172a;">${ISSUER_BRAND}</strong>
        </div>
      </div>
    </div>
  `.trim();
}

export function printOfficialDocument(title: string, bodyHtml: string) {
  if (typeof window === "undefined") return;
  const win = window.open("", "_blank", "width=900,height=920");
  if (!win) {
    window.print();
    return;
  }
  win.document.write(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; padding: 24px; background: #f1f5f9; font-family: 'Segoe UI', Arial, sans-serif; }
    @media print { body { padding: 0; background: #ffffff; } }
  </style>
</head>
<body>
  ${bodyHtml}
  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 250);
    };
  </script>
</body>
</html>`);
  win.document.close();
}

export async function printPortalInvoice(fallback: ProfessionalInvoiceParams) {
  try {
    const res = await api.get("/onboarding/invoice");
    if (res.data?.invoiceHtml) {
      printOfficialDocument(
        `Invoice - ${res.data.invoiceNumber || fallback.invoiceNumber}`,
        res.data.invoiceHtml
      );
      return;
    }
  } catch {
    // Fallback to generated corporate invoice HTML using local parameters
  }
  printOfficialDocument(
    `Invoice - ${fallback.invoiceNumber}`,
    buildProfessionalInvoiceHtml(fallback)
  );
}

