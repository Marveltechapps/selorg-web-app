import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CATEGORIES } from "@/lib/data/catalog";
import { getProductsByCategory } from "@/lib/products";
import { CategoryClient } from "./CategoryClient";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ categoryId: c.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ categoryId: string }>;
}): Promise<Metadata> {
  const { categoryId } = await params;
  const category = CATEGORIES.find((c) => c.id === categoryId);
  return { title: category ? category.name : "Category" };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ categoryId: string }>;
}) {
  const { categoryId } = await params;
  const category = CATEGORIES.find((c) => c.id === categoryId);
  if (!category) notFound();

  const products = getProductsByCategory(category.id);

  return <CategoryClient category={category} products={products} />;
}
