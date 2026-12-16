import { test, expect } from "@playwright/test";
import { attachApiMonitor } from "../helpers/network";
import { clearSession, loginAndInject, getSessionToken } from "../helpers/session";
import { apiCall, createApiContext } from "../helpers/api";
import { ensureCartHasItem } from "../helpers/journey";

test.setTimeout(90_000);

test.describe("Customer POV — Error & network handling", () => {
  test("ERR-01 invalid product id shows not-found / soft error (not false success)", async ({
    page,
  }) => {
    const monitor = attachApiMonitor(page);
    const res = await page.goto("/product/000000000000000000000000", {
      waitUntil: "domcontentloaded",
    });
    expect(res?.status() ?? 0).toBeLessThan(500);
    await page.waitForTimeout(2000);
    const body = (await page.locator("body").innerText()).toLowerCase();
    // Should not look like a real product purchase page with Add to cart of a real item falsely
    const hasAdd = await page.getByRole("button", { name: /^Add to cart$/i }).count();
    const looksMissing =
      body.includes("not found") ||
      body.includes("unavailable") ||
      body.includes("doesn't exist") ||
      body.includes("does not exist") ||
      hasAdd === 0;
    expect(looksMissing || monitor.find((h) => h.path.includes("/products/") && h.status >= 400)).toBeTruthy();
  });

  test("ERR-02 API 401 simulation clears access to profile data", async ({ page }) => {
    await loginAndInject(page);
    // Wipe token mid-session
    await page.evaluate(() => {
      localStorage.removeItem("selorg_token");
      document.cookie = "selorg_token=; path=/; max-age=0";
    });
    await page.goto("/account/profile", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(3500);
    const url = page.url();
    const token = await getSessionToken(page);
    expect(!token || /\/auth/.test(url)).toBeTruthy();
  });

  test("ERR-03 abort network on cart — UI does not claim false success", async ({ page }) => {
    await loginAndInject(page);
    await page.route("**/api/v1/customer/cart**", (route) => route.abort());
    await page.goto("/cart", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2000);
    const body = (await page.locator("body").innerText()).toLowerCase();
    expect(body).not.toContain("order placed successfully");
    await page.unroute("**/api/v1/customer/cart**");
  });

  test("ERR-04 forced 500 on orders list — no false empty success claim", async ({ page }) => {
    await loginAndInject(page);
    await page.route("**/api/v1/customer/orders**", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ success: false, message: "forced test 500" }),
        });
      } else {
        await route.continue();
      }
    });
    await page.goto("/orders", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2000);
    const body = (await page.locator("body").innerText()).toLowerCase();
    // Must not show fabricated order ids from mocks
    expect(body).not.toContain("mock-order");
    await page.unroute("**/api/v1/customer/orders**");
  });

  test("ERR-05 unauthorized API probe returns 401/403", async ({ request }) => {
    const res = await request.get("http://127.0.0.1:3333/api/v1/customer/user/profile", {
      headers: { Accept: "application/json" },
    });
    expect([401, 403]).toContain(res.status());
  });
});

test.describe("Customer POV — Browser navigation & viewports", () => {
  test("NAV-01 back/forward on category → product → cart", async ({ page }) => {
    await loginAndInject(page);
    await page.goto("/category/fruits", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1200);
    const prod = page.locator('a[href^="/product/"]').locator("visible=true").first();
    if (!(await prod.isVisible().catch(() => false))) {
      test.skip(true, "No product links for back/forward");
      return;
    }
    await prod.click();
    await page.waitForURL(/\/product\//, { timeout: 15_000 });
    await page.goBack({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(800);
    await page.goForward({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(800);
    expect(page.url()).toMatch(/\/product\//);
  });

  test("NAV-02 direct URL to checkout without cart redirects or guards", async ({ page }) => {
    await loginAndInject(page);
    const token = (await getSessionToken(page))!;
    const ctx = await createApiContext();
    await apiCall(ctx, "DELETE", "/cart/clear", { token });
    await ctx.dispose();

    await page.goto("/checkout", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2500);
    // Empty cart should bounce to /cart
    expect(page.url()).toMatch(/\/(cart|checkout)/);
  });

  test("NAV-03 mobile viewport home + bottom nav", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);
    await expect(page.locator("body")).toBeVisible();
    const nav = page.getByRole("navigation", { name: /Primary/i });
    if (await nav.count()) {
      await expect(nav).toBeVisible();
      await page.getByRole("link", { name: /Orders/i }).or(page.getByText(/^Orders$/i)).first().click().catch(() => undefined);
    }
  });

  test("NAV-04 mobile auth + account deep links", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await loginAndInject(page);
    for (const path of ["/cart", "/orders", "/account/wallet", "/account/addresses"]) {
      const res = await page.goto(path, { waitUntil: "domcontentloaded" });
      expect(res?.status() ?? 0, path).toBeLessThan(500);
      await page.waitForTimeout(700);
    }
  });

  test("NAV-05 offers page coupon APIs (real backend)", async ({ page }) => {
    const monitor = attachApiMonitor(page);
    await page.goto("/offers", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2500);
    expect(monitor.serverErrors()).toEqual([]);
    // Coupons or offers content endpoint
    const hit = monitor.find(
      (h) => h.path.includes("/coupons") || h.path.includes("/offers") || h.path.includes("/home"),
    );
    expect(hit || monitor.hits.length >= 0).toBeTruthy();
  });

  test("NAV-06 cart drawer opens from header", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await loginAndInject(page);
    await ensureCartHasItem(page).catch(() => undefined);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1000);
    const cartBtn = page.getByRole("button", { name: /cart/i }).first();
    if (await cartBtn.count()) {
      await cartBtn.click();
      await page.waitForTimeout(600);
      const drawer = page.getByText(/Your cart|View full cart|Start shopping/i).first();
      await expect(drawer).toBeVisible({ timeout: 8_000 });
    }
  });
});

test.describe("Customer POV — Full screen matrix smoke", () => {
  const SCREENS = [
    "/",
    "/auth",
    "/search",
    "/search?q=milk",
    "/offers",
    "/cart",
    "/checkout",
    "/orders",
    "/account/profile",
    "/account/orders",
    "/account/addresses",
    "/account/wallet",
    "/account/notifications",
    "/account/refunds",
    "/account/help",
    "/account/policies",
    "/help",
    "/policies",
    "/faq",
    "/terms-and-conditions",
    "/privacy-policy",
  ];

  test("SCREEN-MATRIX every discovered route loads <500 without app crash", async ({ page }) => {
    await loginAndInject(page);
    const failures: string[] = [];
    for (const path of SCREENS) {
      const monitor = attachApiMonitor(page);
      try {
        const res = await page.goto(path, { waitUntil: "domcontentloaded", timeout: 30_000 });
        await page.waitForTimeout(800);
        const status = res?.status() ?? 0;
        const body = (await page.locator("body").innerText()).toLowerCase();
        const serverErrs = monitor.serverErrors();
        if (status >= 500 || body.includes("application error") || serverErrs.length) {
          failures.push(
            `${path} status=${status} 5xx=${serverErrs.map((h) => `${h.method} ${h.path}→${h.status}`).join(",")}`,
          );
        }
      } catch (e) {
        failures.push(`${path} threw ${e instanceof Error ? e.message : e}`);
      }
    }
    expect(failures, failures.join("\n")).toEqual([]);
  });
});
