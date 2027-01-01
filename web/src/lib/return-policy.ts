/**
 * The owner's return terms (2027-01-01): the buyer inspects a piece where it
 * is before taking it, so used furniture can't be returned afterwards.
 * Electrical appliances come with 10 days to test them, and go back if
 * something turns out to be wrong.
 */
export const APPLIANCE_TEST_DAYS = 10;

const applianceCategories = new Set(["appliances", "electronics"]);

export function hasTestPeriod(categorySlug: string) {
  return applianceCategories.has(categorySlug);
}

/**
 * schema.org policy for an Offer. Appliances get none on purpose: Google has
 * no way to say "returnable only if faulty", and a plain 10-day window would
 * advertise a return for any reason, which isn't what the shop offers. The
 * product page states the real terms in words instead.
 *
 * There is no shippingDetails either — Google requires a rate, and delivery
 * is agreed with each customer depending on their area.
 */
export function buildReturnPolicySchema(categorySlug: string) {
  if (hasTestPeriod(categorySlug)) return null;
  return {
    "@type": "MerchantReturnPolicy",
    applicableCountry: "JO",
    returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
  };
}
