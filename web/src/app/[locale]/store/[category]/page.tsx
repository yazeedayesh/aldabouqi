import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ChevronLeft } from "lucide-react";
import { Link, permanentRedirect } from "@/i18n/navigation";
import { getCachedCategories, getCachedProducts } from "@/lib/store-data";
import { PageHero } from "@/components/layout/page-hero";
import { CategoryStrip, type CategoryStripItem } from "@/components/store/category-strip";
import { StorePageContent } from "@/components/store/store-page-content";
import { StoreUnavailable } from "@/components/store/store-unavailable";
import { FaqSection } from "@/components/sections/faq-section";
import { BreadcrumbJsonLd, FaqJsonLd, JsonLd } from "@/components/seo/json-ld";
import { buildMetadata } from "@/lib/seo";
import { categoryContent } from "@/lib/category-content";
import { SITE_URL } from "@/lib/constants";
import { getStoreWhatsAppNumber } from "@/lib/business";
import { formatItemCount } from "@/lib/format-count";
import { representativeImage } from "@/lib/store-representative";
import type { Locale } from "@/i18n/routing";

export const revalidate = 3600;

/**
 * Real indexed category landing page — /store/{category} — replacing
 * /store?category={slug} as the canonical, rankable URL for each of the 8
 * categories (site-owner follow-up, 2026-09-05: "8 صفحات هبوط قابلة
 * للترتيب"). /store itself still shows everything with chips linking here.
 *
 * This single dynamic segment does double duty: if the URL value is a real
 * category slug, this renders the category listing. If it isn't, it falls
 * back to the legacy behavior this route used to have exclusively — a
 * product used to live at /store/{slug} (one segment) before moving to
 * /store/{category}/{slug}; a non-category value here is looked up as that
 * old product slug and permanently redirected into its real path. Neither
 * lookup matching means the URL is genuinely nothing → 404. The folder is
 * named [category] (not [slug]) because Next.js requires sibling dynamic
 * segments at the same tree position — this route and .../[category]/
 * [slug] below it — to share one param name.
 */

const content = {
  ar: {
    priceOnRequest: "السعر عند التواصل",
    noPhotoYet: "الصورة قيد الإضافة",
    notifyLabel: "خبّرني لما توصل",
    allCategories: "كل الأقسام",
    allPrices: "كل الأسعار",
    under150: "تحت 150",
    price150To400: "150 إلى 400",
    over400: "فوق 400",
    excellentOnly: "حالة ممتازة بس",
    includeSold: "مع المباع",
    sellTitle: "عندك عفش بدك تبيعه؟",
    sellBody: "ابعت الصور على واتساب، ومنعطيك سعر. الدفع نقدي بنفس الزيارة والنقل علينا.",
    sellCta: "ابعت صور أثاثك",
    sellMessage: "مرحباً، بدي أبيع أثاثي المستعمل",
    notFoundTitle: "ما لقيت طلبك؟",
    notFoundBody: "قلّنا شو بدك، ومنخبرك أول ما توصل قطعة مناسبة.",
    notFoundCta: "اطلبها منا",
    emptyResultsTitle: "ما في إشي مطابق هلأ",
    sortLabel: "ترتيب حسب",
    sortOptions: [
      { value: "newest" as const, label: "الأحدث" },
      { value: "cheapest" as const, label: "الأرخص" },
      { value: "priciest" as const, label: "الأغلى" },
    ],
    storeLabel: "المتجر",
    faqTitle: "أسئلة شائعة",
  },
  en: {
    priceOnRequest: "Price on request",
    noPhotoYet: "Photo coming soon",
    notifyLabel: "Notify me",
    allCategories: "All Categories",
    allPrices: "All prices",
    under150: "Under 150",
    price150To400: "150 to 400",
    over400: "Over 400",
    excellentOnly: "Excellent condition only",
    includeSold: "Include sold",
    sellTitle: "Have furniture to sell?",
    sellBody: "Send the photos on WhatsApp and we'll give you a price. Cash on the same visit, we handle the pickup.",
    sellCta: "Send Your Furniture Photos",
    sellMessage: "Hi, I'd like to sell my used furniture",
    notFoundTitle: "Didn't find it?",
    notFoundBody: "Tell us what you need and we'll message you once a matching piece arrives.",
    notFoundCta: "Tell us",
    emptyResultsTitle: "Nothing matches right now",
    sortLabel: "Sort by",
    sortOptions: [
      { value: "newest" as const, label: "Newest" },
      { value: "cheapest" as const, label: "Cheapest" },
      { value: "priciest" as const, label: "Most Expensive" },
    ],
    storeLabel: "Store",
    faqTitle: "Frequently Asked Questions",
  },
} as const;

