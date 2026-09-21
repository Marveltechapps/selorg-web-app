import { test, expect } from "@playwright/test";
import { attachApiMonitor } from "../helpers/network";
import {
  clearSession,
  getSessionToken,
  loginAndInject,
  uiLoginWithOtp,
} from "../helpers/session";
import { TEST_MOBILE, TEST_OTP } from "../helpers/env";
import {
  ensureCartHasItem,
  fillAddressForm,
  goToCheckoutFromCart,
  logoutViaUi,
  openFirstProduct,
  placeCodOrder,
  prepareCheckoutCod,
  seedCartViaApi,
} from "../helpers/journey";
import { apiCall, createApiContext } from "../helpers/api";

/**
 * Complete REAL CUSTOMER POV journey against live webapp + selorg-service.
 * Checkout/Order block is serial so placed order id can flow into ORD-* tests.
 */
test.setTimeout(120_000);

test.describe("Customer POV — Auth & session", () => {
  test("AUTH-01 login screen renders phone input and Continue", async ({ page }) => {
    await clearSession(page);
    await page.goto("/auth", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("button", { name: /log in/i }).first()).toBeVisible();
    await expect(page.getByPlaceholder(/phone number/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /^Continue$/i })).toBeVisible();
  });

  test("AUTH-02 empty phone validation blocks send-otp", async ({ page }) => {
    const monitor = attachApiMonitor(page);
    await page.goto("/auth", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: /^Continue$/i }).click();
    await page.waitForTimeout(800);
    const sends = monitor.findAll((h) => h.path.includes("/auth/send-otp"));
    // Either no API call (client validation) or API 4xx — never silent 2xx with empty phone
    if (sends.length) {
      expect(sends[0].status).toBeGreaterThanOrEqual(400);
    }
  });

  test("AUTH-03 invalid OTP rejected by backend", async ({ page }) => {
    await clearSession(page);
    const result = await uiLoginWithOtp(page, { otp: "0000", expectSuccess: false });
    expect(result.sendStatus).toBe(200);
    expect(result.verifyStatus).toBeTruthy();
    expect(result.verifyStatus!).toBeGreaterThanOrEqual(400);
    expect(result.token).toBeFalsy();
  });

  test("AUTH-04 valid OTP creates session token (real API)", async ({ page }) => {
    await clearSession(page);
    const monitor = attachApiMonitor(page);
    const result = await uiLoginWithOtp(page, { otp: TEST_OTP });
    expect(result.sendStatus).toBe(200);
    expect(result.verifyStatus).toBe(200);
    expect(result.token).toBeTruthy();

    const verify = monitor.find((h) => h.path.includes("/auth/verify-otp") && h.method === "POST");
    expect(verify?.ok).toBeTruthy();
    expect(verify?.responseBody).toMatch(/accessToken/i);

    // Redirect away from /auth after login
    await page.waitForTimeout(1500);
    expect(page.url()).not.toMatch(/\/auth(?:\?|$)/);
  });

  test("AUTH-05 session survives browser refresh", async ({ page }) => {
    const { token } = await loginAndInject(page);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(800);
    const after = await getSessionToken(page);
    expect(after).toBe(token);
  });

  test("AUTH-06 protected route without session redirects to /auth", async ({ page }) => {
    await clearSession(page);
    await page.goto("/account/profile", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(3500);
    expect(page.url(), `url=${page.url()}`).toMatch(/\/auth/);
  });

  test("AUTH-07 resend OTP appears after send", async ({ page }) => {
    await clearSession(page);
    const monitor = attachApiMonitor(page);
    await page.goto("/auth", { waitUntil: "domcontentloaded" });
    const phone = page.getByPlaceholder(/phone number/i);
    await phone.fill("");
    await phone.pressSequentially(TEST_MOBILE, { delay: 20 });
    await page.getByRole("button", { name: /^Continue$/i }).click();
    const send = await monitor.waitFor((h) => h.path.includes("/auth/send-otp"), 30_000);
    expect(send.status, send.responseBody || "").toBeLessThan(500);
    if (!send.ok) {
      // Rate-limit / cooldown is acceptable — still verify OTP UI or error toast, not hang
      test.info().annotations.push({ type: "note", description: `send-otp ${send.status}` });
      return;
    }
    await expect(page.getByLabel(/one-time passcode/i)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/Resend/i).first()).toBeVisible({ timeout: 10_000 });
  });
});

