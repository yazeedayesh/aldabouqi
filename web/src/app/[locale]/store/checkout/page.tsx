import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/layout/page-hero";
import { getDb } from "@/db";
import { products } from "@/db/schema";
import { CheckoutForm } from "./checkout-form";
import type { Locale } from "@/i18n/routing";

export async function generateMetadata({ params }: PageProps<"/[locale]/store/checkout">) {
  const { locale } = await params;
  // Deliberately NOT built via buildMetadata(): that helper always sets
  // alternates.canonical / openGraph.url to the bare, query-less path
  // (metadata can't carry the required ?product= query) — which told
  // Google the canonical URL for this content is /store/checkout, a URL
  // that notFound()s below on every direct visit. Google kept re-crawling
  // that stated canonical and Search Console kept flagging it as a 404.
  // robots:noindex alone (the previous fix) doesn't stop that: noindex
  // controls indexing, not whether Google verifies a declared canonical.
  // Omitting canonical/og:url here removes the signal causing the
  // re-crawl in the first place — nothing should ever link to or share
  // this bare URL anyway.
  return {
    title: locale === "en" ? "Checkout | Aldabouqi Used Furniture" : "إتمام الطلب | شركة الدابوقي",
    description:
      locale === "en"
        ? "Complete your cash-on-delivery order."
        : "أكمل طلبك — الدفع نقداً عند الاستلام.",
    robots: { index: false, follow: false },
  };
}

export default async function CheckoutPage({
  params,
  searchParams,
}: PageProps<"/[locale]/store/checkout">) {
  const { locale } = await params;
  const { product: slug } = await searchParams;
  setRequestLocale(locale);

  if (typeof slug !== "string") notFound();

  const [product] = await getDb().select().from(products).where(eq(products.slug, slug));
  // COD checkout requires a known price — "price on request" items only
  // ever offer the WhatsApp CTA, so direct/stale links here 404 too.
  if (!product || product.status !== "available" || product.price == null) notFound();

  const title = locale === "en" ? "Checkout" : "إتمام الطلب";
  const productTitle = locale === "en" ? product.titleEn : product.titleAr;

  return (
    <>
      <PageHero
        title={title}
        crumbs={[
          { href: "/store", label: locale === "en" ? "Store" : "المتجر" },
          { href: `/store/${product.category}/${slug}`, label: productTitle },
          { href: `/store/checkout?product=${slug}`, label: title },
        ]}
      />

      <section className="mx-auto max-w-xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-6 rounded-xl border border-border bg-secondary/20 p-4">
          <p className="text-sm text-muted-foreground">
            {locale === "en" ? "Ordering:" : "بتطلب:"}
          </p>
          <p className="font-heading font-semibold text-foreground">{productTitle}</p>
          {product.price && (
            <p className="mt-1 text-sm font-medium text-primary">
              {product.price} {locale === "en" ? "JOD" : "د.أ"}
            </p>
          )}
        </div>

        <CheckoutForm
          product={{
            id: product.id,
            slug: product.slug,
            titleAr: product.titleAr,
            titleEn: product.titleEn,
            price: product.price,
          }}
          locale={locale as Locale}
        />
      </section>
    </>
  );
}
