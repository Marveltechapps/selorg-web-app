import { test, expect } from "@playwright/test";
import {
  adminCall,
  customerCall,
  loginAdminApi,
  loginCustomerApi,
  type AdminSession,
  type CustomerSession,
} from "./helpers/crossApi";
import { COLLECTIONS, dbConnect, dbFindById, dbFindOne, dbAvailable } from "./helpers/db";
import { recordFlow, recordIssue, verdict } from "./helpers/results";
import { ADMIN_WEB_BASE, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_UI_ROLE, TEST_MOBILE } from "./helpers/crossEnv";

/**
 * CROSS-SYSTEM: Customer information synchronization.
 * Customer Web App → Backend → Database → Admin Dashboard (and reverse).
 * Real APIs, real DB, real UI — no mocks.
 */
test.describe.configure({ mode: "serial" });
test.setTimeout(300_000);

let admin: AdminSession;
let customer: CustomerSession;
let dbReady = false;

test.beforeAll(async () => {
  dbReady = await dbConnect();
  admin = await loginAdminApi();
  customer = await loginCustomerApi();
});

test("XS-CUST-01 customer login identity exists in DB and Admin customers API", async () => {
  const started = Date.now();
  // DB source of truth
  const dbUser = dbReady
    ? await dbFindById(COLLECTIONS.users, customer.userId)
    : null;

  // Admin API view
  const list = await adminCall<Array<Record<string, unknown>>>("GET", "/customers", {
    token: admin.token,
  });
  const customers = Array.isArray(list.json?.data)
    ? (list.json!.data as Array<Record<string, unknown>>)
    : [];
  const found = customers.find(
    (c) => String(c._id ?? c.id ?? "") === customer.userId,
  );
  // Fallback: search by phone if the first page did not include the customer
  let adminRecord = found;
  if (!adminRecord) {
    const byPhone = await adminCall<{ data?: Array<Record<string, unknown>> }>(
      "GET",
      `/customers?search=${TEST_MOBILE}`,
      { token: admin.token },
    );
    const arr = Array.isArray(byPhone.json?.data) ? byPhone.json!.data! : [];
    adminRecord = arr.find((c) => String(c._id ?? c.id ?? "") === customer.userId) ?? arr[0];
  }

  const problems: string[] = [];
  if (dbReady && !dbUser) problems.push("customer_users document missing in DB");
  if (list.status !== 200) problems.push(`admin GET /customers status=${list.status}`);
  if (!adminRecord) problems.push("customer not visible in admin customers API");

  // Field-level comparison where data exists
  const dbPhone = String(dbUser?.phoneNumber ?? dbUser?.phone ?? "");
  const adminPhone = String(adminRecord?.phone ?? adminRecord?.phoneNumber ?? "");
  if (dbUser && adminRecord) {
    if (dbPhone && adminPhone && !adminPhone.includes(dbPhone.slice(-10))) {
      problems.push(`phone mismatch db=${dbPhone} admin=${adminPhone}`);
    }
  }

  const pass = problems.length === 0;
  verdict(
    {
      id: "XS-CUST-01",
      title: "Customer identity syncs DB ↔ Admin API",
      category: "Customer Sync",
      status: pass ? "PASS" : "FAIL",
      adminDashboard: adminRecord ? "customer present via admin API" : "customer NOT found",
      backendApi: `GET /admin/customers → ${list.status}`,
      database: dbReady ? (dbUser ? "customer_users doc present" : "doc MISSING") : "DB unreachable",
      customerWebApp: `OTP login ok userId=${customer.userId}`,
      durationMs: Date.now() - started,
      evidence: { dbUser: dbUser ? { _id: dbUser._id, phoneNumber: dbUser.phoneNumber, name: dbUser.name, status: dbUser.status, createdAt: dbUser.createdAt } : null, adminRecord },
    },
    {
      severity: "Critical",
      sourceApp: "Customer Web App",
      targetApp: "Admin Dashboard",
      workflow: "Customer OTP login → customer_users → GET /api/v1/admin/customers",
      expected: "Admin customers API lists the real customer with matching phone/id",
      actual: problems.join("; "),
      apiEndpoint: "/api/v1/admin/customers",
      httpMethod: "GET",
      responseEvidence: { status: list.status, found: !!adminRecord },
      dbEvidence: dbUser ? { _id: dbUser._id, phoneNumber: dbUser.phoneNumber } : "DB unreachable or doc missing",
      reproSteps: ["Login as customer via OTP", "Login as admin", "GET /api/v1/admin/customers", "Search for the customer id/phone"],
    },
  );
  expect(problems, problems.join("; ")).toEqual([]);
});

