/** Production CSP. Script policy is nonce-based; inline scripts without the nonce are blocked. */
export function contentSecurityPolicy(nonce: string): string {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL?.trim().replace(/\/$/, "");
  let apiOrigin = "https://api.selorg.com";
  let apiWs = "wss://api.selorg.com";
  if (configured) {
    try {
      const url = new URL(configured);
      apiOrigin = url.origin;
      apiWs = `${url.protocol === "https:" ? "wss:" : "ws:"}//${url.host}`;
    } catch {
      /* keep the production default */
    }
  }
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'self'",
    `script-src 'self' 'nonce-${nonce}' https://www.paynimo.com https://*.paynimo.com https://*.worldline.com https://www.tpsl-india.in https://*.tpsl-india.in https://maps.googleapis.com https://maps.gstatic.com`,
    "style-src 'self' 'unsafe-inline' https://www.paynimo.com https://*.paynimo.com https://*.worldline.com https://www.tpsl-india.in https://*.tpsl-india.in https://fonts.googleapis.com",
    "img-src 'self' data: blob: https://www.paynimo.com https://*.paynimo.com https://*.worldline.com https://www.tpsl-india.in https://*.tpsl-india.in https://cdn.selorg.com https://d28izrv1rzt34w.cloudfront.net https://images.pexels.com https://flagcdn.com https://selorg-product-images.s3.ap-south-1.amazonaws.com https://maps.gstatic.com https://maps.googleapis.com https://*.google.com https://*.googleapis.com https://*.gstatic.com https://*.ggpht.com https://tile.openstreetmap.org https://*.tile.openstreetmap.org",
    "font-src 'self' data: https://www.paynimo.com https://*.paynimo.com https://*.worldline.com https://www.tpsl-india.in https://*.tpsl-india.in https://fonts.gstatic.com",
    `connect-src 'self' ${apiOrigin} ${apiWs} https://www.paynimo.com https://*.paynimo.com https://*.worldline.com https://www.tpsl-india.in https://*.tpsl-india.in https://maps.googleapis.com https://maps.gstatic.com`,
    "frame-src 'self' https://www.paynimo.com https://*.paynimo.com https://www.worldline.com https://*.worldline.com https://www.tpsl-india.in https://*.tpsl-india.in https://www.google.com https://maps.google.com https://maps.googleapis.com https://www.youtube.com https://www.youtube-nocookie.com",
    "media-src 'self' blob: https://cdn.selorg.com https://d28izrv1rzt34w.cloudfront.net https://selorg-product-images.s3.ap-south-1.amazonaws.com",
    "worker-src 'self' blob:",
  ].join("; ");
}
