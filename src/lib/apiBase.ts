const LOOPBACK_API = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

export function isLoopbackApiUrl(url: string): boolean {
  return LOOPBACK_API.test(url.trim());
}

/**
 * Production builds and the browser must not invent an API origin.
 * A missing or loopback NEXT_PUBLIC_API_BASE_URL used to fall through to
 * `<site-host>:3333`, which builds and serves HTML while every request fails.
 */
export function assertProductionApiBase(
  configured: string | undefined,
  nodeEnv: string | undefined = process.env.NODE_ENV,
): void {
  if (nodeEnv !== "production") return;
  const value = configured?.trim().replace(/\/$/, "") ?? "";
  if (!value || isLoopbackApiUrl(value)) {
    throw new Error(
      "NEXT_PUBLIC_API_BASE_URL must be set to a non-loopback origin for production builds.",
    );
  }
}
