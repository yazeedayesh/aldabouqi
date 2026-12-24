import { Bell } from "lucide-react";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type CategoryStripItem = {
  /** "all" for the "الكل" tile — matched against `activeSlug` to highlight it. */
  slug: string;
  href: `/${string}`;
  name: string;
  count: number;
  countLabel: string;
  image?: string;
};

/**
 * The image-tile category strip (brief §2.2.b) — real <Link>s (not buttons)
 * so crawlers see real internal links into every category page, used
 * unchanged on both /store and /store/[category]. A count of 0 never
 * renders as "0 قطعة": an empty category gets the mint "notify me" tile
 * instead (brief: "ممنوع يظهر «0 قطعة»").
 */
export function CategoryStrip({
  items,
  activeSlug,
  notifyLabel,
}: {
  items: CategoryStripItem[];
  activeSlug: string;
  notifyLabel: string;
}) {
  return (
    <section aria-label="الأقسام" className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-12">
      <div
        className="scroll -mx-4 flex gap-3.5 overflow-x-auto px-4 sm:mx-0 sm:px-0 lg:grid lg:overflow-visible"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0,1fr))` }}
      >
        {items.map((item) => {
          const isActive = item.slug === activeSlug;
          const isEmpty = item.count === 0;
          return (
            <Link
              key={item.slug}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className="flex w-[92px] shrink-0 flex-col items-center gap-2 text-center text-sm font-semibold lg:w-auto"
            >
              {isEmpty ? (
                <span className="flex aspect-square w-full items-center justify-center rounded-[22px] bg-mint text-primary-dark">
                  <Bell className="size-[26px]" strokeWidth={1.8} />
                </span>
              ) : (
                <span
                  className={cn(
                    "relative aspect-square w-full overflow-hidden rounded-[22px] outline-2 outline-offset-[3px] outline-transparent",
                    isActive && "outline-primary"
                  )}
                >
                  {item.image ? (
                    <Image src={item.image} alt="" fill sizes="92px" className="object-cover" />
                  ) : (
                    <span className="block size-full bg-secondary" />
                  )}
                </span>
              )}
              <span className="line-clamp-1 w-full">{item.name}</span>
              <span className="block text-[13px] font-normal text-muted-foreground">
                {isEmpty ? notifyLabel : item.countLabel}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
