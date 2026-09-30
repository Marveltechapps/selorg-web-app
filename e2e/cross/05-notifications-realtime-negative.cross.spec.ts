import { test, expect } from "@playwright/test";
import { createRequire } from "node:module";
import * as path from "node:path";
import {
  adminCall,
  customerCall,
  call,
  loginAdminApi,
  loginCustomerApi,
  type AdminSession,
  type CustomerSession,
} from "./helpers/crossApi";
import { COLLECTIONS, dbConnect, dbFind, dbFindById, dbFindOne } from "./helpers/db";
import { verdict, recordFlow } from "./helpers/results";
import { API_BASE, TEST_MOBILE, WEBAPP_DIR } from "./helpers/crossEnv";

/**
 * CROSS-SYSTEM: notifications, realtime socket communication, negative/security.
 * - Customer socket (/customer-socket.io) vs admin socket (/socket.io) parity.
 * - Inbox notification rows ↔ customer notifications API ↔ read-state sync.
 * - Auth/RBAC/IDOR/invalid-input negative battery.
 * Every test is self-sufficient (workers restart after failures).
 */
test.setTimeout(300_000);

let admin: AdminSession;
let customer: CustomerSession;
let dbReady = false;

const tag = Date.now().toString().slice(-6);

// socket.io-client from the webapp's own dependencies (no new framework)
const webRequire = createRequire(path.join(WEBAPP_DIR, "package.json"));
type SocketIoClient = {
  io: (url: string, opts: Record<string, unknown>) => SocketLike;
};
type SocketLike = {
  on: (event: string, cb: (payload: unknown) => void) => void;
  emit: (event: string, ...args: unknown[]) => void;
  disconnect: () => void;
  connected: boolean;
};
const { io: ioConnect } = webRequire("socket.io-client") as SocketIoClient;

function connectSocket(path_: string, token: string): SocketLike {
  return ioConnect(API_BASE, {
    path: path_,
    auth: { token },
    transports: ["websocket", "polling"],
    reconnection: false,
    timeout: 8000,
  });
}

function waitForEvent(
  socket: SocketLike,
  event: string,
  timeoutMs: number,
  predicate?: (payload: Record<string, unknown>) => boolean,
): Promise<Record<string, unknown> | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), timeoutMs);
    socket.on(event, (payload: unknown) => {
      const p = (payload ?? {}) as Record<string, unknown>;
      if (!predicate || predicate(p)) {
        clearTimeout(timer);
        resolve(p);
      }
    });
  });
}

function waitForConnect(socket: SocketLike, timeoutMs = 8000): Promise<boolean> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), timeoutMs);
    socket.on("connect", () => {
      clearTimeout(timer);
      resolve(true);
    });
    socket.on("connect_error", () => {
      /* keep waiting until timeout */
    });
  });
}

test.beforeAll(async () => {
  dbReady = await dbConnect();
  admin = await loginAdminApi();
  customer = await loginCustomerApi();
});

async function discoverProduct(): Promise<{ id: string; name: string; price: number } | null> {
  const search = await customerCall("GET", "/products/search?q=rice&page=1&limit=10", { token: customer.token });
  const data = search.json?.data as unknown;
  const arr = Array.isArray(data)
    ? (data as Array<Record<string, unknown>>)
    : Array.isArray((data as { products?: unknown[] })?.products)
      ? (data as { products: Array<Record<string, unknown>> }).products
      : [];
  const p = arr[0];
  if (!p) return null;
  return { id: String(p._id ?? p.id ?? ""), name: String(p.name ?? ""), price: Number(p.price ?? 0) };
}

