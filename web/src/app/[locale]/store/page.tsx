import { setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/layout/page-hero";
import { StoreHero } from "@/components/store/store-hero";
import { CategoryStrip, type CategoryStripItem } from "@/components/store/category-strip";
import { StorePageContent } from "@/components/store/store-page-content";
import { BudgetKit } from "@/components/store/budget-kit";
import { AskForIt } from "@/components/store/ask-for-it";
import { StoreUnavailable } from "@/components/store/store-unavailable";
import { buildMetadata } from "@/lib/seo";
import { getCachedCategories, getCachedProducts } from "@/lib/store-data";
import { getStoreWhatsAppNumber } from "@/lib/business";
import { formatItemCount } from "@/lib/format-count";
import { pickHeroProduct, representativeImage } from "@/lib/store-representative";
import { conditionBarCount, conditionExplainer, conditionLabels } from "@/lib/condition-content";
import type { Locale } from "@/i18n/routing";

// Matches the cached catalog's own revalidate window (lib/store-data.ts) —
// this page no longer reads searchParams, so it's static/ISR rather than
// forced-dynamic, and this just governs the HTML shell's own regeneration.
export const revalidate = 3600;

const content = {
  ar: {
    metaTitle: "المتجر | شركة الدابوقي لشراء وبيع الأثاث المستعمل",
    metaDescription: "تصفح قطع الأثاث المستعمل المتوفرة لدى الدابوقي حالياً في عمان — غرف نوم، صالونات، مكاتب، وأجهزة كهربائية بأسعار مناسبة.",
    pageTitle: "المتجر",
    headingLabel: "كل القطع",
    heroTitle: "كل شي لبيتك، مفحوص وسعره واضح",
    heroSubtitle: "أثاث وأجهزة مستعملة بحالة موصوفة بصدق. بتعاينها ببلاش قبل ما تشتري، والتوصيل لكل مناطق عمّان.",
    searchLabel: "دوّر بالمتجر",
    searchPlaceholder: "شو بتدوّر عليه؟",
    searchButtonLabel: "دوّر",
    notifyLabel: "خبّرني لما توصل",
    priceOnRequest: "السعر عند التواصل",
    noPhotoYet: "الصورة قيد الإضافة",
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
    conditionExplainerTitle: "شو يعني «ممتازة»؟",
    sortLabel: "ترتيب حسب",
    sortOptions: [
      { value: "newest" as const, label: "الأحدث" },
      { value: "cheapest" as const, label: "الأرخص" },
      { value: "priciest" as const, label: "الأغلى" },
    ],
  },
  en: {
    metaTitle: "Store | Aldabouqi Used Furniture",
    metaDescription: "Browse the used furniture currently available from Aldabouqi in Amman — bedrooms, salons, offices, and appliances at fair prices.",
    pageTitle: "Store",
    headingLabel: "All items",
    heroTitle: "Everything for your home, inspected and clearly priced",
    heroSubtitle: "Used furniture and appliances, honestly graded. Inspect them free before you buy, with delivery across Amman.",
    searchLabel: "Search the store",
    searchPlaceholder: "What are you looking for?",
    searchButtonLabel: "Search",
    notifyLabel: "Notify me",
    priceOnRequest: "Price on request",
    noPhotoYet: "Photo coming soon",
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
    conditionExplainerTitle: 'What does "Excellent" mean?',
    sortLabel: "Sort by",
    sortOptions: [
      { value: "newest" as const, label: "Newest" },
      { value: "cheapest" as const, label: "Cheapest" },
      { value: "priciest" as const, label: "Most Expensive" },
    ],
  },
} as const;

export async function generateMetadata({ params }: PageProps<"/[locale]/store">) {
  const { locale } = await params;
  const c = content[locale as Locale];
  return buildMetadata({ title: c.metaTitle, description: c.metaDescription, path: "/store", locale: locale as Locale });
}

export default async function StorePage({ params }: PageProps<"/[locale]/store">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = locale as Locale;
  const c = content[loc];

  // No searchParams here by design — filtering/sorting/pagination all run
  // client-side against this cached catalog (see StorePageContent), which
  // is what keeps this page static/ISR instead of forced-dynamic.
  let allProducts, allCategories, storeWhatsapp;
  try {
    [allProducts, allCategories, storeWhatsapp] = await Promise.all([
      getCachedProducts(),
      getCachedCategories(),
      getStoreWhatsAppNumber(),
    ]);
  } catch {
    // Cold cache + unreachable DB — the one case unstable_cache's own
    // stale-while-revalidate behavior can't paper over, since there's no
    // previously-cached value to serve. proxy.ts's store-health gate
    // normally intercepts this with a real 503 before the page even
    // renders; this is the fallback for the rare race where that gate's
    // probe passed moments before this fetch itself failed.
    return (
      <>
        <PageHero title={c.pageTitle} crumbs={[{ href: "/store", label: c.pageTitle }]} />
        <StoreUnavailable locale={loc} />
      </>
    );
  }

  const visibleCategories = allCategories.filter((cat) => !cat.hidden).sort((a, b) => a.sortOrder - b.sortOrder);
  const availableProducts = allProducts.filter((p) => p.status === "available");
  const heroProduct = pickHeroProduct(allProducts);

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
      <StoreHero
        locale={loc}
        title={c.heroTitle}
        subtitle={c.heroSubtitle}
        searchLabel={c.searchLabel}
        searchPlaceholder={c.searchPlaceholder}
        searchButtonLabel={c.searchButtonLabel}
        featured={
          heroProduct && heroProduct.images.length > 0
            ? {
                product: heroProduct,
                title: loc === "en" ? heroProduct.titleEn : heroProduct.titleAr,
                imageUrl: [...heroProduct.images].sort((a, b) => a.order - b.order)[0]?.url ?? "",
                imageAlt: loc === "en" ? heroProduct.titleEn : heroProduct.titleAr,
              }
            : undefined
        }
      />
      <CategoryStrip items={categoryStripItems} activeSlug="all" notifyLabel={c.notifyLabel} />
      <div className="pb-14">
        <StorePageContent
          locale={loc}
          headingLabel={c.headingLabel}
          categories={visibleCategories.map((cat) => ({ slug: cat.slug, nameAr: cat.nameAr, nameEn: cat.nameEn }))}
          allProducts={allProducts}
          storeWhatsappPhoneE164={storeWhatsapp}
          content={c}
        />
      </div>
      <BudgetKit locale={loc} allProducts={allProducts} whatsappPhoneE164={storeWhatsapp} />
      <AskForIt locale={loc} whatsappPhoneE164={storeWhatsapp} />

      {/* "شو يعني ممتازة؟" (brief §2.2.i) */}
      <section className="border-t border-border bg-card py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-12">
          <h2 className="mb-7 font-heading text-2xl font-black">{c.conditionExplainerTitle}</h2>
          <div className="grid gap-8 sm:grid-cols-3">
            {(["excellent", "good", "fair"] as const).map((condition) => (
              <div key={condition} className="grid content-start gap-2">
                <span className="inline-flex items-center gap-[5px]" aria-hidden>
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className={
                        "h-[10px] w-[22px] rounded-full " +
                        (i < conditionBarCount[condition] ? "bg-primary-dark" : "bg-border")
                      }
                    />
                  ))}
                </span>
                <h3 className="font-heading text-lg font-extrabold">{conditionLabels[loc][condition]}</h3>
                <p className="text-muted-foreground">{conditionExplainer[loc][condition]}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
