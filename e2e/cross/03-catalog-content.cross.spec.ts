import { test, expect } from "@playwright/test";
import {
  adminCall,
  customerCall,
  call,
  loginAdminApi,
  loginCustomerApi,
  type AdminSession,
  type CustomerSession,
} from "./helpers/crossApi";
import { COLLECTIONS, dbConnect, dbFindById } from "./helpers/db";
import { verdict, recordFlow } from "./helpers/results";
import { WEB_BASE, API_BASE } from "./helpers/crossEnv";

/**
 * CROSS-SYSTEM: Catalog / content / banner synchronization.
 * Admin Dashboard actions → Backend → DB → Customer API → Customer Web UI.
 * NOTE: no serial mode — dependencies use explicit test.skip guards so that a
 * legitimate product failure (e.g. XS-CAT-05 banner visibility gap) does not
 * prevent the remaining cross-system checks from executing.
 */
test.setTimeout(300_000);

let admin: AdminSession;
let customer: CustomerSession;
let dbReady = false;

const tag = Date.now().toString().slice(-6);
const productSku = `XS-PROD-${tag}`;
const productName = `CrossSys Apple ${tag}`;
let productId = "";
let categoryId = "";
let categorySlug = "";
let bannerId = "";

/** Customer search helper — returns matching product docs. */
async function customerSearch(q: string): Promise<Array<Record<string, unknown>>> {
  const res = await customerCall("GET", `/products/search?q=${encodeURIComponent(q)}&page=1&limit=20`, {
    token: customer.token,
  });
  const data = res.json?.data as unknown;
  if (Array.isArray(data)) return data as Array<Record<string, unknown>>;
  if (Array.isArray((data as { products?: unknown[] })?.products)) {
    return (data as { products: Array<Record<string, unknown>> }).products;
  }
  return [];
}

test.beforeAll(async () => {
  dbReady = await dbConnect();
  admin = await loginAdminApi();
  customer = await loginCustomerApi();
});

