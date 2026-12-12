import { LegalDocumentView } from "@/components/legal/LegalDocumentView";
import {
  PRIVACY_COLLECTED_TABLE,
  PRIVACY_INTRO,
  PRIVACY_SECTIONS,
} from "@/lib/legal-docs";

export default function PrivacyPage() {
  return (
    <LegalDocumentView
      title="Privacy Policy"
      subtitle="Bagaimana Sinea.id mengumpulkan, menggunakan, menyimpan, dan melindungi data pribadi Anda."
      intro={PRIVACY_INTRO}
      sections={PRIVACY_SECTIONS}
      tables={[
        {
          afterSectionIndex: 0,
          data: PRIVACY_COLLECTED_TABLE,
          caption: "Daftar data pribadi yang dikumpulkan berdasarkan peran pengguna",
        },
      ]}
    />
  );
}
