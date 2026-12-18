import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SERVING_STORE_COOKIE } from "@/lib/servingStore";
import { notFound } from "next/navigation";
import { ApiError } from "@/services/api";
import { categoryService, type CategorySubcategory } from "@/services/categoryService";
import type { Category } from "@/types";
import { CategoryClient } from "../CategoryClient";

/** Always hit the live catalog — never serve a stale static 404 from a prior build. */
export const dynamic = "force-dynamic";

/**
 * Single optional catch-all under `/category/*` (not a child of `[categoryId]`).
 * Nested `category/[categoryId]/sub/...` routes are dropped by Turbopack inside
 * route groups — this shape keeps both category and subcategory URLs working:
 *   /category/groceries-kitchen
 *   /category/groceries-kitchen/sub/whole-spices
 */
function parseSegments(segments: string[] | undefined): {
  categoryId: string;
  subcategorySlug?: string;
} | null {
  if (!segments?.length) return null;
  const [categoryId, maybeSub, subcategorySlug, ...rest] = segments;
  if (!categoryId || rest.length > 0) return null;
  if (maybeSub === undefined) return { categoryId };
  if (maybeSub === "sub" && subcategorySlug) return { categoryId, subcategorySlug };
  return null;
}

/**
 * Mirrors the backend matcher in `getCategoryProductsBySlug` (`?subcategory=`):
 * exact slug, else the slug de-dashed into a name (a numeric `-2` suffix from
 * historical re-imports is stripped before comparing names).
 */
function matchSubcategory(
  subcategories: CategorySubcategory[],
  segment: string,
): CategorySubcategory | undefined {
  const needle = segment.trim().toLowerCase();
  const exact = subcategories.find((s) => s.slug.toLowerCase() === needle);
  if (exact) return exact;
  const asName = needle.replace(/-\d+$/, "").replace(/-/g, " ").replace(/\s+/g, " ").trim();
  return subcategories.find((s) => s.name.trim().toLowerCase().replace(/\s+/g, " ") === asName);
}

async function loadCategory(categoryId: string, subcategory?: string) {
  try {
    const storeId = (await cookies()).get(SERVING_STORE_COOKIE)?.value;
    return await categoryService.getBySlug(categoryId, {
      storeId,
      subcategory,
      limit: 50,
      sort: "sortOrder",
    });
  } catch (err) {
    // Genuine missing slug → 404. Network / 5xx must not look like "not found".
    if (err instanceof ApiError && err.status === 404) return undefined;
    console.error(
      `[category/${categoryId}${subcategory ? `/sub/${subcategory}` : ""}] getBySlug failed:`,
      err,
    );
    throw err;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ segments?: string[] }>;
}): Promise<Metadata> {
  const parsed = parseSegments((await params).segments);
  if (!parsed) return { title: "Category" };
  const data = await loadCategory(parsed.categoryId, parsed.subcategorySlug).catch(() => undefined);
  if (!data) return { title: "Category" };
  if (parsed.subcategorySlug) {
    const sub = matchSubcategory(data.subcategories, parsed.subcategorySlug);
    return { title: sub ? `${sub.name} — ${data.category.name}` : "Subcategory" };
  }
  return { title: data.category.name };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ segments?: string[] }>;
}) {
  const parsed = parseSegments((await params).segments);
  if (!parsed) notFound();

  const { categoryId, subcategorySlug } = parsed;
  const data = await loadCategory(categoryId, subcategorySlug);
  if (!data) notFound();

  // Unknown subcategory segment is a 404 — never silently show the whole category.
  const subcategory = subcategorySlug
    ? matchSubcategory(data.subcategories, subcategorySlug)
    : null;
  if (subcategorySlug && !subcategory) notFound();

  const category: Category = {
    id: data.category.id,
    slug: data.category.slug,
    name: data.category.name,
    photoId: 0,
    bg: "#eef4e6",
    subs: data.subcategories.map((s) => s.name),
    photo: data.category.bannerImage || data.category.imageUrl || "",
  };

  return (
    <CategoryClient
      category={category}
      products={data.products}
      subcategories={data.subcategories}
      pagination={data.pagination}
      filterCounts={data.filterCounts}
      subcategory={subcategory}
    />
  );
}
