/**
 * Shared backend → frontend Product/Category normalization.
 *
 * selorg-service's product schema (src/modules/products/products.model.ts) has
 * NO `rating`/`sold` fields — `toProduct` surfaces them only when the API
 * actually provides them; nothing is fabricated here. "Was price" is
 * inconsistently named `mrp` (categories/:slug/products, collections) vs
 * `originalPrice` (products/:id variants, categories/:id). This module is the
 * single place that reconciles those differences — see API_CONTRACT.md for the
 * full per-endpoint field audit.
 */
import type { CleanFoodFlags, Product, ProductVariant } from "@/types";
import { brand } from "@/brands";

export interface BackendVariantRow {
  id?: string;
  productId?: string;
  name?: string;
  size?: string;
  price?: number;
  originalPrice?: number;
  imageUrl?: string;
  thumbnailUrl?: string;
  cardImageUrl?: string;
  images?: string[];
}

/** Common shape returned by category/search/collection product-card listings. */
export interface BackendProductCard {
  id?: string;
  _id?: string;
  name: string;
  sku?: string;
  brand?: string;
  /** Real review/sales fields — absent from the current catalog schema. */
  rating?: number;
  sold?: number;
  price: number;
  mrp?: number;
  originalPrice?: number;
  discount?: string;
  size?: string;
  quantity?: string;
  uom?: string;
  tag?: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  cardImageUrl?: string;
  images?: string[];
  variants?: BackendVariantRow[];
  stock?: number;
  stockQuantity?: number;
  availableStock?: number;
  storeStock?: number;
  catalogStockQuantity?: number;
  isSaleable?: boolean;
  isActive?: boolean;
  status?: string;
  maxOrderLimit?: number | null;
  categoryId?: string;
  subcategoryId?: string;
  /** Human-readable L2 name when the list endpoint resolves it. */
  subcategoryName?: string;
  featured?: boolean;
  // Detail-only fields (`GET /products/:id`); absent from card listings.
  description?: {
    about?: string;
    healthBenefits?: string;
    nutrition?: string;
    originOfPlace?: string;
    raw?: string;
  };
  shelfLife?: { value?: number; type?: string };
  deliveryInfo?: string;
  countryOfOrigin?: string;
  cleanFood?: Partial<Record<keyof CleanFoodFlags, unknown>>;
}

const BG_PALETTE = [
  "#ffe6dc", "#e7f2d8", "#f2efe4", "#e8f0fb", "#f5e8f5",
  "#fef3cd", "#e0f7fa", "#fce4ec", "#e8eaf6", "#f3e5f5",
];

function stableColor(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) & 0xffff;
  }
  return BG_PALETTE[hash % BG_PALETTE.length]!;
}

/** Prefer a real subcategory label; never surface a bare Mongo ObjectId on the card. */
function resolveSubcategoryLabel(raw: BackendProductCard): string {
  const named = raw.subcategoryName?.trim();
  if (named) return named;
  const sub = String(raw.subcategoryId || "").trim();
  if (sub && !/^[a-f0-9]{24}$/i.test(sub)) return sub;
  return "";
}

/** Backend never returns a boolean "in stock" flag — always a live numeric quantity.
 *  Only `availableStock` (real-time store stock) gates availability; the catalog-level
 *  `stockQuantity`/`stock` fields default to 0 when stock tracking isn't configured,
 *  which must not mark every product as out-of-stock before inventory is set up. */
function resolveStockOk(raw: BackendProductCard): boolean {
  if (raw.isActive === false || raw.isSaleable === false) return false;
  if (raw.status === "inactive" || raw.status === "draft") return false;
  if (typeof raw.availableStock === "number") return raw.availableStock > 0;
  // No availableStock → stock tracking not configured; treat as available.
  return true;
}

/** `mrp` (categories/:slug/products, collections) vs `originalPrice` (products/:id, categories/:id) — normalize to one. */
function resolveMrp(raw: { mrp?: number; originalPrice?: number }, price: number): number {
  return Number(raw.mrp ?? raw.originalPrice ?? price);
}

function resolvePhoto(raw: { imageUrl?: string; thumbnailUrl?: string; cardImageUrl?: string; images?: string[] }): string {
  return resolvePhotos(raw)[0] || brand.logo;
}

/** Deduped gallery list — primary `imageUrl` first, then card/thumb/extra images. */
function resolvePhotos(raw: {
  imageUrl?: string;
  thumbnailUrl?: string;
  cardImageUrl?: string;
  images?: string[];
}): string[] {
  const urls: string[] = [];
  const push = (value?: string) => {
    const url = typeof value === "string" ? value.trim() : "";
    if (url && !urls.includes(url)) urls.push(url);
  };
  push(raw.imageUrl);
  if (Array.isArray(raw.images)) raw.images.forEach(push);
  push(raw.cardImageUrl);
  push(raw.thumbnailUrl);
  return urls.length ? urls : [brand.logo];
}