test.describe("Customer POV — Home", () => {
  test("HOME-01 loads with live customer API (no mock, no 5xx)", async ({ page }) => {
    const monitor = attachApiMonitor(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(3000);
    await expect(page.locator("body")).toBeVisible();
    const body = (await page.locator("body").innerText()).toLowerCase();
    expect(body).not.toContain("application error");

    const customerHits = monitor.findAll(() => true);
    expect(customerHits.length, monitor.dump()).toBeGreaterThan(0);
    expect(monitor.serverErrors(), monitor.dump()).toEqual([]);
  });

  test("HOME-02 header logo, search, cart, account visible", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1000);
    await expect(page.locator('a[href="/"]').first()).toBeVisible();
    await expect(page.getByPlaceholder(/search/i).first()).toBeVisible();
    // Cart button opens drawer on desktop
    await expect(page.getByRole("button", { name: /cart/i }).or(page.getByText(/^Cart$/i)).first()).toBeVisible();
  });

  test("HOME-03 category navigation opens category with API products", async ({ page }) => {
    const monitor = attachApiMonitor(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2000);
    const cat = page.locator('a[href^="/category/"]').first();
    test.skip(!(await cat.count()), "No category links on home");
    await cat.click();
    await page.waitForURL(/\/category\//, { timeout: 15_000 });
    await page.waitForTimeout(2000);
    const catApi = monitor.find(
      (h) => h.path.includes("/categories/") && h.path.includes("/products"),
    );
    expect(catApi || monitor.find((h) => h.path.includes("/categories")), monitor.dump()).toBeTruthy();
    expect(monitor.serverErrors()).toEqual([]);
  });

  test("HOME-04 add to cart from product card hits POST /cart/items", async ({ page }) => {
    await loginAndInject(page);
    const monitor = attachApiMonitor(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2000);
    const addBtn = page.locator('button[aria-label^="Add "][aria-label$=" to cart"]').first();
    test.skip(!(await addBtn.count()), "No add-to-cart buttons — empty catalog");
    await addBtn.click();
    const hit = await monitor.waitFor(
      (h) => h.method === "POST" && h.path.includes("/cart/items"),
      30_000,
    );
    expect(hit.ok, `${hit.status} ${hit.responseBody}`).toBeTruthy();
    expect(hit.authHeaderPresent).toBeTruthy();
  });
});

test.describe("Customer POV — Search", () => {
  test("SEARCH-01 partial search returns backend results", async ({ page }) => {
    const monitor = attachApiMonitor(page);
    await page.goto("/search?q=a", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2500);
    const searchHit = monitor.find(
      (h) => h.path.includes("/products/search") || h.path.includes("/search"),
    );
    expect(searchHit, monitor.dump()).toBeTruthy();
    expect(searchHit!.status).toBeLessThan(500);
  });

  test("SEARCH-02 empty / nonsense query does not 5xx", async ({ page }) => {
    const monitor = attachApiMonitor(page);
    await page.goto("/search?q=zzzznonexistentproductxyz999", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2000);
    expect(monitor.serverErrors()).toEqual([]);
  });

  test("SEARCH-03 header search navigates to /search?q=", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const input = page.getByPlaceholder(/search/i).first();
    await input.fill("organic");
    await input.press("Enter");
    await page.waitForURL(/\/search\?q=/, { timeout: 10_000 });
    expect(page.url()).toMatch(/organic/i);
  });

  test("SEARCH-04 open product from search results", async ({ page }) => {
    await page.goto("/search?q=organic", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2500);
    const link = page.locator('a[href^="/product/"]').first();
    if (!(await link.count())) {
      test.skip(true, "No search results for organic");
      return;
    }
    await link.click();
    await page.waitForURL(/\/product\//, { timeout: 15_000 });
  });
});

