// Arabic numeral agreement for "N items" (brief §2.2.b): 1 and 2 are their
// own words, 3-10 take the plural "قطع", 11+ (and 0) take the singular
// tamyiz "قطعة" — e.g. 1 -> "قطعة وحدة", 2 -> "قطعتين", 3 -> "3 قطع",
// 10 -> "10 قطع", 11 -> "11 قطعة".
export function formatItemCount(count: number, locale: "ar" | "en"): string {
  if (locale === "en") return `${count} ${count === 1 ? "item" : "items"}`;
  if (count === 1) return "قطعة وحدة";
  if (count === 2) return "قطعتين";
  if (count >= 3 && count <= 10) return `${count} قطع`;
  return `${count} قطعة`;
}
