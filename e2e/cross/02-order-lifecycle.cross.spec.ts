import { test, expect } from "@playwright/test";
import {
  adminCall,
  customerCall,
  loginAdminApi,
  loginCustomerApi,
  type AdminSession,
  type CustomerSession,
} from "./helpers/crossApi";
import { COLLECTIONS, dbConnect, dbFindById, dbFind, dbAvailable } from "./helpers/db";
import { verdict, recordFlow } from "./helpers/results";
import { ADMIN_WEB_BASE, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_UI_ROLE, WEB_BASE, TEST_MOBILE } from "./helpers/crossEnv";

/**
 * CROSS-SYSTEM: Complete order lifecycle.
 * Customer places REAL COD order → DB → Admin API/UI → status transitions → Customer API/UI.
 * Every hop verified against the database as source of truth.
 */
test.describe.configure({ mode: "serial" });
test.setTimeout(300_000);

let admin: AdminSession;
let customer: CustomerSession;
let dbReady = false;

type OrderSnap = {
  orderId: string;
  orderNumber: string;
  productId: string;
  productName: string;
  qty: number;
  addressId: string;
};

const snap: OrderSnap = { orderId: "", orderNumber: "", productId: "", productName: "", qty: 2, addressId: "" };

async function discoverProduct(token: string): Promise<{ id: string; name: string; price: number } | null> {
  const search = await customerCall("GET", "/products/search?q=mi&page=1&limit=10", { token });
  const data = search.json?.data as unknown;
  const arr = Array.isArray(data)
    ? (data as Array<Record<string, unknown>>)
    : Array.isArray((data as { products?: unknown[] })?.products)
      ? ((data as { products: Array<Record<string, unknown>> }).products)
      : [];
  const p = arr[0];
  if (!p) return null;
  return {
    id: String(p._id ?? p.id ?? ""),
    name: String(p.name ?? p.productName ?? ""),
    price: Number(p.price ?? p.sellingPrice ?? 0),
  };
}

async function ensureAddress(token: string): Promise<string> {
  const list = await customerCall<Array<{ _id?: string }>>("GET", "/addresses", { token });
  const existing = Array.isArray(list.json?.data) ? list.json!.data! : [];
  if (existing[0]?._id) return String(existing[0]._id);
  const create = await customerCall<{ _id?: string }>("POST", "/addresses", {
    token,
    body: {
      label: "Home",
      line1: `XS Order Addr ${Date.now().toString().slice(-5)}`,
      line2: "Adyar",
      city: "Chennai",
      state: "Tamil Nadu",
      pincode: "600020",
      latitude: 13.0067,
      longitude: 80.257,
    },
  });
  return String(create.json?.data?._id ?? "");
}

test.beforeAll(async () => {
  dbReady = await dbConnect();
  admin = await loginAdminApi();
  customer = await loginCustomerApi();
});