test("XS-CAT-01 admin creates product → DB → customer search + detail APIs", async () => {
  const started = Date.now();
  const problems: string[] = [];

  // Discover a real category to attach the product to
  const cats = await customerCall<Array<{ _id?: string; id?: string; slug?: string; name?: string }>>("GET", "/categories", {
    token: customer.token,
  });
  const catList = Array.isArray(cats.json?.data) ? cats.json!.data! : [];
  const cat = catList.find((c) => (c._id ?? c.id) && c.slug) ?? catList[0];
  const catId = String(cat?._id ?? cat?.id ?? "");
  if (!cat || !catId || catId === "undefined") {
    recordFlow({ id: "XS-CAT-01", title: "Admin product create sync", category: "Product/Catalog Sync", status: "BLOCKED", details: "no category" });
    test.skip(true, "No category to attach product");
    return;
  }
  categoryId = catId;

  // Create via the REAL admin products API (same endpoint the dashboard Catalog page uses)
  const create = await call<{ _id?: string }>("POST", `${API_BASE}/api/v1/admin/products`, {
    token: admin.token,
    body: {
      sku: productSku,
      name: productName,
      classification: "Style",
      price: 123,
      mrp: 149,
      categoryId,
      status: "active",
      isActive: true,
      isSaleable: true,
      isPurchasable: true,
      stockQuantity: 50,
      stock: 50,
      description: "Cross-system E2E product",
      images: ["https://via.placeholder.com/300.png"],
    },
  });
  productId = String(create.json?.data?._id ?? "");
  if (create.status !== 201 && create.status !== 200) {
    problems.push(`POST /admin/products → ${create.status}: ${JSON.stringify(create.json)}`);
  }
  if (!productId) problems.push("no product id returned");

  // DB source of truth
  const dbProduct = dbReady && productId ? await dbFindById(COLLECTIONS.products, productId) : null;
  if (dbReady && !dbProduct) problems.push("customer_products doc missing");
  if (dbProduct) {
    if (String(dbProduct.sku) !== productSku) problems.push(`DB sku=${dbProduct.sku}`);
    if (Number(dbProduct.price) !== 123) problems.push(`DB price=${dbProduct.price}`);
    if (String(dbProduct.categoryId) !== categoryId) problems.push(`DB categoryId=${dbProduct.categoryId} ≠ ${categoryId}`);
  }

  // Customer search API (poll — search may index/cache)
  let found = false;
  for (let i = 0; i < 8 && !found; i++) {
    const results = await customerSearch(`CrossSys Apple`);
    found = results.some((p) => String(p._id ?? p.id ?? "") === productId);
    if (!found) await new Promise((r) => setTimeout(r, 1500));
  }
  if (!found) problems.push("customer search does not return the new product within 12s");

  // Customer product detail API — response shape: { product, variants, relatedProducts }
  if (productId) {
    const detail = await customerCall<{ product?: Record<string, unknown> }>("GET", `/products/${productId}`, { token: customer.token });
    if (detail.status !== 200) {
      problems.push(`GET /customer/products/:id → ${detail.status}`);
    } else {
      const d = detail.json?.data?.product ?? {};
      if (Number(d.price ?? NaN) !== 123) problems.push(`customer detail price=${d.price} expected 123`);
      if (!String(d.name ?? "").includes("CrossSys Apple")) problems.push(`customer detail name="${d.name}"`);
    }
  }

  verdict(
    {
      id: "XS-CAT-01",
      title: "Admin product create → DB → customer search/detail",
      category: "Product/Catalog Sync",
      status: problems.length ? "FAIL" : "PASS",
      adminDashboard: `POST /admin/products → ${create.status}`,
      backendApi: `search found=${found}`,
      database: dbReady ? (dbProduct ? `doc present price=${dbProduct.price}` : "MISSING") : "DB unreachable",
      customerWebApp: `detail API ${productId ? "fetched" : "n/a"}`,
      durationMs: Date.now() - started,
      evidence: { productId, sku: productSku, dbProduct: dbProduct ? { sku: dbProduct.sku, price: dbProduct.price, isActive: dbProduct.isActive, status: dbProduct.status } : null, found },
    },
    {
      severity: "Critical",
      sourceApp: "Admin Dashboard",
      targetApp: "Customer Web App",
      workflow: "Admin creates product → customer_products → customer search + PDP",
      expected: "Customer can find and open the new product with correct price",
      actual: problems.join("; ") || "product visible to customer",
      apiEndpoint: "/api/v1/admin/products",
      httpMethod: "POST",
      requestEvidence: { sku: productSku, name: productName, price: 123, categoryId },
      responseEvidence: { create: create.status, found },
      dbEvidence: dbProduct ? { _id: dbProduct._id, sku: dbProduct.sku, price: dbProduct.price } : "missing",
      reproSteps: ["Admin POST /admin/products", "Check customer_products", "Customer search 'CrossSys Apple'", "GET /customer/products/:id"],
    },
  );
  expect(problems, problems.join("; ")).toEqual([]);
});

