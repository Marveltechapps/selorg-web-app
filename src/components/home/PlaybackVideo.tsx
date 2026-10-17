"use client";

import { useEffect, useRef } from "react";
import type { HomeBanner } from "@/services/homeService";

export type VideoPlayback = NonNullable<HomeBanner["videoPlayback"]>;

/**
 * Plays a media-library video with the saved mode.
 * Auto play starts muted. Click to play waits for the controls. Hover plays while the pointer is over it.
 */
export function PlaybackVideo({
  src,
  playback,
  active = true,
  className = "absolute inset-0 h-full w-full bg-black object-contain",
}: {
  src: string;
  playback?: VideoPlayback;
  active?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const mode = playback?.mode ?? "click";
  const muted = mode === "autoplay" ? true : Boolean(playback?.muted);
  const loop = playback?.loop ?? false;
  const controls = playback?.controls ?? true;
  const playsInline = playback?.playsInline !== false;

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (!active) {
      video.pause();
      return;
    }
    if (mode === "autoplay") {
      void video.play().catch(() => undefined);
    }
  }, [active, mode, src]);

  return (
    <video
      ref={ref}
      src={src}
      className={className}
      muted={muted}
      loop={loop}
      controls={controls}
      playsInline={playsInline}
      autoPlay={active && mode === "autoplay"}
      preload={active ? "metadata" : "none"}
      onMouseEnter={() => {
        if (active && mode === "hover") void ref.current?.play();
      }}
      onMouseLeave={() => {
        const video = ref.current;
        if (mode !== "hover" || !video) return;
        video.pause();
        video.currentTime = 0;
      }}
    />
  );
}
