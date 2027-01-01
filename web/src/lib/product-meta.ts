import type { Locale } from "@/i18n/routing";

/** Roughly where Google starts cutting. 70 rather than 60 so every title in
 * the approved list (brief 2026-12-24 §3.1) keeps its full pattern. */
const MAX_TITLE_LENGTH = 70;
const MAX_DESCRIPTION_LENGTH = 155;

/** Product text is typed in /admin with emoji, bullets and line breaks —
 * fine on the page, noise in a search result. */
function toPlainText(text: string) {
  return text
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "")
    .replace(/[•▪●]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * The approved pattern (brief 2026-12-24 §3.1) — "{title}، أثاث مستعمل للبيع
 * في عمّان - {price} د.أ | الدابوقي" — whenever it fits. Long titles fall
 * back to a shorter version that still says "used", because that keyword is
 * the reason the suffix exists. Price is only ever appended when known.
 */
export function buildProductMetaTitle({
  title,
  price,
  category,
  locale,
}: {
  title: string;
  price: number | null;
  category: string;
  locale: Locale;
}) {
  const name = toPlainText(title);
  const isAppliance = category === "appliances";
  const candidates =
    locale === "en"
      ? [
          `${name}, Used, for Sale in Amman${price != null ? ` - ${price} JOD` : ""} | Aldabouqi`,
          `${name}, Used${price != null ? ` - ${price} JOD` : ""} | Aldabouqi`,
          `${name}, Used | Aldabouqi`,
        ]
      : [
          `${name}، ${isAppliance ? "أجهزة مستعملة" : "أثاث مستعمل للبيع في عمّان"}${price != null ? ` - ${price} د.أ` : ""} | الدابوقي`,
          `${name}، ${isAppliance ? "أجهزة مستعملة" : "أثاث مستعمل"}${price != null ? ` - ${price} د.أ` : ""} | الدابوقي`,
          `${name}، ${isAppliance ? "أجهزة مستعملة" : "أثاث مستعمل"} | الدابوقي`,
        ];
  return candidates.find((c) => c.length <= MAX_TITLE_LENGTH) ?? candidates[candidates.length - 1];
}

/** Trims to the last whole word that fits. */
export function buildProductMetaDescription(description: string) {
  const text = toPlainText(description);
  if (text.length <= MAX_DESCRIPTION_LENGTH) return text;
  const cut = text.slice(0, MAX_DESCRIPTION_LENGTH - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).replace(/[\s،,.:;-]+$/, "")}…`;
}
