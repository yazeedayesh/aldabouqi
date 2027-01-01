"use client";

import { Fragment, useMemo, useState, useSyncExternalStore } from "react";
import { Bell } from "lucide-react";
import { categoryToAskOptionIndex } from "@/components/store/ask-for-it";
import { ProductCard } from "@/components/store/product-card";
import { ProductDetailPanel } from "@/components/store/product-detail-panel";
import { StoreFilterBar } from "@/components/store/store-filter-rail";
import { StoreInterestBar } from "@/components/store/store-interest-bar";
import { StorePagination } from "@/components/store/store-pagination";
import { buildWhatsAppLink } from "@/lib/constants";
import { formatItemCount } from "@/lib/format-count";
import {
  buildStoreQuery,
  buildStoreView,
  mergeStoreFilters,
  parseStoreFilters,
  type CategoryNameLookup,
  type StoreFilters,
  type StoreSort,
} from "@/lib/store-query";
import type { StoreListingProduct } from "@/lib/store-data";

type CategoryRow = { slug: string; nameAr: string; nameEn: string };

// history.pushState/replaceState fire no event of their own, so applyFilters
// dispatches this manually right after writing the URL — that's what lets
// useSyncExternalStore below know a change happened, on top of the real
// popstate event (back/forward, or someone editing the address bar).
const STORE_FILTERS_CHANGED_EVENT = "store-filters-changed";

function subscribeToLocationSearch(callback: () => void) {
  window.addEventListener("popstate", callback);
  window.addEventListener(STORE_FILTERS_CHANGED_EVENT, callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener(STORE_FILTERS_CHANGED_EVENT, callback);
  };
}

function getLocationSearch() {
  return window.location.search;
}

// The server always renders as if there were no query string at all — it
// never reads searchParams (that's what keeps this page static/ISR instead
// of forced-dynamic) — so this is what hydration compares against. Once
// mounted, useSyncExternalStore immediately re-reads the real
// window.location.search below and re-renders with the actual filters —
// the React-sanctioned way to sync with an external, un-ownable source
// like the URL after hydration, instead of a useEffect+setState that lints
// as "set state in effect".
function getServerLocationSearch() {
  return "";
}

type GridItem =
  | { kind: "product"; product: StoreListingProduct; big?: boolean }
  | { kind: "sell-tile" }
  | { kind: "ask-tile"; fullWidth: boolean };

/**
 * Owns all filtering/sorting/pagination state client-side (lib/store-query.ts's
 * buildStoreView, run against the full cached catalog passed in as
 * `allProducts`) instead of the server re-querying per searchParams change —
 * that's what lets /store and /store/[category] stay static/ISR. `filters`
 * is derived from the real URL via useSyncExternalStore (see above) rather
 * than server props, so a shared/bookmarked filtered link (?minPrice=50
 * etc.) takes effect right after hydration.
 */
