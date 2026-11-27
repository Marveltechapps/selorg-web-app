"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CreditCard, Lock, MapPin, Plus, User, Wallet, Zap } from "lucide-react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useAddresses } from "@/context/AddressContext";
import { useCart } from "@/context/CartContext";
import { useCartTotals } from "@/hooks/useCartTotals";
import { useWallet } from "@/context/WalletContext";
import { useCheckout } from "@/context/CheckoutContext";
import { useOrders } from "@/context/OrdersContext";
import { useDelivery } from "@/context/DeliveryContext";
import { getToken } from "@/services/session";
import { AddressCard } from "@/components/checkout/AddressCard";
import { SafeRemoteImage } from "@/components/ui/SafeRemoteImage";
import { DeliveryEtaCard } from "@/components/checkout/DeliveryEtaCard";
import { SlotPicker } from "@/components/checkout/SlotPicker";
import { PaymentMethodPicker } from "@/components/checkout/PaymentMethodPicker";
import { ReceiverForm } from "@/components/checkout/ReceiverForm";
import { BillSummary } from "@/components/cart/BillSummary";
import { CouponBox } from "@/components/cart/CouponBox";
import { ExclusiveOffers } from "@/components/cart/ExclusiveOffers";
import { CleanFoodPromise } from "@/components/brand/CleanFood";
import { Button } from "@/components/ui/Button";
import { Switch } from "@/components/ui/Switch";
import { formatMoney } from "@/lib/money";
import { productDisplayName } from "@/lib/products";
import { useUI } from "@/context/UIContext";
import { isValidPersonName, isValidPhone10 } from "@/lib/validation";
import { useAppConfig } from "@/context/AppConfigContext";
import { useEffect, useRef, useState } from "react";

/** Matches selorg-service `WORLDLINE_MIN_AMOUNT_INR` default; the gateway rejects smaller remainders. */
const MIN_ONLINE_PAYMENT_INR = 1;

