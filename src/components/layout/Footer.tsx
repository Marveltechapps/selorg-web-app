"use client";

import Image from "next/image";
import Link from "next/link";
import { Apple, PlayCircle } from "lucide-react";
import { useUI } from "@/context/UIContext";

const SHOP_LINKS = [
  { label: "Fruits & Vegetables", href: "/category/vegetables" },
  { label: "Dairy & Eggs", href: "/category/dairy" },
  { label: "Staples & Grains", href: "/category/rice" },
  { label: "Personal Care", href: "/category/dryfruits" },
  { label: "Coupons & Offers", href: "/offers" },
];

const COMPANY_LINKS = ["About Us", "Careers", "Help Center", "Contact Us"];

export function Footer() {
  const { showToast } = useUI();

  return (
    <footer className="mt-5 bg-[#20241c] text-[#c9ccc0]">
      <div className="mx-auto grid w-full max-w-[1680px] grid-cols-1 gap-9 px-4 pb-5 pt-11 sm:grid-cols-2 sm:px-8 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr]">
        <div>
          <Image src="/selorg-logo.png" alt="Selorg" width={58} height={58} className="mb-3.5 rounded-[15px]" />
          <p className="max-w-[280px] text-[13px] leading-relaxed text-[#9ba093]">
            Farm-fresh, 100% organic groceries delivered to your door in minutes. Sourced
            responsibly, priced honestly.
          </p>
        </div>

        <div>
          <div className="mb-3 text-sm font-extrabold text-white">Shop</div>
          <div className="flex flex-col gap-2.5 text-[13px]">
            {SHOP_LINKS.map((l) => (
              <Link
                key={l.label}
                href={l.href}
                prefetch={false}
                className="text-[#c9ccc0] hover:text-white"
              >
                {l.label}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-3 text-sm font-extrabold text-white">Company</div>
          <div className="flex flex-col gap-2.5 text-[13px]">
            {COMPANY_LINKS.map((label) => (
              <button
                key={label}
                onClick={() => showToast("Coming soon")}
                className="text-left text-[#c9ccc0] hover:text-white"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-3 text-sm font-extrabold text-white">Get the app</div>
          <p className="mb-3 text-[13px] leading-relaxed text-[#9ba093]">
            Fresh deals, faster checkout.
          </p>
          <div className="flex gap-2">
            <div className="flex items-center gap-1.5 rounded-[9px] bg-[#2e3327] px-3 py-2.5 text-xs font-bold text-white">
              <Apple size={15} /> App Store
            </div>
            <div className="flex items-center gap-1.5 rounded-[9px] bg-[#2e3327] px-3 py-2.5 text-xs font-bold text-white">
              <PlayCircle size={15} /> Google Play
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-[1680px] flex-wrap items-center justify-between gap-2 border-t border-[#333a2c] px-4 py-[18px] text-xs text-[#8a8f81] sm:px-8">
        <span>© {new Date().getFullYear()} Selorg. All rights reserved.</span>
        <span>Secure Payments · Fast Delivery · 24/7 Support</span>
      </div>
    </footer>
  );
}
