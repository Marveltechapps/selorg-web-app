/** Default support contacts for the active brand (overridden by bootstrap `appConfig.support`). */

import { brand } from "@/brands";

export interface SupportContactConfig {
  phone: string;
  email: string;
  whatsapp: string;
  workingHours: string;
  responseTime: string;
  liveChatEnabled: boolean;
}

export const DEFAULT_SUPPORT_CONTACT: SupportContactConfig = brand.support;

/** Digits-only for tel:/wa.me links. */
export function digitsOnlyPhone(phone: string): string {
  return String(phone || "").replace(/\D/g, "");
}

export function formatDisplayPhone(phone: string): string {
  const d = digitsOnlyPhone(phone);
  if (d.length === 12 && d.startsWith("91")) {
    return `+91 ${d.slice(2, 7)} ${d.slice(7)}`;
  }
  if (d.length === 10) {
    return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
  }
  return phone || DEFAULT_SUPPORT_CONTACT.phone;
}

export function telHref(phone: string): string {
  const d = digitsOnlyPhone(phone);
  return d ? `tel:+${d}` : `tel:${DEFAULT_SUPPORT_CONTACT.phone}`;
}

export function mailtoHref(email: string, subject = `${brand.name} Support`): string {
  const addr = email || DEFAULT_SUPPORT_CONTACT.email;
  return `mailto:${addr}?subject=${encodeURIComponent(subject)}`;
}

export function whatsappHref(phone: string, message = `Hi ${brand.name} Support, I need help with my order.`): string {
  const d = digitsOnlyPhone(phone || DEFAULT_SUPPORT_CONTACT.whatsapp);
  return `https://wa.me/${d}?text=${encodeURIComponent(message)}`;
}
