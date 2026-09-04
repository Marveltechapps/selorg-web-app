"use client";

import { useEffect, useState } from "react";
import { contentService } from "@/services/contentService";

export function LegalClient({ type }: { type: "terms" | "privacy" }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    void (async () => {
      setLoading(true);
      setError("");
      try {
        const doc =
          type === "terms" ? await contentService.getTerms() : await contentService.getPrivacy();
        setTitle(doc.title);
        setContent(doc.content);
      } catch {
        setError(
          type === "terms"
            ? "Terms of Service could not be loaded. Please try again later."
            : "Privacy Policy could not be loaded. Please try again later.",
        );
      } finally {
        setLoading(false);
      }
    })();
  }, [type]);

  return (
    <div className="wrap max-w-[720px] py-8">
      <h1 className="mb-6 text-2xl font-extrabold">{title || (type === "terms" ? "Terms of Service" : "Privacy Policy")}</h1>
      {loading ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : error ? (
        <p className="text-sm text-muted">{error}</p>
      ) : (
        <div className="prose prose-sm max-w-none whitespace-pre-wrap text-[14px] leading-relaxed text-ink">
          {content || "Content coming soon."}
        </div>
      )}
    </div>
  );
}
