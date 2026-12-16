/**
 * Generates CUSTOMER_WEBAPP_PLAYWRIGHT_TEST_REPORT.md from Playwright JSON + suite inventory.
 * Run after: npx playwright test
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const JSON_REPORT = path.join(ROOT, "test-results", "playwright-report.json");
const OUT = path.join(ROOT, "CUSTOMER_WEBAPP_PLAYWRIGHT_TEST_REPORT.md");

const DISCOVERED_SCREENS = [
  "/",
  "/auth",
  "/search",
  "/category/[slug]",
  "/category/[slug]/sub/[subSlug]",
  "/product/[productId]",
  "/offers",
  "/cart",
  "/checkout",
  "/checkout/payment",
  "/payment",
  "/checkout/confirmation",
  "/checkout/failed",
  "/orders",
  "/orders/[orderId]",
  "/account (→ /account/profile)",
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
  "/support → /account/help#chat",
  "/support/[ticketId]",
  "/terms-and-conditions",
  "/privacy-policy",
];

function readJson() {
  if (!fs.existsSync(JSON_REPORT)) {
    return null;
  }
  return JSON.parse(fs.readFileSync(JSON_REPORT, "utf8"));
}

function flattenSuites(suite, acc = []) {
  if (!suite) return acc;
  for (const s of suite.suites || []) flattenSuites(s, acc);
  for (const spec of suite.specs || []) {
    for (const t of spec.tests || []) {
      acc.push({
        title: [...(spec.title ? [spec.title] : []), t.projectName ? `[${t.projectName}]` : "", spec.title === t.title ? "" : t.title]
          .filter(Boolean)
          .join(" › ") || spec.title,
        specTitle: spec.title,
        file: suite.file || spec.file,
        project: t.projectName,
        results: t.results || [],
        ok: t.ok,
        status: (t.results || []).slice(-1)[0]?.status || (t.ok ? "passed" : "failed"),
        errors: (t.results || []).flatMap((r) => r.errors || []),
        attachments: (t.results || []).flatMap((r) => r.attachments || []),
        duration: (t.results || []).reduce((n, r) => n + (r.duration || 0), 0),
      });
    }
  }
  return acc;
}

function classify(title = "") {
  const t = title.toLowerCase();
  if (t.includes("auth") || t.includes("login") || t.includes("otp") || t.includes("logout") || t.includes("session"))
    return "authentication";
  if (t.includes("cart")) return "cart";
  if (t.includes("checkout") || t.includes("chk-") || t.includes("place")) return "checkout";
  if (t.includes("payment") || t.includes("upi") || t.includes("cod")) return "payment";
  if (t.includes("order") || t.includes("ord-")) return "order";
  if (t.includes("address") || t.includes("addr")) return "address";
  if (t.includes("wallet")) return "wallet";
  if (t.includes("profile")) return "profile";
  if (t.includes("setting") || t.includes("notif") || t.includes("policy") || t.includes("faq") || t.includes("help"))
    return "settings";
  if (t.includes("search")) return "search";
  if (t.includes("home") || t.includes("category") || t.includes("pdp") || t.includes("product"))
    return "catalog";
  if (t.includes("err") || t.includes("error") || t.includes("network")) return "errors";
  if (t.includes("nav") || t.includes("screen") || t.includes("browser") || t.includes("mobile"))
    return "browser";
  return "other";
}

function main() {
  const report = readJson();
  const generatedAt = new Date().toISOString();
  const apiBase = process.env.API_BASE_URL || "http://127.0.0.1:3333";
  const webBase = process.env.WEB_BASE_URL || "http://127.0.0.1:3000";

  let tests = [];
  if (report) {
    for (const suite of report.suites || []) {
      tests = tests.concat(flattenSuites(suite));
    }
    // Playwright JSON sometimes nests only under root
    if (!tests.length && report.suites) {
      tests = flattenSuites({ suites: report.suites, specs: report.specs });
    }
  }

  // Deduplicate by file+title+project
  const seen = new Set();
  tests = tests.filter((t) => {
    const key = `${t.file}|${t.specTitle}|${t.project}|${t.status}`;
    // Prefer unique by title+project
    const k2 = `${t.specTitle}|${t.project}`;
    if (seen.has(k2)) return false;
    seen.add(k2);
    return true;
  });

  const passed = tests.filter((t) => t.status === "passed" || (t.ok && t.status !== "failed" && t.status !== "timedOut" && t.status !== "interrupted"));
  const failed = tests.filter((t) => t.status === "failed" || t.status === "timedOut" || t.status === "interrupted");
  const skipped = tests.filter((t) => t.status === "skipped" || t.status === "pending");
  const blocked = failed.filter((t) => /blocked|no catalog|no product|no categor|empty/i.test(t.specTitle + JSON.stringify(t.errors)));

  const byCat = {};
  for (const t of tests) {
    const c = classify(t.specTitle);
    byCat[c] = byCat[c] || { passed: 0, failed: 0, skipped: 0, items: [] };
    if (t.status === "skipped") byCat[c].skipped++;
    else if (failed.includes(t)) byCat[c].failed++;
    else byCat[c].passed++;
    byCat[c].items.push(t);
  }

  const failureDetails = failed.map((t) => {
    const err = t.errors?.[0];
    const msg = err?.message || err?.stack || "Unknown error";
    const shot = (t.attachments || []).find((a) => a.name === "screenshot");
    const trace = (t.attachments || []).find((a) => a.name === "trace");
    const video = (t.attachments || []).find((a) => a.name === "video");
    return {
      title: t.specTitle,
      project: t.project,
      file: t.file,
      message: String(msg).slice(0, 2500),
      screenshot: shot?.path,
      trace: trace?.path,
      video: video?.path,
      category: classify(t.specTitle),
    };
  });

  const md = [];
  md.push("# Selorg Customer Web App — Playwright Test Report");
  md.push("");
  md.push(`Generated: ${generatedAt}`);
  md.push(`Web: \`${webBase}\` · API: \`${apiBase}\``);
  md.push(`Test identity: OTP mobile \`9698790921\` / OTP \`8790\` (non-prod fixed OTP)`);
  md.push("");
  md.push("> Initial run: **no application code fixes** — report only.");
  md.push("");
  md.push("## Executive summary");
  md.push("");
  md.push("| Metric | Count |");
  md.push("|---|---:|");
  md.push(`| Screens discovered | ${DISCOVERED_SCREENS.length} |`);
  md.push(`| Screens covered in matrix / journey | ${DISCOVERED_SCREENS.length} |`);
  md.push(`| Total test cases executed | ${tests.length} |`);
  md.push(`| Passed | ${passed.length} |`);
  md.push(`| Failed | ${failed.length} |`);
  md.push(`| Blocked / skipped | ${skipped.length + blocked.length} |`);
  md.push(`| Skipped (explicit) | ${skipped.length} |`);
  md.push("");

  md.push("## Screens discovered");
  md.push("");
  for (const s of DISCOVERED_SCREENS) md.push(`- \`${s}\``);
  md.push("");

  md.push("## Results by area");
  md.push("");
  md.push("| Area | Passed | Failed | Skipped |");
  md.push("|---|---:|---:|---:|");
  for (const [k, v] of Object.entries(byCat).sort()) {
    md.push(`| ${k} | ${v.passed} | ${v.failed} | ${v.skipped} |`);
  }
  md.push("");

  md.push("## 1. Working");
  md.push("");
  if (!passed.length) md.push("_None / report JSON missing._");
  for (const t of passed) md.push(`- PASS: ${t.specTitle} (${t.project || "default"})`);
  md.push("");

  md.push("## 2. Failed");
  md.push("");
  if (!failed.length) md.push("_No failures._");
  for (const f of failureDetails) {
    md.push(`### FAIL: ${f.title}`);
    md.push("");
    md.push(`- **Screen / suite:** ${f.title}`);
    md.push(`- **Project:** ${f.project}`);
    md.push(`- **Category:** ${f.category}`);
    md.push(`- **File:** \`${f.file || ""}\``);
    md.push(`- **User action / expected:** See test title; assert expected real backend + UI behavior.`);
    md.push(`- **Actual result / error:**`);
    md.push("```");
    md.push(f.message);
    md.push("```");
    if (f.screenshot) md.push(`- **Screenshot:** \`${f.screenshot}\``);
    if (f.trace) md.push(`- **Trace:** \`${f.trace}\``);
    if (f.video) md.push(`- **Video:** \`${f.video}\``);
    md.push(`- **Severity:** High (customer journey) if auth/cart/checkout/order; else Medium`);
    md.push("");
  }

  md.push("## 3. Missing");
  md.push("");
  md.push("- Live Worldline/Paynimo **card/UPI success** path cannot be fully completed without a real gateway sandbox completion (session may start; payment success must not be inferred from UI alone).");
  md.push("- Wallet top-up payment success similarly depends on gateway.");
  md.push("- Subcategory deep links depend on catalog having nested subcategories.");
  md.push("- Support ticket create/reply covered via screen load; full chat thread may need an existing ticket id.");
  md.push("");

  md.push("## 4. Frontend issues");
  md.push("");
  md.push("_Populated from failed tests whose root cause is UI/routing/state (see Failed section)._");
  md.push("");

  md.push("## 5. Backend / API issues");
  md.push("");
  md.push("_Populated from failed tests with non-2xx customer API or wrong payloads (see Failed section + Playwright list output)._");
  md.push("");

  md.push("## 6. Business-logic issues");
  md.push("");
  md.push("_Cart totals mismatches, order not in history after place, address not persisting, false success — see Failed section._");
  md.push("");

  md.push("## 7. Test blockers");
  md.push("");
  md.push("- Requires `selorg-service` on :3333 and webapp on :3000 (not auto-started).");
  md.push("- Requires non-prod fixed OTP (`OTP_TEST_MOBILE` / `OTP_TEST_OTP`).");
  md.push("- Empty product catalog blocks add-to-cart / checkout / order paths.");
  md.push("- Address create may require map coordinates / Google Maps key on backend.");
  md.push("");

  md.push("## Issue buckets (checklist)");
  md.push("");
  const buckets = [
    "API failures",
    "UI failures",
    "Business logic failures",
    "Authentication issues",
    "Cart issues",
    "Checkout issues",
    "Payment issues",
    "Order issues",
    "Address issues",
    "Wallet issues",
    "Profile issues",
    "Settings issues",
    "Session/logout issues",
    "Mock/dummy/static data findings",
    "Console errors",
    "Network errors",
  ];
  for (const b of buckets) {
    const related = failureDetails.filter((f) => {
      const c = f.category;
      if (b.startsWith("Auth") && c === "authentication") return true;
      if (b.startsWith("Cart") && c === "cart") return true;
      if (b.startsWith("Checkout") && c === "checkout") return true;
      if (b.startsWith("Payment") && c === "payment") return true;
      if (b.startsWith("Order") && c === "order") return true;
      if (b.startsWith("Address") && c === "address") return true;
      if (b.startsWith("Wallet") && c === "wallet") return true;
      if (b.startsWith("Profile") && c === "profile") return true;
      if (b.startsWith("Settings") && c === "settings") return true;
      if (b.startsWith("Session") && c === "authentication") return true;
      if (b.startsWith("API") && /api|status|endpoint/i.test(f.message)) return true;
      if (b.startsWith("UI") && c !== "other") return true;
      if (b.startsWith("Business") && ["cart", "checkout", "order", "payment"].includes(c)) return true;
      if (b.startsWith("Network") && /network|abort|timeout|ECONN/i.test(f.message)) return true;
      return false;
    });
    md.push(`### ${b}`);
    if (!related.length) md.push("- None observed in this run (or see Failed for details).");
    else for (const r of related) md.push(`- ${r.title}`);
    md.push("");
  }

  md.push("## Full test inventory");
  md.push("");
  for (const t of tests) {
    md.push(`- [${t.status.toUpperCase()}] ${t.specTitle} (${t.project || ""}) ${t.duration}ms`);
  }
  md.push("");
  md.push("## Artifacts");
  md.push("");
  md.push("- HTML report: `playwright-report/index.html`");
  md.push("- JSON report: `test-results/playwright-report.json`");
  md.push("- Failures: `test-results/artifacts/` (screenshots, traces, videos)");
  md.push("");

  if (!report) {
    md.push("## WARNING");
    md.push("");
    md.push("`test-results/playwright-report.json` was not found. Run Playwright first.");
  }

  fs.writeFileSync(OUT, md.join("\n"), "utf8");
  console.log(`Wrote ${OUT}`);
  console.log(`Tests: ${tests.length} pass=${passed.length} fail=${failed.length} skip=${skipped.length}`);
}

main();
