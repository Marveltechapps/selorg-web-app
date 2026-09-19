import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ApiError } from "@/services/api";
import { categoryService, type CategorySubcategory } from "@/services/categoryService";
import type { Category } from "@/types";
import { SubcategoryClient } from "./SubcategoryClient";

/** Always hit the live catalog — subcategory content is Master-Sheet driven. */
export const dynamic = "force-dynamic";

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

async function loadSubcategory(categoryId: string, subcategory: string) {
  try {
    return await categoryService.getBySlug(categoryId, {
      subcategory,
      limit: 50,
      sort: "sortOrder",
    });
  } catch (err) {
    // Genuine missing category slug → 404. Network / 5xx must not look like "not found".
    if (err instanceof ApiError && err.status === 404) return undefined;
    console.error(`[category/${categoryId}/sub/${subcategory}] getBySlug failed:`, err);
    throw err;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ categoryId: string; subcategory: string }>;
}): Promise<Metadata> {
  const { categoryId, subcategory } = await params;
  const data = await loadSubcategory(categoryId, subcategory).catch(() => undefined);
  const sub = data ? matchSubcategory(data.subcategories, subcategory) : undefined;
  return { title: sub ? `${sub.name} — ${data!.category.name}` : "Subcategory" };
}

export default async function SubcategoryPage({
  params,
}: {
  params: Promise<{ categoryId: string; subcategory: string }>;
}) {
  const { categoryId, subcategory } = await params;

  const data = await loadSubcategory(categoryId, subcategory);
  if (!data) notFound();

  // An unknown subcategory segment is a 404 — never silently show the whole category.
  const sub = matchSubcategory(data.subcategories, subcategory);
  if (!sub) notFound();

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
    <SubcategoryClient
      category={category}
      subcategory={sub}
      siblings={data.subcategories}
      products={data.products}
      pagination={data.pagination}
    />
  );
}
