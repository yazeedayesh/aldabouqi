// Lightweight assertion-based checks for the redesign's pure-function logic
// (brief §5.4) — no test framework dependency, just throws on failure.
// Run with: npx tsx scripts/run-tests.ts
import { buildKit } from "../src/lib/budget-kit";
import { normalizeSearchQuery, matchesSearchWords } from "../src/lib/search-normalize";
import { formatItemCount } from "../src/lib/format-count";
import { buildProductMetaDescription, buildProductMetaTitle } from "../src/lib/product-meta";
import { buildReturnPolicySchema } from "../src/lib/return-policy";
import { contactAudience } from "../src/lib/ads-tracking";
import { isStorePath, isStoreListingPath } from "../src/lib/store-path";

let passed = 0;
let failed = 0;

function check(name: string, actual: unknown, expected: unknown) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) {
    passed++;
    console.log(`OK    ${name}`);
  } else {
    failed++;
    console.log(`FAIL  ${name} — expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

// buildKit — brief's own worked example (§2.2.h).
{
  const groups = [
    [{ price: 500 }, { price: 600 }],
    [{ price: 175 }, { price: 900 }],
    [{ price: 100 }],
    [{ price: 220 }],
  ];
  const { total } = buildKit(groups, 1000);
  check("buildKit: budget 1000 example totals 995", total, 995);
}
{
  // No group fits at all -> empty result, not a crash.
  const { items, total } = buildKit([[{ price: 5000 }]], 100);
  check("buildKit: nothing fits -> empty", { items, total }, { items: [], total: 0 });
}

// search normalization (brief §2.5).
check(
  "search: 'غساله' matches 'غسالة سامسونج أوتوماتيك'",
  matchesSearchWords("غسالة سامسونج أوتوماتيك", normalizeSearchQuery("غساله")),
  true
);
check(
  "search: 'كنب ٧' matches 'طقم كنب أمريكي 7 مقاعد'",
  matchesSearchWords("طقم كنب أمريكي 7 مقاعد", normalizeSearchQuery("كنب ٧")),
  true
);
check(
  "search: 'كنب ٨' does NOT match 'طقم كنب أمريكي 7 مقاعد'",
  matchesSearchWords("طقم كنب أمريكي 7 مقاعد", normalizeSearchQuery("كنب ٨")),
  false
);

// return policy (owner's terms, 2027-01-01).
check(
  "return policy: used furniture is not returnable",
  buildReturnPolicySchema("salons")?.returnPolicyCategory,
  "https://schema.org/MerchantReturnNotPermitted"
);
check("return policy: appliances claim nothing in schema", buildReturnPolicySchema("appliances"), null);

// product <title>/description (Search Console + SEO audit, 2027-01-01).
check(
  "product title: approved pattern when it fits",
  buildProductMetaTitle({ title: "تخت مزدوج مع فرشة", price: 160, category: "bedrooms", locale: "ar" }),
  "تخت مزدوج مع فرشة، أثاث مستعمل للبيع في عمّان - 160 د.أ | الدابوقي"
);
check(
  "product title: no emoji, and shorter pattern when long",
  buildProductMetaTitle({ title: "Complete Bedroom Set in Excellent Condition 🛏️✨", price: 225, category: "bedrooms", locale: "en" }),
  "Complete Bedroom Set in Excellent Condition, Used | Aldabouqi"
);
check(
  "product title: unknown price is never mentioned",
  buildProductMetaTitle({ title: "غسالة", price: null, category: "appliances", locale: "ar" }),
  "غسالة، أجهزة مستعملة | الدابوقي"
);
check("meta description: short text is unchanged", buildProductMetaDescription("وصف قصير"), "وصف قصير");
{
  const out = buildProductMetaDescription("كلمة\n• ".repeat(80));
  check("meta description: long text fits, one line, no bullets", [out.length <= 155, /[\n•]/.test(out)], [true, false]);
}

// item-count Arabic numeral agreement (brief §2.2.b).
check("formatItemCount(1, ar)", formatItemCount(1, "ar"), "قطعة وحدة");
check("formatItemCount(2, ar)", formatItemCount(2, "ar"), "قطعتين");
check("formatItemCount(3, ar)", formatItemCount(3, "ar"), "3 قطع");
check("formatItemCount(10, ar)", formatItemCount(10, "ar"), "10 قطع");
check("formatItemCount(11, ar)", formatItemCount(11, "ar"), "11 قطعة");

// isStorePath / isStoreListingPath (brief §1.3, §2.2.g).
check("isStorePath('/store')", isStorePath("/store"), true);
check("isStorePath('/store/salons')", isStorePath("/store/salons"), true);
check("isStorePath('/store/salons/some-slug')", isStorePath("/store/salons/some-slug"), true);
check("isStorePath('/about')", isStorePath("/about"), false);
check("isStoreListingPath('/store')", isStoreListingPath("/store"), true);
check("isStoreListingPath('/store/salons')", isStoreListingPath("/store/salons"), true);
check("isStoreListingPath('/store/salons/some-slug') (product page)", isStoreListingPath("/store/salons/some-slug"), false);
check("isStoreListingPath('/store/checkout')", isStoreListingPath("/store/checkout"), false);
check("isStoreListingPath('/store/order-confirmation/abc')", isStoreListingPath("/store/order-confirmation/abc"), false);

// Ads conversions: the store number only counts on the landing page (2027-01-02).
check("contactAudience: store number on the landing page", contactAudience("962788484091", "/afsh-cash"), "landing");
check("contactAudience: store number elsewhere", contactAudience("962788484091", "/store"), "store");
check("contactAudience: seller number", contactAudience("962796983994", "/"), "seller");

console.log(`\n${passed}/${passed + failed} checks passed.`);
if (failed > 0) process.exitCode = 1;
