import type { WorldlineSessionPayload } from "@/services/paymentService";

/**
 * `checkout.js` is only a loader: it attaches `pnCheckout` to whatever jQuery is on
 * `window`, then fetches its versioned implementation the first time checkout runs.
 * Calls made before that arrives are queued by the SDK, so launching immediately is safe.
 *
 * jQuery is served from our own origin because the copy Paynimo's docs point at
 * (paynimocheckout/client/lib/jquery.min.js) no longer exists.
 */
const JQUERY_SRC = "/vendor/jquery-3.7.1.min.js";
const PAYNIMO_CHECKOUT_SRC = "https://www.paynimo.com/paynimocheckout/server/lib/checkout.js";

type PnCheckoutFn = (payload: WorldlineSessionPayload) => void;

interface PaynimoJQuery {
  pnCheckout?: PnCheckoutFn;
}

declare global {
  interface Window {
    $?: PaynimoJQuery;
    jQuery?: PaynimoJQuery;
  }
}

const scriptLoads = new Map<string, Promise<void>>();
let sdkLoad: Promise<void> | null = null;
let overlayWatch: MutationObserver | null = null;

/** Paynimo's loader fetches a versioned implementation, so a static SRI hash cannot cover the chain. CSP script-src pins the origin. */
const SCRIPT_TIMEOUT_MS = 15_000;

function loadScript(src: string): Promise<void> {
  const inFlight = scriptLoads.get(src);
  if (inFlight) return inFlight;

  const load = new Promise<void>((resolve, reject) => {
    const el = document.createElement("script");
    el.src = src;
    el.async = true;
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      fn();
    };
    const timer = window.setTimeout(() => {
      finish(() => {
        el.remove();
        scriptLoads.delete(src);
        reject(new Error("Paynimo checkout script timed out"));
      });
    }, SCRIPT_TIMEOUT_MS);
    el.onload = () => finish(() => resolve());
    el.onerror = () => {
      finish(() => {
        // Drop the tag and the memo so a retry re-requests instead of seeing a
        // dead <script> in the DOM and assuming the script is already loaded.
        el.remove();
        scriptLoads.delete(src);
        reject(new Error(`Failed to load payment SDK script: ${src}`));
      });
    };
    document.head.appendChild(el);
  });

  scriptLoads.set(src, load);
  return load;
}

function paynimoJQuery(): PaynimoJQuery | undefined {
  const $ = window.$ ?? window.jQuery;
  return $?.pnCheckout ? $ : undefined;
}

/** Load jQuery + the Paynimo checkout loader once per session. */
export async function loadPaynimoScripts(): Promise<void> {
  if (paynimoJQuery()) return;

  if (!sdkLoad) {
    sdkLoad = (async () => {
      if (!window.jQuery && !window.$) {
        await loadScript(JQUERY_SRC);
      }
      await loadScript(PAYNIMO_CHECKOUT_SRC);
      if (!paynimoJQuery()) {
        throw new Error("Paynimo checkout SDK loaded but pnCheckout is unavailable.");
      }
    })().catch((err: unknown) => {
      sdkLoad = null;
      throw err;
    });
  }

  return sdkLoad;
}

function isPaynimoOverlayPresent(): boolean {
  const nodes = document.querySelectorAll(
    "#paynimocheckout, #paynimoCheckout, .paynimo-checkout, [id*='paynimo'], [id*='Paynimo'], iframe[src*='paynimo'], iframe[src*='worldline']",
  );
  return nodes.length > 0;
}

/** Mark the document so CSS can lift stacking / overflow while the gateway is open. */
function markPaynimoOpen(): void {
  document.documentElement.classList.add("paynimo-open");
  document.body.classList.add("paynimo-open");

  overlayWatch?.disconnect();
  overlayWatch = new MutationObserver(() => {
    if (!isPaynimoOverlayPresent() && !document.querySelector(".modal-backdrop, .modal.show")) {
      // Paynimo often leaves a brief empty frame; wait one tick before clearing.
      requestAnimationFrame(() => {
        if (!isPaynimoOverlayPresent()) {
          document.documentElement.classList.remove("paynimo-open");
          document.body.classList.remove("paynimo-open");
          overlayWatch?.disconnect();
          overlayWatch = null;
        }
      });
    }
  });
  overlayWatch.observe(document.body, { childList: true, subtree: true });
}

