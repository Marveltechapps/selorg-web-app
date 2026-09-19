"use client";

import { CategoryClient } from "../../CategoryClient";
import type { CategorySubcategory } from "@/services/categoryService";
import type { Category, Product } from "@/types";

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/** Same listing chrome as the parent category — only the subcategory data changes. */
export function SubcategoryClient({
  category,
  subcategory,
  siblings,
  products,
  pagination,
}: {
  category: Category;
  subcategory: CategorySubcategory;
  siblings: CategorySubcategory[];
  products: Product[];
  pagination: Pagination;
}) {
  return (
    <CategoryClient
      category={category}
      products={products}
      subcategories={siblings}
      pagination={pagination}
      subcategory={subcategory}
    />
  );
}