test("XS-CAT-02 admin price update propagates to customer API", async () => {
  const started = Date.now();
  test.skip(!productId, "depends on XS-CAT-01");
  const problems: string[] = [];

  const upd = await call("PUT", `${API_BASE}/api/v1/admin/products/${productId}`, {
    token: admin.token,
    body: { price: 99, mrp: 149 },
  });
  if (upd.status !== 200) problems.push(`PUT /admin/products/:id → ${upd.status}: ${JSON.stringify(upd.json)}`);

  // DB
  const dbProduct = dbReady ? await dbFindById(COLLECTIONS.products, productId) : null;
  if (dbReady && Number(dbProduct?.price) !== 99) problems.push(`DB price=${dbProduct?.price} expected 99`);

  // Customer detail API (poll for cache)
  let custPrice = NaN;
  for (let i = 0; i < 8; i++) {
    const detail = await customerCall<{ product?: { price?: number } }>("GET", `/products/${productId}`, { token: customer.token });
    custPrice = Number(detail.json?.data?.product?.price ?? NaN);
    if (custPrice === 99) break;
    await new Promise((r) => setTimeout(r, 1500));
  }
  if (custPrice !== 99) problems.push(`customer API price=${custPrice} expected 99 (stale cache?)`);

  verdict(
    {
      id: "XS-CAT-02",
      title: "Admin price update → DB → customer API",
      category: "Product/Catalog Sync",
      status: problems.length ? "FAIL" : "PASS",
      adminDashboard: `PUT price=99 → ${upd.status}`,
      backendApi: `customer detail price=${custPrice}`,
      database: dbReady ? `price=${dbProduct?.price}` : "DB unreachable",
      customerWebApp: `price=${custPrice}`,
      durationMs: Date.now() - started,
      evidence: { custPrice, dbPrice: dbProduct?.price },
    },
    {
      severity: "High",
      sourceApp: "Admin Dashboard",
      targetApp: "Customer Web App",
      workflow: "Admin updates price → customer_products → GET /customer/products/:id",
      expected: "Customer sees ₹99 within cache TTL",
      actual: problems.join("; ") || `customer sees ${custPrice}`,
      apiEndpoint: "/api/v1/admin/products/:id",
      httpMethod: "PUT",
      requestEvidence: { price: 99 },
      responseEvidence: { custPrice },
      dbEvidence: dbProduct ? { price: dbProduct.price, updatedAt: dbProduct.updatedAt } : "missing",
      reproSteps: ["Admin PUT price=99", "Customer GET /products/:id repeatedly", "Compare"],
    },
  );
  expect(problems, problems.join("; ")).toEqual([]);
});

test("XS-CAT-03 admin deactivation removes product from customer catalog", async () => {
  const started = Date.now();
  test.skip(!productId, "depends on XS-CAT-01");
  const problems: string[] = [];
  const gaps: string[] = [];

  // 1) Deactivate via status only (dashboard "status" patch)
  const patchStatus = await call("PATCH", `${API_BASE}/api/v1/customer/admin/home/products/${productId}/status`, {
    token: admin.token,
    body: { status: "inactive" },
  });
  // Fallback to admin products PUT if the home status route is not the one
  if (patchStatus.status !== 200) {
    await call("PUT", `${API_BASE}/api/v1/admin/products/${productId}`, {
      token: admin.token,
      body: { status: "inactive" },
    });
  }

  // Does customer search still return it after status=inactive (but isActive=true)?
  await new Promise((r) => setTimeout(r, 2500));
  const afterStatus = await customerSearch("CrossSys Apple");
  const visibleAfterStatus = afterStatus.some((p) => String(p._id ?? p.id ?? "") === productId);
  const dbAfterStatus = dbReady ? await dbFindById(COLLECTIONS.products, productId) : null;
  if (visibleAfterStatus) {
    gaps.push(
      `Product with status="${dbAfterStatus?.status}" still visible in customer search because search filters on isActive=${dbAfterStatus?.isActive}, not status`,
    );
  }

  // 2) Full deactivation (isActive=false) — the flag customer search actually filters on
  await call("PUT", `${API_BASE}/api/v1/admin/products/${productId}`, {
    token: admin.token,
    body: { isActive: false, status: "inactive" },
  });
  let visibleAfterFull = true;
  for (let i = 0; i < 8 && visibleAfterFull; i++) {
    const res = await customerSearch("CrossSys Apple");
    visibleAfterFull = res.some((p) => String(p._id ?? p.id ?? "") === productId);
    if (visibleAfterFull) await new Promise((r) => setTimeout(r, 1500));
  }
  if (visibleAfterFull) problems.push("product still in customer search after isActive=false");

  // Customer detail should also refuse/hide
  const detail = await customerCall("GET", `/products/${productId}`, { token: customer.token });
  const detailHidden = detail.status === 404 || detail.json?.success === false;
  if (!detailHidden) gaps.push(`customer PDP API still returns deactivated product (status=${detail.status})`);

  const allIssues = [...problems, ...gaps];
  verdict(
    {
      id: "XS-CAT-03",
      title: "Admin deactivation → customer catalog visibility",
      category: "Product/Catalog Sync",
      status: problems.length ? "FAIL" : gaps.length ? "FAIL" : "PASS",
      adminDashboard: "status=inactive then isActive=false",
      backendApi: `search visible after status-only=${visibleAfterStatus}; after full=${visibleAfterFull}; PDP hidden=${detailHidden}`,
      database: dbReady ? `status=${dbAfterStatus?.status} isActive=${dbAfterStatus?.isActive}` : "DB unreachable",
      customerWebApp: `search visible=${visibleAfterFull}`,
      durationMs: Date.now() - started,
      evidence: { visibleAfterStatus, visibleAfterFull, detailHidden, db: dbAfterStatus ? { status: dbAfterStatus.status, isActive: dbAfterStatus.isActive } : null },
      details: gaps.join(" | ") || undefined,
    },
    {
      severity: visibleAfterStatus ? "High" : "Medium",
      sourceApp: "Admin Dashboard",
      targetApp: "Customer Web App",
      workflow: "Admin deactivates product → customer search/PDP must hide it",
      expected: "status=inactive hides product from customer catalog",
      actual: allIssues.join("; ") || "product hidden after deactivation",
      apiEndpoint: "/api/v1/customer/products/search",
      httpMethod: "GET",
      responseEvidence: { visibleAfterStatus, visibleAfterFull, detailStatus: detail.status },
      dbEvidence: dbAfterStatus ? { status: dbAfterStatus.status, isActive: dbAfterStatus.isActive } : "missing",
      reproSteps: ["Admin set status=inactive", "Customer search product", "Admin set isActive=false", "Customer search again"],
    },
  );
  // Hard fail only on the full-deactivation gap; the status/isActive mismatch is recorded as an issue either way
  expect(problems, problems.join("; ")).toEqual([]);
});

