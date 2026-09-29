import { urlBase64ToUint8Array } from "@/lib/webPushKey";
import { notificationsService } from "./notificationsService";
import { getToken } from "./session";

const SW_URL = "/sw.js";
const OPT_OUT_KEY = "selorg_web_push";

function optedOut(): boolean {
  try {
    return localStorage.getItem(OPT_OUT_KEY) === "off";
  } catch {
    return false;
  }
}

function setOptOut(off: boolean) {
  try {
    if (off) localStorage.setItem(OPT_OUT_KEY, "off");
    else localStorage.removeItem(OPT_OUT_KEY);
  } catch {
    /* private mode can block storage; the subscription itself still updates */
  }
}

export type WebPushAvailability = "ok" | "unsupported" | "insecure";
export type WebPushPermission = "unsupported" | "insecure" | "denied" | "default" | "granted";

export function webPushAvailability(): WebPushAvailability {
  if (typeof window === "undefined") return "unsupported";
  if (!window.isSecureContext) return "insecure";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    return "unsupported";
  }
  return "ok";
}

export function currentWebPushPermission(): WebPushPermission {
  const availability = webPushAvailability();
  if (availability !== "ok") return availability;
  return Notification.permission;
}

async function registration(): Promise<ServiceWorkerRegistration> {
  const reg = await navigator.serviceWorker.register(SW_URL, { scope: "/" });
  await navigator.serviceWorker.ready;
  return reg;
}

function subscriptionBody(subscription: PushSubscription) {
  const json = subscription.toJSON();
  const endpoint = json.endpoint;
  const p256dh = json.keys?.p256dh;
  const auth = json.keys?.auth;
  if (!endpoint || !p256dh || !auth) {
    throw new Error("Browser returned an incomplete push subscription");
  }
  return {
    subscription: {
      endpoint,
      expirationTime: json.expirationTime ?? null,
      keys: { p256dh, auth },
    },
  };
}

/** True when this browser should show the alerts switch as on. */
export async function isWebPushEnabled(): Promise<boolean> {
  if (currentWebPushPermission() !== "granted" || optedOut()) return false;
  const reg = await navigator.serviceWorker.getRegistration("/");
  return Boolean(await reg?.pushManager.getSubscription());
}

/** Re-register when the user has already allowed notifications. Does not prompt. */
export async function syncWebPushSubscription(): Promise<boolean> {
  if (webPushAvailability() !== "ok" || Notification.permission !== "granted" || optedOut() || !getToken()) {
    return false;
  }
  const reg = await registration();
  const { publicKey } = await notificationsService.getVapidPublicKey();
  let subscription = await reg.pushManager.getSubscription();
  if (!subscription) {
    subscription = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
    });
  }
  await notificationsService.registerWebPush(subscriptionBody(subscription));
  return true;
}

/** Must run from a click. Asks for permission, then stores the subscription. */
export async function enableWebPush(): Promise<WebPushPermission | "subscribed"> {
  const availability = webPushAvailability();
  if (availability !== "ok") return availability;
  if (!getToken()) return "default";
  setOptOut(false);
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission;
  await syncWebPushSubscription();
  return "subscribed";
}

export async function disableWebPush(): Promise<void> {
  setOptOut(true);
  if (webPushAvailability() !== "ok") return;
  const reg = await navigator.serviceWorker.getRegistration("/");
  const subscription = await reg?.pushManager.getSubscription();
  const endpoint = subscription?.endpoint;
  if (subscription) await subscription.unsubscribe();
  if (endpoint && getToken()) {
    await notificationsService.removePushToken(endpoint).catch(() => undefined);
  }
}
