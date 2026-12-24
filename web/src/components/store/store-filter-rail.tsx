"use client";

import type { StoreFilters, StoreSort } from "@/lib/store-query";
import { cn } from "@/lib/utils";

/**
 * Horizontal filter bar — replaces the earlier sidebar rail (brief §2.2.c):
 * a title+count heading (rendered by the caller, StorePageContent) sits
 * beside this row of quick controls. Price narrows to one of 4 fixed
 * ranges instead of a slider, condition collapses to a single "excellent
 * only" toggle, and "with sold" only shows up when there's something sold
 * to include. All of it still reads/writes the same StoreFilters shape
 * (minPrice/maxPrice/conditions/includeSold/sort), so an old deep link with
 * different values (e.g. a 3-condition filter, or a custom price range)
 * still filters correctly — it just won't highlight any of these buttons
 * as active.
 */
export function StoreFilterBar({
  filters,
  hasSoldInScope,
  content,
  onApply,
}: {
  filters: StoreFilters;
  hasSoldInScope: boolean;
  content: {
    allPrices: string;
    under150: string;
    price150To400: string;
    over400: string;
    excellentOnly: string;
    includeSold: string;
    sortLabel: string;
    sortOptions: readonly { value: StoreSort; label: string }[];
  };
  onApply: (overrides: Partial<StoreFilters>) => void;
}) {
  const pricePresets = [
    { key: "all", label: content.allPrices, min: undefined, max: undefined },
    { key: "under150", label: content.under150, min: undefined, max: 150 },
    { key: "150-400", label: content.price150To400, min: 150, max: 400 },
    { key: "over400", label: content.over400, min: 400, max: undefined },
  ] as const;

  const excellentOnlyActive = filters.conditions.length === 1 && filters.conditions[0] === "excellent";

  return (
    <div className="scroll -mx-4 flex flex-nowrap items-center gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0 lg:pb-0">
      {pricePresets.map((preset) => (
        <Chip
          key={preset.key}
          active={filters.minPrice === preset.min && filters.maxPrice === preset.max}
          onClick={() => onApply({ minPrice: preset.min, maxPrice: preset.max })}
        >
          {preset.label}
        </Chip>
      ))}
      <Chip
        active={excellentOnlyActive}
        onClick={() => onApply({ conditions: excellentOnlyActive ? [] : ["excellent"] })}
      >
        {content.excellentOnly}
      </Chip>
      {hasSoldInScope && (
        <Chip active={filters.includeSold} onClick={() => onApply({ includeSold: !filters.includeSold })}>
          {content.includeSold}
        </Chip>
      )}
      <select
        value={filters.sort}
        onChange={(e) => onApply({ sort: e.target.value as StoreSort })}
        aria-label={content.sortLabel}
        className="h-11 shrink-0 rounded-full border-[1.5px] border-border bg-card px-[18px] text-[14px] font-semibold text-foreground"
      >
        {content.sortOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex h-11 shrink-0 items-center whitespace-nowrap rounded-full border-[1.5px] px-[18px] text-[14px] font-semibold transition-colors",
        active ? "border-ink bg-ink text-ink-foreground" : "border-border text-foreground hover:border-ink"
      )}
    >
      {children}
    </button>
  );
}
