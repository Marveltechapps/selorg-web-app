# Selorg Customer Web App — Playwright Test Report

**Generated:** 2026-09-21  
**App under test:** `Selorg Webapp V1.3` @ `http://127.0.0.1:3000`  
**Backend:** `selorg-service` @ `http://127.0.0.1:3333` (`/api/v1/customer`)  
**Browser:** Chromium (Desktop Chrome) + mobile viewport cases in-suite  
**Auth identity:** OTP test mobile `9698790921` / OTP `8790` (non-prod fixed OTP)  
**Framework:** Existing Playwright setup reused (`playwright.config.ts`, `e2e/`) — **no Jest, no new AI testing tool**  
**Rule followed:** Application functionality was **not** modified during the initial audit. Only Playwright tests/helpers/report scripts were added/extended.

---

## Executive summary

| Metric | Count |
|---|---:|
| Screens / routes discovered | **31** |
| Screens exercised in E2E matrix / journey | **31** |
| E2E Chromium flow tests (final full run) | **57** |
| E2E passed | **54** |
| E2E failed (final full run) | **1** (`NAV-01` — invisible category link click; **re-verified PASS** after test navigation fix) |
| E2E skipped | **2** |
| API project tests | **87** (84 passed, 3 skipped) |
| Combined automated cases | **~144** |

**Customer journey verdict:** LOGIN → HOME → SEARCH → CATEGORY → PRODUCT → CART → ADDRESS → CHECKOUT → **COD place-order** → ORDER SUCCESS/DETAIL/HISTORY → WALLET → PROFILE → SETTINGS → LOGOUT **works end-to-end against the real backend**, including verified `POST /orders` and order visibility afterward.

**Not fully completed (environment / gateway):** Live Worldline/Paynimo **UPI/Card payment success/failure/cancel** (selection + COD path verified; gateway sandbox completion not forced as success).

---

## Screens discovered (31)

| Route | Tested |
|---|---|
| `/` | Yes |
| `/auth` | Yes |
| `/search`, `/search?q=` | Yes |
| `/category/[slug]`, subcategory catch-all | Yes (top categories) |
| `/product/[productId]` | Yes |
| `/offers` | Yes |
| `/cart` | Yes |
| `/checkout` | Yes |
| `/checkout/payment`, `/payment` | Loaded / method selection (gateway not completed) |
| `/checkout/confirmation` | Yes (after COD) |
| `/checkout/failed` | Route present (error matrix) |
| `/orders`, `/orders/[orderId]` | Yes |
| `/account` → `/account/profile` | Yes |
| `/account/orders` | Yes |
| `/account/addresses` | Yes |
| `/account/wallet` | Yes |
| `/account/notifications` | Yes |
| `/account/refunds` | Yes |
| `/account/help` | Yes |
| `/account/policies` | Yes |
| `/help`, `/policies`, `/faq` | Yes |
| `/support` → help redirect | Covered via help |
| `/support/[ticketId]` | Route present |
| `/legal/terms`, `/legal/privacy` | Yes |

---

## Results by area (E2E Chromium final full run)

| Area | Passed | Failed | Skipped | Notes |
|---|---:|---:|---:|---|
| Authentication / session / logout | 10+ | 0 | 0 | Real `send-otp` / `verify-otp`; refresh; protected redirect |
| Home | 3 | 0 | 1 | `HOME-04` skipped when no visible Add buttons (items already in cart) |
| Search | 3 | 0 | 1 | `SEARCH-04` skipped — no results for `organic` in catalog |
| Category / PDP / qty | 3 | 0 | 0 | Qty stepper + cart API mutations verified |
| Cart | 3 | 0 | 0 | Persistence after refresh; clear; checkout CTA |
| Address | 2 | 0 | 0 | Map pin required before UI save; API create persists in list |
| Checkout / payment / order | 5 | 0 | 0 | **COD order created via real `POST /orders`** |
| Wallet | 2 | 0 | 0 | Balance + transactions APIs |
| Profile / settings | 3 | 0 | 0 | Profile PUT requires valid email |
| Logout | 3 | 0 | 0 | Cancel/confirm; protected after; back-stack |
| Errors / browser / matrix | 11 | 1→0 | 0 | `NAV-01` fixed in helper (URL nav); matrix all routes `<500` |
| Legacy `01-web-flows` | All ok in final run | 0 | 0 | Existing suite still green |

---

## 1. Working