test("XS-CAT-04 admin creates category → DB → customer categories API", async () => {
  const started = Date.now();
  const problems: string[] = [];
  categorySlug = `xs-cat-${tag}`;
  const catName = `XS Category ${tag}`;

  const create = await customerCall<{ _id?: string }>("POST", "/admin/categories", {
    token: admin.token,
    body: { name: catName, slug: categorySlug, isActive: true, order: 999 },
  });
  categoryId = String(create.json?.data?._id ?? "");
  if (create.status !== 201 && create.status !== 200) problems.push(`POST /customer/admin/categories → ${create.status}: ${JSON.stringify(create.json)}`);

  const dbCat = dbReady && categoryId ? await dbFindById(COLLECTIONS.categories, categoryId) : null;
  if (dbReady && !dbCat) problems.push("customer_categories doc missing");

  // Customer categories list
  let found = false;
  for (let i = 0; i < 8 && !found; i++) {
    const list = await customerCall<Array<{ _id?: string; slug?: string }>>("GET", "/categories", { token: customer.token });
    const arr = Array.isArray(list.json?.data) ? list.json!.data! : [];
    found = arr.some((c) => String(c.slug) === categorySlug);
    if (!found) await new Promise((r) => setTimeout(r, 1200));
  }
  if (!found) problems.push("customer /categories does not include new category");

  // Category detail + products page API
  if (found) {
    const detail = await customerCall("GET", `/categories/${categorySlug}`, { token: customer.token });
    if (detail.status >= 500) problems.push(`GET /categories/${categorySlug} → ${detail.status}`);
  }

  verdict(
    {
      id: "XS-CAT-04",
      title: "Admin category create → DB → customer categories",
      category: "Product/Catalog Sync",
      status: problems.length ? "FAIL" : "PASS",
      adminDashboard: `POST /admin/categories → ${create.status}`,
      backendApi: `customer /categories contains=${found}`,
      database: dbReady ? (dbCat ? `doc slug=${dbCat.slug}` : "MISSING") : "DB unreachable",
      customerWebApp: `slug=${categorySlug}`,
      durationMs: Date.now() - started,
      evidence: { categoryId, categorySlug, found },
    },
    {
      severity: "High",
      sourceApp: "Admin Dashboard",
      targetApp: "Customer Web App",
      workflow: "Admin creates category → customer_categories → GET /customer/categories",
      expected: "Customer category list includes new category",
      actual: problems.join("; ") || "category visible",
      apiEndpoint: "/api/v1/customer/admin/categories",
      httpMethod: "POST",
      requestEvidence: { name: catName, slug: categorySlug },
      responseEvidence: { create: create.status, found },
      dbEvidence: dbCat ? { _id: dbCat._id, slug: dbCat.slug, isActive: dbCat.isActive } : "missing",
      reproSteps: ["Admin POST /customer/admin/categories", "Customer GET /categories", "Match slug"],
    },
  );
  expect(problems, problems.join("; ")).toEqual([]);
});

