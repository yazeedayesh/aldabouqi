import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ChevronLeft, Phone, ShieldCheck, ShoppingCart, Truck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getCachedCategories, getCachedProductBySlug, getCachedProducts } from "@/lib/store-data";
import { getCachedContactNumbers, getDefaultContactNumber, getStoreWhatsAppNumber } from "@/lib/business";
import { Button } from "@/components/ui/button";
import { ProductGallery } from "@/components/store/product-gallery";
import { ProductWhatsAppCta } from "@/components/store/product-whatsapp-cta";
import { InterestToggleButton } from "@/components/store/interest-toggle-button";
import { ProductCard } from "@/components/store/product-card";
import { ProductJsonLd, BreadcrumbJsonLd } from "@/components/seo/json-ld";
import { buildMetadata } from "@/lib/seo";
import { BUSINESS } from "@/lib/constants";
import { conditionBarCount, conditionLabels, conditionExplainer } from "@/lib/condition-content";
import type { StoreListingProduct } from "@/lib/store-data";
import type { Locale } from "@/i18n/routing";

export const revalidate = 3600;

// A product's complementary category for the "بتلبق معها" rail (brief
// §2.4): its first 2 items come from here (when it has any), the rest
// backfill from the product's own category. Categories with no natural
// complement (dining-tables, appliances, bedrooms-no-wardrobe, other,
// electronics) are absent here and so fill entirely from their own
// category — "offices" maps to itself, which has the same effect.
const relatedComplementCategory: Partial<Record<string, string>> = {
  salons: "other",
  bedrooms: "other",
  offices: "offices",
};

/** Hides a spec whose value is still the design's bracketed placeholder
 * text (brief §2.4: "النص بين الأقواس ... ممنوع يطلع للزبون") — e.g.
 * "[الطول × العمق × الارتفاع]" before a real measurement is filled in. */
function isPlaceholderSpecValue(value: string) {
  return value.includes("[") || value.includes("]");
}

export async function generateMetadata({ params }: PageProps<"/[locale]/store/[category]/[slug]">) {
  const { locale, category, slug } = await params;
  const product = await getCachedProductBySlug(slug).catch(() => null);
  if (!product || product.category !== category) return {};

  const title = locale === "en" ? product.titleEn : product.titleAr;
  const description = locale === "en" ? product.descriptionEn : product.descriptionAr;
  // The shortened titles from the brief's data cleanup (§3.1) dropped the
  // word "مستعمل" ("used") that used to carry the "used furniture" keyword
  // in the <title> — re-added here explicitly instead, split by whether
  // this is an appliance or a furniture piece.
  const usedKindAr = product.category === "appliances" ? "أجهزة مستعملة" : "أثاث مستعمل للبيع في عمّان";
  // Price appended only when known — "price on request" is never spelled out
  // in the <title> itself (brief §10.2).
  const pageTitle =
    locale === "en"
      ? product.price != null
        ? `${title}, Used, for Sale in Amman - ${product.price} JOD | Aldabouqi`
        : `${title}, Used, for Sale in Amman | Aldabouqi`
      : product.price != null
        ? `${title}، ${usedKindAr} - ${product.price} د.أ | الدابوقي`
        : `${title}، ${usedKindAr} | الدابوقي`;

  return buildMetadata({
    title: pageTitle,
    description,
    path: `/store/${category}/${slug}`,
    locale: locale as Locale,
    ogImage: product.images[0]?.url,
  });
}

