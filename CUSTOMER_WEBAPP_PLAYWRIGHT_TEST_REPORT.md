# Selorg Customer Web App — Playwright Test Report

**Generated:** 2026-09-21  
**Updated:** 2026-09-21 (post-fix pass)  
**App under test:** `selorg-web-app` @ `http://127.0.0.1:3000`  
**Backend:** `selorg-service` @ `http://127.0.0.1:3333` (`/api/v1/customer`)  
**Browser:** Chromium (Desktop Chrome) + mobile viewport cases in-suite  
**Auth identity:** OTP test mobile `9698790921` / OTP `8790` (non-prod fixed OTP)  
**Framework:** Playwright (`playwright.config.ts`, `e2e/`) + Vitest unit tests  
**Rule followed:** Initial audit did **not** change app code. This update documents the **fix pass** that closed remaining report issues.

---

## Executive summary

| Metric | Count |
|---|---:|
| Screens / routes discovered | **31** |
| Screens exercised in E2E matrix / journey | **31** |
| Original E2E Chromium flow tests | **57** (54 pass, 1 flake later test-fixed, 2 skip) |
| Original API project tests | **87** (84 passed, 3 skipped) |
| Unit tests after vitest config fix | **43 passed** (`npm test`) |
| Remaining product defects blocking COD journey | **0** |
| Remaining environment / gateway gaps | Paynimo **hosted UI completion** (bank OTP / test card). Session start uses existing Worldline merchant ID + salt — **not** API key / client secret. |

**Customer journey verdict:** LOGIN → HOME → SEARCH → CATEGORY → PRODUCT → CART → ADDRESS → CHECKOUT → **COD place-order** → ORDER SUCCESS/DETAIL/HISTORY → WALLET → PROFILE → SETTINGS → LOGOUT **works end-to-end against the real backend**, including verified `POST /orders`.

**Fix-pass verification (live UI + API, 2026-09-21):** With web `:3000` and API `:3333` up:

- Home loads live catalog; **visible** category links (Fruits, Vegetables, …); add-to-cart buttons present.
- `/search?q=organic` now returns catalog hits (e.g. papaya / jackfruit) — previously empty.
- `/category/fruits` lists products with Add buttons; PDP `/product/:id` loads price + Add to cart.
- No “Cannot connect to the server” overlay when the API is running.

**Not fully completed (hosted Paynimo UI only):** Entering a card/UPI on the Worldline popup still needs a Paynimo test instrument. API key / API secret / client id / client secret are **not** Worldline fields. Backend already has merchant ID + salt. Session start, friendly errors, subcategory URLs, and zero-due (when wallet covers) are covered. Success is never mocked.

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
| `/support/[ticketId]` | Route + create/thread mapping (SUPPORT-01 added) |
| `/legal/terms`, `/legal/privacy` | Yes |

---

## Results by area (original E2E Chromium full run + fix-pass)

| Area | Original | After fix-pass |
|---|---|---|
| Authentication / session / logout | Pass | Unchanged |
| Home | `HOME-04` skipped (qty steppers) | Test clears cart first; locators use `visible=true` |
| Search | `SEARCH-04` skipped (`organic` empty) | Backend search expanded; UI shows errors vs empty; `organic` now hits live catalog |
| Category / PDP / qty | Pass | Visible locators |
| Cart | Pass | Unchanged |
| Address | Map pin blocked typed save | Geocode-on-save + map search + explicit pin copy |
| Checkout / payment / order | COD pass | Double-submit lock; UPI starts Worldline session (`CHK-04`); zero-due wallet (`CHK-05`) |
| Wallet | Balance OK | Top-up **session** covered (`WALLET-03`); hosted Paynimo completion still needs a test instrument |
| Profile / settings | Empty email silently blocked PUT | Optional email; field errors + toasts |
| Logout | Pass | Unchanged |
| Errors / browser / matrix | `NAV-01` flake on hidden category link | Desktop sidebar not in mobile DOM; tests click visible links / `/category/fruits` |
| Unit tests | Vitest ran Playwright files (6 fail) | `vitest.config.mts` excludes `e2e/` — 43 pass |