export function StorePageContent({
  locale,
  activeCategorySlug,
  headingLabel,
  categories,
  allProducts,
  storeWhatsappPhoneE164,
  content,
}: {
  locale: "ar" | "en";
  activeCategorySlug?: string;
  /** "كل القطع" on /store, or the category's own display name on /store/[category] — the grid heading is `{headingLabel}، {count}`. */
  headingLabel: string;
  /** Non-hidden categories only — same scope the old server-side query used. */
  categories: CategoryRow[];
  /** The full published catalog (every category, every status) — see buildStoreView. */
  allProducts: StoreListingProduct[];
  /** Every card's "ask on WhatsApp" button (brief §1.4) — the card has no call action anymore. */
  storeWhatsappPhoneE164: string;
  content: {
    allPrices: string;
    under150: string;
    price150To400: string;
    over400: string;
    excellentOnly: string;
    includeSold: string;
    sortLabel: string;
    sortOptions: readonly { value: StoreSort; label: string }[];
    noPhotoYet: string;
    priceOnRequest: string;
    sellTitle: string;
    sellBody: string;
    sellCta: string;
    sellMessage: string;
    notFoundTitle: string;
    notFoundBody: string;
    notFoundCta: string;
    emptyResultsTitle: string;
  };
}) {
  const [expandedSlug, setExpandedSlug] = useState<string | null>(null);

  function closeExpanded(slug: string) {
    setExpandedSlug(null);
    // Focus returns to the card that opened the panel (brief §2.2.f).
    document.getElementById(`product-image-${slug}`)?.focus();
  }

  const locationSearch = useSyncExternalStore(subscribeToLocationSearch, getLocationSearch, getServerLocationSearch);
  const filters = useMemo(
    () => parseStoreFilters(Object.fromEntries(new URLSearchParams(locationSearch).entries())),
    [locationSearch]
  );

  function applyFilters(overrides: Partial<StoreFilters>) {
    const next = mergeStoreFilters(filters, overrides);
    window.history.replaceState(null, "", window.location.pathname + buildStoreQuery(next));
    window.dispatchEvent(new Event(STORE_FILTERS_CHANGED_EVENT));
  }

  const categoryNames: CategoryNameLookup = useMemo(
    () => new Map(categories.map((c) => [c.slug, { nameAr: c.nameAr, nameEn: c.nameEn }])),
    [categories]
  );

  const view = useMemo(
    () => buildStoreView(allProducts, activeCategorySlug, filters, categoryNames),
    [allProducts, activeCategorySlug, filters, categoryNames]
  );

  // The big first card + "sell to us" grid tile only appear on the
  // unfiltered, unsearched first page of the full /store catalog (brief
  // §2.2.d) — a category page, a later page, or any active filter/search
  // drops both, leaving a plain grid.
  const isStoreRootDefaultView =
    !activeCategorySlug &&
    filters.page === 1 &&
    filters.conditions.length === 0 &&
    filters.minPrice == null &&
    filters.maxPrice == null &&
    !filters.includeSold &&
    !filters.q;

  const gridItems = useMemo((): GridItem[] => {
    const items: GridItem[] = [];
    view.products.forEach((product, i) => {
      items.push({ kind: "product", product, big: isStoreRootDefaultView && i === 0 });
      if (isStoreRootDefaultView && i === 8) items.push({ kind: "sell-tile" });
    });
    items.push({ kind: "ask-tile", fullWidth: view.products.length === 0 });
    return items;
  }, [view.products, isStoreRootDefaultView]);

  // The full "ما لقيت طلبك؟" section only lives on /store itself — from a
  // category page this crosses over there, optionally pre-selecting the
  // matching option for an empty category (brief §2.2.d/i).
  const askHref =
    !activeCategorySlug
      ? "#ask"
      : activeCategorySlug in categoryToAskOptionIndex
        ? `/store?need=${categoryToAskOptionIndex[activeCategorySlug]}#ask`
        : "/store#ask";

  return (
    <div className="px-4 sm:px-6 lg:px-12">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3.5">
        <h2 className="font-heading text-2xl font-black" aria-live="polite">
          {headingLabel}، {formatItemCount(view.totalCount, locale)}
        </h2>
        <StoreFilterBar filters={filters} hasSoldInScope={view.hasSoldInScope} content={content} onApply={applyFilters} />
      </div>

      <div className="grid grid-cols-2 gap-3 [grid-auto-flow:dense] sm:gap-5 lg:grid-cols-4">
        {gridItems.map((item) => {
          if (item.kind === "product") {
            const isExpanded = expandedSlug === item.product.slug;
            return (
              <Fragment key={item.product.id}>
                <ProductCard
                  product={item.product}
                  locale={locale}
                  noPhotoLabel={content.noPhotoYet}
                  priceOnRequestLabel={content.priceOnRequest}
                  whatsappPhoneE164={storeWhatsappPhoneE164}
                  big={item.big}
                  expanded={isExpanded}
                  onExpand={() => setExpandedSlug(isExpanded ? null : item.product.slug)}
                />
                {isExpanded && (
                  <ProductDetailPanel
                    product={item.product}
                    locale={locale}
                    whatsappPhoneE164={storeWhatsappPhoneE164}
                    priceOnRequestLabel={content.priceOnRequest}
                    onClose={() => closeExpanded(item.product.slug)}
                  />
                )}
              </Fragment>
            );
          }
          if (item.kind === "sell-tile") {
            return <SellTile key="sell-tile" content={content} />;
          }
          return <AskTile key="ask-tile" fullWidth={item.fullWidth} href={askHref} content={content} />;
        })}
      </div>

      <StorePagination filters={filters} totalPages={view.totalPages} onApply={applyFilters} />
      <StoreInterestBar locale={locale} allProducts={allProducts} whatsappPhoneE164={storeWhatsappPhoneE164} />
    </div>
  );
}

/** "عندك عفش بدك تبيعه؟" — 2-column grid tile, main contact number (brief §1.4: this is a "sell", not "buy", link). */
function SellTile({ content }: { content: { sellTitle: string; sellBody: string; sellCta: string; sellMessage: string } }) {
  return (
    <div className="col-span-2 flex flex-col items-start justify-center gap-3 rounded-[16px] bg-ink p-6 text-ink-foreground lg:rounded-2xl">
      <h3 className="font-heading text-xl font-extrabold lg:text-2xl">{content.sellTitle}</h3>
      <p className="text-[14.5px] text-ink-foreground/78">{content.sellBody}</p>
      <a
        href={buildWhatsAppLink(content.sellMessage)}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-11 items-center justify-center rounded-full bg-whatsapp px-5 text-sm font-bold text-whatsapp-foreground"
      >
        {content.sellCta}
      </a>
    </div>
  );
}

/** Always the grid's last cell: "ما لقيت طلبك؟" teaser linking to the full #ask section — becomes the full-width empty-results tile when there are no matches at all (brief §2.2.d/g). */
function AskTile({
  fullWidth,
  href,
  content,
}: {
  fullWidth: boolean;
  href: string;
  content: { notFoundTitle: string; notFoundBody: string; notFoundCta: string; emptyResultsTitle: string };
}) {
  return (
    <div
      className={
        (fullWidth ? "col-span-2 lg:col-span-4 " : "") +
        "flex min-h-[220px] flex-col items-start justify-end gap-2.5 rounded-[16px] bg-mint p-5 lg:rounded-2xl"
      }
    >
      <Bell className="mb-auto size-[22px] text-primary-dark" strokeWidth={1.7} />
      <h3 className="font-heading text-lg font-extrabold text-primary-dark">
        {fullWidth ? content.emptyResultsTitle : content.notFoundTitle}
      </h3>
      <p className="text-sm text-primary-dark">{content.notFoundBody}</p>
      <a
        href={href}
        // May carry ?need=, and /store query URLs are blocked in robots.txt.
        rel="nofollow"
        className="flex h-11 items-center justify-center rounded-full bg-ink px-5 text-sm font-bold text-ink-foreground"
      >
        {content.notFoundCta}
      </a>
    </div>
  );
}
