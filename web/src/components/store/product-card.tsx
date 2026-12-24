import { Link } from "@/i18n/navigation";
import { ProductCardImageCarousel } from "@/components/store/product-card-image-carousel";
import { InterestToggleButton } from "@/components/store/interest-toggle-button";
import { ProductWhatsAppCta } from "@/components/store/product-whatsapp-cta";
import { Reveal } from "@/components/ui/reveal";
import { STORE_WHATSAPP } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { StoreListingProduct } from "@/lib/store-data";

// Labels match the redesigned store's condition taxonomy (site owner
// follow-up, 2026-09-07) — DB values (excellent/good/fair) are unchanged,
// only the Arabic display labels for "good" and "fair" moved.
const conditionLabels = {
  ar: { excellent: "ممتازة", good: "جيدة جدًا", fair: "جيدة" },
  en: { excellent: "Excellent", good: "Very Good", fair: "Good" },
} as const;

// Filled bars out of 3 — the same 3-segment condition scale used on the
// product page's explainer (store-v4 mockup's .bars/.b1/.b2/.b3).
const conditionBarCount = { excellent: 3, good: 2, fair: 1 } as const;

const content = {
  ar: { whatsapp: "اسأل عنها", sold: "تم البيع" },
  en: { whatsapp: "Ask", sold: "Sold" },
} as const;

function ConditionBars({ filled }: { filled: number }) {
  return (
    <span className="inline-flex items-center gap-[3px]" aria-hidden>
      {[0, 1, 2].map((i) => (
        <span key={i} className={cn("h-[5px] w-[11px] rounded-full", i < filled ? "bg-primary-dark" : "bg-border")} />
      ))}
    </span>
  );
}

/**
 * The one product card used everywhere a product is listed — /store,
 * /store/[category], the homepage's featured-products section, "related
 * products", and the first/"big" card on /store's own grid — so there's a
 * single place to change how a listing looks (site owner follow-up,
 * 2026-09-05: "استخدم نفس مكوّن بطاقة المنتج، لا تكرر كود"). Matches the
 * store-v4 reference mockup: condition shown as a 3-bar scale + label over
 * the image, the heart toggle at a 44px touch target in the opposite
 * corner, and the "ask on WhatsApp" button always visible in the card's
 * footer row (not hover-revealed, and not paired with a call button — the
 * mockup's card has no call action at all).
 *
 * Two separate <Link>s (image area + title) instead of one link wrapping
 * the whole card — the footer row needs a real <a> (the WhatsApp CTA), and
 * nesting anchors inside an outer anchor is invalid HTML that Next.js's
 * Server Component rules reject outright ("Event handlers cannot be passed
 * to Client Component props") the moment one of them needs an onClick. The
 * image link is aria-hidden so the card's accessible name isn't announced
 * twice.
 */
export function ProductCard({
  product,
  locale,
  delayMs = 0,
  noPhotoLabel,
  priceOnRequestLabel,
  whatsappPhoneE164 = STORE_WHATSAPP.e164,
  big = false,
}: {
  /** Only the listing-grid fields (see lib/store-data.ts's getCachedProducts) — every field used here (images, title, price, condition, status, specs) is present; a full Product row satisfies this too, so the detail page's "related products" can pass one straight through. */
  product: StoreListingProduct;
  locale: "ar" | "en";
  delayMs?: number;
  noPhotoLabel: string;
  priceOnRequestLabel: string;
  /** The card's "ask on WhatsApp" button always uses the store's purchase
   * number (brief §1.4) — this one never takes a per-product override, on
   * the card itself (unlike the product detail page). */
  whatsappPhoneE164?: string;
  /** The grid's first card on /store (page 1, no filter/search) — 2x2 on every breakpoint (brief §2.2.d). */
  big?: boolean;
}) {
  const title = locale === "en" ? product.titleEn : product.titleAr;
  const c = content[locale];
  const isSold = product.status === "sold";
  const orderedImages = [...product.images].sort((a, b) => a.order - b.order);
  const href = `/store/${product.category}/${product.slug}` as const;
  const specsLine = product.specs
    .map((s) => (locale === "en" ? s.valueEn : s.valueAr))
    .filter(Boolean)
    .join(" · ");

  return (
    <Reveal delayMs={delayMs} className={cn(big && "col-span-2 row-span-2")}>
      <div className="group relative flex h-full flex-col overflow-hidden rounded-[16px] border border-border bg-card transition-all lg:rounded-2xl lg:hover:-translate-y-1 lg:hover:shadow-lg">
        <div
          className={cn(
            "relative overflow-hidden bg-secondary",
            big ? "min-h-[240px] flex-1 lg:min-h-[300px]" : "aspect-square lg:aspect-4/3"
          )}
        >
          <ProductCardImageCarousel
            href={href}
            images={orderedImages}
            title={title}
            noPhotoLabel={noPhotoLabel}
            categorySlug={product.category}
          />

          {isSold && <div className="pointer-events-none absolute inset-0 bg-background/68" />}

          <span
            className={
              isSold
                ? "pointer-events-none absolute top-2.5 start-2.5 flex h-[26px] items-center rounded-full bg-ink px-3 text-[11.5px] font-bold text-ink-foreground lg:top-3 lg:start-3"
                : "pointer-events-none absolute top-2.5 start-2.5 flex h-[26px] items-center gap-2 rounded-full border border-border bg-card px-3 text-[11.5px] font-bold lg:top-3 lg:start-3"
            }
          >
            {!isSold && <ConditionBars filled={conditionBarCount[product.condition]} />}
            {isSold ? c.sold : conditionLabels[locale][product.condition]}
          </span>

          {!isSold && (
            <InterestToggleButton
              slug={product.slug}
              categorySlug={product.category}
              titleAr={product.titleAr}
              titleEn={product.titleEn}
              locale={locale}
              className="absolute end-1.5 top-1.5 z-10 size-11 bg-card/90 lg:end-2 lg:top-2"
            />
          )}
        </div>

        <div className={cn("flex flex-1 flex-col p-3.5 lg:p-4", isSold && "opacity-[.62]")}>
          <Link href={href}>
            <h3
              className={cn(
                "font-heading font-bold text-foreground",
                big ? "text-lg lg:text-[22px]" : "text-[15px] lg:text-base"
              )}
            >
              {title}
            </h3>
          </Link>
          {specsLine && <p className="mt-1 line-clamp-1 text-[13px] text-muted-foreground">{specsLine}</p>}

          <div className="mt-auto flex items-center justify-between gap-2 pt-2.5">
            {product.price ? (
              <div className="flex items-baseline gap-1.5">
                <span
                  className={cn(
                    "font-heading font-black",
                    isSold ? "text-muted-foreground line-through" : "text-ink",
                    big ? "text-2xl lg:text-[32px]" : "text-lg lg:text-[22px]"
                  )}
                >
                  {product.price}
                </span>
                <span className="text-[11.5px] font-medium text-muted-foreground">
                  {locale === "en" ? "JOD" : "د.أ"}
                </span>
              </div>
            ) : (
              <p className="font-heading text-[13.5px] font-extrabold text-primary-dark lg:text-base">
                {priceOnRequestLabel}
              </p>
            )}

            {!isSold && (
              <ProductWhatsAppCta
                compact
                productId={product.id}
                productTitleAr={product.titleAr}
                message={locale === "en" ? `Hi, I'm interested in: ${title}` : `مرحباً، بدي أستفسر عن: ${title}`}
                label={c.whatsapp}
                whatsappPhoneE164={whatsappPhoneE164}
              />
            )}
          </div>
        </div>
      </div>
    </Reveal>
  );
}
