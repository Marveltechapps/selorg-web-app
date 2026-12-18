/** Cookie written after `/store/assign`. Catalog and cart requests send it as `storeId`. */
export const SERVING_STORE_COOKIE = "selorg_store_id";

export function readServingStoreId(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${SERVING_STORE_COOKIE}=([^;]*)`));
  if (!match?.[1]) return null;
  try {
    const id = decodeURIComponent(match[1]).trim();
    return id || null;
  } catch {
    return null;
  }
}

export function rememberServingStoreId(storeId: string | null): void {
  if (typeof document === "undefined") return;
  if (!storeId) {
    document.cookie = `${SERVING_STORE_COOKIE}=; path=/; max-age=0; samesite=lax`;
    return;
  }
  document.cookie = `${SERVING_STORE_COOKIE}=${encodeURIComponent(storeId)}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
}

export function withStoreId(url: string, explicit?: string | null): string {
  const id = (explicit ?? readServingStoreId() ?? "").trim();
  if (!id || /(?:\?|&)storeId=/.test(url)) return url;
  const joiner = url.includes("?") ? "&" : "?";
  return `${url}${joiner}storeId=${encodeURIComponent(id)}`;
}
