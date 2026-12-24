// Verification script (brief §5.3): opens the pages below in ar/en at
// desktop (1440) and mobile (390) widths, collects every wa.me/tel: link,
// and checks each page's set of numbers against brief §1.4's table.
// Requires a running server (default http://localhost:3000 — override with
// BASE_URL). Exits non-zero on any violation.
import { chromium } from "playwright";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";

const STORE_WHATSAPP = "962788484091";
const MAIN_WHATSAPP = "962796983994";
const MAIN_TEL = "962796983994";
const OLD_NUMBER = "785818603";

type PageSpec = { path: string; label: string; allowedWhatsapp: string[] };

const pages: PageSpec[] = [
  { path: "/", label: "home", allowedWhatsapp: [MAIN_WHATSAPP] },
  { path: "/about", label: "about", allowedWhatsapp: [MAIN_WHATSAPP] },
  { path: "/services", label: "services", allowedWhatsapp: [MAIN_WHATSAPP] },
  { path: "/contact", label: "contact", allowedWhatsapp: [MAIN_WHATSAPP] },
  { path: "/coverage-areas", label: "coverage-areas", allowedWhatsapp: [MAIN_WHATSAPP] },
  { path: "/partner", label: "partner", allowedWhatsapp: [MAIN_WHATSAPP] },
  { path: "/areas/daboug", label: "area page", allowedWhatsapp: [MAIN_WHATSAPP] },
  { path: "/buy-used-sofas", label: "buy-used-sofas", allowedWhatsapp: [MAIN_WHATSAPP] },
  { path: "/store", label: "store", allowedWhatsapp: [STORE_WHATSAPP, MAIN_WHATSAPP] },
  { path: "/store/salons", label: "store/salons", allowedWhatsapp: [STORE_WHATSAPP, MAIN_WHATSAPP] },
  { path: "/store/dining-tables", label: "store/dining-tables", allowedWhatsapp: [STORE_WHATSAPP, MAIN_WHATSAPP] },
  { path: "/store/salons/seater-american-sofa-set", label: "product page", allowedWhatsapp: [STORE_WHATSAPP] },
  // Checkout's own form has no wa.me link — what's found here is the
  // header/mobile-nav/floating-action WhatsApp button, store-numbered since
  // /store/checkout is a store path (brief §1.4). The confirmation link
  // itself is built server-side on /store/order-confirmation/[id] from a
  // real saved order (brief §1.5), which this script can't reach without
  // creating one.
  { path: "/store/checkout?product=seater-american-sofa-set", label: "checkout", allowedWhatsapp: [STORE_WHATSAPP] },
  { path: "/this-page-does-not-exist-404", label: "404", allowedWhatsapp: [MAIN_WHATSAPP] },
];

const locales = ["ar", "en"] as const;
const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];

function extractNumber(href: string): string | null {
  const waMatch = href.match(/wa\.me\/(\d+)/);
  if (waMatch) return waMatch[1];
  const telMatch = href.match(/tel:\+?(\d+)/);
  if (telMatch) return telMatch[1];
  return null;
}

async function main() {
  const browser = await chromium.launch();
  let failures = 0;
  const rows: string[] = [];

  for (const page of pages) {
    for (const locale of locales) {
      for (const viewport of viewports) {
        const url = `${BASE_URL}${locale === "en" ? "/en" : ""}${page.path}`;
        const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
        const tab = await context.newPage();
        let hrefs: string[] = [];
        try {
          await tab.goto(url, { waitUntil: "networkidle", timeout: 20000 });
          hrefs = await tab.$$eval("a[href*='wa.me'], a[href^='tel:']", (els) => els.map((el) => el.getAttribute("href") ?? ""));
        } catch (e) {
          rows.push(`FAIL  ${page.label} [${locale}/${viewport.name}] — could not load ${url}: ${e}`);
          failures++;
          await context.close();
          continue;
        }
        await context.close();

        const numbers = hrefs.map(extractNumber).filter((n): n is string => !!n);
        const waNumbers = [...new Set(hrefs.filter((h) => h.includes("wa.me")).map(extractNumber).filter((n): n is string => !!n))];
        const telNumbers = [...new Set(hrefs.filter((h) => h.startsWith("tel:")).map(extractNumber).filter((n): n is string => !!n))];

        let ok = true;
        const problems: string[] = [];

        if (numbers.some((n) => n.includes(OLD_NUMBER))) {
          ok = false;
          problems.push(`contains OLD number ${OLD_NUMBER}`);
        }
        for (const n of waNumbers) {
          if (!page.allowedWhatsapp.includes(n)) {
            ok = false;
            problems.push(`unexpected wa.me number ${n} (allowed: ${page.allowedWhatsapp.join(", ")})`);
          }
        }
        for (const n of telNumbers) {
          if (n !== MAIN_TEL) {
            ok = false;
            problems.push(`unexpected tel: number ${n} (expected ${MAIN_TEL})`);
          }
        }

        if (!ok) failures++;
        rows.push(
          `${ok ? "OK  " : "FAIL"}  ${page.label.padEnd(20)} [${locale}/${viewport.name.padEnd(7)}] wa.me=${waNumbers.join("|") || "-"} tel=${telNumbers.join("|") || "-"}${problems.length ? "  <-- " + problems.join("; ") : ""}`
        );
      }
    }
  }

  await browser.close();
  console.log(rows.join("\n"));
  console.log(`\n${rows.length - failures}/${rows.length} checks passed.`);
  if (failures > 0) process.exitCode = 1;
}

main();
