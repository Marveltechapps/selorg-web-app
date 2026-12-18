"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Maximize2, Minimize2, Minus, Play, Volume2, VolumeX, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { getYouTubeId, youTubeEmbedUrl } from "@/lib/youtube";

type Source = "own" | "youtube";
type Size = "center" | "mini" | "max";

export type VideoPlayback = {
  mode: "autoplay" | "click" | "hover";
  muted: boolean;
  loop: boolean;
  controls: boolean;
  playsInline: boolean;
};

/** Opening frame of the store video. Src is assigned after mount so a cancelled first load does not stick. */
function VideoFront({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const showFront = () => {
      if (video.currentTime < 0.05) {
        try {
          video.currentTime = 0.1;
        } catch {
          /* Seek waits until the browser has a frame. */
        }
      }
      video.pause();
    };
    video.addEventListener("loadeddata", showFront);
    video.src = src;
    video.load();
    return () => {
      video.removeEventListener("loadeddata", showFront);
      video.removeAttribute("src");
      video.load();
    };
  }, [src]);

  return (
    <video
      ref={ref}
      muted
      playsInline
      preload="auto"
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full object-cover"
    />
  );
}

/**
 * Own video shows the opening frame on a responsive card. A YouTube-only row
 * is a full-width link card. Play opens a centered preview that can shrink to
 * a corner or grow to fill the screen.
 */