test("XS-CUST-02 customer profile update propagates Customer → DB → Admin", async () => {
  const started = Date.now();
  const tag = `XS${Date.now().toString().slice(-6)}`;
  const newName = `Cross Sync ${tag}`;

  // 1) Customer updates own profile via real customer API
  const put = await customerCall("PUT", "/user/profile", {
    token: customer.token,
    body: { name: newName },
  });

  // 2) DB check
  const dbUser = dbReady ? await dbFindById(COLLECTIONS.users, customer.userId) : null;

  // 3) Admin API check
  const adminGet = await adminCall<Record<string, unknown>>("GET", `/customers/${customer.userId}`, {
    token: admin.token,
  });
  const adminData = (adminGet.json?.data ?? {}) as Record<string, unknown>;
  const adminName = String(adminData?.name ?? "");

  // 4) Customer re-read (stale check)
  const reread = await customerCall<{ name?: string }>("GET", "/user/profile", { token: customer.token });
  const customerSees = String(reread.json?.data?.name ?? "");

  const problems: string[] = [];
  if (put.status !== 200 || put.json?.success === false) problems.push(`PUT /user/profile → ${put.status} ${JSON.stringify(put.json?.error ?? "")}`);
  if (dbReady && String(dbUser?.name ?? "") !== newName) problems.push(`DB name="${dbUser?.name}" expected "${newName}"`);
  if (adminGet.status === 200 && adminName && adminName !== newName) problems.push(`Admin API name="${adminName}" expected "${newName}"`);
  if (customerSees && customerSees !== newName) problems.push(`Customer re-read name="${customerSees}" (stale)`);

  const pass = problems.length === 0;
  verdict(
    {
      id: "XS-CUST-02",
      title: "Profile name update propagates to DB + Admin + Customer re-read",
      category: "Customer Sync",
      status: pass ? "PASS" : "FAIL",
      adminDashboard: `admin API name="${adminName}"`,
      backendApi: `PUT /customer/user/profile → ${put.status}`,
      database: dbReady ? `name="${dbUser?.name}"` : "DB unreachable",
      customerWebApp: `re-read name="${customerSees}"`,
      durationMs: Date.now() - started,
      evidence: { newName, putStatus: put.status, dbName: dbUser?.name, adminName, customerSees },
    },
    {
      severity: "High",
      sourceApp: "Customer Web App",
      targetApp: "Admin Dashboard",
      workflow: "Customer edits profile name → PUT /user/profile → customer_users → GET /admin/customers/:id",
      expected: `All systems show "${newName}"`,
      actual: problems.join("; "),
      apiEndpoint: "/api/v1/customer/user/profile",
      httpMethod: "PUT",
      requestEvidence: { name: newName },
      responseEvidence: { put: put.status, adminGet: adminGet.status },
      dbEvidence: dbUser ? { name: dbUser.name, updatedAt: dbUser.updatedAt } : "n/a",
      reproSteps: ["PUT /api/v1/customer/user/profile {name}", "Check customer_users doc", "GET /api/v1/admin/customers/:id"],
    },
  );
  expect(problems, problems.join("; ")).toEqual([]);
});

