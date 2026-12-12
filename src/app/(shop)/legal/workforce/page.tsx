import type { Metadata } from "next";
import { LegalArticle } from "@/components/legal/LegalArticle";
import { PUBLISHED_WORKFORCE_TERMS } from "@/lib/publishedLegal";

export const metadata: Metadata = {
  title: "Workforce Terms of Use",
  description: "Terms for the Selorg HHD, Picker and Rider apps.",
};

export default function WorkforceTermsPage() {
  return <LegalArticle doc={PUBLISHED_WORKFORCE_TERMS} />;
}
