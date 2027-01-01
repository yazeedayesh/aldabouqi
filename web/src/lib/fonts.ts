import { Cairo, IBM_Plex_Sans_Arabic } from "next/font/google";

// v2 brand identity (2026-09-07): headings moved from Tajawal to Cairo;
// IBM Plex Sans Arabic stays as the body font unchanged.
//
// `subsets` only controls what gets PRELOADED — the Latin files are still in
// the generated CSS and load when a page uses them. Listing both subsets and
// the unused 300 weight preloaded 12 files (~300KB) on every page, competing
// with the hero image for a phone's bandwidth: Search Console reported mobile
// LCP at 2.9s on all 59 measured URLs (2027-01-01). Arabic stays preloaded
// because loading it late re-wraps text and shifts the layout.
export const bodyFont = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

export const headingFont = Cairo({
  subsets: ["arabic"],
  weight: ["600", "700", "800", "900"],
  variable: "--font-heading",
  display: "swap",
});
