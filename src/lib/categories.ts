import type { Category } from "@/types";

/** Route segment for a category — its real slug for API data, `id` on the static demo catalog. */
export function categorySlug(category: Pick<Category, "id" | "slug">): string {
  return category.slug || category.id;
}

export function categoryHref(category: Pick<Category, "id" | "slug">): string {
  return `/category/${encodeURIComponent(categorySlug(category))}`;
}
