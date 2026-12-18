"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { appConfigService, type AppConfig } from "@/services/appConfigService";
import { DEFAULT_PRICING_CONFIG, type PricingConfig } from "@/lib/cart";
import { WALLET_MAX_TOPUP, WALLET_PRESETS } from "@/lib/constants";
import {
  DEFAULT_SUPPORT_CONTACT,
  type SupportContactConfig,
} from "@/lib/supportContact";

interface AppConfigContextValue {
  loaded: boolean;
  /** True until bootstrap succeeds or fails. Fee copy must not use fallback prices during this window. */
  pricingPending: boolean;
  pricing: PricingConfig;
  walletPresets: number[];
  walletMaxTopup: number;
  paymentMethods: AppConfig["paymentMethods"];
  /** Admin-authored search box copy (`appConfig.search` / `homeConfig`). */
  searchPlaceholder: string;
  support: SupportContactConfig;
  playStoreUrl: string;
  appStoreUrl: string;
  tipPresets: number[];
}

const DEFAULT_SEARCH_PLACEHOLDER = "Search for products…";
export const DEFAULT_PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.selorg.com";
export const DEFAULT_APP_STORE_URL = "https://apps.apple.com/in/search?term=Selorg";

const DEFAULT_VALUE: AppConfigContextValue = {
  loaded: false,
  pricingPending: true,
  pricing: DEFAULT_PRICING_CONFIG,
  walletPresets: [...WALLET_PRESETS],
  walletMaxTopup: WALLET_MAX_TOPUP,
  paymentMethods: [],
  searchPlaceholder: DEFAULT_SEARCH_PLACEHOLDER,
  support: DEFAULT_SUPPORT_CONTACT,
  playStoreUrl: DEFAULT_PLAY_STORE_URL,
  appStoreUrl: DEFAULT_APP_STORE_URL,
  tipPresets: [10, 20, 30],
};

function resolveSupport(raw: AppConfig["support"] | undefined): SupportContactConfig {
  if (!raw) return DEFAULT_SUPPORT_CONTACT;
  return {
    phone: raw.supportPhone || raw.contactPhone || DEFAULT_SUPPORT_CONTACT.phone,
    email: raw.supportEmail || raw.contactEmail || DEFAULT_SUPPORT_CONTACT.email,
    whatsapp: raw.whatsappNumber || raw.supportPhone || DEFAULT_SUPPORT_CONTACT.whatsapp,
    workingHours: raw.workingHours || DEFAULT_SUPPORT_CONTACT.workingHours,
    responseTime: raw.responseTime || DEFAULT_SUPPORT_CONTACT.responseTime,
    liveChatEnabled: raw.liveChatEnabled !== false,
  };
}

const AppConfigContext = createContext<AppConfigContextValue>(DEFAULT_VALUE);

/**
 * Fetches GET /customer/bootstrap once and exposes the *effective* checkout
 * pricing (delivery fee / free-delivery threshold / handling charge — already
 * resolved server-side, see appConfigService.ts docstring), wallet top-up
 * config, and the enabled payment-methods list. Falls back to
 * `DEFAULT_PRICING_CONFIG` (matching the backend's own hardcoded defaults)
 * until the request resolves, or forever for guests/offline use.
 */
export function AppConfigProvider({ children }: { children: ReactNode }) {
  const [value, setValue] = useState<AppConfigContextValue>(DEFAULT_VALUE);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let bootstrap: Awaited<ReturnType<typeof appConfigService.getBootstrap>>;
      try {
        bootstrap = await appConfigService.getBootstrap();
      } catch {
        bootstrap = undefined;
      }
      const config = bootstrap?.appConfig;
      if (cancelled) return;
      if (!config) {
        setValue((prev) => ({ ...prev, pricingPending: false }));
        return;
      }
      setValue({
        loaded: true,
        pricingPending: false,
        pricing: {
          freeDeliveryThreshold: config.checkout?.freeDeliveryMinAmount ?? DEFAULT_PRICING_CONFIG.freeDeliveryThreshold,
          deliveryFee: config.checkout?.deliveryFee ?? DEFAULT_PRICING_CONFIG.deliveryFee,
          handlingFee: config.checkout?.handlingCharge ?? DEFAULT_PRICING_CONFIG.handlingFee,
        },
        walletPresets: config.wallet?.topUpAmounts?.length ? config.wallet.topUpAmounts : [...WALLET_PRESETS],
        walletMaxTopup: config.wallet?.maxTopUpAmount ?? WALLET_MAX_TOPUP,
        paymentMethods: config.paymentMethods ?? [],
        searchPlaceholder:
          config.search?.placeholder ||
          bootstrap?.homeConfig?.searchPlaceholder ||
          DEFAULT_SEARCH_PLACEHOLDER,
        support: resolveSupport(config.support),
        playStoreUrl: config.appVersion?.playStoreUrl?.trim() || DEFAULT_PLAY_STORE_URL,
        appStoreUrl: config.appVersion?.appStoreUrl?.trim() || DEFAULT_APP_STORE_URL,
        tipPresets: (config.checkout?.tipAmounts || []).filter((n) => Number.isFinite(n) && n > 0 && n <= 500).slice(0, 6),
      });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return <AppConfigContext.Provider value={value}>{children}</AppConfigContext.Provider>;
}

export function useAppConfig(): AppConfigContextValue {
  return useContext(AppConfigContext);
}