/**
 * Description fields arrive with their own label baked into the value
 * ("About - Red kavuni rice is…", "Origin of Place - It is cultivated…"), which
 * would read as a duplicate heading once the UI adds its own label.
 */
function stripLabel(value: string | undefined): string | undefined {
  const text = value?.trim();
  if (!text) return undefined;
  const stripped = text.replace(/^[A-Za-z][A-Za-z ]{0,24}\s+-\s+/, "").trim();
  return stripped || undefined;
}

/** `shelfLife` is an object of warehouse counters; only render it when actually set. */
function toShelfLife(raw: BackendProductCard["shelfLife"]): string | undefined {
  const value = Number(raw?.value ?? 0);
  if (!value) return undefined;
  const unit = raw?.type?.trim() || "days";
  return `${value} ${unit}`;
}

/** Strict `=== true` so a missing or malformed flag never turns into a claim. */
function toCleanFood(raw: BackendProductCard["cleanFood"]): CleanFoodFlags | undefined {
  if (!raw) return undefined;
  return {
    pesticideFree: raw.pesticideFree === true,
    fertilizerFree: raw.fertilizerFree === true,
    chemicalFree: raw.chemicalFree === true,
    nonGmo: raw.nonGmo === true,
  };
}

/** "100 g", "100G", "100 gms" → "100g" so pack sizes spelled differently compare equal. */
function variantSizeKey(label: string): string {
  return label
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/(\d)(grams?|gms?|gm)$/, "$1g")
    .replace(/(\d)kgs?$/, "$1kg")
    .replace(/(\d)(litres?|liters?|ltrs?|lt)$/, "$1l")
    .replace(/(\d)mls?$/, "$1ml")
    .replace(/(\d)(pieces?|pcs?)$/, "$1pc");
}

/**
 * Hierarchy-sibling resolution can return the parent Style SKU alongside its
 * size SKUs (or the same size twice), so the selector would show e.g. 100g
 * twice. Keep the first row per pack size.
 */
export function dedupeVariants(variants: ProductVariant[]): ProductVariant[] {
  const seen = new Set<string>();
  return variants.filter((v) => {
    const key = variantSizeKey(v.label) || v.variantId || "";
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function toVariants(raw: BackendProductCard, unit: string, price: number, mrp: number): ProductVariant[] {
  if (Array.isArray(raw.variants) && raw.variants.length > 0) {
    return dedupeVariants(
      raw.variants.map((v) => ({
        label: v.size || v.name || unit,
        price: Number(v.price ?? price),
        mrp: resolveMrp(v, Number(v.price ?? price)),
        variantId: v.id || v.productId,
      })),
    );
  }
  return [{ label: unit, price, mrp, variantId: String(raw.id ?? raw._id ?? "") }];
}

export function toProduct(raw: BackendProductCard): Product {
  const id = String(raw.id ?? raw._id ?? "");
  const price = Number(raw.price ?? 0);
  const mrp = resolveMrp(raw, price);
  const unit = raw.size || raw.quantity || raw.uom || "1 unit";
  const stock = resolveStockOk(raw);
  const availableQty = raw.availableStock ?? raw.stockQuantity ?? raw.stock ?? 0;

  return {
    id,
    name: raw.name || "",
    cat: String(raw.categoryId || ""),
    sub: resolveSubcategoryLabel(raw),
    unit,
    price,
    mrp,
    // Only real backend values — never fabricated. Undefined when the catalog
    // has no review/sales data, and the UI hides rating/sold affordances then.
    rating: typeof raw.rating === "number" ? raw.rating : undefined,
    sold: typeof raw.sold === "number" ? raw.sold : undefined,
    bg: stableColor(id),
    brand: raw.brand || "",
    stock,
    best: Boolean(raw.featured),
    only: stock && availableQty > 0 && availableQty <= 5 ? availableQty : 0,
    discount: mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0,
    photo: resolvePhoto(raw),
    photos: resolvePhotos(raw),
    variants: toVariants(raw, unit, price, mrp),
    about: stripLabel(raw.description?.about),
    healthBenefits: stripLabel(raw.description?.healthBenefits),
    nutrition: stripLabel(raw.description?.nutrition),
    origin: stripLabel(raw.description?.originOfPlace) || raw.countryOfOrigin || undefined,
    deliveryInfo: raw.deliveryInfo?.trim() || undefined,
    shelfLife: toShelfLife(raw.shelfLife),
    cleanFood: toCleanFood(raw.cleanFood),
    maxOrderLimit:
      raw.maxOrderLimit != null && Number(raw.maxOrderLimit) > 0
        ? Math.floor(Number(raw.maxOrderLimit))
        : null,
  };
}

export function toVariantRow(v: BackendVariantRow, fallbackUnit: string): ProductVariant {
  return {
    label: v.size || v.name || fallbackUnit,
    price: Number(v.price ?? 0),
    mrp: Number(v.originalPrice ?? v.price ?? 0),
    variantId: v.id || v.productId,
  };
}
