"use client";

import type { ReactNode } from "react";
import { usePathname } from "@/i18n/navigation";
import { isStorePath } from "@/lib/store-path";

/**
 * Site-wide header/mobile-nav/floating-action WhatsApp buttons point at the
 * store's purchase number on store pages, and the site's main number
 * everywhere else (brief §1.4) — the one client-side branch point for that,
 * so the actual number/message resolution stays server-side in each caller.
 */
export function WhatsAppCtaLink({
  mainHref,
  storeHref,
  className,
  ariaLabel,
  onClick,
  children,
}: {
  mainHref: string;
  storeHref: string;
  className?: string;
  ariaLabel?: string;
  onClick?: () => void;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const href = isStorePath(pathname) ? storeHref : mainHref;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={ariaLabel} onClick={onClick} className={className}>
      {children}
    </a>
  );
}