test("XS-ORD-01 real COD order: Customer API → DB → Admin API field-level parity", async () => {
  const started = Date.now();
  const problems: string[] = [];

  // 1) Discover a real catalog product
  const product = await discoverProduct(customer.token);
  if (!product) {
    recordFlow({
      id: "XS-ORD-01",
      title: "Real COD order cross-system parity",
      category: "Order Sync",
      status: "BLOCKED",
      details: "No product discoverable via /products/search",
    });
    test.skip(true, "No catalog product available");
    return;
  }
  snap.productId = product.id;
  snap.productName = product.name;

  // 2) Address
  snap.addressId = await ensureAddress(customer.token);
  if (!snap.addressId) problems.push("could not create/find customer address");

  // 3) Place the order through the REAL customer order API
  const create = await customerCall<{ _id?: string; id?: string; orderNumber?: string; totalBill?: number }>(
    "POST",
    "/orders",
    {
      token: customer.token,
      body: {
        items: [{ productId: snap.productId, quantity: snap.qty }],
        addressId: snap.addressId,
        paymentMethodType: "cash",
        customerName: customer.user.name || "Cross System",
        customerPhone: TEST_MOBILE,
        deliveryMode: "express",
        deliverySlotOptionId: "now",
      },
    },
  );
  const orderData = create.json?.data ?? {};
  snap.orderId = String(orderData._id ?? orderData.id ?? "");
  snap.orderNumber = String(orderData.orderNumber ?? "");

  if (create.status !== 201 && create.status !== 200) {
    problems.push(`POST /customer/orders → ${create.status}: ${JSON.stringify(create.json)}`);
  }
  if (!snap.orderId) problems.push("order id missing from create response");

  if (problems.length) {
    verdict(
      {
        id: "XS-ORD-01",
        title: "Real COD order cross-system parity",
        category: "Order Sync",
        status: "FAIL",
        backendApi: `POST /customer/orders → ${create.status}`,
        durationMs: Date.now() - started,
        evidence: { create: create.json },
      },
      {
        severity: "Critical",
        sourceApp: "Customer Web App",
        targetApp: "Backend API",
        workflow: "POST /api/v1/customer/orders (COD)",
        expected: "201/200 with order id",
        actual: problems.join("; "),
        apiEndpoint: "/api/v1/customer/orders",
        httpMethod: "POST",
        responseEvidence: create.json,
        reproSteps: ["Login customer", "POST /orders with real product + address", "Observe failure"],
      },
    );
    expect(problems).toEqual([]);
    return;
  }

  // 4) DB source of truth
  const dbOrder = dbReady ? await dbFindById(COLLECTIONS.orders, snap.orderId) : null;
  if (dbReady && !dbOrder) problems.push("customer_orders doc missing in DB");

  // 5) Admin API view
  const adminGet = await adminCall<Record<string, unknown>>("GET", `/orders/${snap.orderId}`, { token: admin.token });
  const adminOrder = (adminGet.json?.data ?? {}) as Record<string, unknown>;
  if (adminGet.status !== 200) problems.push(`GET /admin/orders/:id → ${adminGet.status}`);

  // 6) Customer API re-read
  const custGet = await customerCall<Record<string, unknown>>("GET", `/orders/${snap.orderId}`, { token: customer.token });
  const custOrder = (custGet.json?.data ?? {}) as Record<string, unknown>;
  if (custGet.status !== 200) problems.push(`GET /customer/orders/:id → ${custGet.status}`);

  // 7) Field-level parity checks (DB ↔ Admin ↔ Customer)
  const dbItems = (dbOrder?.items as Array<Record<string, unknown>> | undefined) ?? [];
  const adminItems = (adminOrder.items as Array<Record<string, unknown>> | undefined) ?? [];
  const custItems = (custOrder.items as Array<Record<string, unknown>> | undefined) ?? [];

  // COD orders are auto-confirmed by runPostOrderIntegrations — accept pending|confirmed.
  const INITIAL_STATUSES = ["pending", "confirmed"];
  if (dbOrder) {
    if (String(dbOrder.userId) !== customer.userId) problems.push(`DB userId ${dbOrder.userId} ≠ customer ${customer.userId}`);
    if (!INITIAL_STATUSES.includes(String(dbOrder.status))) problems.push(`DB status="${dbOrder.status}" expected pending|confirmed`);
    if (Number(dbOrder.totalBill) <= 0) problems.push(`DB totalBill=${dbOrder.totalBill}`);
    if (dbItems.length !== 1) problems.push(`DB items length=${dbItems.length}`);
    if (dbItems[0] && String(dbItems[0].productId) !== snap.productId) problems.push(`DB productId mismatch ${dbItems[0].productId} ≠ ${snap.productId}`);
    if (dbItems[0] && Number(dbItems[0].quantity) !== snap.qty) problems.push(`DB qty ${dbItems[0].quantity} ≠ ${snap.qty}`);
    if (String((dbOrder.paymentMethod as Record<string, unknown>)?.methodType ?? "") !== "cash") problems.push(`DB paymentMethod=${JSON.stringify(dbOrder.paymentMethod)}`);
    if (String(dbOrder.paymentStatus ?? "") !== "cod_pending") problems.push(`DB paymentStatus="${dbOrder.paymentStatus}" expected cod_pending`);
    const addr = dbOrder.deliveryAddress as Record<string, unknown> | undefined;
    if (!addr || !addr.line1) problems.push("DB deliveryAddress missing line1");
  }

  if (adminGet.status === 200) {
    const adminStatus = String(adminOrder.status ?? "");
    if (adminStatus && !INITIAL_STATUSES.includes(adminStatus)) problems.push(`Admin status="${adminStatus}" expected pending|confirmed`);
    const adminTotal = Number(adminOrder.totalBill ?? adminOrder.total ?? 0);
    if (dbOrder && Math.abs(adminTotal - Number(dbOrder.totalBill)) > 0.01) {
      problems.push(`Admin total ₹${adminTotal} ≠ DB ₹${dbOrder.totalBill}`);
    }
    if (adminItems.length !== dbItems.length && dbOrder) {
      problems.push(`Admin items ${adminItems.length} ≠ DB items ${dbItems.length}`);
    }
    // Customer linkage on admin side
    const adminCustPhone = String(adminOrder.customer_phone ?? adminOrder.customerPhone ?? "");
    if (adminCustPhone && !adminCustPhone.includes(TEST_MOBILE)) {
      problems.push(`Admin customer phone "${adminCustPhone}" ≠ ${TEST_MOBILE}`);
    }
  }

  if (custGet.status === 200 && dbOrder) {
    const custTotal = Number(custOrder.totalBill ?? custOrder.total ?? 0);
    if (Math.abs(custTotal - Number(dbOrder.totalBill)) > 0.01) {
      problems.push(`Customer total ₹${custTotal} ≠ DB ₹${dbOrder.totalBill}`);
    }
    if (String(custOrder.status ?? "") !== String(dbOrder.status ?? "")) {
      problems.push(`Customer status "${custOrder.status}" ≠ DB "${dbOrder.status}"`);
    }
    if (custItems.length !== dbItems.length) {
      problems.push(`Customer items ${custItems.length} ≠ DB ${dbItems.length}`);
    }
  }

  const pass = problems.length === 0;
  verdict(
    {
      id: "XS-ORD-01",
      title: "Real COD order cross-system parity",
      category: "Order Sync",
      status: pass ? "PASS" : "FAIL",
      adminDashboard: `admin API: status=${adminOrder.status} total=₹${adminOrder.totalBill ?? adminOrder.total}`,
      backendApi: `POST /orders → ${create.status}; GET admin → ${adminGet.status}; GET customer → ${custGet.status}`,
      database: dbReady ? `doc ${dbOrder ? "present" : "MISSING"} status=${dbOrder?.status} total=₹${dbOrder?.totalBill}` : "DB unreachable",
      customerWebApp: `customer API: status=${custOrder.status} total=₹${custOrder.totalBill ?? custOrder.total}`,
      durationMs: Date.now() - started,
      evidence: {
        orderId: snap.orderId,
        orderNumber: snap.orderNumber,
        db: dbOrder
          ? {
              status: dbOrder.status,
              totalBill: dbOrder.totalBill,
              itemTotal: dbOrder.itemTotal,
              deliveryFee: dbOrder.deliveryFee,
              totalTax: dbOrder.totalTax,
              discount: dbOrder.discount,
              paymentStatus: dbOrder.paymentStatus,
              paymentMethod: dbOrder.paymentMethod,
              items: dbItems.map((i) => ({ productId: i.productId, name: i.productName, qty: i.quantity, price: i.price })),
              deliveryAddress: dbOrder.deliveryAddress,
              createdAt: dbOrder.createdAt,
            }
          : null,
        admin: { status: adminOrder.status, totalBill: adminOrder.totalBill, items: adminItems.length, customerPhone: adminOrder.customer_phone ?? adminOrder.customerPhone },
        customer: { status: custOrder.status, totalBill: custOrder.totalBill, items: custItems.length },
      },
    },
    {
      severity: "Critical",
      sourceApp: "Customer Web App",
      targetApp: "Admin Dashboard",
      workflow: "Customer checkout (COD) → customer_orders → GET /admin/orders/:id + GET /customer/orders/:id",
      expected: "Identical order id, items, qty, totals, address, payment, status across DB/Admin/Customer",
      actual: problems.join("; "),
      apiEndpoint: "/api/v1/customer/orders",
      httpMethod: "POST",
      requestEvidence: { productId: snap.productId, qty: snap.qty, addressId: snap.addressId, paymentMethodType: "cash" },
      responseEvidence: { create: create.status, adminGet: adminGet.status, custGet: custGet.status },
      dbEvidence: dbOrder ? { _id: dbOrder._id, status: dbOrder.status, totalBill: dbOrder.totalBill } : "missing",
      reproSteps: ["Customer POST /orders (COD)", "Query customer_orders by id", "GET /api/v1/admin/orders/:id", "GET /api/v1/customer/orders/:id", "Compare fields"],
    },
  );
  expect(problems, problems.join("; ")).toEqual([]);
});