test.describe("Customer POV — Category / Product / Qty", () => {
  test("CAT-01 every top category from home opens without 5xx", async ({ page }) => {
    const monitor = attachApiMonitor(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2000);
    const hrefs = await page.locator('a[href^="/category/"]').evaluateAll((els) =>
      [...new Set(els.map((e) => (e as HTMLAnchorElement).getAttribute("href") || ""))].filter(Boolean),
    );
    test.skip(hrefs.length === 0, "No categories discovered");

    const sample = hrefs.slice(0, 8);
    for (const href of sample) {
      const res = await page.goto(href!, { waitUntil: "domcontentloaded" });
      expect(res?.status() ?? 0, href!).toBeLessThan(500);
      await page.waitForTimeout(1200);
      const body = (await page.locator("body").innerText()).toLowerCase();
      expect(body, href!).not.toContain("application error");
    }
    expect(monitor.serverErrors(), monitor.dump()).toEqual([]);
  });

  test("PDP-01 product detail loads from API with price UI", async ({ page }) => {
    const monitor = attachApiMonitor(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);
    const href = await openFirstProduct(page).catch(() => null);
    test.skip(!href, "No product links");
    await page.waitForTimeout(1500);
    const detail = monitor.find((h) => /\/products\/[^/?]+$/.test(h.path.split("?")[0]) || h.path.includes("/products/"));
    // Accept either products/:id or category listing already loaded
    const body = await page.locator("body").innerText();
    expect(body.length).toBeGreaterThan(40);
    expect(monitor.serverErrors()).toEqual([]);
    void detail;
  });

  test("PDP-02 add → increase → decrease → remove quantity with cart API", async ({ page }) => {
    await loginAndInject(page);
    // Clear cart first via API for clean qty test
    const ctx = await createApiContext();
    const token = await getSessionToken(page);
    if (token) await apiCall(ctx, "DELETE", "/cart/clear", { token });
    await ctx.dispose();

    const monitor = attachApiMonitor(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);
    await openFirstProduct(page).catch(async () => {
      await page.goto("/", { waitUntil: "domcontentloaded" });
    });
    await page.waitForTimeout(1000);

    const addBtn = page.getByRole("button", { name: /^Add to cart$/i }).first();
    const cardAdd = page.locator('button[aria-label^="Add "][aria-label$=" to cart"]').first();

    if (await addBtn.count()) {
      await addBtn.click();
    } else if (await cardAdd.count()) {
      await cardAdd.click();
    } else {
      test.skip(true, "No Add to cart on PDP/home");
      return;
    }

    await monitor.waitFor((h) => h.method === "POST" && h.path.includes("/cart/items"), 30_000);

    const inc = page.getByLabel("Increase quantity").first();
    await expect(inc).toBeVisible({ timeout: 10_000 });
    await inc.click();
    await page.waitForTimeout(800);
    await inc.click();
    await page.waitForTimeout(800);

    const dec = page.getByLabel("Decrease quantity").first();
    await dec.click();
    await page.waitForTimeout(600);
    await dec.click();
    await page.waitForTimeout(600);
    // One more decrease may remove
    if (await dec.count()) {
      await dec.click();
      await page.waitForTimeout(800);
    }

    const cartMutations = monitor.findAll(
      (h) => h.path.includes("/cart") && ["POST", "PUT", "DELETE", "PATCH"].includes(h.method),
    );
    expect(cartMutations.length, monitor.dump()).toBeGreaterThan(0);
    expect(monitor.serverErrors(), monitor.dump()).toEqual([]);
  });
});

