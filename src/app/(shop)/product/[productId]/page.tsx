import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CATEGORIES, PRODUCTS } from "@/lib/data/catalog";
import { getProductById, getRelatedProducts } from "@/lib/products";
import { ProductClient } from "./ProductClient";

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ productId: p.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ productId: string }>;
}): Promise<Metadata> {
  const { productId } = await params;
  const product = getProductById(productId);
  return { title: product ? product.name : "Product" };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;
  const product = getProductById(productId);
  if (!product) notFound();

  const category = CATEGORIES.find((c) => c.id === product.cat);
  if (!category) notFound();

  const related = getRelatedProducts(product, 8);

  return <ProductClient product={product} category={category} related={related} />;
}