export async function generateStaticParams() {
  // Must never throw: an unreachable DB with a cold cache (first-ever
  // build, or a build kicked off during an outage) would otherwise fail
  // the entire build/deploy rather than just this route's pre-rendering.
  // dynamicParams defaults to true, so every real category still renders
  // on-demand the first time it's actually requested (by then the cache
  // may be warm, or the page's own try/catch + the middleware health gate
  // take over).
  const rows = await getCachedCategories().catch(() => []);
  return rows.map((row) => ({ category: row.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/store/[category]">) {
  const { locale, category: slug } = await params;
  const categories = await getCachedCategories().catch(() => []);
  const categoryRow = categories.find((c) => c.slug === slug);
  if (!categoryRow) return {};

  const name = locale === "en" ? categoryRow.nameEn : categoryRow.nameAr;
  const title =
    locale === "en"
      ? `Used ${name} for Sale | Store - Aldabouqi Used Furniture`
      : `${name} مستعملة للبيع | المتجر - شركة الدابوقي`;
  const description =
    locale === "en"
      ? `Browse used ${name.toLowerCase()} currently available from Aldabouqi in Amman at fair prices, with delivery across Jordan.`
      : `تصفح ${name} المستعملة المتوفرة لدى الدابوقي حالياً في عمان بأسعار مناسبة، مع توصيل لجميع مناطق الأردن.`;

  return buildMetadata({ title, description, path: `/store/${slug}`, locale: locale as Locale });
}

export default async function CategoryPage({
  params,
}: PageProps<"/[locale]/store/[category]">) {
  const { locale, category: slug } = await params;

  let categories, allProducts, storeWhatsapp;
  try {
    [categories, allProducts, storeWhatsapp] = await Promise.all([
      getCachedCategories(),
      getCachedProducts(),
      getStoreWhatsAppNumber(),
    ]);
  } catch {
    // Cold cache + unreachable DB — see /store/page.tsx's matching catch
    // for why this can't 404/redirect-check and just falls back directly.
    setRequestLocale(locale);
    const loc = locale as Locale;
    return (
      <>
        <PageHero title={slug} crumbs={[{ href: `/store/${slug}`, label: slug }]} />
        <StoreUnavailable locale={loc} />
      </>
    );
  }

  const categoryRow = categories.find((c) => c.slug === slug);

  if (!categoryRow) {
    // Not a category — check whether this is an old-shaped product URL
    // (/store/{slug}, pre-brief-§10.1) and redirect it into its real path.
    const product = allProducts.find((p) => p.slug === slug);
    if (product) {
      permanentRedirect({ href: `/store/${product.category}/${product.slug}`, locale });
    }
    notFound();
  }

  setRequestLocale(locale);
  const loc = locale as Locale;
  const c = content[loc];
  const name = locale === "en" ? categoryRow.nameEn : categoryRow.nameAr;
  const extra = categoryContent[categoryRow.slug];
  const canonicalUrl = `${SITE_URL}${locale === "en" ? "/en" : ""}/store/${slug}`;

  // Representative sample for the ItemList JSON-LD only (crawlers, not the
  // interactive grid) — the default-filtered, newest-first, first page of
  // this category. The actual grid gets the full catalog and does its own
  // filtering/sorting/pagination client-side (see StorePageContent).
  const jsonLdProducts = allProducts
    .filter((p) => p.category === categoryRow.slug && p.status === "available")
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 12);

  const faq = extra ? (locale === "en" ? extra.faqEn : extra.faqAr) : [];

  const visibleCategories = categories.filter((cat) => !cat.hidden).sort((a, b) => a.sortOrder - b.sortOrder);
  const availableProducts = allProducts.filter((p) => p.status === "available");
  const categoryStripItems: CategoryStripItem[] = [
    {
      slug: "all",
      href: "/store",
      name: c.allCategories,
      count: availableProducts.length,
      countLabel: formatItemCount(availableProducts.length, loc),
      image: representativeImage(allProducts),
    },
    ...visibleCategories.map((cat) => {
      const inCategory = allProducts.filter((p) => p.category === cat.slug);
      const availableCount = inCategory.filter((p) => p.status === "available").length;
      return {
        slug: cat.slug,
        href: `/store/${cat.slug}` as const,
        name: loc === "en" ? cat.nameEn : cat.nameAr,
        count: availableCount,
        countLabel: formatItemCount(availableCount, loc),
        image: cat.image ?? representativeImage(inCategory),
      };
    }),
  ];

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: c.storeLabel, path: "/store" },
          { name, path: `/store/${slug}` },
        ]}
      />
      {extra && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name,
            url: canonicalUrl,
            description: locale === "en" ? extra.introEn : extra.introAr,
            mainEntity: {
              "@type": "ItemList",
              itemListElement: jsonLdProducts.map((product, i) => ({
                "@type": "ListItem",
                position: i + 1,
                url: `${SITE_URL}${locale === "en" ? "/en" : ""}/store/${categoryRow.slug}/${product.slug}`,
                name: locale === "en" ? product.titleEn : product.titleAr,
              })),
            },
          }}
        />
      )}
      {faq.length > 0 && <FaqJsonLd items={faq} />}

      {/* Breadcrumb + single H1 — replaces PageHero on category pages
          (brief §2.3): the page used to have two H1s between PageHero's
          own title and the grid's own heading. */}
      <div className="mx-auto max-w-7xl px-4 pt-7 sm:px-6 lg:px-12">
        <nav aria-label="breadcrumb">
          <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
            <li>
              <Link href="/store" className="hover:text-primary">
                {c.storeLabel}
              </Link>
            </li>
            <li className="flex items-center gap-1.5">
              <ChevronLeft className="size-3.5 rtl:rotate-0 ltr:rotate-180" />
              <span>{name}</span>
            </li>
          </ol>
        </nav>
        <h1 className="mt-2 font-heading text-3xl font-black sm:text-4xl">{name}</h1>
      </div>

      <div className="pt-6">
        <CategoryStrip
          items={categoryStripItems}
          activeSlug={categoryRow.slug}
          notifyLabel={c.notifyLabel}
        />
      </div>

      {extra && (
        <section className="mx-auto max-w-4xl px-4 pb-2 sm:px-6 lg:px-8">
          <p className="leading-relaxed text-muted-foreground">{locale === "en" ? extra.introEn : extra.introAr}</p>
        </section>
      )}
      <div className="py-14">
        <StorePageContent
          locale={loc}
          activeCategorySlug={categoryRow.slug}
          headingLabel={name}
          categories={visibleCategories.map((cat) => ({ slug: cat.slug, nameAr: cat.nameAr, nameEn: cat.nameEn }))}
          allProducts={allProducts}
          storeWhatsappPhoneE164={storeWhatsapp}
          content={c}
        />
      </div>
      {faq.length > 0 && <FaqSection title={c.faqTitle} items={faq} />}
    </>
  );
}
