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

function loadScript(src: string): Promise<void> {
  const inFlight = scriptLoads.get(src);
  if (inFlight) return inFlight;

  const load = new Promise<void>((resolve, reject) => {
    const el = document.createElement("script");
    el.src = src;
    el.async = true;
    el.onload = () => resolve();
    el.onerror = () => {
      // Drop the tag and the memo so a retry re-requests instead of seeing a
      // dead <script> in the DOM and assuming the script is already loaded.
      el.remove();
      scriptLoads.delete(src);
      reject(new Error(`Failed to load payment SDK script: ${src}`));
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
  $.pnCheckout(sessionPayload);
}