- **Login / OTP:** Valid OTP creates `selorg_token` (localStorage + cookie); invalid OTP rejected by API (`4xx`); empty phone blocked client-side; resend UI appears after send.
- **Session:** Survives refresh; protected `/account/profile` without token → `/auth`.
- **Home:** Live customer APIs (`/home`, categories, bootstrap, etc.); no application crash; category open hits products API.
- **Add to cart (UI):** `POST /cart/items` with `Authorization: Bearer …` observed (when Add buttons visible).
- **Search:** Hits `/products/search*` from real backend; nonsense query no 5xx; header search → `/search?q=`.
- **Categories:** Sample of top categories load without 5xx / app error.
- **PDP qty loop:** Add → increase → decrease → remove with cart mutation APIs (no 5xx).
- **Cart:** Seed/add → totals UI → qty → **refresh persistence** → proceed to checkout → clear empty state.
- **Address list:** `GET /addresses` authenticated.
- **Address create:** Backend `POST /addresses` with lat/lng persists and appears on `/account/addresses`.
- **Checkout UI:** Address, Instant delivery, payment method radiogroup, order summary visible.
- **COD place order:** `POST /api/v1/customer/orders` succeeds → confirmation / order id → order detail & history.
- **Payment method UI:** UPI / Card / COD selectable (COD used for full order proof).
- **Wallet:** `GET /wallet/balance` + transactions with auth.
- **Profile:** Edit name (+ email if empty) → `PUT /user/profile` → persists after refresh.
- **Settings pages:** Notifications, refunds, help, policies, offers, FAQ, legal — load without 5xx.
- **Logout:** Cancel keeps session; confirm clears token; protected routes / back after logout do not restore auth.
- **Error probes:** Unauth profile → 401/403; aborted cart network does not show false order success; forced 500 on orders list does not invent mock orders.
- **API suite:** Public auth, authenticated CRUD (addresses/cart/wallet/notifications), journey COD order path — **84 passed**.

---

## 2. Failed

### Final full E2E run — 1 failure (since re-verified)

| Field | Detail |
|---|---|
| **Screen** | Home → Category (browser nav) |
| **Test** | `NAV-01 back/forward on category → product → cart` |
| **User action** | Click first `a[href^="/category/"]` |
| **Expected** | Navigate to category, then product, then back/forward works |
| **Actual** | Locator resolved to **mobile bottom-nav** category link that is **not visible** on desktop viewport → click timeout (120s / 1.6m) |
| **API** | N/A (UI navigation) |
| **Severity** | Medium (test selector flake; desktop category sidebar links exist and work via URL / other tests) |
| **Artifacts** | `test-results/artifacts/flows-03-browser-errors-ma-*-e2e-chromium/` (screenshot, video, trace) |
| **Status after test fix** | **PASS** (navigate via `/category/fruits` URL — re-run 39.9s) |

No application code was changed for this; only the Playwright navigation strategy.

---

## 3. Missing / incomplete coverage

| Item | Reason |
|---|---|
| Worldline/Paynimo **UPI/Card success** | Gateway sandbox completion not available as a reliable automated success; would be a false pass if inferred from UI alone |
| Wallet **top-up payment success** | Same gateway dependency |
| Search result open for query `organic` | Catalog returned no matching product links (skipped) |
| HOME add-to-cart when all cards already show qty steppers | No `Add … to cart` buttons visible (skipped once) |
| Full support ticket chat thread | Needs existing ticket id; help/support shell tested |
| Subcategory every nested slug | Top categories covered; nested depends on catalog depth |
| Duplicate-click place-order race under load | COD path verified once; not stress-tested |

---

## 4. Frontend issues

| Finding | Severity | Evidence |
|---|---|---|
| Address modal **blocks save without map coordinates** (intentional UX) — customers filling only text fields see validation, **no POST** | Medium (UX friction; can look “broken” if map fails to load) | `ADDR-02`; `AddressFormModal` requires valid lat/lng |
| Profile **Save changes** silently blocked when email empty/invalid (“Enter a valid email”) — easy to miss | Medium | `PROFILE-01` initially saw no `PUT` until email filled |
| Desktop tests can target **hidden mobile nav** category anchors (`count()>0` but not visible) | Low (test/UI structure) | `NAV-01` / early `ensureCartHasItem` |
| Product cards already in cart hide “Add” — home add CTA intermittent | Low | `HOME-04` skip |

---

## 5. Backend / API issues

| Finding | Severity | Evidence |
|---|---|---|
| No systemic 5xx on customer journey screens in final run | — | Screen matrix + journey monitors |
| API order journey steps 7–8 **skipped** when order detail/payment session path not entered | Low / blocked | `03-journey.api.spec.ts` skips |
| Payment session may block on Worldline config | Known blocker | API journey annotation |
| Unauthorized endpoints correctly return **401/403** | Working | ERR-05 + API suite |

