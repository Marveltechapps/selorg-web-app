/**
 * Same-origin return path from `?redirect=`. Rejects open redirects
 * (`//evil`, `https://…`) and the auth screen itself.
 */
export function safeRedirectPath(raw: string | null | undefined): string {
  if (!raw) return "/";
  let path = raw.trim();
  try {
    path = decodeURIComponent(path);
  } catch {
    return "/";
  }
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return "/";
  if (path.startsWith("/auth")) return "/";
  return path;
}
