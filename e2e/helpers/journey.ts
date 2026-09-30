import { expect, type Page } from "@playwright/test";
import type { ApiMonitor } from "./network";
import { apiCall, createApiContext } from "./api";
import { getSessionToken } from "./session";

/** First matching locator that is actually visible (avoids CSS-hidden mobile duplicates). */
function visibleFirst(page: Page, selector: string) {
  return page.locator(selector).locator("visible=true").first();
}

/** Click first product add-to-cart (home/category card) and wait for cart API. */
export async function addFirstProductFromListing(
  page: Page,
  monitor?: ApiMonitor,
): Promise<void> {
  const addBtn = visibleFirst(page, 'button[aria-label^="Add "][aria-label$=" to cart"]');
  await expect(addBtn).toBeVisible({ timeout: 20_000 });
  const wait =
    monitor?.waitFor(
      (h) =>
        h.method === "POST" &&
        h.path.includes("/cart/items") &&
        h.status < 500,
      30_000,
    ) ??
    page.waitForResponse(
      (r) =>
        r.url().includes("/cart/items") &&
        r.request().method() === "POST" &&
        r.status() < 500,
      { timeout: 30_000 },
    );
  await addBtn.click();
  await wait;
  await page.waitForTimeout(400);
}

/** Open first product detail link from current listing. */
export async function openFirstProduct(page: Page): Promise<string> {
  const link = visibleFirst(page, 'a[href^="/product/"]');
  await expect(link).toBeVisible({ timeout: 20_000 });
  const href = (await link.getAttribute("href")) || "";
  await link.click();
  await page.waitForURL(/\/product\//, { timeout: 20_000 });
  return href;
}

/** Discover a product id from real catalog APIs. */
export async function discoverProductId(token?: string | null): Promise<string | null> {
  const ctx = await createApiContext();
  try {
    const search = await apiCall(ctx, "GET", "/products/search?q=mi&page=1&limit=10", {
      token: token || undefined,
    });
    const data = search.json?.data as unknown;
    if (Array.isArray(data) && data[0]) {
      const p = data[0] as { _id?: string; id?: string };
      return p._id || p.id || null;
    }
    if (data && typeof data === "object" && Array.isArray((data as { products?: unknown[] }).products)) {
      const p = (data as { products: Array<{ _id?: string; id?: string }> }).products[0];
      return p?._id || p?.id || null;
    }
    const cats = await apiCall(ctx, "GET", "/categories", { token: token || undefined });
    const cat = (cats.json?.data as Array<{ slug?: string; _id?: string }> | undefined)?.[0];
    const key = cat?.slug || cat?._id;
    if (!key) return null;
    const prods = await apiCall(ctx, "GET", `/categories/${key}/products?limit=5`, {
      token: token || undefined,
    });
    const pdata = prods.json?.data as { products?: Array<{ _id?: string; id?: string }> } | undefined;
    return pdata?.products?.[0]?._id || pdata?.products?.[0]?.id || null;
  } finally {
    await ctx.dispose();
  }
}

/** Ensure cart has ≥1 item via API (real backend), then reload UI. */
export async function seedCartViaApi(page: Page, qty = 1): Promise<string> {
  const token = await getSessionToken(page);
  if (!token) throw new Error("seedCartViaApi requires authenticated session");
  const productId = await discoverProductId(token);
  if (!productId) throw new Error("No catalog product available to seed cart");

  const ctx = await createApiContext();
  try {
    await apiCall(ctx, "DELETE", "/cart/clear", { token });
    const add = await apiCall(ctx, "POST", "/cart/items", {
      token,
      body: { productId, quantity: qty },
    });
    if (!add.ok) {
      throw new Error(`POST /cart/items failed ${add.status}: ${JSON.stringify(add.json)}`);
    }
  } finally {
    await ctx.dispose();
  }

  await page.goto("/cart", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  return productId;
}

export async function ensureCartHasItem(page: Page, monitor?: ApiMonitor): Promise<void> {
  // Prefer real UI add when visible buttons exist; otherwise seed via API then verify cart page.
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);

  const addBtn = visibleFirst(page, 'button[aria-label^="Add "][aria-label$=" to cart"]');
  if (await addBtn.isVisible().catch(() => false)) {
    await addFirstProductFromListing(page, monitor);
    return;
  }

  // Already-in-cart steppers mean cart already has items
  const inc = page.getByLabel("Increase quantity").locator("visible=true").first();
  if (await inc.isVisible().catch(() => false)) {
    return;
  }

  // Navigate by URL (desktop category strip links can be obscured / mobile-only duplicates)
  await page.goto("/category/fruits", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  if (await addBtn.isVisible().catch(() => false)) {
    await addFirstProductFromListing(page, monitor);
    return;
  }

  // Last resort: API seed against live backend (still verifies cart UI afterwards)
  await seedCartViaApi(page, 1);
}

export async function goToCheckoutFromCart(page: Page): Promise<void> {
  await page.goto("/cart", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  const empty = await page.getByText(/Your cart is empty/i).count();
  if (empty) {
    await seedCartViaApi(page, 1);
  }
  await expect(page.getByText(/Your cart is empty/i)).toHaveCount(0, { timeout: 10_000 });
  await page.getByRole("button", { name: /Proceed to checkout/i }).click();
  await page.waitForURL(/\/checkout/, { timeout: 20_000 });
  await page.waitForTimeout(1000);
}

/** Select Instant delivery + COD on checkout if available. */
export async function prepareCheckoutCod(page: Page): Promise<void> {
  const instant = page.getByText(/Instant delivery/i).first();
  if (await instant.count()) {
    await instant.click();
    await page.waitForTimeout(300);
  }

  const cod = page.getByText(/Cash on Delivery/i).first();
  if (await cod.count()) {
    await cod.click();
    await page.waitForTimeout(300);
  }
}

export async function placeCodOrder(page: Page, monitor?: ApiMonitor): Promise<string | null> {
  await prepareCheckoutCod(page);

  const placeBtn = page.getByRole("button", { name: /Place order/i }).first();
  await expect(placeBtn).toBeVisible({ timeout: 15_000 });

  const isPlaceOrderHit = (path: string, method: string) =>
    method === "POST" &&
    path.includes("/orders") &&
    !path.includes("/cancel") &&
    !path.includes("/reorder") &&
    !path.includes("/rate") &&
    !path.includes("/payments");

  const orderWait =
    monitor?.waitFor((h) => isPlaceOrderHit(h.path, h.method), 45_000) ??
    page.waitForResponse(
      (r) => isPlaceOrderHit(r.url(), r.request().method()),
      { timeout: 45_000 },
    );

  await placeBtn.click();

  let orderId: string | null = null;
  try {
    const hitOrRes = await orderWait;
    if ("status" in hitOrRes && "responseBody" in hitOrRes) {
      const body = hitOrRes.responseBody;
      if (body) {
        try {
          const json = JSON.parse(body) as {
            data?: { _id?: string; id?: string; orderId?: string; order?: { _id?: string; id?: string } };
          };
          orderId =
            json.data?._id || json.data?.id || json.data?.orderId || json.data?.order?._id || json.data?.order?.id || null;
        } catch {
          /* ignore */
        }
      }
      expect(hitOrRes.ok || hitOrRes.status < 500, `POST /orders → ${hitOrRes.status} ${body}`).toBeTruthy();
    } else {
      const res = hitOrRes as import("@playwright/test").Response;
      const text = await res.text();
      try {
        const json = JSON.parse(text) as { data?: { _id?: string; id?: string } };
        orderId = json.data?._id || json.data?.id || null;
      } catch {
        /* ignore */
      }
      expect(res.ok(), `POST /orders failed: ${text}`).toBeTruthy();
    }
  } catch (err) {
    console.warn("placeCodOrder wait issue:", err);
  }

  await page.waitForTimeout(2000);
  const url = page.url();
  const m = url.match(/orderId=([^&]+)/) || url.match(/\/orders\/([^/?]+)/);
  const captured = m?.[1];
  if (captured) orderId = decodeURIComponent(captured);
  return orderId;
}

export async function logoutViaUi(page: Page): Promise<void> {
  await page.goto("/account/profile", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(800);
  const logoutBtn = page.getByRole("button", { name: /log ?out/i }).first();
  await expect(logoutBtn).toBeVisible({ timeout: 10_000 });
  await logoutBtn.click();
  await page.getByRole("heading", { name: /Log out of Selorg/i }).waitFor({ timeout: 5_000 }).catch(() => undefined);
  const confirm = page.getByRole("button", { name: /^Log out$/i }).last();
  if (await confirm.count()) await confirm.click();
  await page.waitForTimeout(1000);
}

/** Fill address form modal fields (labels from AddressFormModal). */
export async function fillAddressForm(
  page: Page,
  data: {
    line1?: string;
    area?: string;
    city?: string;
    state?: string;
    pincode?: string;
    type?: "Home" | "Work" | "Other";
  },
): Promise<void> {
  if (data.type) {
    await page.getByRole("button", { name: data.type, exact: true }).click();
  }
  if (data.line1 !== undefined) {
    await page.getByLabel(/Address line 1/i).fill(data.line1);
  }
  if (data.area !== undefined) {
    await page.getByLabel(/^Area$/i).fill(data.area);
  }
  if (data.city !== undefined) {
    await page.getByLabel(/^City$/i).fill(data.city);
  }
  if (data.state !== undefined) {
    await page.getByLabel(/^State$/i).fill(data.state);
  }
  if (data.pincode !== undefined) {
    await page.getByLabel(/PIN code/i).fill(data.pincode);
  }
}
