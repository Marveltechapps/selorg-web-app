"use client";

import { Wallet as WalletIcon } from "lucide-react";
import { useWallet } from "@/context/WalletContext";
import { formatMoney } from "@/lib/money";
import { WALLET_PRESETS } from "@/lib/constants";
import { Switch } from "@/components/ui/Switch";
import { cn } from "@/lib/cn";

export function WalletClient() {
  const { wallet, walletTopup, setWalletTopup, startTopup, toggleWalletCheckout, toggleAutoTopup } =
    useWallet();

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-2xl bg-gradient-to-br from-accent to-accent-dark p-6 text-white">
        <div className="flex items-center gap-3">
          <span className="flex h-[46px] w-[46px] items-center justify-center rounded-[13px] bg-white/18">
            <WalletIcon size={20} />
          </span>
          <div>
            <div className="text-xs font-semibold opacity-90">Selorg Wallet balance</div>
            <div className="text-[30px] font-extrabold leading-tight tracking-tight">{formatMoney(wallet.balance)}</div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-white p-5">
        <h3 className="mb-3 text-sm font-extrabold">Add money</h3>
        <div className="mb-3 grid grid-cols-4 gap-2">
          {WALLET_PRESETS.map((p) => (
            <button
              key={p}
              onClick={() => setWalletTopup(String(p))}
              className={cn(
                "rounded-xl border-[1.5px] py-2 text-sm font-bold",
                walletTopup === String(p) ? "border-accent bg-accent-tint text-accent-dark" : "border-line",
              )}
            >
              ₹{p}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            value={walletTopup}
            onChange={(e) => setWalletTopup(e.target.value.replace(/\D/g, ""))}
            placeholder="Enter custom amount"
            inputMode="numeric"
            className="h-11 flex-1 rounded-xl border border-line px-3.5 text-sm font-semibold outline-none focus:border-accent"
          />
          <button onClick={startTopup} className="rounded-xl bg-accent px-5 text-sm font-extrabold text-white">
            Add
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-bold">Use wallet at checkout</div>
            <div className="text-xs text-muted">Apply your balance automatically to new orders</div>
          </div>
          <Switch checked={wallet.useAtCheckout} onChange={toggleWalletCheckout} />
        </div>
        <div className="flex items-center justify-between border-t border-line pt-3">
          <div>
            <div className="text-sm font-bold">Auto top-up</div>
            <div className="text-xs text-muted">Add ₹500 when balance drops below ₹100</div>
          </div>
          <Switch checked={wallet.autoTopup} onChange={toggleAutoTopup} />
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-white p-5">
        <h3 className="mb-3 text-sm font-extrabold">Transaction history</h3>
        <div className="flex flex-col divide-y divide-line">
          {wallet.txns.map((t) => (
            <div key={t.id} className="flex items-center justify-between py-3">
              <div>
                <div className="text-[13px] font-bold">{t.label}</div>
                <div className="text-xs text-muted">{t.when}</div>
              </div>
              <span className={cn("text-sm font-extrabold", t.type === "credit" ? "text-accent-dark" : "text-warn")}>
                {t.type === "credit" ? "+" : "-"}
                {formatMoney(t.amt)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
