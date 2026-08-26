"use client";

import type { ReactNode } from "react";
import { AccountResetProvider } from "./AccountResetContext";
import { UIProvider } from "./UIContext";
import { AuthProvider } from "./AuthContext";
import { PreferencesProvider } from "./PreferencesContext";
import { AddressProvider } from "./AddressContext";
import { WalletProvider } from "./WalletContext";
import { CartProvider } from "./CartContext";
import { CheckoutProvider } from "./CheckoutContext";
import { OrdersProvider } from "./OrdersContext";
import { RecentlyViewedProvider } from "./RecentlyViewedContext";

/**
 * Nesting order matters: each provider below may read from the ones above it
 * via hooks (e.g. CartContext reads wallet balance for wallet-at-checkout math,
 * OrdersContext reads cart/address/wallet/checkout to build a placed order).
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AccountResetProvider>
      <UIProvider>
        <AuthProvider>
          <PreferencesProvider>
            <RecentlyViewedProvider>
              <AddressProvider>
                <WalletProvider>
                  <CartProvider>
                    <CheckoutProvider>
                      <OrdersProvider>{children}</OrdersProvider>
                    </CheckoutProvider>
                  </CartProvider>
                </WalletProvider>
              </AddressProvider>
            </RecentlyViewedProvider>
          </PreferencesProvider>
        </AuthProvider>
      </UIProvider>
    </AccountResetProvider>
  );
}
