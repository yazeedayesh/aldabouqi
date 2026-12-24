import { setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/layout/page-hero";
import { StorePageContent } from "@/components/store/store-page-content";
import { StoreUnavailable } from "@/components/store/store-unavailable";
import { buildMetadata } from "@/lib/seo";
import { getCachedCategories, getCachedProducts } from "@/lib/store-data";
import { getStoreWhatsAppNumber } from "@/lib/business";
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
    heroSubtitle: "قطع مفحوصة ومصنّفة حسب الحالة، بأسعار واضحة. تواصل معنا على واتساب لأي استفسار أو لترتيب المعاينة والتوصيل.",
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
    heroSubtitle: "Inspected pieces, graded by condition, with clear prices. Message us on WhatsApp for any question or to arrange a viewing and delivery.",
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

  return (
    <>
      <PageHero title={c.pageTitle} crumbs={[{ href: "/store", label: c.pageTitle }]} />
      <p className="mx-auto -mt-4 mb-2 max-w-2xl px-4 text-[15px] leading-relaxed text-muted-foreground sm:px-6 lg:px-12">
        {c.heroSubtitle}
      </p>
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
    </>
  );
}
