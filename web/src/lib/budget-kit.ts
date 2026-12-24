import type { StoreListingProduct } from "@/lib/store-data";

// Verbatim from the brief (§2.2.h) — validated against 3,000 random cases
// versus a brute-force solution, so this is used exactly as given rather
// than reimplemented. Picks the combination (at most one item per group)
// that covers the most groups first, then gets closest to the budget
// without going over.
export function buildKit<T extends { price: number | null }>(
  groups: T[][],
  budget: number
): { items: T[]; total: number } {
  const usable = groups
    .map((g) => g.filter((p) => p.price != null && p.price > 0 && p.price <= budget))
    .filter((g) => g.length > 0);
  let states: Map<number, T[]>[] = [new Map([[0, []]])];
  for (const group of usable) {
    const next = states.map((m) => new Map(m));
    next.push(new Map());
    states.forEach((m, count) => {
      for (const [total, picked] of m)
        for (const p of group) {
          const t = total + p.price!;
          if (t <= budget && !next[count + 1].has(t)) next[count + 1].set(t, [...picked, p]);
        }
    });
    states = next;
  }
  for (let c = states.length - 1; c > 0; c--) {
    if (states[c].size === 0) continue;
    const total = Math.max(...states[c].keys());
    return { items: states[c].get(total)!, total };
  }
  return { items: [], total: 0 };
}

export type BudgetToggleKey = "bedroom" | "sofa" | "tables" | "washer" | "office";

export const budgetToggleOrder: BudgetToggleKey[] = ["bedroom", "sofa", "tables", "washer", "office"];

/** Checked by default (brief §2.2.h: "الأربعة الأولى محددين") — every toggle except "مكتب". */
export const defaultCheckedBudgetToggles: BudgetToggleKey[] = ["bedroom", "sofa", "tables", "washer"];

/**
 * One candidate pool per budget toggle (brief §2.2.h's matching rules) —
 * available, priced products only. "طاولات" and "غسالة" match on the
 * Arabic title since that's the data the brief's own keywords ("طاول"،
 * "طرابيز"، "غسال") are written against.
 */
export function getBudgetGroups(products: StoreListingProduct[]): Record<BudgetToggleKey, StoreListingProduct[]> {
  const available = products.filter((p) => p.status === "available" && p.price != null);
  return {
    bedroom: available.filter((p) => p.category === "bedrooms" || p.category === "bedrooms-no-wardrobe"),
    sofa: available.filter((p) => p.category === "salons"),
    tables: available.filter(
      (p) => p.category === "dining-tables" || (p.category === "other" && (p.titleAr.includes("طاول") || p.titleAr.includes("طرابيز")))
    ),
    washer: available.filter((p) => p.category === "appliances" && p.titleAr.includes("غسال")),
    office: available.filter((p) => p.category === "offices"),
  };
}
