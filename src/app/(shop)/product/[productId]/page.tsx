import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { productService } from "@/services/productService";
import { categoryService } from "@/services/categoryService";
import type { Category } from "@/types";
import { ProductClient } from "./ProductClient";

const FALLBACK_CATEGORY: Category = {
  id: "",
  name: "Category",
  photoId: 0,
  bg: "#eef4e6",
  subs: [],
  photo: "",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ productId: string }>;
}): Promise<Metadata> {
  const { productId } = await params;
  const real = await productService.getById(productId).catch(() => undefined);
  return { title: real ? real.name : "Product" };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;

  // Same rule as the category page: an id the catalog API doesn't know is a 404,
  // not a demo product.
  const real = await productService.getWithRelated(productId).catch(() => ({ product: undefined, related: [] }));
  if (!real.product) notFound();

  const categoryResult = await categoryService.getById(real.product.cat).catch(() => undefined);
  const category = categoryResult?.category ?? { ...FALLBACK_CATEGORY, id: real.product.cat };
  return <ProductClient product={real.product} category={category} related={real.related} />;
}