export function BannerVideoButton({
  youtubeUrl,
  videoUrl,
  title,
  playback,
}: {
  youtubeUrl?: string;
  videoUrl?: string;
  title: string;
  playback?: VideoPlayback;
}) {
  const [source, setSource] = useState<Source | null>(null);
  const [size, setSize] = useState<Size>("center");
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!source) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSource(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [source]);

  useEffect(() => {
    if (!source || size === "mini") return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [source, size]);

  const mode = playback?.mode ?? "click";
  const savedMuted = playback?.muted !== false;
  const [silent, setSilent] = useState(savedMuted);
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoIsYouTube = Boolean(getYouTubeId(videoUrl));
  const youtubeId = getYouTubeId(youtubeUrl) || (videoIsYouTube ? getYouTubeId(videoUrl) : null);
  const ownUrl = videoUrl && /^https?:\/\//i.test(videoUrl) && !videoIsYouTube ? videoUrl : null;
  const youtubeHref = (youtubeUrl || (videoIsYouTube ? videoUrl : "") || "").trim();

  useEffect(() => {
    const video = videoRef.current;
    if (!video || mode !== "autoplay" || !ownUrl) return;
    let cancelled = false;
    setSilent(savedMuted);
    video.muted = savedMuted;
    void video.play().catch((error: unknown) => {
      if (cancelled || savedMuted) return;
      if (!(error instanceof DOMException) || error.name !== "NotAllowedError") return;
      video.muted = true;
      setSilent(true);
      void video.play().catch(() => undefined);
    });
    return () => {
      cancelled = true;
    };
  }, [mode, savedMuted, ownUrl]);

  function toggleSound(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    const nextSilent = !video.muted;
    video.muted = nextSilent;
    video.volume = 1;
    setSilent(nextSilent);
    if (!nextSilent) void video.play();
  }

  if (!youtubeId && !ownUrl) return null;

  function open(next: Source) {
    setSource(next);
    setSize("center");
  }

  const regionLabel = source === "youtube" ? `${title} on YouTube` : `${title} video`;
  const both = Boolean(ownUrl && youtubeId);

  const player =
    source && mounted
      ? createPortal(
          <>
            {size !== "mini" ? (
              <button
                type="button"
                aria-label="Close video"
                className="fixed inset-0 z-[70] bg-black/60"
                onClick={() => setSource(null)}
              />
            ) : null}
            <div
              role="region"
              aria-label={regionLabel}
              className={cn(
                "fixed z-[71] overflow-hidden rounded-[14px] bg-black shadow-[0_24px_60px_-16px_rgba(0,0,0,0.65)]",
                size === "mini" &&
                  "bottom-[5.75rem] right-3 w-[min(46vw,240px)] min-[861px]:bottom-5 min-[861px]:right-5",
                size === "center" &&
                  "left-1/2 top-1/2 w-[min(calc(100vw-2rem),calc((100dvh-8rem)*16/9),760px)] -translate-x-1/2 -translate-y-1/2",
                size === "max" &&
                  "left-1/2 top-1/2 w-[min(calc(100vw-1rem),calc((100dvh-4.5rem)*16/9),1200px)] -translate-x-1/2 -translate-y-1/2",
              )}
            >
              <div className="flex items-center gap-1.5 bg-[#123318] px-2.5 py-1.5 text-white">
                <p className="min-w-0 flex-1 truncate text-[12px] font-extrabold sm:text-[13px]">
                  {source === "youtube" ? "Know More From Experts" : title}
                </p>
                {size !== "mini" ? (
                  <button
                    type="button"
                    onClick={() => setSize("mini")}
                    aria-label="Minimize video"
                    className="rounded-full p-1.5 hover:bg-white/15"
                  >
                    <Minus size={15} />
                  </button>
                ) : null}
                {size === "max" ? (
                  <button
                    type="button"
                    onClick={() => setSize("center")}
                    aria-label="Restore video"
                    className="rounded-full p-1.5 hover:bg-white/15"
                  >
                    <Minimize2 size={15} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSize(size === "mini" ? "center" : "max")}
                    aria-label={size === "mini" ? "Expand video" : "Maximize video"}
                    className="rounded-full p-1.5 hover:bg-white/15"
                  >
                    <Maximize2 size={15} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSource(null)}
                  aria-label="Close video"
                  className="rounded-full p-1.5 hover:bg-white/15"
                >
                  <X size={15} />
                </button>
              </div>
              <div className="relative aspect-video w-full bg-black">
                {source === "youtube" && youtubeId ? (
                  <iframe
                    src={youTubeEmbedUrl(youtubeId)}
                    title={regionLabel}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    className="absolute inset-0 h-full w-full border-0"
                  />
                ) : (
                  <video
                    src={ownUrl!}
                    controls
                    autoPlay
                    playsInline
                    className="absolute inset-0 h-full w-full bg-black object-contain"
                  />
                )}
              </div>
            </div>
          </>,
          document.body,
        )
      : null;

  return (
    <>
      <div
        className={cn(
          "pointer-events-auto w-full overflow-hidden rounded-[8px] shadow-[0_10px_28px_-12px_rgba(0,0,0,0.45)]",
          both && "grid grid-cols-1 sm:grid-cols-2",
        )}
      >
        {ownUrl ? (
          <div className="min-w-0">
            <div className="bg-accent-dark px-2 py-1.5 text-center text-[11px] font-extrabold leading-tight text-white sm:text-[13px]">
              <span className="line-clamp-1">{title}</span>
            </div>
            <div
              className="relative h-[clamp(150px,36vw,220px)] w-full bg-accent"
              onMouseEnter={() => {
                if (mode === "hover") void videoRef.current?.play();
              }}
              onMouseLeave={() => {
                const video = videoRef.current;
                if (mode !== "hover" || !video) return;
                video.pause();
                video.currentTime = 0;
              }}
            >
              {mode === "click" ? (
                <VideoFront src={ownUrl} />
              ) : (
                <video
                  ref={videoRef}
                  src={ownUrl}
                  muted={silent}
                  loop={playback?.loop !== false}
                  playsInline={playback?.playsInline !== false}
                  autoPlay={mode === "autoplay"}
                  controls={Boolean(playback?.controls) && mode === "autoplay"}
                  preload="metadata"
                  className={cn(
                    "absolute inset-0 h-full w-full object-cover",
                    mode === "autoplay" && playback?.controls ? "" : "pointer-events-none",
                  )}
                />
              )}
              {mode === "autoplay" && playback?.controls ? null : (
                <button
                  type="button"
                  onClick={() => open("own")}
                  aria-label={`Play ${title} video`}
                  className="absolute inset-0 flex items-center justify-center"
                >
                  {mode === "autoplay" ? null : (
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-accent-dark shadow-[0_6px_16px_rgba(0,0,0,0.28)] sm:h-12 sm:w-12">
                      <Play size={20} fill="currentColor" className="ml-0.5" />
                    </span>
                  )}
                </button>
              )}
              {mode === "autoplay" && !savedMuted ? (
                <button
                  type="button"
                  onClick={toggleSound}
                  aria-label={silent ? "Unmute video" : "Mute video"}
                  className="absolute bottom-2 right-2 z-[3] flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-bold text-white"
                >
                  {silent ? <VolumeX size={14} /> : <Volume2 size={14} />}
                  {silent ? "Unmute" : "Sound on"}
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        {youtubeId ? (
          <div className="min-w-0">
            <div className="bg-accent-dark px-2 py-1.5 text-center text-[11px] font-extrabold leading-tight text-white sm:text-[13px]">
              <span className="line-clamp-1">Know More From Experts</span>
            </div>
            <button
              type="button"
              onClick={() => open("youtube")}
              aria-label={`Play ${title} on YouTube`}
              className={cn(
                "flex w-full items-center justify-center bg-accent text-center",
                ownUrl ? "h-[clamp(150px,36vw,220px)] px-3" : "min-h-[72px] px-4 py-4 sm:min-h-[84px] sm:px-6",
              )}
            >
              <span className="max-w-full break-all text-[11px] font-semibold leading-snug text-white underline decoration-white/90 underline-offset-2 sm:text-[12px]">
                {youtubeHref}
              </span>
            </button>
          </div>
        ) : null}
      </div>
      {player}
    </>
  );
}