/**
 * XS-CAT-05/06/07 — banner lifecycle, combined into ONE test because Playwright
 * restarts the worker process after a test failure, wiping module state.
 * Records THREE separate flow verdicts (05 create-visibility, 06 curation+link,
 * 07 deactivation) and fails the test on the real create-visibility gap.
 */
test("XS-CAT-05/06/07 banner lifecycle: create → visibility gap → curation → UI link → deactivation", async ({ browser }) => {
  const bannerTitle = `XS Banner ${tag}`;
  let bannerIdLocal = "";
  let heroDefIdLocal = "";
  let heroOriginalIds: string[] = [];
  let targetSlugLocal = "";

  // Use a REAL CDN image from an existing banner — the backend sanitizer
  // (utils/mediaEnrichment.isStubImageUrl) blanks placeholder hosts by design.
  let bannerImg = "";
  if (dbReady) {
    const existing = await import("./helpers/db").then((m) =>
      m.dbFind("customer_banners", { slot: "hero", isActive: true }),
    );
    const withImg = existing.find((b) => typeof b.imageUrl === "string" && (b.imageUrl as string).trim());
    bannerImg = String(withImg?.imageUrl ?? "");
  }
  if (!bannerImg) {
    recordFlow({ id: "XS-CAT-05", title: "Banner create → home visibility", category: "Content Sync", status: "BLOCKED", details: "no real banner image in DB to reuse" });
    recordFlow({ id: "XS-CAT-06", title: "Curation → home → link", category: "Content Sync", status: "BLOCKED", details: "no real banner image" });
    recordFlow({ id: "XS-CAT-07", title: "Banner deactivation", category: "Content Sync", status: "BLOCKED", details: "no real banner image" });
    test.skip(true, "no real banner image available");
    return;
  }

  // ── Phase 1 (XS-CAT-05): create → DB → customer home visibility ──────────
  const started5 = Date.now();
  const problems5: string[] = [];
  const cats = await customerCall<Array<{ slug?: string; name?: string }>>("GET", "/categories", { token: customer.token });
  const catArr = Array.isArray(cats.json?.data) ? cats.json!.data! : [];
  const target = catArr.find((c) => c.slug === "fruits") ?? catArr[0];
  if (!target?.slug) {
    recordFlow({ id: "XS-CAT-05", title: "Banner create → home visibility", category: "Content Sync", status: "BLOCKED", details: "no category target" });
    recordFlow({ id: "XS-CAT-06", title: "Curation → home → link", category: "Content Sync", status: "BLOCKED", details: "no category target" });
    recordFlow({ id: "XS-CAT-07", title: "Banner deactivation", category: "Content Sync", status: "BLOCKED", details: "no category target" });
    test.skip(true, "no category target");
    return;
  }
  targetSlugLocal = String(target.slug);

  const create = await customerCall<{ _id?: string }>("POST", "/admin/banners", {
    token: admin.token,
    body: {
      slot: "hero",
      title: bannerTitle,
      imageUrl: bannerImg,
      bannerImageUrl: bannerImg,
      presentationMode: "single",
      isActive: true,
      isNavigable: true,
      redirectType: "category",
      redirectValue: targetSlugLocal,
      order: 1,
    },
  });
  bannerIdLocal = String(create.json?.data?._id ?? "");
  bannerId = bannerIdLocal;
  if (create.status !== 201 && create.status !== 200) problems5.push(`POST /admin/banners → ${create.status}: ${JSON.stringify(create.json)}`);

  const dbBanner = dbReady && bannerIdLocal ? await dbFindById("customer_banners", bannerIdLocal) : null;
  if (dbReady && !dbBanner) problems5.push("customer_banners doc missing");
  if (dbBanner && dbBanner.isActive !== true) problems5.push(`DB isActive=${dbBanner.isActive}`);

  let homeHas5 = false;
  for (let i = 0; i < 8 && !homeHas5; i++) {
    const home = await customerCall<{ sections?: Record<string, Array<Record<string, unknown>> | undefined> }>("GET", "/home", {
      token: customer.token,
    });
    const sections = home.json?.data?.sections ?? {};
    homeHas5 = Object.values(sections).some(
      (items) => Array.isArray(items) && items.some((b) => String(b._id ?? "") === bannerIdLocal || String(b.title ?? "") === bannerTitle),
    );
    if (!homeHas5) await new Promise((r) => setTimeout(r, 1500));
  }

  // Root-cause evidence: hero_banner section definition curates bannerIds
  if (dbReady) {
    const defs = await import("./helpers/db").then((m) => m.dbFind("customer_home_section_definitions", { key: "hero_banner" }));
    const heroDef = (defs[0] as Record<string, unknown> | undefined) ?? null;
    heroDefIdLocal = String(heroDef?._id ?? "");
    heroOriginalIds = Array.isArray(heroDef?.bannerIds) ? (heroDef!.bannerIds as unknown[]).map(String) : [];
  }
  if (!homeHas5) {
    problems5.push(
      `customer /home does not include the new ACTIVE hero banner after 12s. Root cause: hero_banner section definition has curated bannerIds=${JSON.stringify(heroOriginalIds)} — banner creation does NOT register the banner in the home section, so it is stored in DB but never exposed to customers`,
    );
  }

  verdict(
    {
      id: "XS-CAT-05",
      title: "Admin banner create → DB → customer home visibility",
      category: "Content Sync",
      status: problems5.length ? "FAIL" : "PASS",
      adminDashboard: `POST /admin/banners → ${create.status} (banner active in DB)`,
      backendApi: `/home contains=${homeHas5}`,
      database: dbReady ? (dbBanner ? `doc present isActive=${dbBanner.isActive}` : "MISSING") : "DB unreachable",
      customerWebApp: homeHas5 ? "banner in home payload" : "banner ABSENT from home payload",
      durationMs: Date.now() - started5,
      evidence: { bannerId: bannerIdLocal, homeHas: homeHas5, heroDefId: heroDefIdLocal, heroBannerIds: heroOriginalIds, targetSlug: targetSlugLocal },
      details: !homeHas5 ? "Banner stored active in DB but not exposed by customer API (curated home section)" : undefined,
    },
    {
      severity: "High",
      sourceApp: "Admin Dashboard",
      targetApp: "Customer Web App",
      workflow: "Admin creates ACTIVE hero banner (redirectType=category) → customer_banners → GET /customer/home",
      expected: "Active banner appears in customer home payload",
      actual: problems5.join("; ") || "banner visible in home payload",
      apiEndpoint: "/api/v1/customer/admin/banners",
      httpMethod: "POST",
      requestEvidence: { title: bannerTitle, slot: "hero", isActive: true, redirectType: "category", redirectValue: targetSlugLocal },
      responseEvidence: { create: create.status, homeHas: homeHas5 },
      dbEvidence: dbBanner
        ? { banner: { _id: dbBanner._id, isActive: dbBanner.isActive, slot: dbBanner.slot }, heroSectionDefinition: { _id: heroDefIdLocal, bannerIds: heroOriginalIds } }
        : "missing",
      reproSteps: [
        "Admin POST /customer/admin/banners (slot=hero, isActive=true)",
        "Verify customer_banners doc isActive=true",
        "Customer GET /home — banner absent",
        "DB: customer_home_section_definitions hero_banner.bannerIds does not include the new banner",
      ],
    },
  );

  // ── Phase 2 (XS-CAT-06): curation → home → UI render → link navigation ────
  const started6 = Date.now();
  const problems6: string[] = [];
  let homeHas6 = false;
  let customerUiState6 = "";
  let finalUrl6 = "";
  let upd6Status = 0;
  if (!bannerIdLocal || !heroDefIdLocal) {
    recordFlow({ id: "XS-CAT-06", title: "Curation → home → link", category: "Content Sync", status: "BLOCKED", details: "missing banner/heroDef" });
  } else {
    const curatedIds = [...heroOriginalIds, bannerIdLocal];
    const upd = await customerCall("PUT", `/admin/home/section-definitions/${heroDefIdLocal}`, {
      token: admin.token,
      body: { bannerIds: curatedIds },
    });
    upd6Status = upd.status;
    if (upd.status !== 200) problems6.push(`PUT /admin/home/section-definitions/:id → ${upd.status}: ${JSON.stringify(upd.json)}`);

    if (dbReady) {
      const def = await dbFindById("customer_home_section_definitions", heroDefIdLocal);
      const ids = Array.isArray(def?.bannerIds) ? (def!.bannerIds as unknown[]).map(String) : [];
      if (!ids.includes(bannerIdLocal)) problems6.push(`DB section definition bannerIds=${JSON.stringify(ids)} missing new banner`);
    }

    for (let i = 0; i < 8 && !homeHas6; i++) {
      const home = await customerCall<{ sections?: Record<string, Array<Record<string, unknown>> | undefined> }>("GET", "/home", {
        token: customer.token,
      });
      const hero = home.json?.data?.sections?.["hero_banner"] ?? [];
      homeHas6 = Array.isArray(hero) && hero.some((b) => String(b._id ?? "") === bannerIdLocal);
      if (!homeHas6) await new Promise((r) => setTimeout(r, 1500));
    }
    if (!homeHas6) problems6.push("customer /home hero_banner does not include curated banner");

    const ctx = await browser.newContext({ baseURL: WEB_BASE });
    const page = await ctx.newPage();
    try {
      await page.goto("/", { waitUntil: "domcontentloaded" });
      const slide = page.locator(`button[aria-label="${bannerTitle}"]`);
      await slide.waitFor({ state: "attached", timeout: 20_000 }).catch(() => undefined);
      if ((await slide.count()) === 0) {
        problems6.push("customer home UI does not render the curated hero banner slide");
        customerUiState6 = "banner slide NOT in DOM";
      } else {
        customerUiState6 = "banner slide rendered in hero carousel";
        if (!(await slide.isVisible())) {
          const allSlides = page.locator("section button[aria-label]");
          const total = await allSlides.count();
          for (let i = 0; i < total; i++) {
            const lbl = await allSlides.nth(i).getAttribute("aria-label");
            if (lbl === bannerTitle) {
              await page.locator(`button[aria-label="Go to banner ${i + 1}"]`).click().catch(() => undefined);
              break;
            }
          }
          await page.waitForTimeout(800);
        }
        await slide.click({ force: true });
        await page.waitForURL(/\/category\//, { timeout: 10_000 }).catch(() => undefined);
        finalUrl6 = page.url();
        if (!finalUrl6.includes(`/category/${targetSlugLocal}`)) {
          problems6.push(`banner click navigated to ${finalUrl6} — expected /category/${targetSlugLocal}`);
        }
      }
      await page.screenshot({ path: "test-results/cross-system/XS-CAT-06-home-banner.png", fullPage: false }).catch(() => undefined);
    } catch (err) {
      problems6.push(`customer UI error: ${(err as Error).message}`);
    } finally {
      await ctx.close();
    }

    verdict(
      {
        id: "XS-CAT-06",
        title: "Home section curation → customer home → banner link → category page",
        category: "Content Sync",
        status: problems6.length ? "FAIL" : "PASS",
        adminDashboard: `PUT section-definitions bannerIds += banner → ${upd6Status}`,
        backendApi: `/home hero contains=${homeHas6}`,
        database: "section definition updated",
        customerWebApp: `${customerUiState6}; click → ${finalUrl6}`,
        durationMs: Date.now() - started6,
        evidence: { bannerId: bannerIdLocal, heroDefId: heroDefIdLocal, homeHas: homeHas6, customerUiState: customerUiState6, finalUrl: finalUrl6, expectedUrl: `/category/${targetSlugLocal}` },
      },
      {
        severity: "High",
        sourceApp: "Admin Dashboard",
        targetApp: "Customer Web App",
        workflow: "Admin curates banner into hero_banner section definition → /customer/home → home UI carousel → click → /category/:slug",
        expected: `Banner renders; click opens /category/${targetSlugLocal}`,
        actual: problems6.join("; ") || `banner renders; click → ${finalUrl6}`,
        apiEndpoint: "/api/v1/customer/admin/home/section-definitions/:id",
        httpMethod: "PUT",
        requestEvidence: { bannerIds: curatedIds },
        responseEvidence: { upd: upd6Status, homeHas: homeHas6, finalUrl: finalUrl6 },
        dbEvidence: { heroDefId: heroDefIdLocal, bannerId: bannerIdLocal },
        customerUiState: customerUiState6,
        reproSteps: ["Admin PUT section-definitions/:id bannerIds", "Customer GET /home", "Open home UI", "Rotate carousel to banner", "Click banner", "Verify /category/:slug"],
      },
    );
  }

  // ── Phase 3 (XS-CAT-07): deactivation → removed from home ────────────────
  const started7 = Date.now();
  const problems7: string[] = [];
  if (!bannerIdLocal) {
    recordFlow({ id: "XS-CAT-07", title: "Banner deactivation", category: "Content Sync", status: "BLOCKED", details: "no banner" });
  } else {
    const upd = await customerCall("PUT", `/admin/banners/${bannerIdLocal}`, {
      token: admin.token,
      body: { isActive: false },
    });
    if (upd.status !== 200) problems7.push(`PUT /admin/banners/:id → ${upd.status}`);

    let stillThere = true;
    for (let i = 0; i < 8 && stillThere; i++) {
      const home = await customerCall<{ sections?: Record<string, Array<Record<string, unknown>> | undefined> }>("GET", "/home", {
        token: customer.token,
      });
      const sections = home.json?.data?.sections ?? {};
      stillThere = Object.values(sections).some(
        (items) => Array.isArray(items) && items.some((b) => String(b._id ?? "") === bannerIdLocal),
      );
      if (stillThere) await new Promise((r) => setTimeout(r, 1500));
    }
    if (stillThere) problems7.push("inactive banner still present in customer /home");

    const raw = await customerCall<Array<Record<string, unknown>>>("GET", "/banners", { token: customer.token });
    const rawArr = Array.isArray(raw.json?.data) ? raw.json!.data! : [];
    const rawHas = rawArr.some((b) => String(b._id ?? "") === bannerIdLocal);
    if (rawHas) problems7.push("GET /customer/banners returns INACTIVE banner (endpoint has no isActive filter)");

    // Cleanup: restore hero section definition to original curation
    if (heroDefIdLocal) {
      await customerCall("PUT", `/admin/home/section-definitions/${heroDefIdLocal}`, {
        token: admin.token,
        body: { bannerIds: heroOriginalIds },
      }).catch(() => undefined);
    }

    verdict(
      {
        id: "XS-CAT-07",
        title: "Banner deactivation → removed from customer home",
        category: "Content Sync",
        status: problems7.length ? "FAIL" : "PASS",
        adminDashboard: `PUT isActive=false → ${upd.status}`,
        backendApi: `/home still has=${stillThere}; raw /banners has=${rawHas}`,
        database: "n/a",
        customerWebApp: `home clean=${!stillThere}`,
        durationMs: Date.now() - started7,
        evidence: { stillThere, rawHas },
      },
      {
        severity: stillThere ? "High" : rawHas ? "Medium" : "Low",
        sourceApp: "Admin Dashboard",
        targetApp: "Customer Web App",
        workflow: "Admin deactivates banner → /customer/home must exclude; /customer/banners filter check",
        expected: "Inactive banner absent from home AND from banners API",
        actual: problems7.join("; ") || "inactive banner removed everywhere",
        apiEndpoint: "/api/v1/customer/banners",
        httpMethod: "GET",
        responseEvidence: { stillThere, rawHas },
        reproSteps: ["Admin PUT banner isActive=false", "Customer GET /home", "Customer GET /banners"],
      },
    );
  }

  // Fail the Playwright test on the real gaps (05 + any 06/07 problems)
  const allProblems = [...problems5, ...problems6, ...problems7];
  expect(allProblems, allProblems.join("; ")).toEqual([]);
});
