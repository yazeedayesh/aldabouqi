"use client";

import { useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { useInterestList } from "@/hooks/use-interest-list";
import { buildWhatsAppLinkFor } from "@/lib/whatsapp";
import { SITE_URL } from "@/lib/constants";
import { formatItemCount } from "@/lib/format-count";
import type { StoreListingProduct } from "@/lib/store-data";

const content = {
  ar: {
    inList: "بقائمتك",
    send: "ابعتها واتساب",
    intro: "مرحباً، مهتم بهالقطع:",
    remove: "إزالة من القائمة",
  },
  en: {
    inList: "in your list",
    send: "Send on WhatsApp",
    intro: "Hi, I'm interested in these pieces:",
    remove: "Remove from list",
  },
} as const;

/**
 * Sticky "قائمتي" bar below the grid (brief §2.2.g) — replaces the old
 * floating InterestBar on /store and /store/[category] (see
 * lib/store-path.ts's isStoreListingPath / interest-bar.tsx). Prices and
 * availability are read live from `allProducts`, not from localStorage: a
 * sold or deleted item drops out of both the total and the WhatsApp
 * message entirely, and if any remaining item has no price, the total is
 * hidden rather than shown wrong.
 */
export function StoreInterestBar({
  locale,
  allProducts,
  whatsappPhoneE164,
}: {
  locale: "ar" | "en";
  allProducts: StoreListingProduct[];
  whatsappPhoneE164: string;
}) {
  const { items, remove, hydrated } = useInterestList();
  const [open, setOpen] = useState(false);
  const c = content[locale];

  if (!hydrated || items.length === 0) return null;

  const resolved = items
    .map((item) => ({ item, product: allProducts.find((p) => p.slug === item.slug) }))
    .filter((x): x is { item: (typeof items)[number]; product: StoreListingProduct } => !!x.product && x.product.status !== "sold");

  if (resolved.length === 0) return null;

  const hasMissingPrice = resolved.some(({ product }) => product.price == null);
  const total = hasMissingPrice ? null : resolved.reduce((sum, { product }) => sum + (product.price ?? 0), 0);

  const message = [
    c.intro,
    ...resolved.map(
      ({ item, product }) =>
        `- ${locale === "en" ? item.titleEn : item.titleAr} (${product.price ?? "?"} ${locale === "en" ? "JOD" : "د.أ"}) — ${SITE_URL}/${locale === "en" ? "en/" : ""}store/${item.category}/${item.slug}`
    ),
    ...(total != null ? [locale === "en" ? `Total: ${total} JOD` : `المجموع: ${total} د.أ`] : []),
  ].join("\n");

  return (
    <div className="sticky bottom-4 z-30 mx-auto mt-7 flex w-fit max-w-full justify-center">
      <div className="relative flex items-center gap-4 rounded-full bg-ink py-2.5 pe-2.5 ps-6 text-ink-foreground shadow-xl">
        {open && (
          <div className="absolute bottom-full start-0 mb-3 w-72 rounded-2xl border border-border bg-card p-4 text-foreground shadow-xl">
            <ul className="max-h-56 space-y-2 overflow-y-auto">
              {resolved.map(({ item }) => (
                <li key={item.slug} className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate">{locale === "en" ? item.titleEn : item.titleAr}</span>
                  <button
                    type="button"
                    onClick={() => remove(item.slug)}
                    aria-label={c.remove}
                    className="flex size-7 shrink-0 items-center justify-center text-muted-foreground hover:text-destructive"
                  >
                    <X className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <button type="button" onClick={() => setOpen((v) => !v)} className="text-sm font-semibold whitespace-nowrap">
          <strong>{formatItemCount(resolved.length, locale)}</strong> <span className="opacity-78">{c.inList}</span>
          {total != null && (
            <>
              <span className="opacity-60"> · </span>
              <strong>
                {total} {locale === "en" ? "JOD" : "د.أ"}
              </strong>
            </>
          )}
        </button>
        <a
          href={buildWhatsAppLinkFor(whatsappPhoneE164, message)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-whatsapp px-5 text-sm font-bold whitespace-nowrap text-whatsapp-foreground"
        >
          <MessageCircle className="size-4" strokeWidth={1.8} />
          {c.send}
        </a>
      </div>
    </div>
  );
}
