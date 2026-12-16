import type { Metadata } from "next";
import { LegalArticle } from "@/components/legal/LegalArticle";
import { PUBLISHED_PRIVACY } from "@/lib/publishedLegal";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Selorg handles personal data on selorg.com and the Selorg apps.",
};

export default function PrivacyPage() {
  return <LegalArticle doc={PUBLISHED_PRIVACY} />;
}