test("XS-ORD-02 admin orders list API contains the new order (today)", async () => {
  const started = Date.now();
  test.skip(!snap.orderId, "depends on XS-ORD-01");
  const today = new Date().toISOString().slice(0, 10);
  const list = await adminCall<{ data?: Array<Record<string, unknown>>; orders?: Array<Record<string, unknown>> } | Array<Record<string, unknown>>>(
    "GET",
    `/orders?date=${today}&limit=200`,
    { token: admin.token },
  );
  const raw = list.json?.data;
  const arr: Array<Record<string, unknown>> = Array.isArray(raw)
    ? raw
    : Array.isArray((raw as { data?: unknown[] })?.data)
      ? ((raw as { data: Array<Record<string, unknown>> }).data)
      : [];
  const hit = arr.find(
    (o) => String(o._id ?? "") === snap.orderId || String(o.orderNumber ?? "") === snap.orderNumber,
  );

  const problems: string[] = [];
  if (list.status !== 200) problems.push(`GET /admin/orders?date → ${list.status}`);
  if (!hit) problems.push(`order ${snap.orderNumber || snap.orderId} not in admin list for ${today} (n=${arr.length})`);

  verdict(
    {
      id: "XS-ORD-02",
      title: "Admin orders list contains new customer order",
      category: "Order Sync",
      status: problems.length ? "FAIL" : "PASS",
      adminDashboard: hit ? `listed as ${hit.orderNumber} status=${hit.status}` : "NOT listed",
      backendApi: `GET /admin/orders?date=${today} → ${list.status} (n=${arr.length})`,
      database: "n/a",
      customerWebApp: `order ${snap.orderNumber}`,
      durationMs: Date.now() - started,
      evidence: { listCount: arr.length, hit: hit ?? null },
    },
    {
      severity: "Critical",
      sourceApp: "Customer Web App",
      targetApp: "Admin Dashboard",
      workflow: "Customer order → GET /api/v1/admin/orders?date=today",
      expected: "Order appears in admin list same day",
      actual: problems.join("; "),
      apiEndpoint: "/api/v1/admin/orders",
      httpMethod: "GET",
      responseEvidence: { status: list.status, count: arr.length, found: !!hit },
      reproSteps: ["Place COD order", "Admin GET /orders?date=<today>", "Search order number"],
    },
  );
  expect(problems, problems.join("; ")).toEqual([]);
});

