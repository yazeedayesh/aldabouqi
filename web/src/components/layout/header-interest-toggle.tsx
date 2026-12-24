"use client";

import { Heart, Phone } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { useInterestList } from "@/hooks/use-interest-list";
import { isStorePath } from "@/lib/store-path";
import { cn } from "@/lib/utils";

/**
 * Header's call button + "my list" heart/count toggle (brief §2.2.g). The
 * heart button appears whenever the interest list isn't empty, on every
 * page; on narrow viewports while on a store page it also takes the call
 * button's exact slot (call stays reachable there via the floating action
 * button and the product page's own bottom bar) — everywhere else both
 * buttons show side by side. Both buttons render unconditionally; only
 * Tailwind classes driven by client-only state (hydrated/list/pathname)
 * decide which is visible, so there's no hydration mismatch — the server
 * and first paint always show just the call button.
 */
export function HeaderCallOrInterest({
  phoneE164,
  callLabel,
  interestLabel,
}: {
  phoneE164: string;
  callLabel: string;
  interestLabel: string;
}) {
  const { items, hydrated } = useInterestList();
  const pathname = usePathname();
  const nonEmpty = hydrated && items.length > 0;
  const takesCallSlot = nonEmpty && isStorePath(pathname);

  return (
    <>
      <a
        href={`tel:${phoneE164}`}
        aria-label={callLabel}
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-full border-[1.5px] border-border text-foreground transition-colors hover:border-primary hover:text-primary sm:size-12",
          takesCallSlot && "max-lg:hidden"
        )}
      >
        <Phone className="size-4 sm:size-[18px]" strokeWidth={1.8} />
      </a>
      {nonEmpty && (
        <Link
          href="/store"
          aria-label={interestLabel}
          className="flex h-11 shrink-0 items-center gap-1.5 rounded-full border-[1.5px] border-border px-3.5 text-[13px] font-bold text-foreground transition-colors hover:border-primary hover:text-primary sm:h-12"
        >
          <Heart className="size-4" strokeWidth={1.8} fill="currentColor" />
          {items.length}
        </Link>
      )}
    </>
  );
}
