/**
 * Fallback policy bodies. The policies page prefers GET /legal/policies
 * (published legal docs and CMS pages, then these defaults from the API).
 */

import { brand } from "@/brands";
import type { PolicyFallback } from "@/brands/types";

export type PolicySectionId =
  | "terms"
  | "privacy"
  | "refund"
  | "cancellation"
  | "delivery"
  | "payments"
  | "wallet"
  | "quality"
  | "account"
  | "grievance"
  | "license";

export interface PolicySectionMeta {
  id: PolicySectionId;
  label: string;
  short: string;
  /** When true, body is fetched from `/legal/terms` or `/legal/privacy`. */
  fromApi?: "terms" | "privacy";
}

export const POLICY_SECTIONS: PolicySectionMeta[] = [
  { id: "terms", label: "Terms of Service", short: `Using ${brand.name}`, fromApi: "terms" },
  { id: "privacy", label: "Privacy Policy", short: "Your data", fromApi: "privacy" },
  { id: "refund", label: "Refund Policy", short: "Money back" },
  { id: "cancellation", label: "Cancellation Policy", short: "Stop an order" },
  { id: "delivery", label: "Delivery Policy", short: "How we deliver" },
  { id: "payments", label: "Payments Policy", short: "Cards, UPI & COD" },
  { id: "wallet", label: "Wallet Policy", short: `${brand.name} Wallet` },
  { id: "quality", label: "Quality & Returns", short: "Freshness promise" },
  { id: "account", label: "Account Policy", short: "Your profile" },
  { id: "grievance", label: "Grievance Redressal", short: "Escalate issues" },
];

export type StaticPolicyId = Exclude<PolicySectionId, "terms" | "privacy" | "license">;

/** The active brand's local policy bodies; null when it has none published. */
export const STATIC_POLICY_CONTENT = brand.policyFallbacks as Record<StaticPolicyId, PolicyFallback> | null;

