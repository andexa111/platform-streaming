import { LegalDocumentView } from "@/components/legal/LegalDocumentView";
import { COPYRIGHT_INTRO, COPYRIGHT_SECTIONS } from "@/lib/legal-docs";

export default function CopyrightPage() {
  return (
    <LegalDocumentView
      title="Copyright Policy"
      subtitle="Ketentuan kepemilikan hak cipta film, batasan penggunaan penonton, dan prosedur pelaporan pelanggaran hak cipta di Sinea.id."
      intro={COPYRIGHT_INTRO}
      sections={COPYRIGHT_SECTIONS}
    />
  );
}
