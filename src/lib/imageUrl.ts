/**
 * Mastersheet example host (`https://cdn.selorg.com/sub-999.webp` and similar).
 * The name does not resolve, so a request only produces ERR_NAME_NOT_RESOLVED.
 */
export function isUnresolvableImageUrl(src: string): boolean {
  const trimmed = src.trim();
  if (!trimmed) return false;
  try {
    const host = new URL(trimmed).hostname.toLowerCase();
    return host === "cdn.selorg.com" || host.endsWith(".cdn.selorg.com");
  } catch {
    return /(?:^|\/\/)cdn\.selorg\.com(?:\/|$)/i.test(trimmed);
  }
}
