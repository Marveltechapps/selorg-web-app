import type {
  Banner,
  Category,
  Coupon,
  Product,
  PromoTile,
  TrustBadge,
} from "@/types";

const BRANDS = ["Selorg Farms", "Pure & Sure", "24 Organic", "Nourish", "Earthway"];

function pexelsUrl(id: number, width = 400): string {
  return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${width}`;
}

interface CategorySeed {
  id: string;
  name: string;
  photoId: number;
  bg: string;
  subs: string[];
}

const CATEGORY_SEEDS: CategorySeed[] = [
  {
    id: "fruits",
    name: "Fruits",
    photoId: 17302468,
    bg: "#ffe6dc",
    subs: [
      "Native Fruits",
      "Banana Varieties",
      "Highly Nutritious Fruits",
      "Premium Fruits",
      "Berries",
      "Mango Varieties",
    ],
  },
  {
    id: "vegetables",
    name: "Vegetables",
    photoId: 735536,
    bg: "#e7f2d8",
    subs: [
      "Native Vegetables",
      "Daily Essentials",
      "Climbers",
      "Root Vegetables",
      "Leafy Vegetables",
      "Greens & Herbs",
      "Tuber Vegetables",
      "Specialty Vegetables",
    ],
  },
  {
    id: "rice",
    name: "Rice Mandi",
    photoId: 18328392,
    bg: "#f2efe4",
    subs: [
      "Boiled Rice",
      "Raw Rice",
      "Traditional Rice",
      "Basmathi & Seeraga Samba Rice",
      "Red Rice & Brown Rice",
      "Kerala Rice & Broken Rice",
      "Rice Essentials & Others",
    ],
  },
  {
    id: "millets",
    name: "Millets Mandi",
    photoId: 1311771,
    bg: "#f3ecd4",
    subs: ["Raw Millets", "Millet Flours", "Millet Noodles & Pasta"],
  },
  {
    id: "dairy",
    name: "Dairy Products",
    photoId: 4187717,
    bg: "#f6efdf",
    subs: [
      "Milk Products",
      "Curd & Yogurt Products",
      "Value-Added Dairy & Protein Products",
    ],
  },
  {
    id: "tea",
    name: "Tea & Breakfast",
    photoId: 20410181,
    bg: "#e4efd9",
    subs: ["Breads", "Egg", "Sauces & Spreads", "Sprouts"],
  },
  {
    id: "grocery",
    name: "Groceries & Kitchen",
    photoId: 33975355,
    bg: "#f1ecd7",
    subs: [
      "Atta & Flour",
      "Oil & Ghee",
      "Dals & Pulses",
      "Masalas & Powders",
      "Whole Spices",
      "Honey",
      "Salt & Sugar & Jaggery",
      "Paste",
      "Vermecelli",
    ],
  },
  {
    id: "dryfruits",
    name: "Dry Fruits & Seeds",
    photoId: 57042,
    bg: "#efe6d2",
    subs: ["Dry Fruits & Nuts", "Seeds"],
  },
  {
    id: "powdermix",
    name: "Dry Powder Mix",
    photoId: 529632,
    bg: "#eef2cf",
    subs: ["Herbs Mix", "Vegetables Mix", "Fruits Mix"],
  },
];

export const CATEGORIES: Category[] = CATEGORY_SEEDS.map((c) => ({
  ...c,
  photo: pexelsUrl(c.photoId, 260),
}));

const CATEGORY_BG: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c.bg]),
);
const CATEGORY_PHOTO_ID: Record<string, number> = Object.fromEntries(
  CATEGORY_SEEDS.map((c) => [c.id, c.photoId]),
);

type RawProductExtra = { photoId?: number; best?: 1; only?: number; stock?: 0 };
type RawProduct = [
  name: string,
  cat: string,
  sub: string,
  unit: string,
  price: number,
  mrp: number,
  rating: number,
  sold: number,
  extra?: RawProductExtra,
];

const RAW_PRODUCTS: RawProduct[] = [
  ["Nendran Banana", "fruits", "Banana Varieties", "1 kg", 78, 95, 4.6, 3100, { photoId: 4114131, best: 1 }],
  ["Yelakki Banana", "fruits", "Banana Varieties", "6 pcs", 54, 72, 4.5, 4200, { photoId: 4114131 }],
  ["Country Guava", "fruits", "Native Fruits", "500 g", 64, 85, 4.4, 1600],
  ["Sapota (Chikoo)", "fruits", "Native Fruits", "500 g", 58, 75, 4.3, 1200],
  ["Ripe Papaya", "fruits", "Highly Nutritious Fruits", "1 pc (~1 kg)", 69, 90, 4.5, 2400],
  ["Bhagwa Pomegranate", "fruits", "Highly Nutritious Fruits", "2 pcs", 149, 189, 4.6, 1900, { best: 1 }],
  ["Dragon Fruit", "fruits", "Premium Fruits", "1 pc", 129, 169, 4.4, 700, { only: 6 }],
  ["New Zealand Kiwi", "fruits", "Premium Fruits", "3 pcs", 159, 199, 4.5, 900],
  ["Fresh Strawberries", "fruits", "Berries", "200 g", 89, 120, 4.4, 1500, { only: 8 }],
  ["Blueberries", "fruits", "Berries", "125 g", 249, 299, 4.3, 400, { only: 5 }],
  ["Alphonso Mango", "fruits", "Mango Varieties", "1 kg", 249, 349, 4.8, 2200, { best: 1 }],
  ["Banganapalli Mango", "fruits", "Mango Varieties", "1 kg", 179, 229, 4.6, 1800],

  ["Country Tomato", "vegetables", "Native Vegetables", "500 g", 32, 45, 4.4, 5200],
  ["Nattu Brinjal", "vegetables", "Native Vegetables", "500 g", 38, 52, 4.2, 2100],
  ["Onion", "vegetables", "Daily Essentials", "1 kg", 42, 58, 4.5, 8800, { best: 1 }],
  ["Hybrid Tomato", "vegetables", "Daily Essentials", "1 kg", 46, 62, 4.3, 6400],
  ["Ridge Gourd", "vegetables", "Climbers", "500 g", 34, 48, 4.2, 1400],
  ["Bottle Gourd", "vegetables", "Climbers", "1 pc", 39, 52, 4.1, 1100],
  ["Organic Carrot", "vegetables", "Root Vegetables", "500 g", 39, 55, 4.6, 2600],
  ["Beetroot", "vegetables", "Root Vegetables", "500 g", 36, 49, 4.4, 1800],
  ["Baby Spinach", "vegetables", "Leafy Vegetables", "250 g", 29, 40, 4.5, 1800],
  ["Amaranth Leaves", "vegetables", "Leafy Vegetables", "1 bunch", 24, 35, 4.3, 1300],
  ["Curry Leaves", "vegetables", "Greens & Herbs", "100 g", 19, 28, 4.4, 3200],
  ["Coriander Leaves", "vegetables", "Greens & Herbs", "100 g", 22, 30, 4.5, 4100],
  ["Potato", "vegetables", "Tuber Vegetables", "1 kg", 44, 58, 4.5, 7200, { best: 1 }],
  ["Sweet Potato", "vegetables", "Tuber Vegetables", "500 g", 42, 56, 4.3, 1500],
  ["Fresh Broccoli", "vegetables", "Specialty Vegetables", "400 g", 59, 79, 4.3, 700, { stock: 0 }],
  ["Zucchini Green", "vegetables", "Specialty Vegetables", "500 g", 69, 89, 4.2, 600],

  ["Ponni Boiled Rice", "rice", "Boiled Rice", "5 kg", 385, 460, 4.6, 4200, { photoId: 18328392, best: 1 }],
  ["Idli Rice", "rice", "Boiled Rice", "5 kg", 349, 420, 4.5, 3600, { photoId: 18328392 }],
  ["Ponni Raw Rice", "rice", "Raw Rice", "5 kg", 399, 475, 4.5, 2900, { photoId: 18328392 }],
  ["Sona Masoori Rice", "rice", "Raw Rice", "5 kg", 419, 499, 4.6, 3300, { photoId: 18328392 }],
  ["Mappillai Samba Rice", "rice", "Traditional Rice", "2 kg", 229, 289, 4.7, 1400, { photoId: 18328392 }],
  ["Karuppu Kavuni Rice", "rice", "Traditional Rice", "1 kg", 189, 239, 4.6, 900, { photoId: 18328392, only: 9 }],
  ["Basmati Rice", "rice", "Basmathi & Seeraga Samba Rice", "5 kg", 545, 699, 4.7, 3400, { photoId: 18328392, best: 1 }],
  ["Seeraga Samba Rice", "rice", "Basmathi & Seeraga Samba Rice", "2 kg", 289, 359, 4.6, 1600, { photoId: 18328392 }],
  ["Red Rice", "rice", "Red Rice & Brown Rice", "2 kg", 199, 249, 4.5, 1700, { photoId: 18328392 }],
  ["Brown Rice", "rice", "Red Rice & Brown Rice", "2 kg", 219, 269, 4.4, 1500, { photoId: 18328392 }],
  ["Kerala Matta Rice", "rice", "Kerala Rice & Broken Rice", "5 kg", 429, 519, 4.5, 2100, { photoId: 18328392 }],
  ["Broken Rice (Noi)", "rice", "Kerala Rice & Broken Rice", "2 kg", 149, 189, 4.2, 800, { photoId: 18328392 }],
  ["Thick Poha (Aval)", "rice", "Rice Essentials & Others", "1 kg", 119, 149, 4.4, 1900, { photoId: 18328392 }],

  ["Foxtail Millet", "millets", "Raw Millets", "1 kg", 149, 189, 4.6, 2200, { best: 1 }],
  ["Little Millet", "millets", "Raw Millets", "1 kg", 139, 175, 4.5, 1700],
  ["Ragi Flour", "millets", "Millet Flours", "1 kg", 129, 165, 4.6, 2600, { best: 1 }],
  ["Kodo Millet Flour", "millets", "Millet Flours", "1 kg", 159, 199, 4.4, 1100],
  ["Millet Noodles", "millets", "Millet Noodles & Pasta", "180 g", 79, 99, 4.3, 1400],
  ["Millet Penne Pasta", "millets", "Millet Noodles & Pasta", "250 g", 129, 165, 4.2, 700],

  ["Full Cream Milk", "dairy", "Milk Products", "1 L", 66, 72, 4.6, 8000, { photoId: 4187717, best: 1 }],
  ["A2 Desi Cow Milk", "dairy", "Milk Products", "500 ml", 79, 95, 4.7, 3100, { photoId: 4187717 }],
  ["Fresh Curd", "dairy", "Curd & Yogurt Products", "400 g", 49, 62, 4.5, 5400, { photoId: 4187717 }],
  ["Greek Yogurt", "dairy", "Curd & Yogurt Products", "400 g", 79, 99, 4.5, 2400, { photoId: 4187717 }],
  ["Malai Paneer", "dairy", "Value-Added Dairy & Protein Products", "200 g", 89, 110, 4.6, 3300, { photoId: 4187717, best: 1 }],
  ["A2 Bilona Ghee", "dairy", "Value-Added Dairy & Protein Products", "500 ml", 749, 899, 4.8, 1900, { photoId: 4187717 }],

  ["Multigrain Bread", "tea", "Breads", "400 g", 49, 60, 4.5, 2100, { photoId: 20410181 }],
  ["Whole Wheat Buns", "tea", "Breads", "6 pcs", 45, 55, 4.2, 600, { photoId: 20410181 }],
  ["Farm Fresh Eggs", "tea", "Egg", "12 pcs", 89, 110, 4.7, 6100, { best: 1 }],
  ["Country Eggs", "tea", "Egg", "6 pcs", 79, 96, 4.6, 2700],
  ["Peanut Butter", "tea", "Sauces & Spreads", "340 g", 249, 299, 4.5, 1800],
  ["Mixed Fruit Jam", "tea", "Sauces & Spreads", "300 g", 149, 189, 4.2, 900],
  ["Moong Sprouts", "tea", "Sprouts", "200 g", 39, 52, 4.4, 1400],

  ["Whole Wheat Atta", "grocery", "Atta & Flour", "5 kg", 279, 340, 4.6, 4100, { best: 1 }],
  ["Multigrain Atta", "grocery", "Atta & Flour", "5 kg", 349, 425, 4.5, 2200],
  ["Cold-Pressed Groundnut Oil", "grocery", "Oil & Ghee", "1 L", 289, 360, 4.6, 1900],
  ["Virgin Coconut Oil", "grocery", "Oil & Ghee", "500 ml", 329, 399, 4.7, 1500],
  ["Toor Dal", "grocery", "Dals & Pulses", "1 kg", 149, 189, 4.5, 2800],
  ["Moong Dal", "grocery", "Dals & Pulses", "1 kg", 139, 175, 4.4, 2300],
  ["Sambar Powder", "grocery", "Masalas & Powders", "200 g", 89, 115, 4.6, 3400, { best: 1 }],
  ["Turmeric Powder", "grocery", "Masalas & Powders", "200 g", 69, 89, 4.5, 4200],
  ["Green Cardamom", "grocery", "Whole Spices", "50 g", 249, 299, 4.6, 1100],
  ["Black Pepper", "grocery", "Whole Spices", "100 g", 149, 189, 4.5, 1600],
  ["Raw Forest Honey", "grocery", "Honey", "500 g", 349, 449, 4.7, 1300, { only: 9 }],
  ["Nattu Sakkarai", "grocery", "Salt & Sugar & Jaggery", "1 kg", 119, 149, 4.5, 2100],
  ["Himalayan Rock Salt", "grocery", "Salt & Sugar & Jaggery", "1 kg", 79, 99, 4.4, 1800],
  ["Ginger Garlic Paste", "grocery", "Paste", "200 g", 69, 89, 4.3, 2600],
  ["Tamarind Paste", "grocery", "Paste", "200 g", 79, 99, 4.2, 1200],
  ["Roasted Vermicelli", "grocery", "Vermecelli", "500 g", 65, 85, 4.4, 1700],

  ["Roasted Almonds", "dryfruits", "Dry Fruits & Nuts", "250 g", 279, 349, 4.6, 2200, { photoId: 3997459, best: 1 }],
  ["Whole Cashews", "dryfruits", "Dry Fruits & Nuts", "250 g", 319, 399, 4.7, 1900, { photoId: 529632 }],
  ["Chia Seeds", "dryfruits", "Seeds", "250 g", 199, 249, 4.5, 1600],
  ["Pumpkin Seeds", "dryfruits", "Seeds", "250 g", 229, 289, 4.4, 1100],

  ["Moringa Leaf Powder", "powdermix", "Herbs Mix", "100 g", 149, 199, 4.6, 1400],
  ["Tulsi Powder", "powdermix", "Herbs Mix", "100 g", 139, 179, 4.4, 800],
  ["Beetroot Powder", "powdermix", "Vegetables Mix", "100 g", 159, 199, 4.3, 700],
  ["Spinach Powder", "powdermix", "Vegetables Mix", "100 g", 149, 189, 4.2, 500],
  ["Amla Powder", "powdermix", "Fruits Mix", "100 g", 129, 169, 4.5, 1200],
  ["Banana Flower Powder", "powdermix", "Fruits Mix", "100 g", 169, 215, 4.3, 400, { only: 7 }],
];

export const PRODUCTS: Product[] = RAW_PRODUCTS.map((r, i) => {
  const [name, cat, sub, unit, price, mrp, rating, sold, extra] = r;
  const o = extra ?? {};
  const discount = mrp > price ? Math.round((1 - price / mrp) * 100) : 0;
  const photoId = o.photoId ?? CATEGORY_PHOTO_ID[cat] ?? 0;

  return {
    id: `p${i + 1}`,
    name,
    cat,
    sub,
    unit,
    price,
    mrp,
    rating,
    sold,
    bg: CATEGORY_BG[cat] ?? "#eef4e6",
    brand: BRANDS[i % BRANDS.length]!,
    stock: o.stock !== 0,
    best: !!o.best,
    only: o.only ?? 0,
    organic: true,
    discount,
    photo: pexelsUrl(photoId, 400),
    variants: [
      { label: unit, price, mrp },
      {
        label: "Value pack",
        price: Math.round((price * 1.85) / 5) * 5,
        mrp: Math.round((mrp * 1.85) / 5) * 5,
      },
    ],
  };
});

export const PROMOS: PromoTile[] = [
  { emoji: "🚚", title: "Free delivery", sub: "On orders over ₹199", bg: "#eef4e6" },
  { emoji: "⚡", title: "Delivered in 12 min", sub: "Lightning-fast & fresh", bg: "#f4e7d1" },
  { emoji: "🌿", title: "100% Organic", sub: "Certified & farm-sourced", bg: "#e9f1ec" },
];

export const TRUST: TrustBadge[] = [
  { emoji: "🌱", title: "Farm Fresh", sub: "Sourced daily" },
  { emoji: "✅", title: "100% Organic", sub: "Certified produce" },
  { emoji: "⚡", title: "Fast Delivery", sub: "In minutes" },
  { emoji: "↩️", title: "Easy Returns", sub: "No questions asked" },
  { emoji: "🔒", title: "Secure Payments", sub: "Safe & protected" },
  { emoji: "💬", title: "24/7 Support", sub: "Always here" },
];

export const COUPONS: Coupon[] = [
  { code: "SELORG10", desc: "10% OFF first order", cond: "Up to ₹100 off", pct: 10, max: 100, min: 0 },
  { code: "FRESH50", desc: "₹50 OFF", cond: "On orders above ₹499", flat: 50, min: 499 },
  { code: "ORGANIC15", desc: "15% OFF staples", cond: "On orders above ₹699", pct: 15, max: 150, min: 699 },
];

export const BANNERS: Banner[] = [
  {
    title: "MEGA ORGANIC SALE",
    big: "Up to 40% OFF",
    sub: "Fresh fruits & vegetables",
    bg: "linear-gradient(120deg,#5E8C3A,#446a20)",
    cat: "vegetables",
  },
  {
    title: "RICE MANDI",
    big: "Up to 30% OFF",
    sub: "Traditional & native rice varieties",
    bg: "linear-gradient(120deg,#c98a3a,#9c6420)",
    cat: "rice",
  },
  {
    title: "DAIRY DEALS",
    big: "Flat 20% OFF",
    sub: "Milk, curd, paneer & ghee",
    bg: "linear-gradient(120deg,#5f7d8c,#3a5560)",
    cat: "dairy",
  },
];

export const BRANDS_LIST = BRANDS;

export function pexelsPhoto(id: number, width = 400): string {
  return pexelsUrl(id, width);
}

export function categoryPhoto(categoryId: string): string {
  const cat = CATEGORIES.find((c) => c.id === categoryId);
  return cat?.photo ?? pexelsUrl(CATEGORY_PHOTO_ID[categoryId] ?? 0, 260);
}
