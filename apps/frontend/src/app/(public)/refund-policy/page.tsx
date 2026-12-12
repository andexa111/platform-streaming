import { LegalDocumentView } from "@/components/legal/LegalDocumentView";
import { REFUND_INTRO, REFUND_SECTIONS } from "@/lib/legal-docs";

export default function RefundPolicyPage() {
  return (
    <LegalDocumentView
      title="Refund Policy"
      subtitle="Ketentuan pengembalian dana untuk biaya pendaftaran Kontributor, Peserta Umum, Peserta Pelajar, dan kuota tambahan."
      intro={REFUND_INTRO}
      sections={REFUND_SECTIONS}
    />
  );
}
