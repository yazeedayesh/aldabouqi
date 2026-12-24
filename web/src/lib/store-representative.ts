import type { StoreListingProduct } from "@/lib/store-data";

/** First image (by display order) of the newest available product with at least one photo, within whatever scope the caller already narrowed `products` to (a category, or the whole catalog) — used for the "all" strip tile and any category without its own `categories.image` (brief §2.2.b). `products` is assumed already sorted newest-first (getCachedProducts()'s own order). */
export function representativeImage(products: StoreListingProduct[]): string | undefined {
  const match = products.find((p) => p.status === "available" && p.images.length > 0);
  if (!match) return undefined;
  return [...match.images].sort((a, b) => a.order - b.order)[0]?.url;
}

/**
 * The store hero's featured item (brief §2.2.a): the newest available
 * `salons` product with both an image and a price, falling back to the
 * newest available product overall (any category, image optional) if no
 * such salons piece exists. `products` is assumed already sorted
 * newest-first.
 */
export function pickHeroProduct(products: StoreListingProduct[]): StoreListingProduct | undefined {
  const salonsPick = products.find(
    (p) => p.category === "salons" && p.status === "available" && p.images.length > 0 && p.price != null
  );
  return salonsPick ?? products.find((p) => p.status === "available") ?? products[0];
}