test("XS-ORD-03 full status lifecycle: Admin → DB → Customer at every stage", async () => {
  const started = Date.now();
  test.skip(!snap.orderId, "depends on XS-ORD-01");

  // COD orders may auto-confirm at creation — compute the remaining chain from current DB status.
  const CHAIN = ["pending", "confirmed", "getting-packed", "on-the-way", "arrived", "delivered"] as const;
  const current = dbReady ? await dbFindById(COLLECTIONS.orders, snap.orderId) : null;
  const currentStatus = String(current?.status ?? "pending");
  const startIdx = CHAIN.indexOf(currentStatus as (typeof CHAIN)[number]);
  const stages = CHAIN.slice(Math.max(startIdx, 0) + 1);
  const stageProblems: Record<string, string[]> = {};
  const timelineEvidence: Array<Record<string, unknown>> = [{ initialStatus: currentStatus }];

  for (const stage of stages) {
    const probs: string[] = [];

    // Admin advances status via the REAL admin endpoint used by the dashboard
    const upd = await adminCall("PUT", `/orders/${snap.orderId}/update-status`, {
      token: admin.token,
      body: { status: stage },
    });
    if (upd.status !== 200) {
      probs.push(`PUT update-status ${stage} → ${upd.status}: ${JSON.stringify(upd.json)}`);
      stageProblems[stage] = probs;
      break; // cannot continue chain if a transition failed
    }

    // DB verification
    const dbOrder = dbReady ? await dbFindById(COLLECTIONS.orders, snap.orderId) : null;
    if (dbReady && String(dbOrder?.status) !== stage) probs.push(`DB status="${dbOrder?.status}" expected "${stage}"`);
    if (dbReady && dbOrder) {
      const tl = (dbOrder.timeline as Array<Record<string, unknown>>) ?? [];
      if (!tl.some((t) => String(t.status) === stage)) probs.push(`DB timeline missing "${stage}" entry`);
      if (stage === "delivered" && !dbOrder.deliveredAt) probs.push("DB deliveredAt not set");
      if (stage === "delivered" && String(dbOrder.paymentStatus) !== "paid") {
        probs.push(`COD delivered but paymentStatus="${dbOrder.paymentStatus}" (expected paid)`);
      }
    }

    // Customer API verification (poll briefly for propagation)
    let custStatus = "";
    for (let i = 0; i < 4; i++) {
      const c = await customerCall<{ status?: string }>("GET", `/orders/${snap.orderId}`, { token: customer.token });
      custStatus = String(c.json?.data?.status ?? "");
      if (custStatus === stage) break;
      await new Promise((r) => setTimeout(r, 1200));
    }
    if (custStatus !== stage) probs.push(`customer API status="${custStatus}" expected "${stage}"`);

    // Customer tracking endpoint
    const track = await customerCall<{ status?: string; statusIndex?: number }>("GET", `/orders/${snap.orderId}/tracking`, {
      token: customer.token,
    });
    if (track.status !== 200) probs.push(`GET /tracking → ${track.status}`);

    // Customer notification created for this stage?
    if (dbReady) {
      const notifs = await dbFind(COLLECTIONS.notifications, {}, { sort: { createdAt: -1 }, limit: 40 });
      const mine = notifs.filter(
        (n) => String(n.userId) === customer.userId && String((n.data as Record<string, unknown>)?.orderId ?? "") === snap.orderId,
      );
      const hasStage = mine.some((n) => String((n.data as Record<string, unknown>)?.status ?? "") === stage);
      timelineEvidence.push({ stage, notificationsForOrder: mine.length, hasStageNotification: hasStage });
      if (!hasStage) probs.push(`no customer notification row for stage "${stage}"`);
    }

    // Admin re-read
    const adminGet = await adminCall<Record<string, unknown>>("GET", `/orders/${snap.orderId}`, { token: admin.token });
    const adminStatus = String(adminGet.json?.data?.status ?? "");
    if (adminStatus !== stage) probs.push(`admin API status="${adminStatus}" expected "${stage}"`);

    if (probs.length) stageProblems[stage] = probs;
  }

  const allProblems = Object.entries(stageProblems).flatMap(([s, ps]) => ps.map((p) => `[${s}] ${p}`));
  const pass = allProblems.length === 0;

  verdict(
    {
      id: "XS-ORD-03",
      title: "Order status lifecycle propagates Admin → DB → Customer (+notifications)",
      category: "Order Status Communication",
      status: pass ? "PASS" : "FAIL",
      adminDashboard: "admin API status verified per stage",
      backendApi: "PUT /admin/orders/:id/update-status chain",
      database: dbReady ? "status+timeline verified per stage" : "DB unreachable",
      customerWebApp: "customer API + tracking verified per stage",
      durationMs: Date.now() - started,
      evidence: { stageProblems, timelineEvidence },
    },
    {
      severity: "Critical",
      sourceApp: "Admin Dashboard",
      targetApp: "Customer Web App",
      workflow: "Admin advances order pending→confirmed→getting-packed→on-the-way→arrived→delivered; verify DB + customer API + notifications each step",
      expected: "Every stage: DB status, customer API status, admin API status, timeline entry, notification row",
      actual: allProblems.join("; ") || "all stages propagated",
      apiEndpoint: "/api/v1/admin/orders/:id/update-status",
      httpMethod: "PUT",
      responseEvidence: stageProblems,
      dbEvidence: timelineEvidence,
      reproSteps: ["Place COD order", "Admin PUT update-status for each stage", "After each: check DB, GET /customer/orders/:id, GET /customer/orders/:id/tracking, customer_notifications"],
    },
  );
  expect(allProblems, allProblems.join("; ")).toEqual([]);
});

