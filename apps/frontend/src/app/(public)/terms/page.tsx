import { LegalDocumentView } from "@/components/legal/LegalDocumentView";
import { TERMS_INTRO, TERMS_SECTIONS } from "@/lib/legal-docs";

export default function TermsPage() {
  return (
    <LegalDocumentView
      title="Terms & Conditions"
      subtitle="Syarat dan ketentuan penggunaan platform Sinea.id bagi penonton, kontributor, dan peserta festival."
      intro={TERMS_INTRO}
      sections={TERMS_SECTIONS}
    />
  );
}
