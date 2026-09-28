import { test, expect } from "@playwright/test";
import {
  adminCall,
  customerCall,
  loginAdminApi,
  loginCustomerApi,
  type AdminSession,
  type CustomerSession,
} from "./helpers/crossApi";
import { COLLECTIONS, dbConnect, dbFind, dbFindById, dbFindOne } from "./helpers/db";
import { verdict, recordFlow } from "./helpers/results";
import { TEST_MOBILE } from "./helpers/crossEnv";

/**
 * CROSS-SYSTEM: Promotions / coupons / payments / wallet.
 * Admin creates coupon → customer validates → real order with discount →
 * DB/admin/customer parity. Wallet: admin credit → real wallet-paid order →
 * ledger + payment status parity across all four layers.
 * Every test is self-sufficient (Playwright restarts workers after failures).
 */
test.setTimeout(300_000);

let admin: AdminSession;
let customer: CustomerSession;
let dbReady = false;

const tag = Date.now().toString().slice(-6);

test.beforeAll(async () => {
  dbReady = await dbConnect();
  admin = await loginAdminApi();
  customer = await loginCustomerApi();
});

async function discoverProduct(): Promise<{ id: string; name: string; price: number } | null> {
  const search = await customerCall("GET", "/products/search?q=banana&page=1&limit=10", { token: customer.token });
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
      line1: `XS Promo Addr ${tag}`,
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

test("XS-PROMO-01 admin creates coupon → DB → customer validation API", async () => {
  const started = Date.now();
  const problems: string[] = [];
  const code = `XSCROSS${tag}`;

  const create = await customerCall<{ _id?: string; code?: string }>("POST", "/admin/coupons", {
    token: admin.token,
    body: {
      code,
      name: `CrossSys Coupon ${tag}`,
      description: "E2E cross-system coupon",
      discountType: "FLAT_DISCOUNT",
      discountValue: 30,
      minOrderAmount: 0,
      isActive: true,
    },
  });
  const couponId = String(create.json?.data?._id ?? "");
  if (create.status !== 201 && create.status !== 200) problems.push(`POST /admin/coupons → ${create.status}: ${JSON.stringify(create.json)}`);

  // DB source of truth
  const dbCoupon = dbReady && couponId ? await dbFindById("customer_coupons", couponId) : null;
  if (dbReady && !dbCoupon) problems.push("customer_coupons doc missing");
  if (dbCoupon) {
    if (String(dbCoupon.code) !== code) problems.push(`DB code=${dbCoupon.code}`);
    if (String(dbCoupon.status) !== "active") problems.push(`DB status=${dbCoupon.status}`);
    if (Number(dbCoupon.discountValue) !== 30) problems.push(`DB discountValue=${dbCoupon.discountValue}`);
  }

  // Customer validation API — real eligibility + discount computation
  const val = await customerCall<{ valid?: boolean; discount_amount?: number; discountAmount?: number; error_code?: string }>(
    "POST",
    "/coupons/validate",
    { token: customer.token, body: { coupon_code: code, cart_value: 200, payment_method: "cash", cart_items: [] } },
  );
  const vdata = (val.json?.data ?? val.json) as { valid?: boolean; discount_amount?: number; discountAmount?: number; error_code?: string };
  const discountAmt = Number(vdata?.discount_amount ?? vdata?.discountAmount ?? NaN);
  if (val.status !== 200) problems.push(`POST /coupons/validate → ${val.status}: ${JSON.stringify(val.json)}`);
  else if (vdata?.valid !== true) problems.push(`coupon not valid for customer: ${JSON.stringify(vdata)}`);
  else if (discountAmt !== 30) problems.push(`customer discount=${discountAmt} expected 30`);

  // Negative: wrong code must not validate
  const bad = await customerCall("POST", "/coupons/validate", {
    token: customer.token,
    body: { coupon_code: `${code}-NOPE`, cart_value: 200, payment_method: "cash" },
  });
  const badData = (bad.json?.data ?? bad.json) as { valid?: boolean };
  if (bad.status === 200 && badData?.valid === true) problems.push("invalid coupon code validated as TRUE");

  verdict(
    {
      id: "XS-PROMO-01",
      title: "Admin coupon create → DB → customer validate",
      category: "Promotion Sync",
      status: problems.length ? "FAIL" : "PASS",
      adminDashboard: `POST /admin/coupons → ${create.status}`,
      backendApi: `validate valid=${vdata?.valid} discount=${discountAmt}`,
      database: dbReady ? (dbCoupon ? `code=${dbCoupon.code} status=${dbCoupon.status}` : "MISSING") : "DB unreachable",
      customerWebApp: `customer sees discount ₹${discountAmt}`,
      durationMs: Date.now() - started,
      evidence: { couponId, code, valid: vdata?.valid, discountAmt, invalidCodeRejected: badData?.valid !== true },
    },
    {
      severity: "High",
      sourceApp: "Admin Dashboard",
      targetApp: "Customer Web App",
      workflow: "Admin creates FLAT ₹30 coupon → customer_coupons → POST /customer/coupons/validate",
      expected: "Customer validation returns valid=true discount=30; bogus code rejected",
      actual: problems.join("; ") || `valid=${vdata?.valid} discount=${discountAmt}`,
      apiEndpoint: "/api/v1/customer/admin/coupons",
      httpMethod: "POST",
      requestEvidence: { code, discountType: "FLAT_DISCOUNT", discountValue: 30 },
      responseEvidence: { create: create.status, validate: val.status, valid: vdata?.valid, discountAmt },
      dbEvidence: dbCoupon ? { _id: dbCoupon._id, code: dbCoupon.code, status: dbCoupon.status, discountValue: dbCoupon.discountValue } : "missing",
      reproSteps: ["Admin POST /customer/admin/coupons", "Check customer_coupons", "Customer POST /coupons/validate", "Validate bogus code"],
    },
  );
  expect(problems, problems.join("; ")).toEqual([]);
});

test("XS-PROMO-02 customer order with coupon → discount parity DB ↔ admin ↔ customer", async () => {
  const started = Date.now();
  const problems: string[] = [];
  const code = `XSORD${tag}`;

  // Create the coupon via the real admin API
  const createCoupon = await customerCall<{ _id?: string }>("POST", "/admin/coupons", {
    token: admin.token,
    body: { code, name: `XS Order Coupon ${tag}`, discountType: "FLAT_DISCOUNT", discountValue: 25, minOrderAmount: 0, isActive: true },
  });
  const couponId = String(createCoupon.json?.data?._id ?? "");
  if (!couponId) {
    recordFlow({ id: "XS-PROMO-02", title: "Order with coupon parity", category: "Promotion Sync", status: "BLOCKED", details: `coupon create → ${createCoupon.status}` });
    test.skip(true, "coupon create failed");
    return;
  }

  const product = await discoverProduct();
  const addressId = await ensureAddress();
  if (!product || !addressId) {
    recordFlow({ id: "XS-PROMO-02", title: "Order with coupon parity", category: "Promotion Sync", status: "BLOCKED", details: "no product/address" });
    test.skip(true, "no product/address");
    return;
  }

  // Place REAL order with the coupon
  const create = await customerCall<{ id?: string; _id?: string; orderNumber?: string; totalBill?: number; discount?: number }>(
    "POST",
    "/orders",
    {
      token: customer.token,
      body: {
        items: [{ productId: product.id, quantity: 2 }],
        addressId,
        paymentMethodType: "cash",
        couponCode: code,
        customerName: customer.user.name || "Cross System",
        customerPhone: TEST_MOBILE,
        deliveryMode: "express",
        deliverySlotOptionId: "now",
      },
    },
  );
  const orderId = String(create.json?.data?.id ?? create.json?.data?._id ?? "");
  if (create.status !== 201 && create.status !== 200) problems.push(`POST /orders → ${create.status}: ${JSON.stringify(create.json)}`);
  if (!orderId) problems.push("no order id returned");

  // DB source of truth
  const dbOrder = dbReady && orderId ? await dbFindById(COLLECTIONS.orders, orderId) : null;
  if (dbReady && !dbOrder) problems.push("customer_orders doc missing");
  const dbDiscount = Number(dbOrder?.discount ?? NaN);
  const dbTotal = Number(dbOrder?.totalBill ?? NaN);
  const dbCouponCode = String(dbOrder?.checkoutCouponCode ?? "");
  if (dbOrder) {
    if (dbDiscount !== 25) problems.push(`DB discount=${dbDiscount} expected 25`);
    if (dbCouponCode !== code) problems.push(`DB checkoutCouponCode="${dbCouponCode}" expected "${code}"`);
  }

  // Redemption recorded
  let redemption: Record<string, unknown> | null = null;
  if (dbReady && orderId) {
    redemption = await dbFindOne("coupon_redemptions", { orderId: dbOrder?._id });
    if (!redemption) problems.push("coupon_redemptions row missing for order");
    else if (Number(redemption.discountApplied) !== 25) problems.push(`redemption discountApplied=${redemption.discountApplied}`);
  }

  // Admin API view
  const adminOrder = await adminCall<Record<string, unknown>>("GET", `/orders/${orderId}`, { token: admin.token });
  const ao = (adminOrder.json?.data ?? {}) as Record<string, unknown>;
  const adminDiscount = Number(ao.discount ?? NaN);
  const adminTotal = Number(ao.totalBill ?? ao.total ?? NaN);
  if (adminOrder.status !== 200) problems.push(`GET /admin/orders/:id → ${adminOrder.status}`);
  else {
    if (adminDiscount !== dbDiscount) problems.push(`admin discount=${adminDiscount} ≠ DB ${dbDiscount}`);
    if (Number.isFinite(dbTotal) && Number.isFinite(adminTotal) && adminTotal !== dbTotal) problems.push(`admin total=${adminTotal} ≠ DB ${dbTotal}`);
  }

  // Customer API view
  const custOrder = await customerCall<Record<string, unknown>>("GET", `/orders/${orderId}`, { token: customer.token });
  const co = (custOrder.json?.data ?? {}) as Record<string, unknown>;
  const custDiscount = Number(co.discount ?? NaN);
  const custTotal = Number(co.totalBill ?? NaN);
  if (custOrder.status !== 200) problems.push(`GET /customer/orders/:id → ${custOrder.status}`);
  else {
    if (custDiscount !== dbDiscount) problems.push(`customer discount=${custDiscount} ≠ DB ${dbDiscount}`);
    if (Number.isFinite(dbTotal) && custTotal !== dbTotal) problems.push(`customer total=${custTotal} ≠ DB ${dbTotal}`);
  }

  // Cleanup: cancel the order to keep ops queue clean
  if (orderId) await customerCall("POST", `/orders/${orderId}/cancel`, { token: customer.token, body: { reason: "cross-system test cleanup" } }).catch(() => undefined);

  verdict(
    {
      id: "XS-PROMO-02",
      title: "Order with coupon → discount parity across DB/admin/customer",
      category: "Promotion Sync",
      status: problems.length ? "FAIL" : "PASS",
      adminDashboard: `admin order discount=${adminDiscount} total=${adminTotal}`,
      backendApi: `customer order discount=${custDiscount} total=${custTotal}`,
      database: dbReady ? `discount=${dbDiscount} coupon=${dbCouponCode} redemption=${redemption ? "yes" : "NO"}` : "DB unreachable",
      customerWebApp: `customer sees discount ₹${custDiscount}`,
      durationMs: Date.now() - started,
      evidence: { orderId, code, dbDiscount, dbTotal, adminDiscount, adminTotal, custDiscount, custTotal, redemption: redemption ? { discountApplied: redemption.discountApplied } : null },
    },
    {
      severity: "Critical",
      sourceApp: "Customer Web App",
      targetApp: "Admin Dashboard",
      workflow: "Customer applies coupon at checkout → order discount → DB → admin order + customer order details",
      expected: "discount=25 and identical totals in DB, admin API, customer API; redemption recorded",
      actual: problems.join("; ") || "discount and totals match everywhere",
      apiEndpoint: "/api/v1/customer/orders",
      httpMethod: "POST",
      requestEvidence: { couponCode: code, productId: product.id, qty: 2 },
      responseEvidence: { create: create.status, adminDiscount, custDiscount, dbDiscount },
      dbEvidence: dbOrder ? { _id: dbOrder._id, discount: dbOrder.discount, checkoutCouponCode: dbOrder.checkoutCouponCode, totalBill: dbOrder.totalBill } : "missing",
      reproSteps: ["Admin creates coupon", "Customer POST /orders with couponCode", "Compare discount/total in DB vs admin API vs customer API", "Check coupon_redemptions"],
    },
  );
  expect(problems, problems.join("; ")).toEqual([]);
});

test("XS-PAY-01 wallet-paid order → ledger + payment status parity across all layers", async () => {
  const started = Date.now();
  const problems: string[] = [];

  // 1) Admin credits the customer's wallet (real admin API)
  const credit = await adminCall("POST", `/customers/${customer.userId}/wallet/credit`, {
    token: admin.token,
    body: { amount: 1000, reason: `XS wallet test ${tag}` },
  });
  if (credit.status !== 200 && credit.status !== 201) problems.push(`wallet credit → ${credit.status}: ${JSON.stringify(credit.json)}`);

  const balBefore = await customerCall<{ balance?: number }>("GET", "/wallet/balance", { token: customer.token });
  const balanceBefore = Number(balBefore.json?.data?.balance ?? NaN);
  if (!(balanceBefore > 0)) problems.push(`wallet balance before order = ${balanceBefore}`);

  // 2) Place REAL order paid fully by wallet
  const product = await discoverProduct();
  const addressId = await ensureAddress();
  if (!product || !addressId) {
    recordFlow({ id: "XS-PAY-01", title: "Wallet payment order parity", category: "Payment/Wallet Sync", status: "BLOCKED", details: "no product/address" });
    test.skip(true, "no product/address");
    return;
  }

  const create = await customerCall<{ id?: string; _id?: string; totalBill?: number; paymentStatus?: string; paymentMethod?: string }>(
    "POST",
    "/orders",
    {
      token: customer.token,
      body: {
        items: [{ productId: product.id, quantity: 1 }],
        addressId,
        paymentMethodType: "wallet",
        customerName: customer.user.name || "Cross System",
        customerPhone: TEST_MOBILE,
        deliveryMode: "express",
        deliverySlotOptionId: "now",
      },
    },
  );
  const orderId = String(create.json?.data?.id ?? create.json?.data?._id ?? "");
  if (create.status !== 201 && create.status !== 200) problems.push(`POST /orders (wallet) → ${create.status}: ${JSON.stringify(create.json)}`);
  if (!orderId) {
    problems.push("no order id returned for wallet order");
  }

  // 3) DB source of truth — paymentMethod is an object { methodType, instrument, displayLabel }
  const dbOrder = dbReady && orderId ? await dbFindById(COLLECTIONS.orders, orderId) : null;
  const dbPayStatus = String(dbOrder?.paymentStatus ?? "");
  const dbMethod = String((dbOrder?.paymentMethod as { methodType?: string } | undefined)?.methodType ?? dbOrder?.paymentMethodType ?? "");
  const dbTotal = Number(dbOrder?.totalBill ?? NaN);
  const dbWalletDeduction = Number(dbOrder?.walletDeduction ?? NaN);
  if (dbOrder) {
    if (dbPayStatus !== "paid") problems.push(`DB paymentStatus="${dbPayStatus}" expected "paid" for full wallet payment`);
    if (!/wallet/i.test(dbMethod)) problems.push(`DB payment method="${dbMethod}" expected wallet`);
    if (!(dbWalletDeduction > 0)) problems.push(`DB walletDeduction=${dbWalletDeduction} expected > 0`);
  } else if (dbReady && orderId) {
    problems.push("customer_orders doc missing for wallet order");
  }

  // 4) Wallet ledger + balance
  const balAfter = await customerCall<{ balance?: number }>("GET", "/wallet/balance", { token: customer.token });
  const balanceAfter = Number(balAfter.json?.data?.balance ?? NaN);
  if (Number.isFinite(balanceBefore) && Number.isFinite(balanceAfter) && Number.isFinite(dbTotal)) {
    const spent = balanceBefore - balanceAfter;
    if (Math.abs(spent - dbTotal) > 0.01) problems.push(`wallet spent=${spent} ≠ order totalBill=${dbTotal}`);
  }
  let ledgerRow: Record<string, unknown> | null = null;
  if (dbReady && orderId && dbOrder) {
    // ledger stores referenceId as the STRING order id with source='order_payment'
    ledgerRow = await dbFindOne("wallettransactions", { referenceId: orderId, source: "order_payment" });
    if (!ledgerRow) problems.push("wallettransactions ledger row missing for wallet order");
    else if (Number(ledgerRow.amount) !== dbTotal) problems.push(`ledger amount=${ledgerRow.amount} ≠ order total=${dbTotal}`);
  }

  // 5) Admin API parity
  const adminOrder = await adminCall<Record<string, unknown>>("GET", `/orders/${orderId}`, { token: admin.token });
  const ao = (adminOrder.json?.data ?? {}) as Record<string, unknown>;
  const adminPayStatus = String(ao.paymentStatus ?? "");
  const adminPm = ao.paymentMethod as { type?: string; methodType?: string; displayLabel?: string } | undefined;
  const adminMethod = String(adminPm?.type ?? adminPm?.methodType ?? ao.paymentMethodType ?? "");
  if (adminOrder.status !== 200) problems.push(`GET /admin/orders/:id → ${adminOrder.status}`);
  else {
    if (adminPayStatus !== dbPayStatus) problems.push(`admin paymentStatus="${adminPayStatus}" ≠ DB "${dbPayStatus}"`);
    if (!/wallet/i.test(adminMethod)) problems.push(`admin payment method="${adminMethod}" expected wallet`);
  }

  // 6) Customer API parity
  const custOrder = await customerCall<Record<string, unknown>>("GET", `/orders/${orderId}`, { token: customer.token });
  const co = (custOrder.json?.data ?? {}) as Record<string, unknown>;
  const custPayStatus = String(co.paymentStatus ?? "");
  const custPm = co.paymentMethod as { type?: string; methodType?: string; displayLabel?: string } | undefined;
  const custMethod = String(custPm?.type ?? custPm?.methodType ?? co.paymentMethodType ?? "");
  if (custOrder.status !== 200) problems.push(`GET /customer/orders/:id → ${custOrder.status}`);
  else {
    if (custPayStatus !== dbPayStatus) problems.push(`customer paymentStatus="${custPayStatus}" ≠ DB "${dbPayStatus}"`);
    if (!/wallet/i.test(custMethod)) problems.push(`customer payment method="${custMethod}" expected wallet`);
  }

  // 7) Admin wallet view == customer wallet view
  const adminWallet = await adminCall<{ balance?: number }>("GET", `/customers/${customer.userId}/wallet`, { token: admin.token });
  const adminBal = Number(adminWallet.json?.data?.balance ?? NaN);
  if (Number.isFinite(adminBal) && Number.isFinite(balanceAfter) && adminBal !== balanceAfter) {
    problems.push(`admin wallet balance=${adminBal} ≠ customer balance=${balanceAfter}`);
  }

  // Cleanup: cancel the wallet order (should trigger wallet refund path)
  if (orderId) await customerCall("POST", `/orders/${orderId}/cancel`, { token: customer.token, body: { reason: "cross-system test cleanup" } }).catch(() => undefined);

  verdict(
    {
      id: "XS-PAY-01",
      title: "Wallet-paid order → ledger + payment parity",
      category: "Payment/Wallet Sync",
      status: problems.length ? "FAIL" : "PASS",
      adminDashboard: `admin paymentStatus=${adminPayStatus} method=${adminMethod} walletBal=${adminBal}`,
      backendApi: `customer paymentStatus=${custPayStatus} method=${custMethod}`,
      database: dbReady ? `paymentStatus=${dbPayStatus} walletDeduction=${dbWalletDeduction} ledger=${ledgerRow ? "yes" : "NO"}` : "DB unreachable",
      customerWebApp: `balance ${balanceBefore} → ${balanceAfter}`,
      durationMs: Date.now() - started,
      evidence: { orderId, balanceBefore, balanceAfter, dbTotal, dbPayStatus, dbMethod, dbWalletDeduction, adminPayStatus, custPayStatus, adminBal, ledgerFound: !!ledgerRow },
    },
    {
      severity: "Critical",
      sourceApp: "Customer Web App",
      targetApp: "Admin Dashboard",
      workflow: "Admin credits wallet → customer pays order fully by wallet → ledger debit → DB → admin/customer order payment status",
      expected: "paymentStatus=paid, method=wallet, wallet debited by exact totalBill, admin & customer show identical state",
      actual: problems.join("; ") || "wallet payment consistent across all layers",
      apiEndpoint: "/api/v1/customer/orders",
      httpMethod: "POST",
      requestEvidence: { paymentMethodType: "wallet", productId: product.id, qty: 1 },
      responseEvidence: { create: create.status, adminPayStatus, custPayStatus, balanceBefore, balanceAfter },
      dbEvidence: dbOrder ? { _id: dbOrder._id, paymentStatus: dbOrder.paymentStatus, walletDeduction: dbOrder.walletDeduction, totalBill: dbOrder.totalBill } : "missing",
      reproSteps: ["Admin credit wallet ₹1000", "Customer POST /orders paymentMethodType=wallet", "Check DB paymentStatus/walletDeduction", "Compare wallet balances", "Compare admin vs customer order payment"],
    },
  );
  expect(problems, problems.join("; ")).toEqual([]);
});