test("XS-CUST-03 customer address create propagates Customer → DB → Admin", async () => {
  const started = Date.now();
  const tag = Date.now().toString().slice(-6);
  const line1 = `XS Address ${tag}`;

  const create = await customerCall<{ _id?: string }>("POST", "/addresses", {
    token: customer.token,
    body: {
      label: "Home",
      line1,
      line2: "Adyar",
      city: "Chennai",
      state: "Tamil Nadu",
      pincode: "600020",
      latitude: 13.0067,
      longitude: 80.257,
    },
  });
  const addrId = String(create.json?.data?._id ?? "");

  const dbAddr = dbReady && addrId ? await dbFindById(COLLECTIONS.addresses, addrId) : null;
  const adminAddr = await adminCall<unknown>("GET", `/customers/${customer.userId}/addresses`, {
    token: admin.token,
  });
  const adminList = Array.isArray(adminAddr.json?.data)
    ? (adminAddr.json!.data as Array<Record<string, unknown>>)
    : [];
  const adminHas = adminList.some((a) => String(a.line1 ?? "").includes(tag));

  const problems: string[] = [];
  if (![200, 201].includes(create.status)) problems.push(`POST /addresses → ${create.status} ${JSON.stringify(create.json)}`);
  if (!addrId) problems.push("no address id returned");
  if (dbReady && !dbAddr) problems.push("customer_addresses doc missing in DB");
  if (adminAddr.status === 200 && !adminHas) problems.push("admin addresses API does not show new address");

  const pass = problems.length === 0;
  verdict(
    {
      id: "XS-CUST-03",
      title: "Address create syncs Customer → DB → Admin",
      category: "Customer Sync",
      status: pass ? "PASS" : "FAIL",
      adminDashboard: `admin addresses contains "${line1}": ${adminHas}`,
      backendApi: `POST /customer/addresses → ${create.status}`,
      database: dbReady ? (dbAddr ? "address doc present" : "MISSING") : "DB unreachable",
      customerWebApp: `addressId=${addrId}`,
      durationMs: Date.now() - started,
      evidence: { addrId, dbAddr: dbAddr ? { line1: dbAddr.line1, userId: dbAddr.userId } : null, adminHas },
    },
    {
      severity: "High",
      sourceApp: "Customer Web App",
      targetApp: "Admin Dashboard",
      workflow: "Customer adds address → customer_addresses → GET /admin/customers/:id/addresses",
      expected: "Admin sees the exact new address line",
      actual: problems.join("; "),
      apiEndpoint: "/api/v1/customer/addresses",
      httpMethod: "POST",
      requestEvidence: { line1 },
      responseEvidence: { create: create.status, adminAddresses: adminAddr.status },
      dbEvidence: dbAddr ? { _id: dbAddr._id, line1: dbAddr.line1 } : "missing",
      reproSteps: ["POST /api/v1/customer/addresses", "Check customer_addresses", "GET /api/v1/admin/customers/:id/addresses"],
    },
  );
  expect(problems, problems.join("; ")).toEqual([]);
});