async function ensureAddress(): Promise<string> {
  const list = await customerCall<Array<{ _id?: string }>>("GET", "/addresses", { token: customer.token });
  const existing = Array.isArray(list.json?.data) ? list.json!.data! : [];
  if (existing[0]?._id) return String(existing[0]._id);
  const create = await customerCall<{ _id?: string }>("POST", "/addresses", {
    token: customer.token,
    body: {
      label: "Home",
      line1: `XS RT Addr ${tag}`,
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

async function placeCodOrder(): Promise<string> {
  const product = await discoverProduct();
  const addressId = await ensureAddress();
  if (!product || !addressId) return "";
  const create = await customerCall<{ id?: string; _id?: string }>("POST", "/orders", {
    token: customer.token,
    body: {
      items: [{ productId: product.id, quantity: 1 }],
      addressId,
      paymentMethodType: "cash",
      customerName: customer.user.name || "Cross System",
      customerPhone: TEST_MOBILE,
      deliveryMode: "express",
      deliverySlotOptionId: "now",
    },
  });
  return String(create.json?.data?.id ?? create.json?.data?._id ?? "");
}

test("XS-RT-01 customer order placement emits realtime event to customer socket", async () => {
  const started = Date.now();
  const problems: string[] = [];

  const socket = connectSocket("/customer-socket.io", customer.token);
  const connected = await waitForConnect(socket);
  if (!connected) problems.push("customer socket failed to connect with valid customer JWT");

  // Place the order AFTER the socket is listening
  const confirmedPromise = waitForEvent(socket, "order.confirmed", 15_000);
  const orderId = await placeCodOrder();
  if (!orderId) problems.push("order placement failed");

  const event = await confirmedPromise;
  socket.disconnect();

  if (orderId) {
    if (!event) {
      problems.push("no order.confirmed event on customer socket within 15s of placing order");
    } else if (String(event.orderId ?? "") !== orderId) {
      problems.push(`socket event orderId=${event.orderId} ≠ placed order ${orderId}`);
    }
  }

  // DB + notification row for the same event
  let notifCount = 0;
  if (dbReady && orderId) {
    const rows = await dbFind("customer_notifications", { "data.orderId": orderId });
    notifCount = rows.length;
    if (rows.length === 0) problems.push("no customer_notifications row for the new order");
  }

  verdict(
    {
      id: "XS-RT-01",
      title: "Customer order → backend event → customer socket",
      category: "Realtime",
      status: problems.length ? "FAIL" : "PASS",
      adminDashboard: "n/a",
      backendApi: `socket connected=${connected} event=${event ? `order.confirmed orderId match=${String(event.orderId) === orderId}` : "NONE"}`,
      database: dbReady ? `notifications for order=${notifCount}` : "DB unreachable",
      customerWebApp: "webapp listens on /customer-socket.io for order.confirmed",
      durationMs: Date.now() - started,
      evidence: { orderId, connected, event },
    },
    {
      severity: "High",
      sourceApp: "Backend",
      targetApp: "Customer Web App",
      workflow: "Customer places COD order → fulfillment emits ORDER_CONFIRMED → /customer-socket.io → customer room",
      expected: "Customer socket receives order.confirmed with the placed orderId",
      actual: problems.join("; ") || "order.confirmed received with correct orderId",
      apiEndpoint: "socket.io /customer-socket.io",
      httpMethod: "WS",
      responseEvidence: { event },
      dbEvidence: { notifCount },
      reproSteps: ["Connect customer socket with JWT", "POST /customer/orders", "Await order.confirmed event"],
    },
  );
  // cleanup: cancel so the ops queue stays clean
  if (orderId) await customerCall("POST", `/orders/${orderId}/cancel`, { token: customer.token, body: { reason: "cross-system rt cleanup" } }).catch(() => undefined);
  expect(problems, problems.join("; ")).toEqual([]);
});

test("XS-RT-02 admin manual status change → admin socket vs customer socket parity", async () => {
  const started = Date.now();
  const problems: string[] = [];
  const gaps: string[] = [];

  const orderId = await placeCodOrder();
  if (!orderId) {
    recordFlow({ id: "XS-RT-02", title: "Admin status → sockets", category: "Realtime", status: "BLOCKED", details: "order placement failed" });
    test.skip(true, "order placement failed");
    return;
  }

  // Connect BOTH sockets like the real frontends do
  const customerSocket = connectSocket("/customer-socket.io", customer.token);
  const adminSocket = connectSocket("/socket.io", admin.token);
  const [custConn, adminConn] = await Promise.all([waitForConnect(customerSocket), waitForConnect(adminSocket)]);
  if (!custConn) problems.push("customer socket connect failed");
  if (!adminConn) problems.push("admin socket connect failed");
  customerSocket.emit("subscribe:order", orderId);

  // Admin drives a manual status change through the REAL admin API
  const adminEventPromise = waitForEvent(adminSocket, "order:status", 8000, (p) => String(p.orderId) === orderId);
  const customerEventPromise = waitForEvent(customerSocket, "order.picking_started", 8000, (p) => String(p.orderId) === orderId);

  const upd = await adminCall("PUT", `/orders/${orderId}/update-status`, {
    token: admin.token,
    body: { status: "getting-packed", actor: "cross-system-test" },
  });
  if (upd.status !== 200) problems.push(`PUT /admin/orders/:id/update-status → ${upd.status}: ${JSON.stringify(upd.json)}`);

  const [adminEvent, customerEvent] = await Promise.all([adminEventPromise, customerEventPromise]);
  customerSocket.disconnect();
  adminSocket.disconnect();

  if (!adminEvent) problems.push("admin socket did NOT receive order:status for admin-driven status change");
  if (!customerEvent) {
    gaps.push(
      "customer socket (/customer-socket.io) received NOTHING for the admin-driven status change — updateCustomerOrderStatus emits only to the admin socket (realtime.service emitOrderStatus) and never bridges to eventBus EVENT_TYPES, so the customer webapp depends on its polling fallback for admin-initiated status changes",
    );
  }

  // Polling fallback: customer tracking API must still reflect the new status
  const tracking = await customerCall<{ status?: string }>("GET", `/orders/${orderId}/tracking`, { token: customer.token });
  const trackStatus = String(tracking.json?.data?.status ?? "");
  if (tracking.status !== 200) problems.push(`GET /orders/:id/tracking → ${tracking.status}`);
  else if (trackStatus !== "getting-packed") problems.push(`tracking API status="${trackStatus}" expected "getting-packed"`);

  // DB source of truth
  const dbOrder = dbReady ? await dbFindById(COLLECTIONS.orders, orderId) : null;
  if (dbReady && String(dbOrder?.status) !== "getting-packed") problems.push(`DB status="${dbOrder?.status}"`);

  // cleanup: walk to delivered then cancel not possible — cancel from getting-packed is allowed
  await customerCall("POST", `/orders/${orderId}/cancel`, { token: customer.token, body: { reason: "cross-system rt cleanup" } }).catch(() => undefined);

  const allIssues = [...problems, ...gaps];
  verdict(
    {
      id: "XS-RT-02",
      title: "Admin manual status → admin socket ✓ / customer socket gap",
      category: "Realtime",
      status: problems.length ? "FAIL" : gaps.length ? "FAIL" : "PASS",
      adminDashboard: `admin socket order:status received=${!!adminEvent}`,
      backendApi: `customer socket order.picking_started received=${!!customerEvent}; tracking API=${trackStatus}`,
      database: dbReady ? `status=${dbOrder?.status}` : "DB unreachable",
      customerWebApp: customerEvent ? "live socket update" : "NO live socket event — polling fallback only",
      durationMs: Date.now() - started,
      evidence: { orderId, adminEvent, customerEvent, trackStatus, dbStatus: dbOrder?.status },
      details: gaps.join(" | ") || undefined,
    },
    {
      severity: "Medium",
      sourceApp: "Admin Dashboard",
      targetApp: "Customer Web App",
      workflow: "Admin PUT /admin/orders/:id/update-status → emitOrderStatus (admin socket) vs eventBus → customer socket",
      expected: "Both admin AND customer sockets receive the status event in realtime",
      actual: allIssues.join("; ") || "both sockets received the event",
      apiEndpoint: "/api/v1/admin/orders/:id/update-status",
      httpMethod: "PUT",
      requestEvidence: { status: "getting-packed" },
      responseEvidence: { upd: upd.status, adminEvent: !!adminEvent, customerEvent: !!customerEvent },
      dbEvidence: dbOrder ? { status: dbOrder.status } : "missing",
      reproSteps: ["Place COD order", "Connect customer + admin sockets", "Admin update-status getting-packed", "Observe admin socket gets order:status; customer socket silent"],
    },
  );
  expect(problems, problems.join("; ")).toEqual([]);
});

test("XS-NOTIF-01 status change → inbox notification row → customer API → read-state sync", async () => {
  const started = Date.now();
  const problems: string[] = [];

  const orderId = await placeCodOrder();
  if (!orderId) {
    recordFlow({ id: "XS-NOTIF-01", title: "Notification inbox sync", category: "Notifications", status: "BLOCKED", details: "order placement failed" });
    test.skip(true, "order placement failed");
    return;
  }

  // Drive a real status change via admin API
  const upd = await adminCall("PUT", `/orders/${orderId}/update-status`, {
    token: admin.token,
    body: { status: "getting-packed", actor: "cross-system-test" },
  });
  if (upd.status !== 200) problems.push(`update-status → ${upd.status}`);

  // DB: notification row for this order+status, exactly once (dedupe)
  let rows: Array<Record<string, unknown>> = [];
  if (dbReady) {
    await new Promise((r) => setTimeout(r, 1500)); // notification write is fire-and-forget
    rows = await dbFind("customer_notifications", { "data.orderId": orderId, "data.status": "getting-packed" });
    if (rows.length === 0) problems.push("no customer_notifications row for getting-packed");
    if (rows.length > 1) problems.push(`DUPLICATE notifications for same order+status: ${rows.length}`);
    const row = rows[0];
    if (row && String(row.userId) !== customer.userId) problems.push(`notification userId=${row.userId} ≠ customer ${customer.userId}`);
  }

  // Customer notifications API
  const list = await customerCall<Array<{ _id?: string; data?: { orderId?: string; status?: string }; read?: boolean }>>(
    "GET",
    "/notifications?page=1&limit=20",
    { token: customer.token },
  );
  type NotifItem = {
    _id?: string;
    data?: { orderId?: string; status?: string };
    read?: boolean;
  };
  const payload = list.json?.data;
  const items: NotifItem[] = Array.isArray(payload)
    ? (payload as NotifItem[])
    : payload &&
        typeof payload === "object" &&
        Array.isArray((payload as { notifications?: unknown }).notifications)
      ? ((payload as { notifications: NotifItem[] }).notifications)
      : [];
  const mine = items.filter((n) => String(n.data?.orderId ?? "") === orderId && String(n.data?.status ?? "") === "getting-packed");
  if (list.status !== 200) problems.push(`GET /notifications → ${list.status}`);
  else if (mine.length === 0) problems.push("customer notifications API does not include the getting-packed notification");

  // Unread count + mark-read sync
  const unreadBefore = await customerCall<{ count?: number; unreadCount?: number }>("GET", "/notifications/unread-count", { token: customer.token });
  const beforeCount = Number(unreadBefore.json?.data?.count ?? unreadBefore.json?.data?.unreadCount ?? NaN);
  let readSynced = false;
  if (mine.length > 0 && mine[0]?._id) {
    const markRead = await customerCall("PUT", `/notifications/${String(mine[0]._id)}/read`, { token: customer.token });
    if (markRead.status !== 200) problems.push(`PUT /notifications/:id/read → ${markRead.status}`);
    if (dbReady) {
      const dbRow = await dbFindById("customer_notifications", String(mine[0]._id));
      readSynced = dbRow?.read === true;
      if (!readSynced) problems.push(`DB read flag=${dbRow?.read} after mark-read`);
    }
  }

  // cleanup
  await customerCall("POST", `/orders/${orderId}/cancel`, { token: customer.token, body: { reason: "cross-system notif cleanup" } }).catch(() => undefined);

  verdict(
    {
      id: "XS-NOTIF-01",
      title: "Order status → notification inbox → API → read sync",
      category: "Notifications",
      status: problems.length ? "FAIL" : "PASS",
      adminDashboard: `update-status → ${upd.status}`,
      backendApi: `GET /notifications contains=${mine.length > 0}; unread before=${beforeCount}`,
      database: dbReady ? `rows=${rows.length} readSynced=${readSynced}` : "DB unreachable",
      customerWebApp: "notification inbox API drives the webapp bell",
      durationMs: Date.now() - started,
      evidence: { orderId, dbRows: rows.length, apiMatched: mine.length, beforeCount, readSynced },
    },
    {
      severity: "High",
      sourceApp: "Admin Dashboard",
      targetApp: "Customer Web App",
      workflow: "Admin status change → customer_notifications row → GET /customer/notifications → mark read → DB read=true",
      expected: "Exactly one notification, correct order/user, readable via API, read-state persists",
      actual: problems.join("; ") || "notification synced end-to-end",
      apiEndpoint: "/api/v1/customer/notifications",
      httpMethod: "GET",
      responseEvidence: { list: list.status, matched: mine.length, beforeCount },
      dbEvidence: { rows: rows.length, readSynced },
      reproSteps: ["Place order", "Admin update-status", "Check customer_notifications", "GET /notifications", "PUT /:id/read", "Check DB read flag"],
    },
  );
  expect(problems, problems.join("; ")).toEqual([]);
});

test("XS-NEG-01..08 auth/RBAC/IDOR/invalid-input negative battery", async () => {
  const started = Date.now();

  // CRITICAL: the shared API context stores the admin auth COOKIE set at login
  // (selorg_admin_token). Negative auth checks MUST use a pristine context.
  const { request: pwRequest } = await import("@playwright/test");
  const fresh = await pwRequest.newContext({ baseURL: API_BASE, extraHTTPHeaders: { Accept: "application/json" } });
  const freshCall = async (method: "GET" | "POST" | "PUT", url: string, token?: string) => {
    const res = await fresh.fetch(`${API_BASE}${url}`, {
      method,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const text = await res.text();
    let json: unknown = null;
    try { json = text ? JSON.parse(text) : null; } catch { /* non-json */ }
    return { status: res.status(), json };
  };

  type NegCheck = {
    id: string;
    title: string;
    severity?: "Critical" | "High" | "Medium" | "Low";
    run: () => Promise<{ ok: boolean; actual: string; expected: string; endpoint: string; method: string; evidence?: unknown }>;
  };

  // find an order belonging to a DIFFERENT customer for the IDOR check
  let foreignOrderId = "";
  if (dbReady) {
    const recent = await dbFind(COLLECTIONS.orders, {}, { sort: { createdAt: -1 }, limit: 300 });
    const foreign = recent.find((o) => String(o.userId) !== String(customer.userId));
    foreignOrderId = String(foreign?._id ?? "");
  }

  const checks: NegCheck[] = [
    {
      id: "XS-NEG-01",
      title: "Customer orders API without token → 401",
      run: async () => {
        const res = await freshCall("GET", "/api/v1/customer/orders");
        return { ok: res.status === 401, actual: `HTTP ${res.status}`, expected: "HTTP 401", endpoint: "/api/v1/customer/orders", method: "GET", evidence: res.json };
      },
    },
    {
      id: "XS-NEG-02",
      title: "Admin orders API without token → 401",
      run: async () => {
        const res = await freshCall("GET", "/api/v1/admin/orders");
        return { ok: res.status === 401, actual: `HTTP ${res.status}`, expected: "HTTP 401", endpoint: "/api/v1/admin/orders", method: "GET", evidence: res.json };
      },
    },
    {
      id: "XS-NEG-03",
      title: "Customer token on ADMIN API → 401/403 (RBAC)",
      severity: "Critical",
      run: async () => {
        const res = await freshCall("GET", "/api/v1/admin/orders", customer.token);
        return { ok: res.status === 401 || res.status === 403, actual: `HTTP ${res.status}`, expected: "HTTP 401/403", endpoint: "/api/v1/admin/orders", method: "GET", evidence: res.json };
      },
    },
    {
      id: "XS-NEG-04",
      title: "Tampered JWT on customer API → 401",
      run: async () => {
        const tampered = `${customer.token.slice(0, -6)}AAAAAA`;
        const res = await freshCall("GET", "/api/v1/customer/orders", tampered);
        return { ok: res.status === 401, actual: `HTTP ${res.status}`, expected: "HTTP 401", endpoint: "/api/v1/customer/orders", method: "GET", evidence: res.json };
      },
    },
    {
      id: "XS-NEG-05",
      title: "IDOR — customer fetches ANOTHER customer's order → 404",
      run: async () => {
        if (!foreignOrderId) return { ok: false, actual: "no foreign order in DB to test with", expected: "HTTP 404", endpoint: "/api/v1/customer/orders/:id", method: "GET" };
        const res = await freshCall("GET", `/api/v1/customer/orders/${foreignOrderId}`, customer.token);
        const body = res.json as { success?: boolean; data?: unknown } | null;
        const ok = res.status === 404 || body?.success === false || body?.data === null;
        return { ok, actual: `HTTP ${res.status} data=${JSON.stringify(body?.data ?? null).slice(0, 80)}`, expected: "HTTP 404 / null data", endpoint: "/api/v1/customer/orders/:id (foreign)", method: "GET", evidence: res.json };
      },
    },
    {
      id: "XS-NEG-06",
      title: "Invalid order ID format → 400/404 (customer + admin)",
      run: async () => {
        const cust = await freshCall("GET", "/api/v1/customer/orders/not-a-real-id", customer.token);
        const adm = await freshCall("GET", "/api/v1/admin/orders/not-a-real-id", admin.token);
        const ok = (cust.status === 400 || cust.status === 404) && (adm.status === 400 || adm.status === 404);
        return { ok, actual: `customer=${cust.status} admin=${adm.status}`, expected: "400/404 both", endpoint: "/orders/not-a-real-id", method: "GET" };
      },
    },
    {
      id: "XS-NEG-07",
      title: "Invalid status transition rejected (cancelled → confirmed)",
      run: async () => {
        const oid = await placeCodOrder();
        if (!oid) return { ok: false, actual: "order placement failed", expected: "400 on invalid transition", endpoint: "/admin/orders/:id/update-status", method: "PUT" };
        await customerCall("POST", `/orders/${oid}/cancel`, { token: customer.token, body: { reason: "negative test" } });
        const res2 = await adminCall("PUT", `/orders/${oid}/update-status`, { token: admin.token, body: { status: "confirmed" } });
        const dbOrder = dbReady ? await dbFindById(COLLECTIONS.orders, oid) : null;
        const finalStatus = res2.status;
        const ok = finalStatus === 400 && String(dbOrder?.status) === "cancelled";
        return {
          ok,
          actual: `HTTP ${finalStatus}; DB status=${dbOrder?.status}`,
          expected: "HTTP 400 and DB stays cancelled",
          endpoint: "/api/v1/admin/orders/:id/update-status",
          method: "PUT",
          evidence: res2.json,
        };
      },
    },
    {
      id: "XS-NEG-08",
      title: "RBAC blast radius — customer token vs all admin route families",
      severity: "Critical",
      run: async () => {
        // GET probes: 2xx = reachable with a CUSTOMER token (bad), 401/403 = blocked (good), 404 = inconclusive
        const getProbes: Array<{ path: string; note: string }> = [
          { path: "/api/v1/admin/orders", note: "orders admin router (app.ts:199)" },
          { path: "/api/v1/admin/users", note: "protectedRouter w/ requireRole (control group)" },
          { path: "/api/v1/admin/products", note: "products.admin.routes" },
          { path: "/api/v1/admin/mastersheet", note: "mastersheet routes" },
          { path: "/api/v1/admin/darkstores", note: "darkstore admin router" },
          { path: "/api/v1/customer/admin/banners", note: "banners admin" },
          { path: "/api/v1/customer/admin/coupons", note: "coupons admin" },
          { path: "/api/v1/customer/admin/categories", note: "categories admin" },
          { path: "/api/v1/customer/admin/home/section-definitions", note: "home curation admin" },
        ];
        const reachable: string[] = [];
        const inconclusive: string[] = [];
        const matrix: Array<Record<string, unknown>> = [];
        for (const p of getProbes) {
          const res = await freshCall("GET", p.path, customer.token);
          matrix.push({ endpoint: p.path, note: p.note, status: res.status });
          if (res.status >= 200 && res.status < 300) reachable.push(`${p.path} → ${res.status}`);
          else if (res.status !== 401 && res.status !== 403) inconclusive.push(`${p.path} → ${res.status}`);
        }
        // WRITE probe that cannot mutate: non-existent order id → 404/400 proves auth was passed; 401/403 proves blocked
        const fakeId = "64b0000000000000000000ff";
        const write = await fresh.fetch(`${API_BASE}/api/v1/admin/orders/${fakeId}/update-status`, {
          method: "PUT",
          headers: { Authorization: `Bearer ${customer.token}`, "Content-Type": "application/json" },
          data: { status: "confirmed" },
        });
        const writeStatus = write.status();
        matrix.push({ endpoint: "PUT /api/v1/admin/orders/:id/update-status (fake id)", note: "write probe", status: writeStatus });
        if (writeStatus !== 401 && writeStatus !== 403) reachable.push(`PUT update-status → ${writeStatus} (auth passed, reached controller)`);
        const ok = reachable.length === 0;
        return {
          ok,
          actual: ok
            ? `all admin endpoints rejected customer token${inconclusive.length ? ` (inconclusive: ${inconclusive.join(", ")})` : ""}`
            : `REACHABLE with customer token: ${reachable.join(" | ")}${inconclusive.length ? ` | inconclusive: ${inconclusive.join(", ")}` : ""}`,
          expected: "HTTP 401/403 on every admin endpoint",
          endpoint: "multiple (see evidence matrix)",
          method: "GET/PUT",
          evidence: matrix,
        };
      },
    },
  ];

  const failures: string[] = [];
  for (const check of checks) {
    const cStarted = Date.now();
    let result: Awaited<ReturnType<NegCheck["run"]>>;
    try {
      result = await check.run();
    } catch (err) {
      result = { ok: false, actual: `exception: ${(err as Error).message}`, expected: "clean rejection", endpoint: "n/a", method: "n/a" };
    }
    if (!result.ok) failures.push(`${check.id}: expected ${result.expected}, got ${result.actual}`);
    verdict(
      {
        id: check.id,
        title: check.title,
        category: "Negative/Security",
        status: result.ok ? "PASS" : "FAIL",
        adminDashboard: "n/a",
        backendApi: result.actual,
        database: "n/a",
        customerWebApp: "n/a",
        durationMs: Date.now() - cStarted,
        evidence: { expected: result.expected, actual: result.actual },
      },
      {
        severity: check.severity ?? "High",
        sourceApp: "Customer Web App / Admin Dashboard",
        targetApp: "Backend API",
        workflow: check.title,
        expected: result.expected,
        actual: result.actual,
        apiEndpoint: result.endpoint,
        httpMethod: result.method,
        responseEvidence: { evidence: result.evidence },
        reproSteps: [check.title],
      },
    );
  }

  expect(failures, failures.join("; ")).toEqual([]);
});