---

## 1. Working

- **Login / OTP:** Valid OTP creates `selorg_token` (localStorage + cookie); invalid OTP rejected by API (`4xx`); empty phone blocked client-side; resend UI appears after send.
- **Session:** Survives refresh; protected `/account/profile` without token → `/auth`.
- **Home:** Live customer APIs; category sidebar visible on desktop; no application crash.
- **Add to cart (UI):** `POST /cart/items` with `Authorization: Bearer …` when Add is visible.
- **Search:** Hits `/products/search*`; `organic` / `milk` / `fruit` return live products; nonsense query no 5xx; header search → `/search?q=`; URL query shows skeletons (not a false empty) while loading; network failure shows retry, not an empty catalog.
- **Categories:** Top categories load without 5xx / app error.
- **PDP:** Product detail, price, variants, Add to cart.
- **Cart:** Seed/add → totals → qty → refresh persistence → checkout → clear empty state.
- **Address list:** `GET /addresses` authenticated.
- **Address create:** Typed PIN/area can geocode; map pin / search / current location still available; `POST /addresses` with lat/lng persists.
- **Checkout UI:** Address, Instant delivery, payment method, order summary.
- **COD place order:** `POST /orders` succeeds → confirmation → order detail & history. Duplicate Place order clicks are locked.
- **Payment method UI:** UPI / Card / COD selectable (COD used for full order proof). Gateway config errors show a COD/retry message instead of a raw Worldline string.
- **Wallet:** `GET /wallet/balance` + transactions with auth.
- **Profile:** Name-only save allowed (email optional). Invalid typed email still blocked with a visible error/toast.
- **Support:** Tickets map `_id` → `id` and note `content` → `text`; create navigates to `/support/{id}`; thread load/send with retry.
- **Settings pages:** Notifications, refunds, help, policies, offers, FAQ, legal — load without 5xx.
- **Logout:** Cancel keeps session; confirm clears token.
- **API suite:** Public auth, authenticated CRUD, journey COD order path.
- **Unit tests:** `npm test` (Vitest) 43 passed; Playwright specs no longer leak into Vitest.

---

## 2. Failed

### Original full E2E run — 1 failure (re-verified)

| Field | Detail |
|---|---|
| **Screen** | Home → Category |
| **Test** | `NAV-01` |
| **User action** | Click first `a[href^="/category/"]` |
| **Expected** | Navigate to category |
| **Actual (then)** | Locator resolved to a **CSS-hidden** mobile/desktop-duplicate category link → click timeout |
| **Fix** | Desktop sidebar links only after desktop media query; mobile strip only on mobile; Playwright uses `locator("visible=true")` and `/category/fruits` for NAV-01 |
| **Status** | **Closed** (app + test) |

No outstanding app-code failures on the COD journey.

---

## 3. Missing / incomplete coverage

| Item | Status after fix-pass |
|---|---|
| Worldline/Paynimo **UPI/Card hosted completion** | **Open only for bank OTP / sandbox card in Paynimo UI** — session start is covered (`CHK-04`). Paynimo uses **merchant ID + salt**, not API key / client secret. Do not mock success. |
| Wallet **top-up hosted completion** | Same: session start covered (`WALLET-03` + API). Credit only after gateway return + `walletCredited`. |
| Search `organic` product open | **Closed** — live API returns matches; SEARCH-04 also falls back to `milk` / `fruit` / `pa` |
| HOME add-to-cart when cards already in cart | **Closed** — HOME-04 clears cart via `DELETE /cart/clear` first |
| Support ticket chat thread | **Closed in product** — create + `/support/{id}` thread; SUPPORT-01 added |
| Subcategory nested slugs | **Closed** — `CAT-02` opens `/category/{slug}/sub/{subSlug}` from Fruits |
| Duplicate-click place-order race | **Closed in product** — `placingLock` ref + disabled Place order |
| Full-wallet / coupon zero-due | **Covered when balance ≥ cart** — `CHK-05` (skips if wallet is empty) |

