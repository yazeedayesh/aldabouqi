// Shared condition taxonomy text — product card, the grid's inline detail
// panel, and the product detail page's own explainer box all read from
// here instead of keeping their own copies (DB values are unchanged:
// excellent/good/fair; only the Arabic display labels for "good" and
// "fair" moved, site owner follow-up 2026-09-07).
export const conditionLabels = {
  ar: { excellent: "ممتازة", good: "جيدة جدًا", fair: "جيدة" },
  en: { excellent: "Excellent", good: "Very Good", fair: "Good" },
} as const;

/** Filled bars out of 3 — the store-v4 mockup's .bars/.b1/.b2/.b3 scale. */
export const conditionBarCount = { excellent: 3, good: 2, fair: 1 } as const;

// Every sentence here is the reference mockup's own text (verbatim for
// "excellent"; the other two conditions only had one-line versions in the
// mockup, reused as-is rather than invented longer paragraphs).
export const conditionExplainer = {
  ar: {
    excellent: "قريبة جدًا من الجديدة، بدون خدوش واضحة ولا بقع، والهيكل ثابت ١٠٠٪، والاستخدام كان خفيف أو لفترة قصيرة.",
    good: "استخدام طبيعي بعناية، خدش بسيط غير ملفت.",
    fair: "آثار استخدام واضحة، سليمة هيكليًا وبسعر أقل.",
  },
  en: {
    excellent: "Very close to new — no visible scratches or stains, the frame is 100% solid, and it saw light use for a short period.",
    good: "Used carefully in everyday life, with a minor scratch that isn't noticeable.",
    fair: "Clear signs of use, but structurally sound and priced lower.",
  },
} as const;
