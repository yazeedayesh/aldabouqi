/**
 * Single shared definition of "a store page" — /store and everything under
 * it — used to branch header/nav/floating-action CTAs between the store's
 * purchase WhatsApp number and the site's main one (brief §1.4). Expects a
 * locale-stripped pathname, which is what next-intl's own usePathname()
 * (src/i18n/navigation.ts) already returns.
 */
export function isStorePath(pathname: string): boolean {
  return pathname === "/store" || pathname.startsWith("/store/");
}

/** /store and /store/[category] only — not checkout, not order-confirmation,
 * and not a product detail page (/store/[category]/[slug], two segments) —
 * the grid pages that carry the new sticky "قائمتي" bar (brief §2.2.g),
 * where the older floating InterestBar hides itself. */
export function isStoreListingPath(pathname: string): boolean {
  if (pathname === "/store") return true;
  if (!pathname.startsWith("/store/")) return false;
  const rest = pathname.slice("/store/".length);
  if (rest.includes("/")) return false;
  return rest !== "checkout" && !rest.startsWith("order-confirmation");
}
