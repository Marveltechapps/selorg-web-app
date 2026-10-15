"use client";

import { useEffect, useState } from "react";
import { Play, X } from "lucide-react";
import { getYouTubeId, youTubeEmbedUrl } from "@/lib/youtube";

export function BannerVideoButton({
  youtubeUrl,
  videoUrl,
  title,
}: {
  youtubeUrl?: string;
  videoUrl?: string;
  title: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const youtubeId = getYouTubeId(youtubeUrl);
  const mp4 = !youtubeId && videoUrl && /^https?:\/\//i.test(videoUrl) ? videoUrl : null;
  if (!youtubeId && !mp4) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Play ${title} video`}
        className="flex h-12 w-12 items-center justify-center rounded-full bg-[#ff0000] text-white shadow-md transition-transform hover:scale-105"
      >
        <Play size={20} fill="currentColor" className="ml-0.5" />
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${title} video`}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-3 animate-fadeIn sm:p-6"
          onClick={() => setOpen(false)}
        >
          <div className="relative w-full max-w-[960px]" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close video"
              className="absolute -top-11 right-0 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
            >
              <X size={20} />
            </button>
            <div className="relative aspect-video w-full overflow-hidden rounded-[14px] bg-black shadow-2xl">
              {youtubeId ? (
                <iframe
                  src={youTubeEmbedUrl(youtubeId)}
                  title={`${title} video`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="absolute inset-0 h-full w-full border-0"
                />
              ) : (
                <video src={mp4!} controls autoPlay playsInline className="absolute inset-0 h-full w-full" />
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
