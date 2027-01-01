import { LegalDocumentView } from "@/components/legal/LegalDocumentView";
import {
  PAYMENT_FEES_TABLE,
  PAYMENT_INTRO,
  PAYMENT_SECTIONS,
  PAYMENT_STATUS_TABLE,
} from "@/lib/legal-docs";

export default function PaymentPolicyPage() {
  return (
    <LegalDocumentView
      title="Payment Policy"
      subtitle="Ketentuan biaya pendaftaran, metode pembayaran resmi (payment gateway), status tagihan, invoice, dan keamanan transaksi di Sinea.id."
      intro={PAYMENT_INTRO}
      sections={PAYMENT_SECTIONS}
      tables={[
        {
          afterSectionIndex: 1,
          data: PAYMENT_FEES_TABLE,
          caption: "Daftar biaya pendaftaran Kontributor dan Peserta Festival",
        },
        {
          afterSectionIndex: 3,
          data: PAYMENT_STATUS_TABLE,
          caption: "Arti status pembayaran transaksi",
        },
      ]}
    />
  );
}
