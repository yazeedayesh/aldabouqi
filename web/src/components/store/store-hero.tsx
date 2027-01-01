import { ArrowLeft, Search } from "lucide-react";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import type { StoreListingProduct } from "@/lib/store-data";

const quickTerms = {
  ar: ["غرفة نوم", "كنب 7 مقاعد", "غسالة", "مكتب"],
  en: ["Bedroom", "7-Seat Sofa", "Washing Machine", "Desk"],
} as const;

/**
 * /store's hero (brief §2.2.a) — replaces PageHero + the subtitle paragraph.
 * A plain GET form (action="/store", no client JS) so the search box works
 * with and without JavaScript, posting straight to the existing `?q=`
 * param StorePageContent already reads client-side. Rendered as a Server
 * Component: the featured item is resolved server-side from the already-
 * fetched catalog, so its image can be the page's real LCP candidate
 * (priority + explicit sizes).
 */
export function StoreHero({
  locale,
  title,
  subtitle,
  searchPlaceholder,
  searchButtonLabel,
  searchLabel,
  featured,
}: {
  locale: "ar" | "en";
  title: string;
  subtitle: string;
  searchPlaceholder: string;
  searchButtonLabel: string;
  searchLabel: string;
  featured?: {
    product: StoreListingProduct;
    title: string;
    imageUrl: string;
    imageAlt: string;
  };
}) {
  const storePath = locale === "en" ? "/en/store" : "/store";

  return (
    <section className="mx-auto max-w-7xl px-4 pt-7 pb-10 sm:px-6 lg:px-12">
      <div className="grid min-w-0 gap-8 lg:grid-cols-[5fr_7fr] lg:items-stretch">
        <div className="flex min-w-0 flex-col justify-center gap-5 py-3">
          <h1 className="font-heading text-[32px] leading-[1.3] font-black sm:text-[42px] lg:text-[50px]">{title}</h1>
          <p className="max-w-md text-[17px] text-muted-foreground">{subtitle}</p>

          <form action={storePath} method="get" className="flex h-16 items-center gap-2.5 rounded-full border-[1.5px] border-ink bg-card ps-5 pe-2">
            <Search className="size-[22px] shrink-0 text-muted-foreground" strokeWidth={1.8} aria-hidden />
            <input
              type="search"
              name="q"
              aria-label={searchLabel}
              placeholder={searchPlaceholder}
              className="h-12 min-w-0 flex-1 border-0 bg-transparent outline-none placeholder:text-muted-foreground"
            />
            <button
              type="submit"
              className="flex h-12 shrink-0 items-center rounded-full bg-ink px-5 text-sm font-bold text-ink-foreground"
            >
              {searchButtonLabel}
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            {quickTerms[locale].map((term) => (
              <Link
                key={term}
                href={{ pathname: "/store", query: { q: term } }}
                // Search-result URLs are blocked in robots.txt on purpose.
                rel="nofollow"
                className="flex h-11 shrink-0 items-center whitespace-nowrap rounded-full border-[1.5px] border-border px-[18px] text-[15px] font-semibold hover:border-ink"
              >
                {term}
              </Link>
            ))}
          </div>
        </div>

        <div className="relative min-h-[300px] overflow-hidden rounded-[28px]" style={{ height: "clamp(300px, 34vw, 480px)" }}>
          {featured && (
            <>
              <Image
                src={featured.imageUrl}
                alt={featured.imageAlt}
                fill
                priority
                fetchPriority="high"
                sizes="(min-width: 1024px) 58vw, 100vw"
                className="object-cover"
              />
              <Link
                href={`/store/${featured.product.category}/${featured.product.slug}`}
                className="absolute right-5 bottom-5 flex items-center gap-4 rounded-2xl bg-card py-3 ps-5 pe-3.5 text-foreground"
              >
                <span className="grid">
                  <span className="max-w-[130px] truncate text-sm text-muted-foreground lg:max-w-none">{featured.title}</span>
                  {featured.product.price && (
                    <span className="flex items-baseline gap-1.5">
                      <span className="font-heading text-xl font-black">{featured.product.price}</span>
                      <span className="text-[11.5px] font-medium text-muted-foreground">
                        {locale === "en" ? "JOD" : "د.أ"}
                      </span>
                    </span>
                  )}
                </span>
                <span className="flex size-11 items-center justify-center rounded-full bg-whatsapp text-whatsapp-foreground">
                  <ArrowLeft className="size-[18px] rtl:rotate-0 ltr:rotate-180" strokeWidth={1.8} />
                </span>
              </Link>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
