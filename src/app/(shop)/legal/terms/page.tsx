import type { Metadata } from "next";
import { LegalArticle } from "@/components/legal/LegalArticle";
import { PUBLISHED_TERMS } from "@/lib/publishedLegal";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description: "Terms for shopping on selorg.com and the Selorg customer app.",
};

export default function TermsPage() {
  return <LegalArticle doc={PUBLISHED_TERMS} />;
}