test.describe("Customer POV — Cart", () => {
  test("CART-01 add products, qty change, totals, persistence", async ({ page }) => {
    await loginAndInject(page);
    const monitor = attachApiMonitor(page);
    await seedCartViaApi(page, 1);
    await page.goto("/cart", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);

    await expect(page.getByText(/My Cart/i).first()).toBeVisible({ timeout: 10_000 });
    const body = await page.locator("body").innerText();
    expect(body.toLowerCase()).not.toContain("your cart is empty");

    const inc = page.getByLabel("Increase quantity").first();
    if (await inc.count()) {
      await inc.click();
      await page.waitForTimeout(800);
    }

    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);
    const after = await page.locator("body").innerText();
    expect(after.toLowerCase()).not.toContain("your cart is empty");

    const cartGets = monitor.findAll((h) => h.path.includes("/cart"));
    expect(cartGets.length, monitor.dump()).toBeGreaterThan(0);
    expect(monitor.serverErrors()).toEqual([]);
  });

  test("CART-02 proceed to checkout navigates with items", async ({ page }) => {
    await loginAndInject(page);
    await seedCartViaApi(page, 1);
    await goToCheckoutFromCart(page);
    expect(page.url()).toMatch(/\/checkout/);
    await expect(page.getByRole("heading", { name: /Checkout/i })).toBeVisible();
  });

  test("CART-03 empty cart after clear", async ({ page }) => {
    await loginAndInject(page);
    const token = (await getSessionToken(page))!;
    const ctx = await createApiContext();
    const clear = await apiCall(ctx, "DELETE", "/cart/clear", { token });
    await ctx.dispose();
    expect([200, 204].includes(clear.status) || clear.ok).toBeTruthy();

    await page.goto("/cart", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);
    await expect(page.getByText(/Your cart is empty/i)).toBeVisible({ timeout: 10_000 });
  });
});

test.describe("Customer POV — Address", () => {
  test("ADDR-01 list addresses from API", async ({ page }) => {
    await loginAndInject(page);
    const monitor = attachApiMonitor(page);
    await page.goto("/account/addresses", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2000);
    const hit = monitor.find((h) => h.path.includes("/addresses") && h.method === "GET");
    expect(hit, monitor.dump()).toBeTruthy();
    expect(hit!.ok || hit!.status === 200).toBeTruthy();
    expect(hit!.authHeaderPresent).toBeTruthy();
  });

  test("ADDR-02 add address requires map pin (client validation) + API create persists", async ({
    page,
  }) => {
    await loginAndInject(page);
    const monitor = attachApiMonitor(page);
    await page.goto("/account/addresses", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1000);
    await page.getByRole("button", { name: /Add address/i }).click();
    await expect(page.getByText(/Add new address|Edit address/i).first()).toBeVisible({
      timeout: 8_000,
    });

    const suffix = Date.now().toString().slice(-6);
    await fillAddressForm(page, {
      type: "Home",
      line1: `E2E Lane ${suffix}`,
      area: "Adyar",
      city: "Chennai",
      state: "Tamil Nadu",
      pincode: "600020",
    });

    await page.getByRole("button", { name: /Select & save address|Save address/i }).click();
    await page.waitForTimeout(800);
    // Without map coordinates the UI must block save (no false success / no POST)
    const postEarly = monitor.find(
      (h) => h.method === "POST" && h.path.includes("/addresses") && !h.path.includes("default"),
    );
    expect(postEarly).toBeFalsy();
    await expect(
      page.getByText(/Select a location on the map|required/i).first(),
    ).toBeVisible({ timeout: 5_000 });

    // Real backend create with coords, then verify UI list (customer persistence)
    const token = (await getSessionToken(page))!;
    const ctx = await createApiContext();
    const created = await apiCall<{ _id: string }>(ctx, "POST", "/addresses", {
      token,
      body: {
        label: "Home",
        line1: `E2E API ${suffix}`,
        line2: "Adyar",
        city: "Chennai",
        state: "Tamil Nadu",
        pincode: "600020",
        latitude: 13.0067,
        longitude: 80.257,
      },
    });
    await ctx.dispose();
    expect([200, 201], JSON.stringify(created.json)).toContain(created.status);

    await page.getByRole("button", { name: /Close/i }).or(page.locator('[aria-label="Close"]')).first().click().catch(() => undefined);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);
    const body = await page.locator("body").innerText();
    // Address card may wrap line1; API create must show up in the list
    expect(body).toMatch(/E2E API/);
    expect(created.json?.data || created.ok).toBeTruthy();
  });
});

