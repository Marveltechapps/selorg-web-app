"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, CreditCard, Lock, MapPin, Plus, User, Zap } from "lucide-react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useAddresses } from "@/context/AddressContext";
import { useCart } from "@/context/CartContext";
import { useWallet } from "@/context/WalletContext";
import { useCheckout } from "@/context/CheckoutContext";
import { AddressCard } from "@/components/checkout/AddressCard";
import { SlotPicker } from "@/components/checkout/SlotPicker";
import { PaymentMethodPicker } from "@/components/checkout/PaymentMethodPicker";
import { ReceiverForm } from "@/components/checkout/ReceiverForm";
import { BillSummary } from "@/components/cart/BillSummary";
import { Button } from "@/components/ui/Button";
import { Switch } from "@/components/ui/Switch";
import { formatMoney } from "@/lib/money";
import { useUI } from "@/context/UIContext";

export function CheckoutClient() {
  const loggedIn = useRequireAuth();
  const router = useRouter();
  const { openModal } = useUI();
  const { addresses, selectedAddr, selectAddr } = useAddresses();
  const { lines, totals } = useCart();
  const { wallet, toggleWalletCheckout } = useWallet();
  const { slot, setSlot, paymentMethod, setPaymentMethod, receiver, setReceiverField, resetPayStep } =
    useCheckout();

  if (!loggedIn) return null;

  if (lines.length === 0) {
    router.replace("/cart");
    return null;
  }

  const startPayment = () => {
    resetPayStep();
    if (paymentMethod === "cod" || totals.grand === 0) {
      router.push("/checkout/payment?direct=1");
      return;
    }
    router.push("/checkout/payment");
  };

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-8">
      <div className="mb-5 flex items-center gap-3">
        <button
          onClick={() => router.back()}
          aria-label="Go back"
          className="flex h-[38px] w-[38px] items-center justify-center rounded-[11px] border border-line bg-white"
        >
          <ArrowLeft size={16} />
        </button>
        <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">Checkout</h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_372px]">
        <div className="flex flex-col gap-4">
          <section className="rounded-2xl border border-line bg-white p-5">
            <div className="mb-3.5 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-extrabold">
                <MapPin size={16} className="text-accent-dark" /> Delivery address
              </h2>
              <button
                onClick={() => openModal({ type: "address" })}
                className="flex items-center gap-1 text-xs font-bold text-accent-dark"
              >
                <Plus size={14} /> Add new
              </button>
            </div>
            <div className="flex flex-col gap-2.5">
              {addresses.map((a) => (
                <AddressCard
                  key={a.id}
                  address={a}
                  selected={a.id === selectedAddr}
                  onSelect={() => selectAddr(a.id)}
                  onEdit={() => openModal({ type: "address", addressId: a.id })}
                  onDelete={() => openModal({ type: "deleteAddress", addressId: a.id })}
                />
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5">
            <div className="mb-1 flex items-center gap-2">
              <User size={16} className="text-accent-dark" />
              <h2 className="text-sm font-extrabold">Receiver details</h2>
              <span className="rounded-full border border-line bg-black/[0.03] px-2.5 py-0.5 text-[11px] font-bold text-muted">
                Optional
              </span>
            </div>
            <p className="mb-3.5 text-xs text-muted">
              Ordering for someone else? Add their details and we&apos;ll contact them instead.
            </p>
            <ReceiverForm receiver={receiver} setField={setReceiverField} />
          </section>

          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="mb-3.5 flex items-center gap-2 text-sm font-extrabold">
              <Zap size={16} className="text-accent-dark" /> Delivery slot
            </h2>
            <SlotPicker selected={slot} onSelect={setSlot} />
          </section>

          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="mb-3.5 flex items-center gap-2 text-sm font-extrabold">
              <CreditCard size={16} className="text-accent-dark" /> Payment method
            </h2>
            <PaymentMethodPicker selected={paymentMethod} onSelect={setPaymentMethod} />
          </section>
        </div>

        <div className="flex flex-col gap-4 lg:sticky lg:top-[130px] lg:self-start">
          <div className="rounded-2xl border border-line bg-white p-5">
            <div className="mb-3.5 flex items-baseline justify-between">
              <span className="text-sm font-extrabold">Order summary</span>
              <span className="text-xs font-bold text-muted">{totals.count} items</span>
            </div>
            <div className="flex max-h-[230px] flex-col gap-2.5 overflow-y-auto">
              {lines.map((l) => (
                <div key={l.product.id} className="flex items-center gap-2.5">
                  <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[10px] border border-line">
                    <Image src={l.product.photo} alt={l.product.name} fill sizes="44px" className="object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px] font-bold leading-tight">{l.product.name}</div>
                    <div className="text-[11px] text-muted">
                      {l.variant.label} · Qty {l.qty}
                    </div>
                  </div>
                  <span className="text-[13px] font-extrabold">{formatMoney(l.lineTotal)}</span>
                </div>
              ))}
            </div>
          </div>

          <BillSummary
            variant="checkout"
            totals={totals}
            showWalletToggle={
              wallet.balance > 0 ? (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted">Use wallet ({formatMoney(wallet.balance)} available)</span>
                  <Switch checked={wallet.useAtCheckout} onChange={toggleWalletCheckout} />
                </div>
              ) : undefined
            }
            cta={
              <>
                <Button
                  size="lg"
                  className="mt-4 w-full"
                  disabled={!selectedAddr}
                  onClick={startPayment}
                >
                  {paymentMethod === "cod" ? "Place order" : "Pay now"} · {formatMoney(totals.grand)}
                </Button>
                <div className="mt-2.5 flex items-center justify-center gap-1.5 text-[11.5px] text-muted">
                  <Lock size={12} /> 100% secure payments
                </div>
              </>
            }
          />
        </div>
      </div>
    </div>
  );
}