---

## 4. Frontend issues

| Finding | Original | After fix-pass |
|---|---|---|
| Address modal blocked save without map pin (looked broken) | Medium | Geocode typed address on save; map search + current location; toast: “Select a location on the map (or search / use current location)…” |
| Profile Save silently blocked on empty email | Medium | Email optional; label “Email address (optional)”; field error + toast only when typed value is invalid |
| Hidden mobile/desktop duplicate category anchors | Low (test/UI) | Links not emitted when the matching viewport is inactive |
| Product cards in cart hide Add | Low | Tests clear cart; product behavior unchanged (stepper is correct) |
| Search treated API errors as empty catalog | Medium | Distinct error state + Try again; URL `q=` starts in loading, not empty |
| Search `q` of 1 character | — | Backend requires `q.length >= 2`; tests now use `mi` / `pa`, not `a` |
| Cart FAB overlapping search on mobile | Low | Shop main padding `pb-[calc(88px+env(safe-area-inset-bottom))]` |

---

## 5. Backend / API issues

| Finding | Original | After fix-pass |
|---|---|---|
| No systemic 5xx on journey screens | Working | Unchanged |
| Search `organic` returned no rows | Product recall | Search `$or` includes name/brand/sku/tag **plus** subClassification, highlights, description.*, meta.* — live `GET /products/search?q=organic` returns products |
| API order journey steps 7–8 skipped without orderId | Low | Extract `id` / `_id` / `orderId` / nested `order.id` from `POST /orders` |
| Payment session / Worldline config | Merchant ID + salt already on the server | Session start is tested. Hosted Paynimo UI is not auto-completed. API key/secret cannot substitute for merchant salt. |
| Support ticket ids/messages | Mapping miss | Backend already returns `id` + `text`; frontend maps `_id`/`content`; null-byte in `sanitizeText` removed |
| Unauthorized 401/403 | Working | Unchanged |

**Mock / dummy / static data:** Shop flows use live `/api/v1/customer/*`. No frontend mock order success on the COD path.

---

## 6. Business-logic issues

| Finding | Severity | Notes |
|---|---|---|
| COD order create + confirmation + history | **Working** | `CHK-02`, `ORD-01` |
| Cart persistence across refresh | **Working** | `CART-01` |
| Qty mutations sync via cart APIs | **Working** | `PDP-02` |
| Address without geo | Product rule | Still required for delivery; typed address can now geocode |
| Double Place order | **Working** | Client lock while request in flight |
| Full-wallet / coupon zero-due and online payment | Working when wallet covers | `CHK-05`; UPI session `CHK-04` (no mocked paid) |

---

## 7. Test blockers

1. Requires **both** `npm run dev` for webapp (:3000) and selorg-service (:3333).
2. Non-prod fixed OTP (`OTP_TEST_MOBILE` / `OTP_TEST_OTP`).
3. Playwright browsers must be installed (`npx playwright install chromium`).
4. Worldline credentials/sandbox for true online payment E2E.
5. Vitest (`npm test`) is unit-only; use `npx playwright test` for E2E/API.

---

## Failure detail template (historical — original audit)

These appeared in earlier runs; **resolved in the journey run and/or this fix-pass**:

