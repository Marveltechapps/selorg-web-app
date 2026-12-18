import type { HomeBanner } from "@/services/homeService";

const sub = (category: string, subcategory: string) => `/category/${category}/sub/${subcategory}`;

/** Fallback targets for CMS banners saved without a redirect (`redirectType: "none"`). */
const BY_BANNER_ID: Record<string, string> = {
  "Ban-052": "/search?q=Moringa",
  "Ban-053": sub("dry-fruits-seeds", "dry-fruits-nuts"),
  "Ban-054": sub("dry-powder-mix", "fruits-mix"),
  "Ban-055": sub("millet-mandi", "millet-noodles-pasta"),
  "Ban-056": sub("dry-fruits-seeds", "seeds"),
  "Ban-057": sub("millet-mandi", "raw-millets"),
  "Ban-058": sub("dry-powder-mix", "herbs-mix"),
};

/** Builder-created banners have no bannerId, so match on the uploaded image file. */
const BY_IMAGE_FILE: Record<string, string> = {
  "1792066451016-747b156b.webp": "/search?q=Moringa",
  "1790663887198-b4f91e56.webp": sub("vegetables", "native-vegetables"),
  "1790665594489-406ec1bb.webp": sub("groceries-kitchen", "honey"),
  "1790667036299-8a0a237e.webp": sub("fruits", "premium-fruits"),
  "1790667068708-bba38044.webp": sub("fruits", "highly-nutritious-fruits"),
  "freshly-picked.png": sub("fruits", "premium-fruits"),
  "fresh-produce.png": sub("fruits", "highly-nutritious-fruits"),
};

const BY_TITLE: Record<string, string> = {
  "hero banner": sub("fruits", "highly-nutritious-fruits"),
  "moringa banner": "/search?q=Moringa",
  moringa: "/search?q=Moringa",
  "honey banner": sub("groceries-kitchen", "honey"),
  "tini tummies": sub("dry-fruits-seeds", "dry-fruits-nuts"),
  "toddler treats": sub("millet-mandi", "millet-noodles-pasta"),
  "women wellness": sub("dry-fruits-seeds", "seeds"),
  adults: sub("millet-mandi", "raw-millets"),
  "golden age": sub("dry-powder-mix", "herbs-mix"),
};

function imageFile(b: HomeBanner): string {
  const url = (b.imageUrl || b.bannerImageUrl || "").trim();
  return url.split("?")[0]!.split("/").pop() ?? "";
}

export function bannerHref(b: HomeBanner): string {
  if (b.link) return b.link;
  const value = b.redirectValue?.trim();
  if (value) {
    if (b.redirectType === "subcategory" && value.includes("/")) {
      const [category, subcategory] = value.split("/");
      if (category && subcategory) return sub(category, subcategory);
    }
    if (b.redirectType === "category") return `/category/${value}`;
    if (b.redirectType === "product") return `/product/${value}`;
    if (b.redirectType === "url" && value.startsWith("/")) return value;
  }
  return (
    (b.bannerId && BY_BANNER_ID[b.bannerId]) ||
    BY_IMAGE_FILE[imageFile(b)] ||
    BY_TITLE[(b.title || "").trim().toLowerCase()] ||
    "/offers"
  );
}