export function CheckoutClient() {
  const loggedIn = useRequireAuth();
  const router = useRouter();
  const { openModal, showToast } = useUI();
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderForSomeone, setOrderForSomeone] = useState(false);
  const [receiverErrors, setReceiverErrors] = useState<{ name?: string; phone?: string }>({});
  /** Blocks the empty-cart → /cart redirect while we leave for success/payment. */
  const [leavingCheckout, setLeavingCheckout] = useState(false);
  const placingLock = useRef(false);
  const { addresses, selectedAddr, selectAddr } = useAddresses();
  const { lines, clearCart } = useCart();
  const { slot, setSlot, paymentMethod, setPaymentMethod, receiver, setReceiverField, resetPayStep, deliveryTip, setDeliveryTip } =
    useCheckout();
  const totals = useCartTotals(deliveryTip);
  const { tipPresets } = useAppConfig();
  const { wallet, toggleWalletCheckout, setWalletCheckout } = useWallet();
  const [customTip, setCustomTip] = useState("");
  const tipChoices = tipPresets.length > 0 ? tipPresets : [10, 20, 30];
  const { placeOrder } = useOrders();
  const { serviceable, error: deliveryError, loading: deliveryLoading } = useDelivery();

  // Empty cart normally means "go back to cart" — but COD/wallet placeOrder
  // used to clear the cart *before* navigation. Without this lock, the effect
  // raced router.replace("/cart") against the confirmation navigate (SUCCESS → CART).
  useEffect(() => {
    if (leavingCheckout || placingOrder) return;
    if (loggedIn && lines.length === 0) {
      router.replace("/cart");
    }
  }, [loggedIn, lines.length, placingOrder, leavingCheckout, router]);

  useEffect(() => {
    if (paymentMethod === "cod" && wallet.useAtCheckout) setWalletCheckout(false);
  }, [paymentMethod, wallet.useAtCheckout, setWalletCheckout]);

  if (!loggedIn || (lines.length === 0 && !leavingCheckout && !placingOrder)) {
    return null;
  }

  const walletShort = paymentMethod === "wallet" && totals.payable > 0 && wallet.balance < totals.payable;
  const walletRemainderTooSmall =
    paymentMethod !== "wallet" && totals.usesWallet && totals.grand > 0 && totals.grand < MIN_ONLINE_PAYMENT_INR;

  const startPayment = async () => {
    if (placingLock.current || placingOrder) return;
    resetPayStep();
    if (!selectedAddr) {
      showToast("Please select a delivery address before placing your order.");
      return;
    }
    if (!serviceable) {
      showToast(deliveryError || "This address is outside every dark store's 5 km area.");
      return;
    }
    if (!slot) {
      showToast("Please select Instant or Schedule delivery before placing your order.");
      return;
    }
    if (paymentMethod === "wallet" && totals.payable > 0 && wallet.balance < totals.payable) {
      showToast("Your wallet balance doesn't cover this order. Add money or choose another payment method.");
      return;
    }
    if (walletRemainderTooSmall) {
      showToast(
        `The amount left after wallet (${formatMoney(totals.grand)}) is below the ${formatMoney(MIN_ONLINE_PAYMENT_INR)} online minimum. Add money to your wallet or turn off Pay with wallet.`,
      );
      return;
    }
    const receiverName = receiver.name.trim();
    const receiverPhone = receiver.phone.trim();
    const nextReceiverErrors: { name?: string; phone?: string } = {};
    if (orderForSomeone) {
      if (!isValidPersonName(receiverName)) {
        nextReceiverErrors.name = "Enter the receiver's name (letters only).";
      }
      if (!isValidPhone10(receiverPhone)) {
        nextReceiverErrors.phone = "Enter a valid 10-digit mobile number starting with 6, 7, 8, or 9.";
      }
    }
    if (nextReceiverErrors.name || nextReceiverErrors.phone) {
      setReceiverErrors(nextReceiverErrors);
      showToast("Check the receiver name and phone.");
      return;
    }
    if (receiver.note.trim().length > 200) {
      showToast("Delivery note must be 200 characters or less.");
      return;
    }
    setReceiverErrors({});
    placingLock.current = true;
    // COD, Selorg Wallet, and zero-due carts (full wallet / full coupon) skip the gateway UI.
    // Place the order here so failures surface as toasts instead of the old
    // /checkout/payment?direct=1 path (blank page + silent redirect on error).
    if (paymentMethod === "cod" || paymentMethod === "wallet" || totals.grand === 0) {
      setPlacingOrder(true);
      setLeavingCheckout(true);
      try {
        // Navigate with a confirmed order id, then clear cart — clearing
        // before navigation was racing the empty-cart guard into /cart.
        const id = await placeOrder({
          clearCartOnSuccess: false,
          receiver: orderForSomeone ? { name: receiverName, phone: receiverPhone } : undefined,
        });
        await clearCart();
        router.replace(`/checkout/confirmation?orderId=${encodeURIComponent(id)}`);
      } catch (err) {
        setLeavingCheckout(false);
        showToast(err instanceof Error ? err.message : "Could not place your order. Please try again.");
      } finally {
        placingLock.current = false;
        setPlacingOrder(false);
      }
      return;
    }
    if (!getToken()) {
      placingLock.current = false;
      showToast("Please sign in to place your order.");
      router.push(`/auth?redirect=${encodeURIComponent("/checkout")}`);
      return;
    }
    // The real gateway needs an existing order to create a payment session
    // for — place it now (pending/unpaid) without clearing the cart, since
    // the backend itself only clears the cart once payment is confirmed.
    setPlacingOrder(true);
    setLeavingCheckout(true);
    try {
      const id = await placeOrder({
        clearCartOnSuccess: false,
        receiver: orderForSomeone ? { name: receiverName, phone: receiverPhone } : undefined,
      });
      router.replace(`/checkout/payment?orderId=${encodeURIComponent(id)}`);
    } catch (err) {
      setLeavingCheckout(false);
      showToast(err instanceof Error ? err.message : "Could not place your order. Please try again.");
    } finally {
      placingLock.current = false;
      setPlacingOrder(false);
    }
  };

  const payLabel = placingOrder
    ? "Placing order…"
    : paymentMethod === "wallet"
      ? `Pay with wallet · ${formatMoney(totals.grand)}`
      : paymentMethod === "cod"
        ? `Place order · ${formatMoney(totals.grand)}`
        : `Proceed to pay · ${formatMoney(totals.grand)}`;

  const choosePayment = (method: typeof paymentMethod) => {
    setPaymentMethod(method);
    if (method === "wallet") setWalletCheckout(true);
    // The backend has no wallet + cash split; a partial wallet order always needs online payment.
    else if (paymentMethod === "wallet" || method === "cod") setWalletCheckout(false);
  };

  return (
    <div className="wrap pb-9 pt-[18px]">
      <div className="mb-5 flex items-center gap-3">
        <button
          onClick={() => router.back()}
          aria-label="Go back"
          className="flex h-[38px] w-[38px] items-center justify-center rounded-[11px] border border-line bg-white"
        >
          <ArrowLeft size={16} />
        </button>
        <h1 className="font-sans text-[28px] font-extrabold tracking-[-0.7px]">Checkout</h1>
      </div>

      <div className="grid grid-cols-1 gap-[28px] min-[1041px]:grid-cols-[minmax(0,1fr)_372px]">
        <div className="flex flex-col gap-4">
          <DeliveryEtaCard />

          <section className="rounded-app border border-line bg-white p-5">
            <div className="mb-3.5 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-extrabold">
                <MapPin size={18} className="text-accent-dark" /> Delivery address
              </h2>
              <button
                onClick={() => openModal({ type: "address" })}
                className="flex items-center gap-1 text-[13px] font-bold text-accent-dark"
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
                  onSelect={() => void selectAddr(a.id)}
                  onEdit={() => openModal({ type: "address", addressId: a.id })}
                  onDelete={() => openModal({ type: "deleteAddress", addressId: a.id })}
                />
              ))}
            </div>
          </section>

          <section className="rounded-app border border-line bg-white p-5">
            <div className="mb-1 flex items-center gap-2">
              <User size={18} className="text-accent-dark" />
              <h2 className="text-base font-extrabold">Receiver details</h2>
              <span className="rounded-full border border-line bg-black/[0.03] px-2.5 py-0.5 text-[11px] font-bold text-muted">
                {orderForSomeone ? "Required" : "Optional"}
              </span>
            </div>
            <p className="mb-3.5 text-xs text-muted">
              Ordering for someone else? Add their name and mobile number. This number does not need to be verified.
            </p>
            <div className="mb-3.5 flex items-center justify-between gap-3">
              <span className="text-sm font-bold">This order is for someone else</span>
              <Switch
                checked={orderForSomeone}
                aria-label="This order is for someone else"
                onChange={() => {
                  setOrderForSomeone((on) => {
                    if (on) {
                      setReceiverField("name", "");
                      setReceiverField("phone", "");
                    }
                    return !on;
                  });
                  setReceiverErrors({});
                }}
              />
            </div>
            <ReceiverForm
              showIdentity={orderForSomeone}
              receiver={receiver}
              setField={(field, value) => {
                setReceiverErrors((current) => ({ ...current, [field]: undefined }));
                setReceiverField(field, value);
              }}
              nameError={receiverErrors.name}
              phoneError={receiverErrors.phone}
            />
          </section>

          <section className="rounded-app border border-line bg-white p-5">
            <h2 className="mb-3.5 flex items-center gap-2 text-base font-extrabold">
              <Zap size={18} className="text-accent-dark" /> Delivery slot
            </h2>
            <SlotPicker selected={slot} onSelect={setSlot} />
          </section>

          <CleanFoodPromise title="Choose clean. Choose SELORG." />

          <section className="rounded-app border border-line bg-white p-5">
            <h2 className="mb-1 text-base font-extrabold">Delivery tip</h2>
            <p className="mb-3 text-sm text-muted">Optional. The full tip is paid to your rider after a successful delivery. Skip if you prefer not to tip.</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setCustomTip("");
                  setDeliveryTip(0);
                }}
                className={`rounded-full border px-3 py-1.5 text-sm font-bold ${deliveryTip === 0 ? "border-accent bg-accent-tint text-accent-dark" : "border-line text-muted"}`}
              >
                Skip
              </button>
              {tipChoices.map((amount) => (
                <button
                  key={amount}
                  type="button"
                  onClick={() => {
                    setCustomTip("");
                    setDeliveryTip(amount);
                  }}
                  className={`rounded-full border px-3 py-1.5 text-sm font-bold ${deliveryTip === amount && customTip === "" ? "border-accent bg-accent-tint text-accent-dark" : "border-line text-muted"}`}
                >
                  {formatMoney(amount)}
                </button>
              ))}
            </div>
            <label className="mt-3 block text-sm font-semibold text-muted">
              Custom amount
              <input
                inputMode="numeric"
                value={customTip}
                placeholder="Up to ₹500"
                onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, "").slice(0, 3);
                  setCustomTip(digits);
                  setDeliveryTip(digits ? Number(digits) : 0);
                }}
                className="mt-1 w-full rounded-app border border-line px-3 py-2 text-sm font-bold text-ink outline-none"
              />
            </label>
          </section>

          <section className="rounded-app border border-line bg-white p-5">
            <h2 className="mb-3.5 flex items-center gap-2 text-base font-extrabold">
              <CreditCard size={18} className="text-accent-dark" /> Payment method
            </h2>
            <PaymentMethodPicker
              selected={paymentMethod}
              onSelect={choosePayment}
              amountDue={totals.payable}
            />
          </section>
        </div>

        <div className="flex flex-col gap-4 min-[1041px]:sticky min-[1041px]:top-4 min-[1041px]:self-start">
          <CouponBox applyOnSelect />
          <ExclusiveOffers />
          <BillSummary
            variant="checkout"
            totals={totals}
            title={null}
            header={
              <>
                <div className="mb-3.5 flex items-baseline justify-between">
                  <span className="text-base font-extrabold">Order summary</span>
                  <span className="text-[12.5px] font-bold text-muted">{totals.count} items</span>
                </div>
                <div className="mb-3.5 flex max-h-[230px] flex-col gap-2.5 overflow-y-auto">
                  {lines.map((l) => (
                    <div key={`${l.product.id}-${l.variant.variantId ?? l.variantIndex}`} className="flex items-center gap-2.5">
                      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[10px] bg-[#f6f6f0]">
                        <SafeRemoteImage
                          src={l.product.photo}
                          alt={productDisplayName(l.product.name)}
                          fill
                          sizes="44px"
                          className="object-cover"
                          fallbackClassName="object-contain opacity-40 p-1"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[12.5px] font-bold leading-tight">
                          {productDisplayName(l.product.name)}
                        </div>
                        <div className="text-[11px] text-muted">
                          {l.variant.label} &times; {l.qty}
                        </div>
                      </div>
                      <span className="text-[13px] font-extrabold">{formatMoney(l.lineTotal)}</span>
                    </div>
                  ))}
                </div>
                <div className="mb-3.5 border-t border-line" />
              </>
            }
            showWalletToggle={
              wallet.balance > 0 && paymentMethod !== "wallet" && paymentMethod !== "cod" ? (
                <div className="flex items-center justify-between gap-3 rounded-[11px] border border-[#dbe6cb] bg-accent-tint px-[13px] py-[11px]">
                  <span className="flex min-w-0 items-center gap-[9px]">
                    <Wallet size={17} className="shrink-0 text-accent-dark" />
                    <span>
                      <span className="block text-[12.5px] font-extrabold text-accent-dark">Pay with wallet</span>
                      <span className="block text-[11.5px] text-muted">Balance {formatMoney(wallet.balance)}</span>
                    </span>
                  </span>
                  <Switch checked={wallet.useAtCheckout} onChange={toggleWalletCheckout} />
                </div>
              ) : undefined
            }
            cta={
              <>
                <Button
                  type="button"
                  size="lg"
                  className="mt-4 w-full"
                  disabled={!selectedAddr || placingOrder || walletShort || walletRemainderTooSmall || deliveryLoading || !serviceable}
                  onClick={() => void startPayment()}
                >
                  {payLabel}
                </Button>
                {!selectedAddr ? (
                  <p className="mt-2 text-center text-[12.5px] font-semibold text-warn">
                    Select a delivery address to continue
                  </p>
                ) : !serviceable ? (
                  <p className="mt-2 text-center text-[12.5px] font-semibold text-warn">
                    {deliveryError || "This address is outside every dark store's 5 km area."}
                  </p>
                ) : walletShort ? (
                  <p className="mt-2 text-center text-[12.5px] font-semibold text-warn">
                    Wallet balance {formatMoney(wallet.balance)} doesn&apos;t cover this order.{" "}
                    <Link href="/account/wallet" className="font-extrabold text-accent-dark">
                      Add money
                    </Link>
                  </p>
                ) : walletRemainderTooSmall ? (
                  <p className="mt-2 text-center text-[12.5px] font-semibold text-warn">
                    {formatMoney(totals.grand)} left after wallet is below the {formatMoney(MIN_ONLINE_PAYMENT_INR)} online
                    minimum.{" "}
                    <Link href="/account/wallet" className="font-extrabold text-accent-dark">
                      Add money
                    </Link>{" "}
                    or turn off Pay with wallet.
                  </p>
                ) : null}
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