test("XS-ORD-04 admin order logs match DB timeline", async () => {
  const started = Date.now();
  test.skip(!snap.orderId, "depends on XS-ORD-01");
  const logs = await adminCall("GET", `/orders/${snap.orderId}/logs`, { token: admin.token });
  const dbOrder = dbReady ? await dbFindById(COLLECTIONS.orders, snap.orderId) : null;
  const tl = ((dbOrder?.timeline as Array<Record<string, unknown>>) ?? []).map((t) => String(t.status));

  const problems: string[] = [];
  if (logs.status !== 200) problems.push(`GET /admin/orders/:id/logs → ${logs.status}`);
  const body = JSON.stringify(logs.json ?? {});
  for (const s of ["pending", "confirmed", "getting-packed", "on-the-way", "arrived", "delivered"]) {
    if (tl.includes(s) && !body.includes(s)) problems.push(`admin logs missing status "${s}" present in DB timeline`);
  }

  verdict(
    {
      id: "XS-ORD-04",
      title: "Admin order logs reflect DB timeline",
      category: "Order Status Communication",
      status: problems.length ? "FAIL" : "PASS",
      adminDashboard: `logs → ${logs.status}`,
      backendApi: "GET /admin/orders/:id/logs",
      database: `timeline=[${tl.join(",")}]`,
      customerWebApp: "n/a",
      durationMs: Date.now() - started,
      evidence: { dbTimeline: tl, logsStatus: logs.status },
    },
    {
      severity: "Medium",
      sourceApp: "Backend API",
      targetApp: "Admin Dashboard",
      workflow: "GET /api/v1/admin/orders/:id/logs vs customer_orders.timeline",
      expected: "Logs contain every timeline status",
      actual: problems.join("; ") || "logs match timeline",
      apiEndpoint: "/api/v1/admin/orders/:id/logs",
      httpMethod: "GET",
      dbEvidence: { timeline: tl },
      reproSteps: ["Place + advance order", "GET logs", "Compare with DB timeline"],
    },
  );
  expect(problems, problems.join("; ")).toEqual([]);
});

