"use client";

import type { ReactNode } from "react";
import { useAppConfig } from "@/context/AppConfigContext";
import { formatMoney } from "@/lib/money";
import { Skeleton } from "@/components/ui/Skeleton";
import type { CartTotals } from "@/types";

export function BillSummary({
  totals,
  showWalletToggle,
  cta,
  variant = "cart",
  title = "Bill details",
  header,
}: {
  totals: CartTotals;
  showWalletToggle?: ReactNode;
  cta?: ReactNode;
  /** Cart starts from MRP and subtracts the product discount. Checkout starts from the selling-price subtotal (the item list above) and subtracts only the coupon. */
  variant?: "cart" | "checkout";
  title?: string | null;
  /** Rendered above the rows — checkout puts its scrollable order-summary list here so the
   *  design's single sticky card is preserved instead of two stacked cards. */
  header?: ReactNode;
}) {
  const { pricingPending } = useAppConfig();
  const feeValue = (amount: number, freeLabel?: string) =>
    pricingPending ? <Skeleton className="h-4 w-14 rounded-md" /> : freeLabel ?? formatMoney(amount);

  return (
    <div className="flex flex-col gap-[9px] rounded-app border border-line bg-white p-5">
      {header}
      {title ? <h3 className="mb-[14px] text-base font-extrabold">{title}</h3> : null}

      {variant === "cart" ? (
        <>
          <Row label="Item total (MRP)" value={formatMoney(totals.mrpSum)} />
          {totals.discount > 0 ? (
            <Row label="Product discount" value={`-${formatMoney(totals.discount)}`} tone="accent" />
          ) : null}
        </>
      ) : (
        // Item rows above this already use the selling price, so subtotal is
        // that sum. Subtracting the MRP gap again made the total disagree with
        // the rows both with and without a coupon.
        <Row label="Subtotal" value={formatMoney(totals.sub)} />
      )}

      {totals.hasCoupon ? (
        <Row label="Coupon" value={`-${formatMoney(totals.couponAmt)}`} tone="accent" />
      ) : null}
      {totals.isCashback ? (
        <Row label="Coupon" value="Cashback after delivery" tone="accent" />
      ) : null}
      <Row
        label="Delivery fee"
        value={feeValue(totals.delivery, totals.delivery === 0 && !pricingPending ? "FREE" : undefined)}
        tone={totals.delivery === 0 && !pricingPending ? "accent" : undefined}
      />
      <Row label="Handling fee" value={feeValue(totals.handling)} />
      {totals.platform > 0 ? <Row label="Platform fee" value={feeValue(totals.platform)} /> : null}
      {totals.deliveryTip > 0 ? <Row label="Delivery tip" value={formatMoney(totals.deliveryTip)} /> : null}
      {totals.usesWallet ? (
        <Row label="Selorg Wallet" value={`-${formatMoney(totals.walletUsed)}`} tone="accent" />
      ) : null}

      {showWalletToggle}

      <div className="mt-1 flex items-center justify-between border-t border-dashed border-line pt-3 text-[18px] font-extrabold">
        <span>{variant === "cart" ? "To pay" : "Total"}</span>
        <span>{pricingPending ? <Skeleton className="h-5 w-16 rounded-md" /> : formatMoney(totals.grand)}</span>
      </div>

      {(variant === "checkout" ? totals.couponAmt : totals.savings) > 0 ? (
        <div className="mt-3 rounded-[10px] bg-accent-tint px-3 py-[9px] text-center text-[12.5px] font-bold text-accent-dark">
          🎉 You saved {formatMoney(variant === "checkout" ? totals.couponAmt : totals.savings)} on this order
        </div>
      ) : null}

      {!pricingPending && totals.belowFree ? (
        <div className="rounded-[10px] bg-black/5 px-3 py-[9px] text-center text-[12.5px] font-bold text-muted">
          Add {formatMoney(totals.amtToFree)} more for free delivery
        </div>
      ) : null}

      {cta}
    </div>
  );
}

function Row({ label, value, tone }: { label: string; value: ReactNode; tone?: "accent" }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted">{label}</span>
      <span className={tone === "accent" ? "font-bold text-accent-dark" : "font-semibold"}>{value}</span>
    </div>
  );
}
