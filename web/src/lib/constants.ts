// Single source of truth for business info, tracking IDs, and NAP data.
// Extracted verbatim from the current site's index.html JSON-LD (§0/§6 of the
// migration plan) — do not change these values without updating the live
// business info first.

export const SITE_URL = "https://www.aldabouqi.com";

export const BUSINESS = {
  nameAr: "شركة الدابوقي لشراء الأثاث المستعمل",
  nameEn: "Aldabouqi Used Furniture Buying Company",
  phoneDisplay: "+962 79 698 3994",
  phoneE164: "+962796983994",
  // The live site's visible contact text has a typo ("aldabouq@outlook.com")
  // that doesn't match its own mailto href / JSON-LD ("aldabouqi@outlook.com").
  // Using the correct address everywhere here fixes that inconsistency.
  email: "aldabouqi@outlook.com",
  whatsappNumber: "962796983994", // no leading + for wa.me links
  address: {
    streetAddressAr: "جميع مناطق عمان",
    localityAr: "عمان",
    postalCode: "11953",
    countryCode: "JO",
  },
  geo: {
    latitude: 31.9454,
    longitude: 35.9284,
  },
  social: {
    facebook: "https://www.facebook.com/aldabouqi/",
    twitter: "https://x.com/aldabouqi_store",
    instagram: "https://www.instagram.com/aldabouqi.used/",
  },
} as const;

export function buildWhatsAppLink(message: string) {
  return `https://wa.me/${BUSINESS.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

// Store purchase/inquiry WhatsApp number (site owner request, 2026-12):
// every "ask/buy from the store" link uses this, separate from
// BUSINESS.whatsappNumber which stays on the footer/JSON-LD/"sell to us"
// flows. Only a last-resort fallback — the live value lives in
// contact_numbers.isStoreWhatsapp (see lib/business.ts's
// getStoreWhatsAppNumber), which every call site should prefer.
export const STORE_WHATSAPP = {
  e164: "+962788484091",
  display: "+962 78 848 4091",
} as const;

// "عفش كاش" Google Ads landing page. Its visitors are sellers, but it uses
// STORE_WHATSAPP's number (site owner request, 2027-01-02).
export const LANDING_PATH = "/afsh-cash";

export const ANALYTICS = {
  ga4MeasurementId: "G-9FH7PMRW14",
  metaPixelId: "2346895512405626",
  googleAdsId: "AW-18441171698",
} as const;

// Google Ads conversion actions — seller line only (BUSINESS.phoneE164).
// STORE_WHATSAPP traffic is GA4-only, never an Ads conversion (site owner
// rule, 2026-12: ads budget is for furniture-buying leads, not store sales).
// Exception: on LANDING_PATH that number takes seller leads, so it converts.
export const GOOGLE_ADS_CONVERSION_LABELS = {
  whatsapp: "wBXwCJvCsdUdEPLlt9lE",
  call: "xzsuCJ7CsdUdEPLlt9lE",
} as const;