test("XS-ORD-05 customer UI order details match admin UI order (browser, both apps)", async ({ browser }) => {
  const started = Date.now();
  test.skip(!snap.orderId, "depends on XS-ORD-01");
  const problems: string[] = [];
  let adminUiState = "";
  let customerUiState = "";

  // ── Admin UI ────────────────────────────────────────────────────────────
  const adminCtx = await browser.newContext({ baseURL: ADMIN_WEB_BASE });
  const adminPage = await adminCtx.newPage();
  try {
    await adminPage.goto("/login", { waitUntil: "domcontentloaded" });
    await adminPage.locator('input[type="email"]').fill(ADMIN_EMAIL);
    await adminPage.locator('input[type="password"]').fill(ADMIN_PASSWORD);
    await adminPage.getByLabel("Sign in as").click();
    await adminPage.getByRole("option", { name: ADMIN_UI_ROLE }).click();
    const loginResp = adminPage.waitForResponse(
      (r) => r.url().includes("/api/v1/admin/auth/login") && r.request().method() === "POST",
      { timeout: 30_000 },
    );
    await adminPage.getByRole("button", { name: /Continue/i }).click();
    await loginResp;
    await adminPage.waitForURL(/\/(dashboard|orders|customers|account)/, { timeout: 30_000 });

    // Open orders workspace, search the order number
    await adminPage.goto("/orders", { waitUntil: "domcontentloaded" });
    await adminPage.waitForTimeout(4000); // initial list load
    const search = adminPage.getByLabel("Search orders");
    if (await search.count()) {
      await search.fill(snap.orderNumber);
      await adminPage.waitForTimeout(1500);
    }
    const body = await adminPage.locator("body").innerText();
    if (snap.orderNumber && !body.includes(snap.orderNumber)) {
      problems.push(`admin UI does not show order ${snap.orderNumber}`);
      adminUiState = "order not found in admin UI list";
    } else {
      adminUiState = `order ${snap.orderNumber} visible in admin UI`;
      // Open detail
      const row = adminPage.getByText(snap.orderNumber).first();
      if (await row.count()) {
        await row.click().catch(() => undefined);
        await adminPage.waitForTimeout(2500);
        const detail = await adminPage.locator("body").innerText();
        if (!/Delivered/i.test(detail)) problems.push("admin UI detail does not show Delivered status");
        // Customer UI strips pack-size from display names — match on the base product word.
        const baseWord = (snap.productName.split(/[-–—(]/)[0] ?? "").trim().slice(0, 20);
        if (baseWord && !detail.toLowerCase().includes(baseWord.toLowerCase())) {
          problems.push(`admin UI detail missing product "${snap.productName}"`);
        }
      }
    }
    await adminPage.screenshot({ path: "test-results/cross-system/XS-ORD-05-admin-order.png" }).catch(() => undefined);
  } catch (err) {
    problems.push(`admin UI error: ${(err as Error).message}`);
    adminUiState = `error: ${(err as Error).message}`;
  } finally {
    await adminCtx.close();
  }

  // ── Customer UI ─────────────────────────────────────────────────────────
  const custCtx = await browser.newContext({ baseURL: WEB_BASE });
  const custPage = await custCtx.newPage();
  try {
    // Inject real customer session (same storage contract as webapp)
    await custPage.goto("/", { waitUntil: "domcontentloaded" });
    await custPage.evaluate(
      ({ token, user }) => {
        const userJson = JSON.stringify({
          id: user._id,
          name: user.name,
          email: user.email ?? null,
          phone: user.phoneNumber ?? null,
          phoneVerified: true,
        });
        localStorage.setItem("selorg_token", token);
        localStorage.setItem("selorg_user", userJson);
        document.cookie = `selorg_token=${encodeURIComponent(token)}; path=/; max-age=2592000; samesite=lax`;
        document.cookie = `selorg_user=${encodeURIComponent(userJson)}; path=/; max-age=2592000; samesite=lax`;
        window.dispatchEvent(new Event("selorg:auth"));
      },
      { token: customer.token, user: customer.user },
    );
    await custPage.goto(`/orders/${snap.orderId}`, { waitUntil: "domcontentloaded" });
    await custPage.waitForTimeout(3500);
    const body = await custPage.locator("body").innerText();
    if (/application error/i.test(body)) problems.push("customer order detail page crashed");
    if (!/Delivered/i.test(body)) problems.push("customer UI does not show Delivered status");
    // productDisplayName() strips pack size ("Papaya - 5 pcs" → "Papaya") — match base word.
    const baseWord = (snap.productName.split(/[-–—(]/)[0] ?? "").trim().slice(0, 20);
    if (baseWord && !body.toLowerCase().includes(baseWord.toLowerCase())) {
      problems.push(`customer UI missing product "${snap.productName}" (looked for "${baseWord}")`);
    }
    customerUiState = /Delivered/i.test(body) ? "customer UI shows Delivered" : "customer UI missing Delivered";
    await custPage.screenshot({ path: "test-results/cross-system/XS-ORD-05-customer-order.png" }).catch(() => undefined);
  } catch (err) {
    problems.push(`customer UI error: ${(err as Error).message}`);
    customerUiState = `error: ${(err as Error).message}`;
  } finally {
    await custCtx.close();
  }

  verdict(
    {
      id: "XS-ORD-05",
      title: "Admin UI vs Customer UI order parity (real browsers)",
      category: "Order Sync",
      status: problems.length ? "FAIL" : "PASS",
      adminDashboard: adminUiState,
      backendApi: "via UI network",
      database: "verified in XS-ORD-01/03",
      customerWebApp: customerUiState,
      durationMs: Date.now() - started,
    },
    {
      severity: "High",
      sourceApp: "Admin Dashboard",
      targetApp: "Customer Web App",
      workflow: "Open same order in admin UI and customer UI after full lifecycle",
      expected: "Both show Delivered, same product, same order number",
      actual: problems.join("; ") || "both UIs consistent",
      adminUiState,
      customerUiState,
      reproSteps: ["Admin → /orders → open order", "Customer → /orders/:id", "Compare status + items"],
    },
  );
  expect(problems, problems.join("; ")).toEqual([]);
});

test("XS-ORD-06 customer cancellation propagates Customer → DB → Admin + notification", async () => {
  const started = Date.now();
  const problems: string[] = [];

  // Fresh order to cancel
  const product = await discoverProduct(customer.token);
  test.skip(!product, "no product");
  const addressId = await ensureAddress(customer.token);
  const create = await customerCall<{ _id?: string; id?: string; orderNumber?: string }>("POST", "/orders", {
    token: customer.token,
    body: {
      items: [{ productId: product!.id, quantity: 1 }],
      addressId,
      paymentMethodType: "cash",
      deliveryMode: "express",
      deliverySlotOptionId: "now",
    },
  });
  const orderId = String(create.json?.data?._id ?? create.json?.data?.id ?? "");
  const orderNumber = String(create.json?.data?.orderNumber ?? "");
  if (!orderId) {
    recordFlow({ id: "XS-ORD-06", title: "Customer cancellation sync", category: "Order Sync", status: "BLOCKED", details: `order create failed ${create.status}` });
    test.skip(true, "order create failed");
    return;
  }

  // Customer cancels via real API
  const cancel = await customerCall("POST", `/orders/${orderId}/cancel`, {
    token: customer.token,
    body: { reason: "Ordered by mistake (cross-system E2E)" },
  });
  if (cancel.status !== 200) problems.push(`POST cancel → ${cancel.status}: ${JSON.stringify(cancel.json)}`);

  // DB
  const dbOrder = dbReady ? await dbFindById(COLLECTIONS.orders, orderId) : null;
  if (dbReady && String(dbOrder?.status) !== "cancelled") problems.push(`DB status="${dbOrder?.status}" expected cancelled`);
  if (dbReady && !dbOrder?.cancellationReason) problems.push("DB cancellationReason empty");

  // Admin API
  const adminGet = await adminCall<Record<string, unknown>>("GET", `/orders/${orderId}`, { token: admin.token });
  if (String(adminGet.json?.data?.status ?? "") !== "cancelled") {
    problems.push(`admin status="${adminGet.json?.data?.status}" expected cancelled`);
  }

  // Customer notification for cancellation
  if (dbReady) {
    let found = false;
    for (let i = 0; i < 5 && !found; i++) {
      const notifs = await dbFind(COLLECTIONS.notifications, {}, { sort: { createdAt: -1 }, limit: 40 });
      found = notifs.some(
        (n) =>
          String(n.userId) === customer.userId &&
          String((n.data as Record<string, unknown>)?.orderId ?? "") === orderId &&
          String((n.data as Record<string, unknown>)?.status ?? "") === "cancelled",
      );
      if (!found) await new Promise((r) => setTimeout(r, 1200));
    }
    if (!found) problems.push("no cancellation notification row for customer");
  }

  verdict(
    {
      id: "XS-ORD-06",
      title: "Customer cancellation syncs to DB + Admin + notification",
      category: "Order Status Communication",
      status: problems.length ? "FAIL" : "PASS",
      adminDashboard: `admin status=${adminGet.json?.data?.status}`,
      backendApi: `POST /customer/orders/:id/cancel → ${cancel.status}`,
      database: dbReady ? `status=${dbOrder?.status} reason="${dbOrder?.cancellationReason ?? ""}"` : "DB unreachable",
      customerWebApp: `order ${orderNumber} cancelled`,
      durationMs: Date.now() - started,
      evidence: { orderId, orderNumber, cancelStatus: cancel.status },
    },
    {
      severity: "High",
      sourceApp: "Customer Web App",
      targetApp: "Admin Dashboard",
      workflow: "Customer cancels order → customer_orders.status=cancelled → admin sees cancelled → customer notified",
      expected: "cancelled everywhere + reason stored + notification row",
      actual: problems.join("; ") || "cancelled everywhere",
      apiEndpoint: "/api/v1/customer/orders/:id/cancel",
      httpMethod: "POST",
      responseEvidence: { cancel: cancel.status, admin: adminGet.status },
      dbEvidence: dbOrder ? { status: dbOrder.status, cancellationReason: dbOrder.cancellationReason } : "missing",
      reproSteps: ["Place COD order", "POST /orders/:id/cancel", "Check DB + admin API + notifications"],
    },
  );
  expect(problems, problems.join("; ")).toEqual([]);
});