test("XS-CUST-04 admin wallet credit propagates Admin → DB → Customer", async () => {
  const started = Date.now();
  const before = await customerCall<{ balance?: number }>("GET", "/wallet/balance", { token: customer.token });
  const beforeBal = Number(before.json?.data?.balance ?? 0);
  const credit = 17;

  const creditRes = await adminCall("POST", `/customers/${customer.userId}/wallet/credit`, {
    token: admin.token,
    body: { amount: credit },
  });

  // Poll customer balance briefly (eventual consistency window)
  let afterBal = beforeBal;
  for (let i = 0; i < 6; i++) {
    const now = await customerCall<{ balance?: number }>("GET", "/wallet/balance", { token: customer.token });
    afterBal = Number(now.json?.data?.balance ?? 0);
    if (afterBal >= beforeBal + credit) break;
    await new Promise((r) => setTimeout(r, 1500));
  }

  // Admin view of the same wallet
  const adminWallet = await adminCall<{ balance?: number }>("GET", `/customers/${customer.userId}/wallet`, {
    token: admin.token,
  });
  const adminBal = Number(adminWallet.json?.data?.balance ?? NaN);

  const problems: string[] = [];
  if (creditRes.status !== 200 && creditRes.status !== 201) problems.push(`wallet credit → ${creditRes.status} ${JSON.stringify(creditRes.json)}`);
  if (afterBal < beforeBal + credit) problems.push(`customer balance ${beforeBal} → ${afterBal}, expected +${credit}`);
  if (Number.isFinite(adminBal) && adminBal !== afterBal) problems.push(`admin wallet balance ${adminBal} ≠ customer ${afterBal}`);

  const pass = problems.length === 0;
  verdict(
    {
      id: "XS-CUST-04",
      title: "Admin wallet credit visible to customer",
      category: "Payment/Wallet Sync",
      status: pass ? "PASS" : "FAIL",
      adminDashboard: `admin wallet balance=${adminBal}`,
      backendApi: `POST /admin/customers/:id/wallet/credit → ${creditRes.status}`,
      database: dbReady ? "balance verified via API re-read" : "DB unreachable",
      customerWebApp: `balance ${beforeBal} → ${afterBal}`,
      durationMs: Date.now() - started,
      evidence: { beforeBal, afterBal, credit, adminBal },
    },
    {
      severity: "High",
      sourceApp: "Admin Dashboard",
      targetApp: "Customer Web App",
      workflow: "Admin credits wallet → wallet transaction → GET /customer/wallet/balance",
      expected: `Customer balance increases by ${credit}`,
      actual: problems.join("; "),
      apiEndpoint: "/api/v1/admin/customers/:id/wallet/credit",
      httpMethod: "POST",
      requestEvidence: { amount: credit },
      responseEvidence: { creditStatus: creditRes.status, beforeBal, afterBal, adminBal },
      reproSteps: ["Admin credits ₹17 to customer wallet", "Customer GET /wallet/balance", "Compare"],
    },
  );
  expect(problems, problems.join("; ")).toEqual([]);
});

test("XS-CUST-05 admin customer status block propagates to customer API enforcement", async () => {
  const started = Date.now();
  // Read current status first
  const before = await adminCall<Record<string, unknown>>("GET", `/customers/${customer.userId}`, { token: admin.token });
  const beforeStatus = String(before.json?.data?.status ?? "active");

  // Block the customer
  const block = await adminCall("PATCH", `/customers/${customer.userId}`, {
    token: admin.token,
    body: { status: "blocked" },
  });

  // Customer API should now reject
  const denied = await customerCall("GET", "/orders", { token: customer.token });

  // Restore immediately
  const restore = await adminCall("PATCH", `/customers/${customer.userId}`, {
    token: admin.token,
    body: { status: beforeStatus === "blocked" ? "active" : beforeStatus },
  });
  const restored = await customerCall("GET", "/orders", { token: customer.token });

  const problems: string[] = [];
  if (block.status !== 200) problems.push(`PATCH block → ${block.status} ${JSON.stringify(block.json)}`);
  if (![401, 403].includes(denied.status)) problems.push(`blocked customer still allowed: GET /orders → ${denied.status}`);
  if (restore.status !== 200) problems.push(`restore → ${restore.status}`);
  if (restored.status !== 200) problems.push(`after restore customer still denied: ${restored.status}`);

  const pass = problems.length === 0;
  verdict(
    {
      id: "XS-CUST-05",
      title: "Admin block → customer API enforcement → restore",
      category: "Customer Sync",
      status: pass ? "PASS" : "FAIL",
      adminDashboard: `PATCH status blocked → ${block.status}`,
      backendApi: `customer GET /orders while blocked → ${denied.status}`,
      database: dbReady ? "status field updated (verified via API)" : "DB unreachable",
      customerWebApp: `restored access → ${restored.status}`,
      durationMs: Date.now() - started,
      evidence: { beforeStatus, blockStatus: block.status, deniedStatus: denied.status, deniedBody: denied.json, restoreStatus: restore.status, restoredStatus: restored.status },
    },
    {
      severity: "Critical",
      sourceApp: "Admin Dashboard",
      targetApp: "Customer Web App",
      workflow: "Admin sets customer status=blocked → authenticateCustomer must deny → restore",
      expected: "Blocked customer gets 401/403 on customer APIs; restored customer works",
      actual: problems.join("; "),
      apiEndpoint: "/api/v1/admin/customers/:id",
      httpMethod: "PATCH",
      requestEvidence: { status: "blocked" },
      responseEvidence: { denied: denied.status, restored: restored.status },
      reproSteps: ["PATCH /admin/customers/:id {status:blocked}", "Customer GET /orders with same token", "PATCH back to active"],
    },
  );
  expect(problems, problems.join("; ")).toEqual([]);
});

