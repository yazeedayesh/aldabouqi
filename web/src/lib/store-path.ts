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
