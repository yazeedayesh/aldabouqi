"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { InterestToggleButton } from "@/components/store/interest-toggle-button";
import { ProductWhatsAppCta } from "@/components/store/product-whatsapp-cta";
import { conditionBarCount, conditionExplainer, conditionLabels } from "@/lib/condition-content";
import type { StoreListingProduct } from "@/lib/store-data";

const content = {
  ar: {
    close: "سكّر التفاصيل",
    negotiable: "السعر قابل للتفاوض",
    priceOnRequest: "السعر عند التواصل",
    whatsapp: "اسأل عنها واتساب",
    openFullPage: "افتح صفحة القطعة كاملة",
    loadingDescription: "جاري التحميل…",
  },
  en: {
    close: "Close details",
    negotiable: "Price is negotiable",
    priceOnRequest: "Price on request",
    whatsapp: "Ask on WhatsApp",
    openFullPage: "Open the full product page",
    loadingDescription: "Loading…",
  },
} as const;

/**
 * The grid's inline detail panel (brief §2.2.f) — rendered as the grid's
 * next item (`col-span-2 lg:col-span-4`, i.e. the mockup's
 * `grid-column:1/-1`) right after the card that opened it. Everything
 * except the description is already in `product` (the same listing row the
 * card itself uses), so the panel paints immediately; only the description
 * is fetched here, lazily, from GET /api/products/[slug].
 */
export function ProductDetailPanel({
  product,
  locale,
  whatsappPhoneE164,
  priceOnRequestLabel,
  onClose,
}: {
  product: StoreListingProduct;
  locale: "ar" | "en";
  whatsappPhoneE164: string;
  priceOnRequestLabel: string;
  onClose: () => void;
}) {
  const c = content[locale];
  const title = locale === "en" ? product.titleEn : product.titleAr;
  const orderedImages = [...product.images].sort((a, b) => a.order - b.order);
  const [mainIndex, setMainIndex] = useState(0);
  const [description, setDescription] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/products/${product.slug}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setDescription(locale === "en" ? data.descriptionEn : data.descriptionAr);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [product.slug, locale]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const message = locale === "en" ? `Hi, I'm interested in: ${title}` : `مرحباً، بدي أستفسر عن: ${title}`;

  return (
    <section
      aria-label={title}
      className="col-span-2 grid gap-6 rounded-[20px] border-2 border-ink bg-card p-4 sm:p-6 lg:col-span-4 lg:grid-cols-[7fr_5fr]"
    >
      <div className="grid gap-3 content-start">
        <div className="relative aspect-4/3 overflow-hidden rounded-2xl bg-secondary">
          {orderedImages[mainIndex] && (
            <Image
              src={orderedImages[mainIndex].url}
              alt={orderedImages[mainIndex].alt || title}
              fill
              sizes="(min-width: 1024px) 45vw, 90vw"
              className="object-cover"
            />
          )}
        </div>
        {orderedImages.length > 1 && (
          <div className="flex flex-wrap gap-2.5">
            {orderedImages.map((img, i) => (
              <button
                key={img.url}
                type="button"
                onClick={() => setMainIndex(i)}
                aria-label={locale === "en" ? `Photo ${i + 1}` : `صورة ${i + 1}`}
                className={
                  "relative h-[72px] w-24 shrink-0 overflow-hidden rounded-xl border-2 " +
                  (i === mainIndex ? "border-ink" : "border-transparent")
                }
              >
                <Image src={img.url} alt="" fill sizes="96px" className="object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-4 py-1">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-heading text-2xl font-black lg:text-[26px]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={c.close}
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary"
          >
            <X className="size-[18px]" strokeWidth={1.8} />
          </button>
        </div>

        <div className="flex items-center gap-4">
          {product.price ? (
            <>
              <span className="flex items-baseline gap-1.5">
                <span className="font-heading text-[38px] font-black text-ink">{product.price}</span>
                <span className="text-sm font-medium text-muted-foreground">{locale === "en" ? "JOD" : "د.أ"}</span>
              </span>
              {product.negotiable && <span className="text-sm text-muted-foreground">{c.negotiable}</span>}
            </>
          ) : (
            <span className="font-heading text-2xl font-black text-primary-dark">{priceOnRequestLabel}</span>
          )}
        </div>

        <p className="text-[15px] leading-relaxed text-muted-foreground">
          {description ?? c.loadingDescription}
        </p>

        <div className="flex items-start gap-3.5 rounded-2xl bg-accent p-4">
          <span className="inline-flex items-center gap-[3px] pt-[3px]" aria-hidden>
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={
                  "h-[7px] w-[18px] rounded-full " +
                  (i < conditionBarCount[product.condition] ? "bg-primary-dark" : "bg-border")
                }
              />
            ))}
          </span>
          <p className="text-[14.5px]">
            <strong className="font-bold">{conditionLabels[locale][product.condition]}: </strong>
            {conditionExplainer[locale][product.condition]}
          </p>
        </div>

        <div className="mt-auto flex flex-wrap gap-2.5">
          <ProductWhatsAppCta
            productId={product.id}
            productTitleAr={product.titleAr}
            message={message}
            label={c.whatsapp}
            whatsappPhoneE164={whatsappPhoneE164}
            className="h-[52px] flex-1 basis-[200px] text-[15px] font-extrabold"
          />
          <InterestToggleButton
            variant="button"
            slug={product.slug}
            categorySlug={product.category}
            titleAr={product.titleAr}
            titleEn={product.titleEn}
            locale={locale}
            className="h-[52px] flex-1 basis-[200px]"
          />
        </div>

        <Link
          href={`/store/${product.category}/${product.slug}`}
          className="text-sm font-semibold text-primary-dark hover:underline"
        >
          {c.openFullPage}
        </Link>
      </div>
    </section>
  );
}