/** Fired when Paynimo returns a result in-page instead of navigating to the API. */
export const PAYNIMO_RESPONSE_EVENT = "selorg:paynimo-response";

export function onPaynimoResponse(cb: (detail: Record<string, unknown>) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = (event: Event) => {
    const detail = (event as CustomEvent<Record<string, unknown>>).detail;
    cb(detail && typeof detail === "object" ? detail : {});
  };
  window.addEventListener(PAYNIMO_RESPONSE_EVENT, handler);
  return () => window.removeEventListener(PAYNIMO_RESPONSE_EVENT, handler);
}

function gatewayStatusCode(res: unknown): string {
  const txn = (res as { paymentMethod?: { paymentTransaction?: { statusCode?: string } } })
    ?.paymentMethod?.paymentTransaction;
  return String(txn?.statusCode || "").trim();
}

/**
 * Dev checkout must not follow a production return URL. The API otherwise
 * 302s the browser to https://www.selorg.com/payment after Paynimo.
 */
function returnUrlForThisOrigin(returnUrl: string): string {
  if (typeof window === "undefined") return returnUrl;
  const host = window.location.hostname;
  if (host !== "localhost" && host !== "127.0.0.1") return returnUrl;
  try {
    const current = new URL(returnUrl);
    if (current.hostname !== "selorg.com" && current.hostname !== "www.selorg.com" && current.hostname !== "api.selorg.com") {
      return returnUrl;
    }
  } catch {
    return returnUrl;
  }
  const port = process.env.NEXT_PUBLIC_API_PORT || "3333";
  return `http://127.0.0.1:${port}/api/v1/customer/payments/worldline/return`;
}

/**
 * Normalize the signed session for the web SDK.
 * - `paymentMode: all` so instrument tabs always render
 * - express-pay off (saved-instrument-only UI can look empty with no cards on file)
 * - localhost sessions stay on this machine instead of www.selorg.com
 */
function payloadForWebCheckout(sessionPayload: WorldlineSessionPayload): WorldlineSessionPayload {
  return {
    ...sessionPayload,
    features: {
      ...sessionPayload.features,
      enableAbortResponse: true,
      enableMerTxnDetails: true,
      showLoader: true,
      enableExpressPay: false,
      enableInstrumentDeRegistration: false,
      // Card "Next" otherwise replaces this page with consumerData.returnUrl
      // (the API on localhost) before the card form is shown.
      enableNewWindowFlow: true,
      enableTopWindowRedirection: false,
      singleBankForceRedirect: false,
    },
    consumerData: {
      ...sessionPayload.consumerData,
      paymentMode: "all",
      returnUrl: returnUrlForThisOrigin(sessionPayload.consumerData.returnUrl),
      // Mandatory. Without it, Paynimo treats Next as "post to returnUrl".
      responseHandler: (res: unknown) => {
        if (!gatewayStatusCode(res) && !(res as { msg?: string })?.msg) return;
        window.dispatchEvent(
          new CustomEvent(PAYNIMO_RESPONSE_EVENT, {
            detail: res && typeof res === "object" ? res : { raw: res },
          }),
        );
      },
    },
  };
}

/**
 * Launch Worldline/Paynimo hosted checkout using the server-signed session payload.
 * On success the gateway redirects to the backend returnUrl — this promise intentionally
 * does not resolve in that case (the page navigates away).
 */
export async function launchPaynimoCheckout(sessionPayload: WorldlineSessionPayload): Promise<void> {
  await loadPaynimoScripts();
  const $ = paynimoJQuery();
  if (!$?.pnCheckout) {
    throw new Error("Paynimo checkout SDK is not available.");
  }
  markPaynimoOpen();
  $.pnCheckout(payloadForWebCheckout(sessionPayload));
}