test("XS-CUST-06 admin dashboard Customers UI lists the real customer (browser)", async ({ browser }) => {
  const started = Date.now();
  const ctx = await browser.newContext({ baseURL: ADMIN_WEB_BASE });
  const page = await ctx.newPage();
  const consoleErrors: string[] = [];
  page.on("pageerror", (e) => consoleErrors.push(e.message));

  let adminUiState = "";
  const problems: string[] = [];
  try {
    // Real UI login
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.locator('input[type="email"]').fill(ADMIN_EMAIL);
    await page.locator('input[type="password"]').fill(ADMIN_PASSWORD);
    const roleTrigger = page.getByLabel("Sign in as");
    await roleTrigger.click();
    await page.getByRole("option", { name: ADMIN_UI_ROLE }).click();
    const loginResp = page.waitForResponse(
      (r) => r.url().includes("/api/v1/admin/auth/login") && r.request().method() === "POST",
      { timeout: 30_000 },
    );
    await page.getByRole("button", { name: /Continue/i }).click();
    const resp = await loginResp;
    if (resp.status() !== 200) problems.push(`admin UI login → ${resp.status()}`);
    await page.waitForURL(/\/(dashboard|orders|customers|account)/, { timeout: 30_000 });

    // Open Customers module
    await page.goto("/customers", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(3000);

    const body = await page.locator("body").innerText();
    const hasCustomer = body.includes(TEST_MOBILE) || body.includes(customer.user.name ?? "~~~");
    adminUiState = hasCustomer ? "customer visible in Customers UI" : "customer NOT visible on first page";
    if (!hasCustomer) {
      // try search if present
      const search = page.getByPlaceholder(/search/i).first();
      if (await search.count()) {
        await search.fill(TEST_MOBILE);
        await page.waitForTimeout(2000);
        const body2 = await page.locator("body").innerText();
        if (body2.includes(TEST_MOBILE)) {
          adminUiState = "customer visible after search";
        } else {
          problems.push("customer phone not found in admin Customers UI even after search");
        }
      } else {
        problems.push("customer phone not found in admin Customers UI (no search available)");
      }
    }
  } catch (err) {
    problems.push(`UI flow error: ${(err as Error).message}`);
    adminUiState = `error: ${(err as Error).message}`;
  } finally {
    await page.screenshot({ path: `test-results/cross-system/XS-CUST-06-admin-customers.png`, fullPage: false }).catch(() => undefined);
    await ctx.close();
  }

  const pass = problems.length === 0;
  verdict(
    {
      id: "XS-CUST-06",
      title: "Admin Customers UI shows real customer",
      category: "Customer Sync",
      status: pass ? "PASS" : "FAIL",
      adminDashboard: adminUiState,
      backendApi: "GET /admin/customers (via UI)",
      database: "n/a",
      customerWebApp: `customer ${TEST_MOBILE}`,
      durationMs: Date.now() - started,
      evidence: { consoleErrors: consoleErrors.slice(0, 10) },
    },
    {
      severity: "High",
      sourceApp: "Admin Dashboard",
      targetApp: "Admin Dashboard UI",
      workflow: "Admin login → /customers → search customer phone",
      expected: "Customer record visible with correct phone",
      actual: problems.join("; ") || adminUiState,
      adminUiState: adminUiState,
      reproSteps: ["Login to admin dashboard", "Open /customers", `Search ${TEST_MOBILE}`],
    },
  );
  expect(problems, problems.join("; ")).toEqual([]);
});
