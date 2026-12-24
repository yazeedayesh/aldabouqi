"use client";

import { useState, useSyncExternalStore } from "react";
import { MessageCircle } from "lucide-react";
import { buildWhatsAppLinkFor } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

const askOptions = {
  ar: [
    "طاولة سفرة",
    "شاشة",
    "ثلاجة",
    "فرن غاز",
    "مكيّف",
    "خزانة",
    "فرشة",
    "تخت أطفال",
    "سجاد",
    "ستائر",
    "ثريات",
    "مكتبة",
    "بوفيه",
    "أدوات مطبخ",
    "طقم حديقة",
    "كرسي هزاز",
  ],
  en: [
    "Dining table",
    "TV",
    "Fridge",
    "Gas oven",
    "AC unit",
    "Wardrobe",
    "Mattress",
    "Kids bed",
    "Carpet",
    "Curtains",
    "Chandeliers",
    "Bookshelf",
    "Buffet",
    "Kitchenware",
    "Garden set",
    "Rocking chair",
  ],
} as const;

/** Maps a category slug to the matching option's index above, for the
 * grid's empty-category tile to auto-select the right one (brief §2.2.i:
 * "إذا الزائر جاي من قسم فاضي، حدد النوع المناسب تلقائيًا"). */
export const categoryToAskOptionIndex: Record<string, number> = {
  "dining-tables": 0,
  electronics: 1,
};

const content = {
  ar: {
    title: "ما لقيت طلبك؟ اختاره ومنخبرك أول ما يوصل",
    previewLabel: "رسالتك جاهزة",
    previewEmpty: "اختر قطعة وحدة ع الأقل",
    send: "ابعتها واتساب",
    message: (items: string[]) => `مرحباً، بدوّر على: ${items.join("، ")}. خبّروني أول ما توصل.`,
  },
  en: {
    title: "Didn't find it? Tell us and we'll message you when it arrives",
    previewLabel: "Your message",
    previewEmpty: "Pick at least one item",
    send: "Send on WhatsApp",
    message: (items: string[]) => `Hi, I'm looking for: ${items.join(", ")}. Please let me know when it arrives.`,
  },
} as const;

function getNeedParam() {
  return new URLSearchParams(window.location.search).get("need");
}
function subscribeNever() {
  return () => {};
}
function getServerNeedParam() {
  return null;
}

/**
 * "ما لقيت طلبك؟" (brief §2.2.i), /store only, id="ask". Starts with no
 * selection (send button disabled until something is picked) — unless the
 * visitor arrived from an empty category's grid tile, which appends
 * `?need=<index>`: that pre-selects the matching option here. Read via
 * useSyncExternalStore (never changes after mount, so the subscribe
 * callback is a no-op) rather than a useEffect+setState, so there's no
 * SSR/client mismatch and no "set state in effect" lint violation — the
 * same pattern StorePageContent uses for the URL's filter params.
 */
export function AskForIt({ locale, whatsappPhoneE164 }: { locale: "ar" | "en"; whatsappPhoneE164: string }) {
  const c = content[locale];
  const options = askOptions[locale];
  const needParam = useSyncExternalStore(subscribeNever, getNeedParam, getServerNeedParam);
  const [manualSelected, setManualSelected] = useState<Set<number> | null>(null);

  const presetIndex = needParam != null ? Number(needParam) : NaN;
  const defaultSelected =
    Number.isInteger(presetIndex) && presetIndex >= 0 && presetIndex < options.length
      ? new Set([presetIndex])
      : new Set<number>();
  const selected = manualSelected ?? defaultSelected;

  function toggle(i: number) {
    setManualSelected((prev) => {
      const next = new Set(prev ?? defaultSelected);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  const selectedLabels = options.filter((_, i) => selected.has(i));
  const message = selectedLabels.length > 0 ? c.message(selectedLabels) : null;

  function logInquiry() {
    fetch("/api/inquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productTitleAr: `طلب قطعة: ${options.filter((_, i) => selected.has(i)).join("، ")}` }),
      keepalive: true,
    }).catch(() => {});
  }

  return (
    <section id="ask" className="mx-auto flex max-w-7xl flex-wrap items-center gap-8 px-4 py-14 sm:px-6 lg:px-12 lg:flex-nowrap lg:py-18">
      <div className="flex-[1.4] basis-[440px] space-y-4.5">
        <h2 className="font-heading text-[28px] font-black sm:text-[32px] lg:text-[38px]">{c.title}</h2>
        <div className="flex flex-wrap gap-2">
          {options.map((label, i) => (
            <button
              key={label}
              type="button"
              aria-pressed={selected.has(i)}
              onClick={() => toggle(i)}
              className={cn(
                "flex h-11 items-center whitespace-nowrap rounded-full border-[1.5px] px-[18px] text-sm font-semibold transition-colors",
                selected.has(i) ? "border-ink bg-ink text-ink-foreground" : "border-border text-foreground hover:border-ink"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 basis-[320px] space-y-3.5 rounded-[24px] border border-border bg-card p-6">
        <span className="text-sm text-muted-foreground">{c.previewLabel}</span>
        <p className="rounded-[18px] rounded-tl-sm bg-mint p-4 text-[17px]">{message ?? c.previewEmpty}</p>
        {/* A disabled state renders as a real <button>, not an <a> with no
            href — an anchor without href isn't crawlable or a real link
            (Lighthouse's crawlable-anchors audit, and keyboard/AT users get
            a non-link that LOOKS like one otherwise). */}
        {message ? (
          <a
            href={buildWhatsAppLinkFor(whatsappPhoneE164, message)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={logInquiry}
            className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-whatsapp px-5 text-sm font-bold text-whatsapp-foreground"
          >
            <MessageCircle className="size-4" strokeWidth={1.8} />
            {c.send}
          </a>
        ) : (
          <button
            type="button"
            disabled
            className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-secondary px-5 text-sm font-bold text-muted-foreground"
          >
            <MessageCircle className="size-4" strokeWidth={1.8} />
            {c.send}
          </button>
        )}
      </div>
    </section>
  );
}
