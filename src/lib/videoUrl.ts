const VIDEO_FILE = /\.(mp4|webm|mov|m4v|ogv|ogg)(?:$|[?#])/i;

/** True when the URL is an uploaded video file, not a poster image or a YouTube link. */
export function isDirectVideoUrl(url?: string | null): boolean {
  const trimmed = typeof url === "string" ? url.trim() : "";
  return Boolean(trimmed) && VIDEO_FILE.test(trimmed);
}

/**
 * The banner creative itself is a video file (media library replaced the image with one).
 * A video URL with no still image is the creative too.
 * Matches customer-app `bannerCreativeVideo`.
 */
export function bannerCreativeVideo(banner: {
  imageUrl?: string;
  bannerImageUrl?: string;
  videoUrl?: string;
}): string | null {
  const image = (banner.imageUrl || banner.bannerImageUrl || "").trim();
  if (isDirectVideoUrl(image)) return image;
  const video = (banner.videoUrl || "").trim();
  if (!isDirectVideoUrl(video)) return null;
  if (!image || isDirectVideoUrl(image)) return video;
  return null;
}