export default async function ProductDetailPage({
  params,
}: PageProps<"/[locale]/store/[category]/[slug]">) {
  const { locale, category, slug } = await params;
  setRequestLocale(locale);
  const loc = locale as Locale;

  const product = await getCachedProductBySlug(slug);
  // A product under the wrong category in the URL 404s instead of rendering
  // normally — letting it through would give every product two indexable
  // URLs (its real category and any other slug someone types), which is
  // duplicate content, not a convenience. A "draft" product 404s too
  // ("ما انعرض أبدًا") but "hidden" deliberately does NOT — its direct URL
  // keeps working, it's just excluded from listings (admin v2 brief,
  // 2026-09-08: "بتضل موجودة وما بتنكسر روابطها").
  if (!product || product.visibility === "draft" || product.category !== category) notFound();

  const [categories, relatedPool, contactNumberRows, defaultNumber, storeWhatsapp] = await Promise.all([
    getCachedCategories(),
    getCachedProducts(),
    // Per-product contact overrides are a nice-to-have, not load-bearing —
    // the resolution chain below already falls back to site-wide defaults,
    // so a DB hiccup here must never take the whole product page down with
    // it (brief §4).
    getCachedContactNumbers().catch(() => []),
    getDefaultContactNumber(),
    getStoreWhatsAppNumber(),
  ]);

  const categoryRow = categories.find((c) => c.slug === category);

  // "بتلبق معها" (brief §2.4): first 2 from the complementary category (if
  // any), the rest backfilled from this product's own category — newest
  // first in both pools, deduped, capped at 4 total.
  const byNewest = (a: StoreListingProduct, b: StoreListingProduct) =>
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  const complementSlug = relatedComplementCategory[category];
  const complementPool =
    complementSlug && complementSlug !== category
      ? relatedPool.filter((p) => p.category === complementSlug && p.status === "available").sort(byNewest).slice(0, 2)
      : [];
  const samePool = relatedPool
    .filter((p) => p.category === category && p.status === "available" && p.id !== product.id)
    .sort(byNewest);
  const relatedProducts = [
    ...complementPool,
    ...samePool.filter((p) => !complementPool.some((c) => c.id === p.id)),
  ].slice(0, 4);

  const whatsappNumber = product.whatsappContactNumberId
    ? contactNumberRows.find((n) => n.id === product.whatsappContactNumberId)
    : undefined;
  const callNumber = product.callContactNumberId
    ? contactNumberRows.find((n) => n.id === product.callContactNumberId)
    : undefined;

  // Resolution order (brief §1.3): WhatsApp -> its own override, else the
  // store's purchase number. Call -> its own override, else the site
  // default, else BUSINESS.phoneE164 — never falls back to the WhatsApp
  // number, so a product's call button can't silently end up dialing the
  // store's WhatsApp-only line.
  const resolvedWhatsapp = whatsappNumber?.phoneE164 ?? storeWhatsapp;
  const resolvedCall = callNumber?.phoneE164 ?? defaultNumber?.phoneE164 ?? BUSINESS.phoneE164;

  const title = loc === "en" ? product.titleEn : product.titleAr;
  const description = loc === "en" ? product.descriptionEn : product.descriptionAr;
  const categoryLabel = categoryRow ? (loc === "en" ? categoryRow.nameEn : categoryRow.nameAr) : category;
  const isAvailable = product.status === "available";
  const isSold = product.status === "sold";
  const productPath = `/store/${category}/${slug}`;

  const content = {
    ar: {
      storeLabel: "المتجر",
      priceOnRequest: "السعر عند التواصل",
      negotiable: "السعر قابل للتفاوض",
      reserved: "محجوزة",
      sold: "تم البيع",
      whatsappCta: "اسأل عنها واتساب",
      call: "اتصل الآن",
      cod: "اطلبها بالدفع عند الاستلام",
      trustPreviewTitle: "عاينها ببلاش",
      trustPreviewBody: "بتشوف القطعة وبتتأكد منها قبل ما تدفع.",
      trustCodTitle: "ادفع عند الاستلام",
      trustCodBody: "بتدفع لما توصلك القطعة، مش قبل.",
      trustDeliveryTitle: "منوصلها لباب بيتك",
      trustDeliveryBody: "توصيل لجميع مناطق عمّان، وللمحافظات حسب المنطقة.",
      zoomHint: "اضغط للتكبير",
      noPhotoYet: "الصورة قيد الإضافة",
      relatedTitle: "بتلبق معها",
      relatedCta: `كل ${categoryLabel}`,
    },
    en: {
      storeLabel: "Store",
      priceOnRequest: "Price on request",
      negotiable: "Price is negotiable",
      reserved: "Reserved",
      sold: "Sold",
      whatsappCta: "Ask on WhatsApp",
      call: "Call now",
      cod: "Order (Cash on Delivery)",
      trustPreviewTitle: "Preview for free",
      trustPreviewBody: "See the piece and make sure before you pay.",
      trustCodTitle: "Pay on delivery",
      trustCodBody: "You pay when the piece arrives, not before.",
      trustDeliveryTitle: "We'll deliver it to your door",
      trustDeliveryBody: "Delivery across every area of Amman, and to other governorates depending on the area.",
      zoomHint: "Click to zoom",
      noPhotoYet: "Photo coming soon",
      relatedTitle: "Goes well with it",
      relatedCta: `All ${categoryLabel}`,
    },
  }[loc];

  const visibleSpecs = product.specs.filter((s) => !isPlaceholderSpecValue(s.valueAr) && !isPlaceholderSpecValue(s.valueEn));

  return (
    <>
      <ProductJsonLd
        name={title}
        description={description}
        images={product.images.map((img) => img.url)}
        price={product.price}
        status={product.status}
        path={productPath}
      />
      <BreadcrumbJsonLd
        items={[
          { name: content.storeLabel, path: "/store" },
          { name: categoryLabel, path: `/store/${category}` },
          { name: title, path: productPath },
        ]}
      />
      {/* Breadcrumb + the card's own single H1 — replaces PageHero (brief
          §2.4: the page used to render two H1s, PageHero's and the
          card's). */}
      <nav aria-label="breadcrumb" className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-12">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <li>
            <Link href="/store" className="hover:text-primary">
              {content.storeLabel}
            </Link>
          </li>
          <li className="flex items-center gap-1.5">
            <ChevronLeft className="size-3.5 rtl:rotate-0 ltr:rotate-180" />
            <Link href={`/store/${category}`} className="hover:text-primary">
              {categoryLabel}
            </Link>
          </li>
          <li className="flex items-center gap-1.5">
            <ChevronLeft className="size-3.5 rtl:rotate-0 ltr:rotate-180" />
            <span>{title}</span>
          </li>
        </ol>
      </nav>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 pt-4 pb-0 sm:px-6 lg:grid-cols-[minmax(0,1fr)_452px] lg:px-12">
        <ProductGallery
          images={product.images}
          title={title}
          conditionLabel={conditionLabels[loc][product.condition]}
          zoomHint={content.zoomHint}
          noPhotoLabel={content.noPhotoYet}
          categorySlug={product.category}
        />

        <div className="flex flex-col gap-3.5">
          <div className="rounded-[22px] border border-border bg-card p-6 lg:p-[26px]">
            <h1 className="font-heading mb-3.5 text-2xl leading-snug font-black lg:text-[28px]">{title}</h1>

            <div className="mb-5 flex flex-wrap items-baseline gap-2 border-b border-border pb-5">
              {product.price ? (
                <>
                  <span className="font-heading text-4xl font-black text-ink lg:text-[40px]">{product.price}</span>
                  <span className="text-base font-semibold text-muted-foreground">{loc === "en" ? "JOD" : "د.أ"}</span>
                  {product.negotiable && (
                    <span className="ms-auto text-[12.5px] text-muted-foreground">{content.negotiable}</span>
                  )}
                </>
              ) : (
                <span className="font-heading text-2xl font-black text-primary-dark">{content.priceOnRequest}</span>
              )}
              {!isSold && product.status === "reserved" && (
                <span className="ms-auto text-[12.5px] font-semibold text-muted-foreground">{content.reserved}</span>
              )}
              {isSold && <span className="ms-auto text-[12.5px] font-semibold text-muted-foreground">{content.sold}</span>}
            </div>

            {/* صندوق شرح الحالة (brief §2.4) — single condition, matching the reference's inline card box. */}
            <div className="mb-5 flex items-start gap-3.5 rounded-2xl bg-accent p-3.5">
              <span className="inline-flex shrink-0 items-center gap-[3px] pt-[3px]" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={
                      "h-[6px] w-[15px] rounded-full " +
                      (i < conditionBarCount[product.condition] ? "bg-primary-dark" : "bg-border")
                    }
                  />
                ))}
              </span>
              <p className="text-[14px]">
                <strong className="font-bold">{conditionLabels[loc][product.condition]}: </strong>
                {conditionExplainer[loc][product.condition]}
              </p>
            </div>

            {/* Inline CTA row is desktop-only — mobile gets a fixed bottom
                action bar instead (site owner rule, 2026-09-07), matching
                the reference's mobile layout which has no inline CTAs at
                all in the details flow. */}
            <div className="hidden flex-col gap-2.5 lg:flex">
              <ProductWhatsAppCta
                productId={product.id}
                productTitleAr={product.titleAr}
                message={loc === "en" ? `Hi, I'm interested in: ${title}` : `مرحباً، بدي أستفسر عن: ${title}`}
                label={content.whatsappCta}
                whatsappPhoneE164={resolvedWhatsapp}
                className="h-[54px] w-full text-[16.5px] font-extrabold"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  size="lg"
                  variant="outline"
                  className="h-12 rounded-full border-[1.5px] border-ink text-[14.5px] font-bold"
                  nativeButton={false}
                  render={<a href={`tel:${resolvedCall}`} aria-label={content.call} />}
                >
                  <Phone className="size-[18px]" strokeWidth={1.7} />
                  {content.call}
                </Button>
                <InterestToggleButton
                  variant="button"
                  slug={product.slug}
                  categorySlug={product.category}
                  titleAr={product.titleAr}
                  titleEn={product.titleEn}
                  locale={loc}
                />
              </div>
              {isAvailable && product.price != null && (
                <Link
                  href={`/store/checkout?product=${product.slug}`}
                  className="text-center text-sm font-semibold text-foreground hover:text-primary"
                >
                  {content.cod}
                </Link>
              )}
            </div>

            {visibleSpecs.length > 0 && (
              <div className="mt-6 flex flex-col border-t border-border pt-1">
                {visibleSpecs.map((spec, i) => (
                  <div key={i} className="flex justify-between border-t border-border py-3 text-[14.5px] first:border-t-0">
                    <span className="text-muted-foreground">{loc === "en" ? spec.labelEn : spec.labelAr}</span>
                    <span className="font-semibold">{loc === "en" ? spec.valueEn : spec.valueAr}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Not in the reference design, but kept for SEO (brief §2.4). */}
            <p className="mt-5 border-t border-border pt-5 text-[13.5px] leading-relaxed text-muted-foreground">{description}</p>
          </div>
        </div>
      </section>

      {/* mint strip (brief §2.4) — COD only listed when it's actually offered for this product. */}
      <section className="mt-10 bg-mint py-12">
        <div className="mx-auto grid max-w-6xl gap-7 px-4 sm:grid-cols-3 sm:px-6 lg:px-12">
          <TrustRow icon={<ShieldCheck className="size-6" strokeWidth={1.8} />} title={content.trustPreviewTitle} body={content.trustPreviewBody} />
          {isAvailable && product.price != null && (
            <TrustRow icon={<ShoppingCart className="size-6" strokeWidth={1.8} />} title={content.trustCodTitle} body={content.trustCodBody} />
          )}
          <TrustRow icon={<Truck className="size-6" strokeWidth={1.8} />} title={content.trustDeliveryTitle} body={content.trustDeliveryBody} />
        </div>
      </section>

      {relatedProducts.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-11 pb-14 sm:px-6 lg:px-12">
          <div className="mb-5 flex items-center justify-between">
            <p className="font-heading text-2xl font-black">{content.relatedTitle}</p>
            <Button
              variant="outline"
              className="h-10 rounded-full border-[1.5px] border-ink px-[18px] text-sm font-bold"
              nativeButton={false}
              render={<Link href={`/store/${category}`} />}
            >
              {content.relatedCta}
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
            {relatedProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                locale={loc}
                noPhotoLabel={content.noPhotoYet}
                priceOnRequestLabel={content.priceOnRequest}
                whatsappPhoneE164={storeWhatsapp}
              />
            ))}
          </div>
        </section>
      )}

      {/* Fixed bottom action bar, mobile only — the reference's mobile
          layout has no inline CTAs in the details flow at all, just this
          bar. The spacer div keeps it from covering the last bit of page
          content underneath it. */}
      <div className="h-[84px] lg:hidden" aria-hidden />
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-2.5 border-t border-border bg-background px-4 py-3 lg:hidden">
        <ProductWhatsAppCta
          productId={product.id}
          productTitleAr={product.titleAr}
          message={loc === "en" ? `Hi, I'm interested in: ${title}` : `مرحباً، بدي أستفسر عن: ${title}`}
          label={content.whatsappCta}
          whatsappPhoneE164={resolvedWhatsapp}
          className="h-[54px] flex-1 text-base font-extrabold"
        />
        <a
          href={`tel:${resolvedCall}`}
          aria-label={content.call}
          className="flex size-[54px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink"
        >
          <Phone className="size-[21px]" strokeWidth={1.7} />
        </a>
      </div>
    </>
  );
}

function TrustRow({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="flex items-start gap-4">
      <span className="shrink-0 pt-0.5 text-primary-dark">{icon}</span>
      <div>
        <h3 className="font-heading text-[19px] font-extrabold">{title}</h3>
        <p className="text-[15px] text-primary-dark/85">{body}</p>
      </div>
    </div>
  );
}
