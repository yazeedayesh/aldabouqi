"use client";

import { useMemo, useState } from "react";
import { MessageCircle } from "lucide-react";
import Image from "next/image";
import { buildKit, budgetToggleOrder, defaultCheckedBudgetToggles, getBudgetGroups, type BudgetToggleKey } from "@/lib/budget-kit";
import { buildWhatsAppLinkFor } from "@/lib/whatsapp";
import { SITE_URL } from "@/lib/constants";
import type { StoreListingProduct } from "@/lib/store-data";

const BUDGET_MIN = 200;
const BUDGET_MAX = 2000;
const BUDGET_STEP = 50;
const BUDGET_DEFAULT = 1000;

const content = {
  ar: {
    title: "جهّز بيتك على قد ميزانيتك",
    subtitle: "حدّد المبلغ وشو ناقصك، ومنرتّبلك طقم من القطع الموجودة هلأ.",
    budgetLabel: "ميزانيتي",
    unit: "د.أ",
    total: (total: number, left: number) => `المجموع ${total} د.أ، وبيضل معك ${left} د.أ`,
    send: "ابعت الطقم واتساب",
    toggles: { bedroom: "غرفة نوم", sofa: "كنب", tables: "طاولات", washer: "غسالة", office: "مكتب" } as Record<BudgetToggleKey, string>,
    messageIntro: "مرحباً، مهتم بهالطقم:",
  },
  en: {
    title: "Furnish your home within your budget",
    subtitle: "Set the amount and what you need, and we'll put together a set from what's available now.",
    budgetLabel: "My budget",
    unit: "JOD",
    total: (total: number, left: number) => `Total ${total} JOD, ${left} JOD left`,
    send: "Send the set on WhatsApp",
    toggles: { bedroom: "Bedroom", sofa: "Sofa", tables: "Tables", washer: "Washer", office: "Office" } as Record<BudgetToggleKey, string>,
    messageIntro: "Hi, I'm interested in this set:",
  },
} as const;

/**
 * "جهّز بيتك على قد ميزانيتك" (brief §2.2.h) — /store only. buildKit is used
 * exactly as given in the brief (already validated against 3,000 random
 * cases); this component only owns the budget/toggle UI state and renders
 * the result.
 */
export function BudgetKit({
  locale,
  allProducts,
  whatsappPhoneE164,
}: {
  locale: "ar" | "en";
  allProducts: StoreListingProduct[];
  whatsappPhoneE164: string;
}) {
  const c = content[locale];
  const groups = useMemo(() => getBudgetGroups(allProducts), [allProducts]);
  const availableToggles = budgetToggleOrder.filter((key) => groups[key].length > 0);

  const [budget, setBudget] = useState(BUDGET_DEFAULT);
  const [checked, setChecked] = useState<Set<BudgetToggleKey>>(
    () => new Set(defaultCheckedBudgetToggles.filter((key) => groups[key].length > 0))
  );

  if (availableToggles.length === 0) return null;

  const selectedGroups = availableToggles.filter((key) => checked.has(key)).map((key) => groups[key]);
  const { items, total } = buildKit(selectedGroups, budget);

  function toggle(key: BudgetToggleKey) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  const message = [
    c.messageIntro,
    ...items.map(
      (p) =>
        `- ${locale === "en" ? p.titleEn : p.titleAr} (${p.price} ${c.unit}) — ${SITE_URL}/${locale === "en" ? "en/" : ""}store/${p.category}/${p.slug}`
    ),
    locale === "en" ? `Total: ${total} JOD` : `المجموع: ${total} د.أ`,
  ].join("\n");

  return (
    <section className="bg-mint py-14 sm:py-18">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-8 px-4 sm:px-6 lg:px-12 lg:flex-nowrap">
        <div className="flex-1 basis-[340px] space-y-4.5">
          <h2 className="font-heading text-[28px] font-black sm:text-[32px] lg:text-[38px]">{c.title}</h2>
          <p className="text-primary-dark/85">{c.subtitle}</p>
          <div>
            <label htmlFor="budget-range" className="flex items-baseline justify-between font-semibold">
              {c.budgetLabel}
              <span className="flex items-baseline gap-1.5">
                <span className="font-heading text-[40px] font-black text-primary-dark">{budget}</span>
                <span className="text-sm text-primary-dark/80">{c.unit}</span>
              </span>
            </label>
            <input
              id="budget-range"
              type="range"
              min={BUDGET_MIN}
              max={BUDGET_MAX}
              step={BUDGET_STEP}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="h-11 w-full accent-primary-dark"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {availableToggles.map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={checked.has(key)}
                onClick={() => toggle(key)}
                className={
                  "flex h-11 items-center whitespace-nowrap rounded-full border-[1.5px] px-[18px] text-sm font-semibold transition-colors " +
                  (checked.has(key) ? "border-ink bg-ink text-ink-foreground" : "border-border bg-card text-foreground")
                }
              >
                {c.toggles[key]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-[1.7] basis-[480px] space-y-4.5 rounded-[28px] bg-card p-5">
          {items.length > 0 ? (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {items.map((p) => {
                  const image = [...p.images].sort((a, b) => a.order - b.order)[0];
                  return (
                    <div key={p.id} className="grid content-start gap-2">
                      <div className="relative aspect-square overflow-hidden rounded-2xl bg-secondary">
                        {image && <Image src={image.url} alt="" fill sizes="150px" className="object-cover" />}
                      </div>
                      <span className="line-clamp-2 text-sm font-semibold leading-snug">
                        {locale === "en" ? p.titleEn : p.titleAr}
                      </span>
                      <span className="font-heading text-lg font-black text-ink">
                        {p.price} <span className="text-xs font-medium text-muted-foreground">{c.unit}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary-dark transition-all"
                  style={{ width: `${Math.min(100, (total / budget) * 100)}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3.5">
                <p>
                  <strong>{c.total(total, budget - total)}</strong>
                </p>
                <a
                  href={buildWhatsAppLinkFor(whatsappPhoneE164, message)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-11 items-center gap-1.5 rounded-full bg-whatsapp px-5 text-sm font-bold text-whatsapp-foreground"
                >
                  <MessageCircle className="size-4" strokeWidth={1.8} />
                  {c.send}
                </a>
              </div>
            </>
          ) : (
            <p className="py-8 text-center text-muted-foreground">
              {locale === "en" ? "Pick a budget or a category to see a matching set." : "اختر ميزانية أو قسم لنعرضلك طقم مناسب."}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
