import type { Address, Order, UserProfile, WalletTransaction } from "@/types";

export const SEED_PROFILE: UserProfile = {
  name: "Aarav Sharma",
  email: "aarav.sharma@email.com",
  phone: "+91 98765 43210",
};

export const SEED_ADDRESSES: Address[] = [
  {
    id: "a1",
    type: "Home",
    line1: "42 Green Meadows, 3rd Cross",
    line2: "",
    landmark: "",
    city: "Bengaluru",
    state: "Karnataka",
    pincode: "560038",
    def: true,
    line: "42 Green Meadows, 3rd Cross",
    area: "Indiranagar, Bengaluru, Karnataka · 560038",
  },
  {
    id: "a2",
    type: "Work",
    line1: "Tech Park, Tower B, 5th Floor",
    line2: "",
    landmark: "",
    city: "Bengaluru",
    state: "Karnataka",
    pincode: "560066",
    def: false,
    line: "Tech Park, Tower B, 5th Floor",
    area: "Whitefield, Bengaluru, Karnataka · 560066",
  },
];

export const SEED_ORDERS: Order[] = [
  {
    id: "SEL20481507",
    date: "18 Aug 2026",
    status: "Out for delivery",
    statusIndex: 3,
    eta: "Arriving in 8 min",
    delivery: 0,
    discount: 17,
    sub: 270,
    total: 275,
    payment: "UPI",
    addr: {
      type: "Home",
      name: "Aarav Sharma",
      line: "42 Green Meadows, 3rd Cross",
      area: "Indiranagar, Bengaluru 560038",
    },
    items: [
      { name: "Full Cream Milk", emoji: "🥛", bg: "#eef2f6", qty: 2, variant: "1 L", price: 66 },
      { name: "Farm Fresh Eggs", emoji: "🥚", bg: "#f6efdd", qty: 1, variant: "12 pcs", price: 89 },
      { name: "Multigrain Bread", emoji: "🍞", bg: "#f3e5cf", qty: 1, variant: "400 g", price: 49 },
    ],
  },
  {
    id: "SEL20475522",
    date: "12 Aug 2026",
    status: "Delivered",
    statusIndex: 4,
    eta: "Delivered",
    delivery: 0,
    discount: 194,
    sub: 843,
    total: 848,
    payment: "Cash on Delivery",
    addr: {
      type: "Work",
      name: "Aarav Sharma",
      line: "Tech Park, Tower B, 5th Floor",
      area: "Whitefield, Bengaluru 560066",
    },
    items: [
      { name: "Basmati Rice", emoji: "🍚", bg: "#f2efe4", qty: 1, variant: "5 kg", price: 545 },
      { name: "Toor Dal", emoji: "🫘", bg: "#efe6d0", qty: 2, variant: "1 kg", price: 149 },
    ],
  },
];

export const SEED_WALLET_BALANCE = 640;

export const SEED_WALLET_TXNS: WalletTransaction[] = [
  { id: "w1", label: "Cashback · order #SEL20481507", when: "18 Aug 2026", amt: 24, type: "credit" },
  { id: "w2", label: "Paid for order #SEL20475522", when: "12 Aug 2026", amt: 180, type: "debit" },
  { id: "w3", label: "Money added via UPI", when: "10 Aug 2026", amt: 500, type: "credit" },
  { id: "w4", label: "Referral bonus · SELORG-FRIEND", when: "2 Aug 2026", amt: 100, type: "credit" },
];

export const SEED_RECENT_SEARCHES = ["Bananas", "Milk", "Basmati Rice", "Paneer"];

interface ReviewPoolEntry {
  name: string;
  body: string;
  stars: number;
  ago: string;
}

/** 6 fixed pools used to deterministically synthesize 3 reviews per product, seeded by product id. */
export const REVIEW_POOL: ReviewPoolEntry[] = [
  {
    name: "Priya K.",
    body: "Really fresh and the quality is consistently good. Delivery was quick too.",
    stars: 5,
    ago: "3 days ago",
  },
  {
    name: "Rahul M.",
    body: "Good quality for the price. Will order again.",
    stars: 4,
    ago: "1 week ago",
  },
  {
    name: "Sneha R.",
    body: "Exactly as described. Packaging was neat and secure.",
    stars: 5,
    ago: "2 weeks ago",
  },
  {
    name: "Vikram S.",
    body: "Decent product, though one item was slightly smaller than expected.",
    stars: 3,
    ago: "3 weeks ago",
  },
  {
    name: "Ananya D.",
    body: "Absolutely love shopping here — everything feels farm-fresh.",
    stars: 5,
    ago: "1 month ago",
  },
  {
    name: "Karthik N.",
    body: "Good value overall. Delivery was on time.",
    stars: 4,
    ago: "1 month ago",
  },
];

export const REVIEW_STAR_DISTRIBUTION = [62, 24, 8, 4, 2] as const;
