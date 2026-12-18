"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import type { HomeBanner } from "@/services/homeService";

export type VideoPlayback = NonNullable<HomeBanner["videoPlayback"]>;

function silence(video: HTMLVideoElement | null | undefined) {
  if (!video) return;
  video.pause();
  video.muted = true;
}

/**
 * Plays a media-library video with the saved mode.
 * Hero creatives often omit videoPlayback — default to autoplay (with sound when
 * the browser allows it). Scroll-away / tab-hide / route leave pauses and mutes
 * immediately; unmount clears the media element so audio cannot leak.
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
  // CMS often omits mode on hero creatives; click-default left a black paused box.
  const mode = playback?.mode ?? "autoplay";
  const preferMuted = Boolean(playback?.muted);
  const loop = playback?.loop ?? true;
  const controls = playback?.controls ?? mode === "click";
  const playsInline = playback?.playsInline !== false;
  const [silent, setSilent] = useState(preferMuted);
  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(
    typeof document === "undefined" ? true : document.visibilityState === "visible",
  );
  const live = active && inView && pageVisible;

  useEffect(() => {
    const node = holderRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Any visible pixel is enough — a 0.15 ratio gate kept the hero at
        // preload=none / readyState 0 on typical home layouts.
        setInView(Boolean(entry?.isIntersecting));
      },
      { threshold: [0, 0.01, 0.25, 0.5] },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const sync = () => setPageVisible(document.visibilityState === "visible");
    const onHide = () => {
      setPageVisible(false);
      silence(ref.current);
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

    // Ensure the element still has a source after any prior pause/lifecycle work.
    if (active && src && video.getAttribute("src") !== src) {
      video.src = src;
    }

    if (!live) {
      // Pause + mute only — do not seek on every visibility flip (first-frame flash).
      silence(video);
      return;
    }

    if (mode !== "autoplay" && mode !== "hover") return;

    let cancelled = false;
    // Prefer CMS mute flag on each become-live; user unmute is handled in toggleSound.
    const startMuted = preferMuted;
    video.muted = startMuted;
    video.volume = 1;
    setSilent(startMuted);

    void video.play().catch((error: unknown) => {
      if (cancelled) return;
      // Browsers block unmuted autoplay — fall back to muted, keep an unmute control.
      if (!startMuted && error instanceof DOMException && error.name === "NotAllowedError") {
        video.muted = true;
        setSilent(true);
        void video.play().catch(() => undefined);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [active, live, mode, preferMuted, src]);

  // Keep React as the source of truth for `src`. Clearing src/load() in cleanup
  // left the <video> empty because React did not re-apply an unchanged prop.
  useEffect(() => {
    const video = ref.current;
    return () => {
      silence(video);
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
    if (!nextSilent && live) void video.play().catch(() => undefined);
  }

  const showSound = mode === "autoplay" || mode === "hover";

  return (
    <div ref={holderRef} className={className}>
      <video
        ref={ref}
        src={active ? src : undefined}
        className="h-full w-full bg-black object-contain"
        muted={silent || !live}
        loop={loop}
        controls={controls}
        playsInline={playsInline}
        autoPlay={false}
        preload={active ? "auto" : "none"}
        onMouseEnter={() => {
          if (active && mode === "hover") void ref.current?.play().catch(() => undefined);
        }}
        onMouseLeave={() => {
          const video = ref.current;
          if (mode !== "hover" || !video) return;
          silence(video);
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
