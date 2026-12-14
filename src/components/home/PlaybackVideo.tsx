"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import type { HomeBanner } from "@/services/homeService";

export type VideoPlayback = NonNullable<HomeBanner["videoPlayback"]>;

function hardStop(video: HTMLVideoElement | null | undefined) {
  if (!video) return;
  video.pause();
  video.muted = true;
  try {
    video.currentTime = 0;
  } catch {
    /* ignore seek before metadata */
  }
}

/**
 * Plays a media-library video with the saved mode.
 * Auto play starts only while this slide is active, in view, and the page is
 * visible. Scroll-away / tab-hide / route leave pauses and mutes immediately;
 * unmount clears the media element so audio cannot leak.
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
  const holderRef = useRef<HTMLDivElement>(null);
  const mode = playback?.mode ?? "click";
  const savedMuted = Boolean(playback?.muted);
  const loop = playback?.loop ?? false;
  const controls = playback?.controls ?? true;
  const playsInline = playback?.playsInline !== false;
  const [silent, setSilent] = useState(savedMuted);
  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(
    typeof document === "undefined" ? true : document.visibilityState === "visible",
  );
  const live = active && inView && pageVisible;
  const audible = live;

  useEffect(() => {
    const node = holderRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(Boolean(entry?.isIntersecting && entry.intersectionRatio > 0.15));
      },
      { threshold: [0, 0.15, 0.5] },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const sync = () => setPageVisible(document.visibilityState === "visible");
    const onHide = () => {
      setPageVisible(false);
      hardStop(ref.current);
      setSilent(true);
    };
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pagehide", onHide);
    window.addEventListener("freeze", onHide);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pagehide", onHide);
      window.removeEventListener("freeze", onHide);
    };
  }, []);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (!live) {
      hardStop(video);
      setSilent(true);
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
      hardStop(video);
    };
  }, [live, mode, savedMuted, src]);

  useEffect(() => {
    const video = ref.current;
    return () => {
      if (!video) return;
      hardStop(video);
      video.removeAttribute("src");
      video.load();
    };
  }, []);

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
    <div ref={holderRef} className={className}>
      <video
        ref={ref}
        src={active ? src : undefined}
        className="h-full w-full bg-black object-contain"
        muted={silent || !audible}
        loop={loop}
        controls={controls}
        playsInline={playsInline}
        autoPlay={false}
        preload={live ? "metadata" : "none"}
        onMouseEnter={() => {
          if (active && mode === "hover") void ref.current?.play();
        }}
        onMouseLeave={() => {
          const video = ref.current;
          if (mode !== "hover" || !video) return;
          hardStop(video);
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
