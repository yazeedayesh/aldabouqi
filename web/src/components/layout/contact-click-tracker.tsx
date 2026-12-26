"use client";

import { useEffect } from "react";
import { trackContact } from "@/lib/ads-tracking";

/**
 * Site-wide click listener for Google Ads/GA4 contact tracking (§ Google
 * Ads conversion setup, 2026-12). Every WhatsApp/call button on the public
 * site is a plain <a href="wa.me/..."> or <a href="tel:...">, so one
 * delegated, capture-phase document listener catches all of them —
 * including the ones inside the mobile nav's Sheet portal — without each
 * button needing its own onClick. Mounted once in the locale layout; not
 * rendered in /admin, which has its own separate layout.
 */
export function ContactClickTracker() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest("a[href]");
      const href = link?.getAttribute("href");
      if (href) trackContact(href);
    }

    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}
