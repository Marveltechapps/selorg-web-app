import type { Page, Response, Request } from "@playwright/test";

export type ApiHit = {
  method: string;
  url: string;
  path: string;
  status: number;
  ok: boolean;
  requestBody: string | null;
  responseBody: string | null;
  durationMs: number;
  authHeaderPresent: boolean;
};

function customerPath(url: string): string {
  try {
    const u = new URL(url);
    return u.pathname + u.search;
  } catch {
    return url;
  }
}

/** Attach a live network recorder for /api/v1/customer/* calls. */
export function attachApiMonitor(page: Page): {
  hits: ApiHit[];
  find: (pred: (h: ApiHit) => boolean) => ApiHit | undefined;
  findAll: (pred: (h: ApiHit) => boolean) => ApiHit[];
  failures: () => ApiHit[];
  serverErrors: () => ApiHit[];
  dump: () => string;
  waitFor: (
    pred: (h: ApiHit) => boolean,
    timeoutMs?: number,
  ) => Promise<ApiHit>;
} {
  const hits: ApiHit[] = [];
  const pending = new Map<Request, number>();

  page.on("request", (req) => {
    if (!req.url().includes("/api/v1/customer/")) return;
    pending.set(req, Date.now());
  });

  page.on("response", async (res: Response) => {
    const url = res.url();
    if (!url.includes("/api/v1/customer/")) return;
    const req = res.request();
    const started = pending.get(req) ?? Date.now();
    pending.delete(req);

    let requestBody: string | null = null;
    try {
      requestBody = req.postData() ?? null;
    } catch {
      requestBody = null;
    }

    let responseBody: string | null = null;
    try {
      const text = await res.text();
      responseBody = text.length > 4000 ? `${text.slice(0, 4000)}…` : text;
    } catch {
      responseBody = null;
    }

    const auth = req.headers()["authorization"] || req.headers()["Authorization"] || "";
    hits.push({
      method: req.method(),
      url,
      path: customerPath(url),
      status: res.status(),
      ok: res.ok(),
      requestBody,
      responseBody,
      durationMs: Date.now() - started,
      authHeaderPresent: /^Bearer\s+\S+/i.test(auth),
    });
  });

  return {
    hits,
    find: (pred) => hits.find(pred),
    findAll: (pred) => hits.filter(pred),
    failures: () => hits.filter((h) => !h.ok && h.status !== 0),
    serverErrors: () => hits.filter((h) => h.status >= 500),
    dump: () =>
      hits
        .map(
          (h) =>
            `${h.method} ${h.path} → ${h.status} auth=${h.authHeaderPresent} ${h.durationMs}ms`,
        )
        .join("\n"),
    waitFor: async (pred, timeoutMs = 30_000) => {
      const start = Date.now();
      while (Date.now() - start < timeoutMs) {
        const hit = hits.find(pred);
        if (hit) return hit;
        await page.waitForTimeout(150);
      }
      throw new Error(`API wait timed out.\nRecent hits:\n${hits.slice(-15).map((h) => `${h.method} ${h.path} → ${h.status}`).join("\n")}`);
    },
  };
}

export type ApiMonitor = ReturnType<typeof attachApiMonitor>;