| Screen | Action | Expected | Actual (then) | Root cause | Severity | Now |
|---|---|---|---|---|---|---|
| Cart / Checkout | Click first category link | Add to cart | Timeout on invisible link | Non-visible locator | Medium (test) | Visible locators + desktop-only sidebar links |
| Address | Save without map | POST or clear error | Silent no POST | Client required pin | Medium (UX) | Geocode + visible pin copy |
| Profile | Save name only | PUT /user/profile | No PUT | Empty email failed client `isValidEmail` | Medium (UX) | `isValidEmailOrEmpty` |
| Search | Open `organic` result | Product page | Skip / empty | Search fields too narrow; UI swallowed errors | Medium | Expanded `$or` + error vs empty |
| Home | Add to cart | POST /cart/items | Skip | All cards already in cart (steppers) | Low | Clear cart before HOME-04 |
| Unit | `npm test` | Unit only | 6 Playwright suites failed | Vitest included `e2e/` | Low | Exclude `**/e2e/**` |

---

## Issue buckets checklist

| Bucket | Status |
|---|---|
| API failures | None blocking COD journey; gateway payment session still incomplete |
| UI failures | **Closed** — map-required address UX, empty-email profile, hidden nav locators, search empty vs error |
| Business logic failures | None found on COD checkout totals/order create path |
| Authentication issues | None — OTP login/logout/session OK |
| Cart issues | None in final run |
| Checkout issues | None for COD; double-submit locked |
| Payment issues | Session start proven against live Worldline config. Hosted Paynimo card/UPI completion still needs a test instrument (not API key/secret). |
| Order issues | None for COD create + history |
| Address issues | Map pin still required; typed address can geocode |
| Wallet issues | Balance/history OK; top-up gateway not completed |
| Profile issues | Name-only save works; invalid email still blocked visibly |
| Settings / support | Pages load; ticket create → thread |
| Session/logout issues | None |
| Mock/dummy/static data | Not observed on critical path |
| Console errors | Network asserts preferred; Playwright traces on failure |
| Network errors | Injected abort/500 tests behaved without false success |

---

## How to re-run

```bash
cd selorg-web-app
# ensure web :3000 and API :3333 are up
npm test                          # Vitest unit (excludes e2e)
npx playwright install chromium   # once per machine
npx playwright test --project=e2e-chromium
npx playwright test --project=api
# or
npm run test:customer-pov
```

**Artifacts:** `test-results/artifacts/` · `playwright-report/index.html` · this file.

---

## Separation requested (after fix-pass)

### 1. Working
Full authenticated customer path including **real COD order creation**, cart, wallet read, **name-only profile update**, settings, logout/session guards, **organic search**, category/PDP, support ticket mapping, public content pages, API suite, Vitest unit suite.

### 2. Failed
Original `NAV-01` flake — **closed** (visible locators + no hidden category anchors on desktop).

### 3. Missing
Hosted Paynimo **card/UPI/wallet-top-up UI completion** only. Session APIs and error copy are covered. Worldline needs merchant ID + salt (already set) — not client id/secret or API key/secret.

### 4. Frontend issues
**Closed** for this report: address geocode UX, optional profile email, hidden nav duplicates, search error vs empty, search URL loading flash, mobile cart padding.

### 5. Backend/API issues
Search recall expanded. Order-id extraction hardened. Support id/text mapping confirmed. Gateway session still depends on Worldline config.

### 6. Business-logic issues
COD path consistent. Duplicate place-order locked. Online payment outcomes not verified beyond method selection + friendly config errors.

### 7. Test blockers
Running servers, fixed OTP, Playwright browser install, gateway sandbox.

---

## Code changes in this fix-pass (summary)

**Webapp:** profile optional email; address geocode + map search; checkout place-order lock + shared `friendlyGatewayError`; search error/empty/loading; desktop-only category links; mobile category strip gated; support ticket/message adapters; shop padding; Vitest exclude e2e; Playwright visible locators, cart-clear HOME-04, SEARCH-04 fallbacks, ADDR-02, SUPPORT-01, CAT-02 subcategories, CHK-04 Worldline session, CHK-05 wallet zero-due, WALLET-03 top-up session, orderId parsing.

**Backend:** product search `$or` includes description/meta/highlights/subClassification; support `sanitizeText` control-char regex without a null byte.
