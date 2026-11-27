"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import type { HomeBanner } from "@/services/homeService";

export type VideoPlayback = NonNullable<HomeBanner["videoPlayback"]>;

/**
 * Plays a media-library video with the saved mode.
 * Auto play starts on screen. Sound follows the saved mute setting.
 * If the browser blocks sound, the video keeps playing and an Unmute button turns it on.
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
  const savedMuted = Boolean(playback?.muted);
  const loop = playback?.loop ?? false;
  const controls = playback?.controls ?? true;
  const playsInline = playback?.playsInline !== false;
  const [silent, setSilent] = useState(savedMuted);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (!active) {
      video.pause();
      return;
    }
    if (mode !== "autoplay") return;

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
  }, [active, mode, savedMuted, src]);

  function toggleSound(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    const video = ref.current;
    if (!video) return;
    const nextSilent = !video.muted;
    video.muted = nextSilent;
    video.volume = 1;
    setSilent(nextSilent);
    if (!nextSilent) void video.play();
  }

  const showSound = mode === "autoplay" && !savedMuted;

  return (
    <div className={className}>
      <video
        ref={ref}
        src={src}
        className="h-full w-full bg-black object-contain"
        muted={silent}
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
      {showSound ? (
        <button
          type="button"
          onClick={toggleSound}
          aria-label={silent ? "Unmute video" : "Mute video"}
          className="absolute bottom-4 right-3 z-10 flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1.5 text-[12px] font-bold text-white shadow-md"
        >
          {silent ? <VolumeX size={15} /> : <Volume2 size={15} />}
          {silent ? "Unmute" : "Sound on"}
        </button>
      ) : null}
    </div>
  );
}
