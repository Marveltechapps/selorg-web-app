import type { CleanFoodFlags, Product } from "@/types";

export type CleanFoodClaim = keyof CleanFoodFlags;

export const CLEAN_FOOD_CLAIMS: ReadonlyArray<{ key: CleanFoodClaim; label: string }> = [
  { key: "pesticideFree", label: "Pesticide-Free" },
  { key: "fertilizerFree", label: "Fertilizer-Free" },
  { key: "chemicalFree", label: "Chemical-Free" },
  { key: "nonGmo", label: "Non-GMO" },
];

/** Product cards only carry the two shortest claims to stay compact. */
export const CARD_CLAIMS: ReadonlyArray<CleanFoodClaim> = ["pesticideFree", "nonGmo"];

export const BRAND_ONE_LINER = "Avoid poison on your plate.";
export const BRAND_HEADER = "Eat Clean. Live Long. Save the Next Generation.";
export const CLEAN_FOOD_SHORT = CLEAN_FOOD_CLAIMS.map((c) => c.label).join(" • ");

/** Claims backed by this product's master-sheet flags. Never infers or defaults a claim. */
export function productCleanFoodClaims(
  product: Pick<Product, "cleanFood">,
  only?: ReadonlyArray<CleanFoodClaim>,
): CleanFoodClaim[] {
  const flags = product.cleanFood;
  if (!flags) return [];
  return CLEAN_FOOD_CLAIMS.filter(({ key }) => flags[key] === true && (!only || only.includes(key))).map(
    ({ key }) => key,
  );
}

export function claimLabel(key: CleanFoodClaim): string {
  return CLEAN_FOOD_CLAIMS.find((c) => c.key === key)?.label ?? key;
}
