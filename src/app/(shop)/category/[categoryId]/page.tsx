import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categoryService } from "@/services/categoryService";
import type { Category } from "@/types";
import { CategoryClient } from "./CategoryClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ categoryId: string }>;
}): Promise<Metadata> {
  const { categoryId } = await params;
  const real = await categoryService.getBySlug(categoryId).catch(() => undefined);
  return { title: real ? real.category.name : "Category" };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ categoryId: string }>;
}) {
  const { categoryId } = await params;

  // Catalog comes only from `GET /categories/:slug/products`. An unknown slug is
  // a 404, never the demo catalog — rendering seed products at seed prices would
  // let a customer add items the store cannot actually sell.
  const real = await categoryService.getBySlug(categoryId, { limit: 60, sort: "sortOrder" }).catch(() => undefined);
  if (!real) notFound();

  const category: Category = {
    id: real.category.id,
    slug: real.category.slug,
    name: real.category.name,
    photoId: 0,
    bg: "#eef4e6",
    subs: real.subcategories.map((s) => s.name),
    photo: real.category.imageUrl,
  };
  return <CategoryClient category={category} products={real.products} />;
}
