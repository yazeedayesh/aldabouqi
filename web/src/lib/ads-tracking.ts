// Client-side click tracking for the site-wide WhatsApp/call buttons — GA4
// event for every contact click, plus a Google Ads conversion only for the
// seller line (BUSINESS.phoneE164). STORE_WHATSAPP (store customers) stays
// GA4-only (site owner rule, 2026-12: see constants.ts's
// GOOGLE_ADS_CONVERSION_LABELS comment). Reuses the gtag already loaded by
// the root layout — never loads gtag.js again here.
import { ANALYTICS, BUSINESS, GOOGLE_ADS_CONVERSION_LABELS, LANDING_PATH, STORE_WHATSAPP } from "@/lib/constants";

const SELLER_PHONE_DIGITS = BUSINESS.whatsappNumber; // "962796983994"
const STORE_PHONE_DIGITS = STORE_WHATSAPP.e164.replace(/\D/g, ""); // "962788484091"

type ContactKind = keyof typeof GOOGLE_ADS_CONVERSION_LABELS;

function normalizePhoneDigits(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("0")) return `962${digits.slice(1)}`;
  return digits;
}

function parseContactHref(href: string): { kind: ContactKind; phoneDigits: string } | null {
  if (/^tel:/i.test(href)) {
    return { kind: "call", phoneDigits: normalizePhoneDigits(href.slice(4)) };
  }

  let url: URL;
  try {
    url = new URL(href, "https://www.aldabouqi.com");
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, "");
  if (host === "wa.me") {
    return { kind: "whatsapp", phoneDigits: normalizePhoneDigits(url.pathname) };
  }
  if (host === "api.whatsapp.com" || host === "web.whatsapp.com") {
    return { kind: "whatsapp", phoneDigits: normalizePhoneDigits(url.searchParams.get("phone") ?? "") };
  }
  if (url.protocol === "whatsapp:") {
    return { kind: "whatsapp", phoneDigits: normalizePhoneDigits(url.searchParams.get("phone") ?? "") };
  }
  return null;
}

/** The store number means a seller on the ads landing page, a buyer elsewhere. */
export function contactAudience(phoneDigits: string, pathname: string) {
  if (phoneDigits === SELLER_PHONE_DIGITS) return "seller";
  if (phoneDigits === STORE_PHONE_DIGITS) return pathname === LANDING_PATH ? "landing" : "store";
  return "other";
}

// A WhatsApp tab-open + a tel: click can both land on the same link in
// quick succession (e.g. a double-tap); collapse those into one event/
// conversion instead of double-counting.
const DEDUPE_MS = 1500;
let lastKey = "";
let lastAtMs = 0;

export function trackContact(href: string) {
  if (typeof window === "undefined") return;

  const contact = parseContactHref(href);
  if (!contact) return;

  const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
  if (typeof gtag !== "function") return;

  const key = `${contact.kind}:${contact.phoneDigits}`;
  const now = Date.now();
  if (key === lastKey && now - lastAtMs < DEDUPE_MS) return;
  lastKey = key;
  lastAtMs = now;

  const audience = contactAudience(contact.phoneDigits, window.location.pathname);

  gtag("event", contact.kind === "whatsapp" ? "whatsapp_click" : "call_click", {
    send_to: ANALYTICS.ga4MeasurementId,
    contact_audience: audience,
    page_path: window.location.pathname,
  });

  if (audience === "seller" || audience === "landing") {
    gtag("event", "conversion", {
      send_to: `${ANALYTICS.googleAdsId}/${GOOGLE_ADS_CONVERSION_LABELS[contact.kind]}`,
      value: 1.0,
      currency: "EUR",
    });
  }
}