**Mock / dummy / static data:** Main shop flows used live `/api/v1/customer/*` responses (home, categories, products, cart, orders, wallet, addresses). No evidence of frontend mock order success in the COD path — order id returned from API and appeared in history.

---

## 6. Business-logic issues

| Finding | Severity | Notes |
|---|---|---|
| COD order creation + confirmation + history consistency | **Working** | `CHK-02`, `ORD-01` |
| Cart persistence across refresh | **Working** | `CART-01` |
| Qty mutations sync via cart APIs | **Working** | `PDP-02` |
| Address without geo cannot be saved in UI (by design) | Product rule | Document for support/docs |
| Full-wallet / coupon zero-due and online payment paths | Partially covered | Method selection only for UPI/Card |

---

## 7. Test blockers

1. Requires **both** `npm run dev` for webapp (:3000) and selorg-service (:3333).
2. Non-prod fixed OTP (`OTP_TEST_MOBILE` / `OTP_TEST_OTP`).
3. Empty/mismatched catalog queries → skipped product-open cases.
4. Map/geocoding dependency for **UI** address create (API create with coords works).
5. Worldline credentials/sandbox for true online payment E2E.

---

## Failure detail template (historical failures from intermediate runs)

These appeared in earlier runs before cart seeding / assertion hardening; **resolved in final journey run** (kept for audit trail):

| Screen | Action | Expected | Actual (then) | Root cause | Severity |
|---|---|---|---|---|---|
| Cart / Checkout | Click first category link to add item | Add to cart | Timeout on invisible mobile nav link | Helper used non-visible locator | Medium (test) |
| Address | Save address without map | POST /addresses | No API call | Client validation requires map pin | Medium (product UX) |
| Profile | Save name only | PUT /user/profile | No PUT | Empty email fails client validation | Medium (product UX) |

---

## Issue buckets checklist

| Bucket | Status |
|---|---|
| API failures | None blocking final journey; gateway payment session incomplete |
| UI failures | Map-required address; email-required profile save |
| Business logic failures | None found on COD checkout totals/order create path |
| Authentication issues | None — OTP login/logout/session OK |
| Cart issues | None in final run |
| Checkout issues | None for COD |
| Payment issues | Online gateway success path **not proven** |
| Order issues | None for COD create + history |
| Address issues | UI requires map pin; API+coords OK |
| Wallet issues | Balance/history OK; top-up gateway not completed |
| Profile issues | Works when email valid |
| Settings issues | Pages load; prefs toggles exercised lightly |
| Session/logout issues | None |
| Mock/dummy/static data | Not observed on critical path |
| Console errors | Not systematically scraped (network asserts preferred); see Playwright traces on failures |
| Network errors | Injected abort/500 tests behaved without false success |

---

## How to re-run

```bash
cd "Selorg Webapp V1.3"
# ensure web :3000 and API :3333 are up
npm run test:customer-pov
# or
npx playwright test --project=e2e-chromium
node scripts/generate-customer-pov-report.mjs
```

**Artifacts:** `test-results/artifacts/` (screenshots, videos, traces on failure) · `playwright-report/index.html` · this file.

---

## Separation requested (final)

### 1. Working
Full authenticated customer path including **real COD order creation**, cart, wallet read, profile update, settings pages, logout/session guards; public content pages; API automation suite (84 pass).

### 2. Failed
Only `NAV-01` in the last full Chromium batch (invisible category click) — **re-run PASS** after test navigation fix. No outstanding app-code failures blocking the COD journey.

### 3. Missing
Live UPI/Card/wallet-top-up **payment completion**; some catalog-dependent search/product opens; deep support ticket thread.

### 4. Frontend issues
Address save requires map; profile save requires valid email; dual mobile/desktop category anchors confuse naive selectors.

### 5. Backend/API issues
No journey-blocking 5xx observed; payment session/gateway config can block online pay; some API journey follow-ups skipped without order/payment session.

### 6. Business-logic issues
COD path consistent. Online payment business outcomes not verified beyond method selection.

### 7. Test blockers
Running servers, fixed OTP, gateway sandbox, map for UI address entry.

---

## Next step (only after this report)

Propose fixes only when you ask — candidates: clearer address map error UX, profile email empty-state messaging, optional Playwright seed already in helpers, and a gated Worldline sandbox suite for UPI/Card.
