import { apiGet } from "./api";
import type { Category, Product } from "@/types";

// ── Backend shape (partial — only fields we consume) ──────────────────────────

interface BackendVariantRow {
  id?: string;
  productId?: string;
  name?: string;
  size?: string;
  price?: number;
  originalPrice?: number;
  imageUrl?: string;
}

interface BackendProduct {
  _id: string;
  name: string;
  price?: number;
  mrp?: number;
  originalPrice?: number;
  images?: string[];
  imageUrl?: string;
  thumbnailUrl?: string;
  cardImageUrl?: string;
  brand?: string;
  status?: string;
  isActive?: boolean;
  isSaleable?: boolean;
  featured?: boolean;
  isBestseller?: boolean;
  stockQuantity?: number;
  stock?: number | boolean;
  uom?: string;
  size?: string;
  quantity?: string;
  categoryId?: string;
  subcategoryId?: string;
  rating?: number | { average?: number };
  variants?: BackendVariantRow[];
  bgColor?: string;
  soldCount?: number;
  attributes?: { weight?: string };
}

interface BackendProductDetail {
  product?: BackendProduct;
  variants?: BackendVariantRow[];
  relatedProducts?: BackendProduct[];
}

interface BackendCategory {
  _id: string;
  name: string;
  image?: string;
  bgColor?: string;
  slug?: string;
  isActive?: boolean;
  children?: BackendCategory[];
}

interface SearchResult {
  products?: BackendProduct[];
  meta?: { total: number; page: number; limit: number };
}

// ── Stable background color from id hash ─────────────────────────────────────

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

// ── Adapter: backend → frontend Product ───────────────────────────────────────

function toProduct(raw: BackendProduct): Product {
  const id = String(raw._id);
  const price = Number(raw.price ?? 0);
  const mrp = Number(raw.mrp ?? raw.originalPrice ?? price);
  const photo =
    raw.imageUrl ||
    raw.thumbnailUrl ||
    raw.cardImageUrl ||
    (Array.isArray(raw.images) ? raw.images[0] : undefined) ||
    "";

  const unit =
    (Array.isArray(raw.variants) && raw.variants.length > 0 && raw.variants[0]?.size) ||
    raw.size ||
    raw.quantity ||
    raw.uom ||
    "1 unit";

  const variants: Product["variants"] =
    Array.isArray(raw.variants) && raw.variants.length > 0
      ? raw.variants.map((v) => ({
          label: v.size || v.name || unit,
          price: Number(v.price ?? price),
          mrp: Number(v.originalPrice ?? mrp),
        }))
      : [{ label: unit, price, mrp }];

  const stockOk =
    raw.isActive !== false &&
    raw.isSaleable !== false &&
    raw.status !== "inactive" &&
    (typeof raw.stockQuantity === "number" ? raw.stockQuantity > 0 : raw.stock !== false && raw.stock !== 0);

  const ratingVal =
    typeof raw.rating === "number"
      ? raw.rating
      : raw.rating && typeof raw.rating === "object"
      ? (raw.rating as { average?: number }).average ?? 0
      : 0;

  return {
    id,
    name: raw.name || "",
    cat: String(raw.categoryId || ""),
    sub: String(raw.subcategoryId || ""),
    unit,
    price,
    mrp,
    rating: ratingVal,
    sold: Number(raw.soldCount ?? 0),
    bg: raw.bgColor || stableColor(id),
    brand: raw.brand || "",
    stock: stockOk,
    best: Boolean(raw.featured || raw.isBestseller),
    only: typeof raw.stockQuantity === "number" && raw.stockQuantity <= 5 ? raw.stockQuantity : 0,
    organic: false,
    discount: mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0,
    photo,
    variants,
  };
}

function toCategory(raw: BackendCategory): Category {
  const id = String(raw._id);
  return {
    id,
    name: raw.name || "",
    photoId: 0,
    bg: raw.bgColor || stableColor(id),
    subs: Array.isArray(raw.children) ? raw.children.map((c) => c.name) : [],
    photo: raw.image || "",
  };
}

// ── Public service ────────────────────────────────────────────────────────────

export const productService = {
  async getAll(limit = 40): Promise<Product[]> {
    try {
      // Use a short broad search; fallback silently on error.
      const result = await apiGet<SearchResult>(`/products/search?q=fresh&limit=${limit}`);
      return (result?.products ?? []).map(toProduct);
    } catch {
      return [];
    }
  },

  async getById(id: string): Promise<Product | undefined> {
    try {
      const result = await apiGet<BackendProductDetail>(`/products/${id}`);
      return result?.product ? toProduct(result.product as BackendProduct) : undefined;
    } catch {
      return undefined;
    }
  },

  async getWithRelated(id: string): Promise<{ product?: Product; related: Product[] }> {
    try {
      const result = await apiGet<BackendProductDetail>(`/products/${id}`);
      return {
        product: result?.product ? toProduct(result.product as BackendProduct) : undefined,
        related: (result?.relatedProducts ?? []).map((p) => toProduct(p as BackendProduct)),
      };
    } catch {
      return { product: undefined, related: [] };
    }
  },

  async getByCategory(categoryId: string, limit = 30): Promise<Product[]> {
    try {
      const result = await apiGet<SearchResult>(
        `/products/search?q=_&category=${encodeURIComponent(categoryId)}&limit=${limit}`,
      );
      return (result?.products ?? []).map(toProduct);
    } catch {
      return [];
    }
  },

  async getRelated(product: Product, limit = 8): Promise<Product[]> {
    try {
      const result = await apiGet<BackendProductDetail>(`/products/${product.id}`);
      return (result?.relatedProducts ?? [])
        .slice(0, limit)
        .map((p) => toProduct(p as BackendProduct));
    } catch {
      return [];
    }
  },

  async getBestsellers(limit = 12): Promise<Product[]> {
    try {
      const result = await apiGet<SearchResult>(`/products/search?q=popular&limit=${limit * 2}`);
      const all = (result?.products ?? []).map(toProduct);
      const best = all.filter((p) => p.best);
      return (best.length >= limit ? best : all).slice(0, limit);
    } catch {
      return [];
    }
  },

  async getFlashDeals(limit = 12): Promise<Product[]> {
    try {
      const result = await apiGet<SearchResult>(`/products/search?q=offer&limit=${limit * 2}`);
      return (result?.products ?? [])
        .map(toProduct)
        .filter((p) => p.discount > 0)
        .sort((a, b) => b.discount - a.discount)
        .slice(0, limit);
    } catch {
      return [];
    }
  },

  async search(query: string): Promise<Product[]> {
    const q = query.trim();
    if (q.length < 2) return [];
    try {
      const result = await apiGet<SearchResult>(
        `/products/search?q=${encodeURIComponent(q)}&limit=50`,
      );
      return (result?.products ?? []).map(toProduct);
    } catch {
      return [];
    }
  },

  async getCategories(): Promise<Category[]> {
    try {
      const result = await apiGet<BackendCategory[]>("/categories");
      return (result ?? []).map(toCategory);
    } catch {
      return [];
    }
  },

  async getCategoryById(id: string): Promise<Category | undefined> {
    try {
      const result = await apiGet<BackendCategory>(`/categories/${id}`);
      return result ? toCategory(result) : undefined;
    } catch {
      return undefined;
    }
  },
};