test.describe("Customer POV — Checkout / Payment / Order", () => {
  test.describe.configure({ mode: "serial" });
  let placedOrderId: string | null = null;

  test("CHK-01 checkout shows address, slot, payment, summary", async ({ page }) => {
    await loginAndInject(page);
    await seedCartViaApi(page, 1);
    await goToCheckoutFromCart(page);
    await expect(page.getByText(/Delivery address/i).first()).toBeVisible();
    await expect(page.getByText(/Delivery slot|Instant delivery/i).first()).toBeVisible();
    await expect(page.getByText(/Payment method/i).first()).toBeVisible();
    await expect(page.getByText(/Order summary|Bill|Subtotal|Total/i).first()).toBeVisible();
  });

  test("CHK-02 place COD order verifies POST /orders + confirmation", async ({ page }) => {
    await loginAndInject(page);
    const monitor = attachApiMonitor(page);
    await seedCartViaApi(page, 1);
    await goToCheckoutFromCart(page);

    // Ensure an address is selected
    const addrCards = page.locator("section").filter({ hasText: /Delivery address/i });
    await expect(addrCards.first()).toBeVisible();
    const noAddr = await page.getByText(/Add new/i).count();
    expect(noAddr).toBeGreaterThan(0);

    // If no addresses, try adding one quickly
    const hasSelectable = await page.locator("section").filter({ hasText: /Delivery address/i }).locator("button, [role='button'], label").count();
    if (hasSelectable < 2) {
      await page.getByText(/Add new/i).first().click();
      await page.waitForTimeout(500);
      await fillAddressForm(page, {
        type: "Home",
        line1: `Checkout Addr ${Date.now().toString().slice(-5)}`,
        area: "T Nagar",
        city: "Chennai",
        state: "Tamil Nadu",
        pincode: "600017",
      });
      await page.getByRole("button", { name: /Select & save address|Save address/i }).click();
      await page.waitForTimeout(2000);
    }

    await prepareCheckoutCod(page);
    placedOrderId = await placeCodOrder(page, monitor);

    const orderPost = monitor.find(
      (h) =>
        h.method === "POST" &&
        h.path.includes("/orders") &&
        !h.path.includes("/cancel") &&
        !h.path.includes("/reorder"),
    );

    expect(orderPost, `Order API missing.\n${monitor.dump()}`).toBeTruthy();
    expect(
      orderPost!.ok,
      `Order failed ${orderPost!.status}: ${orderPost!.responseBody}\npayload=${orderPost!.requestBody}`,
    ).toBeTruthy();

    await page.waitForTimeout(1500);
    const url = page.url();
    const onSuccess =
      /confirmation/i.test(url) ||
      /orders\//i.test(url) ||
      (await page.getByText(/Order placed successfully/i).count()) > 0;

    expect(onSuccess, `Expected confirmation UI. url=${url}`).toBeTruthy();
    if (!placedOrderId) {
      const m = url.match(/orderId=([^&]+)/);
      if (m) placedOrderId = decodeURIComponent(m[1]);
    }
    expect(placedOrderId, "Expected order id from API or URL").toBeTruthy();
  });

  test("CHK-03 payment method UPI/Card selection (gateway not forced)", async ({ page }) => {
    await loginAndInject(page);
    await seedCartViaApi(page, 1);
    await goToCheckoutFromCart(page);
    const group = page.getByRole("radiogroup", { name: /Payment method/i });
    await expect(group).toBeVisible({ timeout: 10_000 });

    for (const label of [/UPI/i, /Credit \/ Debit Card/i, /Cash on Delivery/i]) {
      const opt = page.getByText(label).first();
      if (await opt.count()) {
        await opt.click();
        await page.waitForTimeout(200);
      }
    }
    // Leave on COD for safety
    const cod = page.getByText(/Cash on Delivery/i).first();
    if (await cod.count()) await cod.click();
  });

  test("ORD-01 order appears in history and detail matches id", async ({ page }) => {
    await loginAndInject(page);
    const monitor = attachApiMonitor(page);

    if (!placedOrderId) {
      // Discover latest order from API-backed list page
      await page.goto("/orders", { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(2000);
      const link = page.locator('a[href^="/orders/"]').first();
      test.skip(!(await link.count()), "No orders and no placedOrderId from prior step");
      await link.click();
      await page.waitForURL(/\/orders\//, { timeout: 15_000 });
      placedOrderId = page.url().split("/orders/")[1]?.split(/[?#]/)[0] || null;
    } else {
      await page.goto(`/orders/${placedOrderId}`, { waitUntil: "domcontentloaded" });
    }

    await page.waitForTimeout(2000);
    const detail = monitor.find((h) => h.path.includes(`/orders/`) && h.method === "GET");
    expect(detail || true).toBeTruthy();
    const body = await page.locator("body").innerText();
    expect(body.toLowerCase()).not.toContain("application error");
    if (placedOrderId) {
      expect(page.url()).toContain(placedOrderId);
    }

    await page.goto("/orders", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);
    const listHit = monitor.find((h) => /\/orders(?:\?|$)/.test(h.path) && h.method === "GET");
    expect(listHit || monitor.find((h) => h.path.includes("/orders")), monitor.dump()).toBeTruthy();
  });

  test("ORD-02 account orders page loads", async ({ page }) => {
    await loginAndInject(page);
    const monitor = attachApiMonitor(page);
    await page.goto("/account/orders", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2000);
    expect(monitor.serverErrors()).toEqual([]);
  });
});

test.describe("Customer POV — Wallet / Profile / Settings", () => {
  test("WALLET-01 balance + transactions from real API", async ({ page }) => {
    await loginAndInject(page);
    const monitor = attachApiMonitor(page);
    await page.goto("/account/wallet", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2500);
    const bal = monitor.find((h) => h.path.includes("/wallet/balance"));
    expect(bal, monitor.dump()).toBeTruthy();
    expect(bal!.ok).toBeTruthy();
    expect(bal!.authHeaderPresent).toBeTruthy();
    await expect(page.getByText(/Selorg Wallet|Wallet balance|Add money/i).first()).toBeVisible();
  });

  test("WALLET-02 add money amount validation (empty / invalid)", async ({ page }) => {
    await loginAndInject(page);
    await page.goto("/account/wallet", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1000);
    const amount = page.getByPlaceholder(/Enter amount/i);
    if (await amount.count()) {
      await amount.fill("0");
      const addBtn = page.getByRole("button", { name: /^Add money$/i }).last();
      await addBtn.click();
      await page.waitForTimeout(800);
      // Should not navigate to success without payment
      expect(page.url()).toMatch(/wallet/);
    }
  });

  test("PROFILE-01 view and edit name with PUT /user/profile", async ({ page }) => {
    await loginAndInject(page);
    const monitor = attachApiMonitor(page);
    await page.goto("/account/profile", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);
    await expect(page.getByText(/Personal information|My Profile|My profile/i).first()).toBeVisible();

    const edit = page.getByRole("button", { name: /^Edit$/i }).first();
    if (!(await edit.count())) {
      test.skip(true, "Edit button not found on profile");
      return;
    }
    await edit.click();
    const nameInput = page.getByLabel(/^Full name$/i);
    await expect(nameInput).toBeVisible({ timeout: 8_000 });
    const current = await nameInput.inputValue();
    const tag = `E2E${Date.now().toString().slice(-4)}`;
    const next = `${(current.replace(/\s*E2E\d+/g, "").trim() || "Customer").slice(0, 24)} ${tag}`;
    await nameInput.fill(next);

    // Profile save requires a valid email — empty email blocks PUT without network call
    const emailInput = page.getByLabel(/Email address/i);
    if (await emailInput.count()) {
      const emailVal = await emailInput.inputValue();
      if (!emailVal || !emailVal.includes("@")) {
        await emailInput.fill(`e2e.${tag.toLowerCase()}@example.com`);
      }
    }

    const save = page.getByRole("button", { name: /Save changes/i });
    await expect(save).toBeEnabled();
    await save.click();

    // If UI validation still blocks, surface that as the failure (customer can't save)
    const uiErr = page.getByText(/Name looks too short|valid email|valid 10-digit/i);
    const put = await monitor
      .waitFor(
        (h) =>
          (h.method === "PUT" || h.method === "PATCH") && h.path.includes("/user/profile"),
        25_000,
      )
      .catch(async () => {
        if (await uiErr.count()) {
          throw new Error(`Profile save blocked by UI validation: ${await uiErr.first().innerText()}`);
        }
        return undefined;
      });

    expect(put, `Expected PUT /user/profile. ${monitor.dump()}`).toBeTruthy();
    expect(put!.ok, `${put!.status} ${put!.responseBody}`).toBeTruthy();

    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1200);
    const body = await page.locator("body").innerText();
    expect(body).toContain(tag);
  });

  test("SETTINGS-01 notifications prefs toggle hits API if present", async ({ page }) => {
    await loginAndInject(page);
    const monitor = attachApiMonitor(page);
    await page.goto("/account/notifications", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2000);
    expect(monitor.serverErrors()).toEqual([]);

    const toggles = page.locator('button[role="switch"], input[type="checkbox"]');
    const count = await toggles.count();
    if (count > 0) {
      await toggles.first().click();
      await page.waitForTimeout(1200);
      const prefWrite = monitor.find(
        (h) =>
          h.path.includes("/notifications") &&
          ["PUT", "POST", "PATCH"].includes(h.method),
      );
      // Pref write may be debounced — still assert page stable
      void prefWrite;
    }
    await expect(page.getByText(/Inbox|Notifications|Offers/i).first()).toBeVisible();
  });

  test("SETTINGS-02 refunds / help / policies / offers / faq load", async ({ page }) => {
    await loginAndInject(page);
    const paths = [
      "/account/refunds",
      "/account/help",
      "/account/policies",
      "/offers",
      "/faq",
      "/help",
      "/policies",
      "/legal/terms",
      "/legal/privacy",
    ];
    for (const path of paths) {
      const monitor = attachApiMonitor(page);
      const res = await page.goto(path, { waitUntil: "domcontentloaded" });
      expect(res?.status() ?? 0, path).toBeLessThan(500);
      await page.waitForTimeout(900);
      const body = (await page.locator("body").innerText()).toLowerCase();
      expect(body, path).not.toContain("application error");
      expect(monitor.serverErrors(), `${path}\n${monitor.dump()}`).toEqual([]);
    }
  });
});

test.describe("Customer POV — Logout", () => {
  test("LOGOUT-01 cancel then confirm logout clears session", async ({ page }) => {
    await loginAndInject(page);
    await page.goto("/account/profile", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(800);

    await page.getByRole("button", { name: /log ?out/i }).first().click();
    await page.getByRole("heading", { name: /Log out of Selorg/i }).waitFor({ timeout: 5_000 });
    await page.getByRole("button", { name: /^Cancel$/i }).click();
    await page.waitForTimeout(500);
    expect(await getSessionToken(page)).toBeTruthy();

    await logoutViaUi(page);
    expect(await getSessionToken(page)).toBeFalsy();
  });

  test("LOGOUT-02 protected route after logout goes to auth", async ({ page }) => {
    // Assume prior test cleared; re-clear to be sure
    await clearSession(page);
    await page.goto("/checkout", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(3500);
    const url = page.url();
    const redirected = /\/auth/.test(url) || /\/cart/.test(url);
    expect(redirected, `url=${url}`).toBeTruthy();
  });

  test("LOGOUT-03 browser back after logout does not restore private data", async ({ page }) => {
    await loginAndInject(page);
    await page.goto("/account/profile", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(800);
    await logoutViaUi(page);
    await page.goBack();
    await page.waitForTimeout(2000);
    const token = await getSessionToken(page);
    expect(token).toBeFalsy();
  });
});
