// Normalizes Arabic (and mixed Arabic/Latin) search text so spelling
// variants match each other (brief §2.5): unifies alef forms, replaces the
// taa marbuta with haa, unifies yaa forms, strips tashkeel (diacritics),
// converts Eastern Arabic-Indic digits to 0-9, and lowercases Latin text.
// "غساله" must match "غسالة", and "كنب ٧" must match "كنب 7 مقاعد".
const ARABIC_INDIC_DIGITS: Record<string, string> = {
  "٠": "0",
  "١": "1",
  "٢": "2",
  "٣": "3",
  "٤": "4",
  "٥": "5",
  "٦": "6",
  "٧": "7",
  "٨": "8",
  "٩": "9",
};

export function normalizeSearchText(input: string): string {
  return input
    .replace(/[أإآا]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[ً-ْٰ]/g, "") // tashkeel + superscript alef
    .replace(/[٠-٩]/g, (d) => ARABIC_INDIC_DIGITS[d] ?? d)
    .toLowerCase()
    .trim();
}

/** Splits a normalized query into words — every word must match somewhere in the haystack (AND, not OR). */
export function normalizeSearchQuery(query: string): string[] {
  return normalizeSearchText(query).split(/\s+/).filter(Boolean);
}

export function matchesSearchWords(haystack: string, words: string[]): boolean {
  const normalizedHaystack = normalizeSearchText(haystack);
  return words.every((word) => normalizedHaystack.includes(word));
}
