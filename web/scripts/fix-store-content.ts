// One-time store content cleanup (brief §3): titles/specs/descriptions for
// 14 products, EXIF-aware 90°-counterclockwise rotation of 6 photos across
// 2 products, a main-image swap on those same 2, and dropping one stray
// warranty-card photo. Never touches slug/price/condition/category.
//
// Dry-run by default — prints every planned before/after and saves rotated
// images locally for review. Only writes (DB updates + new Blob uploads)
// with --apply. Re-running after --apply is safe: titles/specs/images will
// already match and no further changes are planned for an already-fixed
// product (images are matched by content, not re-rotated twice).
import { eq } from "drizzle-orm";
import sharp from "sharp";
import { put } from "@vercel/blob";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { getDb } from "../src/db";
import { categories, products } from "../src/db/schema";
import { generateDefaultAlt } from "../src/lib/generate-alt";
import type { ProductImage, ProductSpec } from "../src/db/schema";

const apply = process.argv.includes("--apply");
const ROTATED_DIR = path.join(process.cwd(), "scratch-rotated-images");

function log(step: string, message: string) {
  console.log(`[${step}]${apply ? "" : " (dry-run)"} ${message}`);
}

// Strips emoji/pictographs and the decorative symbols these descriptions
// were written with, then tidies up the blank lines/spaces left behind.
// Never touches digits, Arabic letters, or ordinary punctuation (، ؟ • etc).
function stripEmoji(text: string): string {
  return text
    .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .trim();
}

function removeLineContaining(text: string, needle: string): string {
  return text
    .split("\n")
    .filter((line) => !line.includes(needle))
    .join("\n")
    .trim();
}

/** Removes just the conflicting phrase from within a sentence (not the
 * whole line/sentence) — takes an adjacent "، " separator with it so the
 * remaining clauses don't end up double-comma'd. */
function removePhrase(text: string, phrase: string): string {
  let result = text;
  if (result.includes(`${phrase}، `)) result = result.replace(`${phrase}، `, "");
  else if (result.includes(`، ${phrase}`)) result = result.replace(`، ${phrase}`, "");
  else result = result.replace(phrase, "");
  return result.replace(/[ \t]{2,}/g, " ").trim();
}

type Fix = {
  slug: string;
  titleAr: string;
  titleEn: string;
  specs: ProductSpec[];
  fixDescription?: (descriptionAr: string) => string;
  /** Index removed first, against the CURRENT images array. */
  removeIndex?: number;
  /** Indexes rotated 90° CCW, against the images array AFTER removeIndex. */
  rotateIndexes?: number[];
  /** Index (after remove, before reorder) that becomes the new order-0 image. */
  primaryIndex?: number;
};

const fixes: Fix[] = [
  {
    slug: "seater-american-sofa-set",
    titleAr: "طقم كنب أمريكي 7 مقاعد",
    titleEn: "American Sofa Set, 7 Seats",
    specs: [
      { labelAr: "الخشب", labelEn: "Wood", valueAr: "خشب زان", valueEn: "Beech wood" },
      { labelAr: "الإسفنج", labelEn: "Foam", valueAr: "دنلوب 16 سم", valueEn: "Dunlop 16cm" },
    ],
    fixDescription: (d) => removeLineContaining(stripEmoji(d), "380"),
  },
  {
    slug: "dining-table-4-1",
    titleAr: "غسالة سامسونج أوتوماتيك",
    titleEn: "Samsung Automatic Washing Machine",
    specs: [
      { labelAr: "المنشأ", labelEn: "Origin", valueAr: "صنع بولندا", valueEn: "Made in Poland" },
      { labelAr: "المحرك", labelEn: "Motor", valueAr: "Digital Inverter", valueEn: "Digital Inverter" },
    ],
    fixDescription: (d) => stripEmoji(d),
  },
  {
    slug: "dining-table-6-1",
    titleAr: "طقم كنب صالون كلاسيك",
    titleEn: "Classic Salon Sofa Set",
    specs: [
      { labelAr: "الإطار", labelEn: "Frame", valueAr: "خشب محفور", valueEn: "Carved wood" },
      { labelAr: "الوسائد", labelEn: "Cushions", valueAr: "متناسقة", valueEn: "Matching" },
    ],
  },
  {
    slug: "bedroom-no-wardrobe-2",
    titleAr: "غرفة نوم ماستر بلوط",
    titleEn: "Oak Master Bedroom Set",
    specs: [
      { labelAr: "المكونات", labelEn: "Pieces", valueAr: "مع خزانة وتسريحة", valueEn: "Includes wardrobe and vanity" },
      { labelAr: "التشطيب", labelEn: "Finish", valueAr: "بلوط", valueEn: "Oak" },
    ],
  },
  {
    slug: "carpet-persian-1",
    titleAr: "طقم كنب فرنسي مع طاولات رخام",
    titleEn: "French Sofa Set with Marble Tables",
    specs: [
      { labelAr: "المقاعد", labelEn: "Seats", valueAr: "5 مقاعد", valueEn: "5 seats" },
      { labelAr: "الإطار", labelEn: "Frame", valueAr: "مذهّب", valueEn: "Gilded" },
    ],
  },
  {
    slug: "decor-mirror-set-1",
    titleAr: "طقم طاولات خشب وزجاج",
    titleEn: "Wood and Glass Table Set",
    specs: [
      { labelAr: "العدد", labelEn: "Pieces", valueAr: "3 قطع", valueEn: "3 pieces" },
      { labelAr: "النقوش", labelEn: "Carving", valueAr: "نقوش بارزة", valueEn: "Raised carving" },
    ],
  },
  {
    slug: "refrigerator-1",
    titleAr: "طقم طاولات خشب مودرن",
    titleEn: "Modern Wooden Table Set",
    specs: [
      { labelAr: "العدد", labelEn: "Pieces", valueAr: "3 قطع", valueEn: "3 pieces" },
      { labelAr: "التخزين", labelEn: "Storage", valueAr: "أدراج", valueEn: "Drawers" },
    ],
  },
  {
    slug: "washing-machine-1",
    titleAr: "طقم مكتب مدير مع كرسي",
    titleEn: "Executive Desk Set with Chair",
    specs: [
      { labelAr: "التخزين", labelEn: "Storage", valueAr: "وحدة تخزين", valueEn: "Storage unit" },
      { labelAr: "الطاولات", labelEn: "Tables", valueAr: "4 طاولات", valueEn: "4 tables" },
    ],
  },
  {
    slug: "salon-leather-set-1",
    titleAr: "كنب كابتونيه 7 مقاعد",
    titleEn: "Tufted Sofa Set, 7 Seats",
    specs: [
      { labelAr: "القماش", labelEn: "Fabric", valueAr: "قماش حرير", valueEn: "Silk fabric" },
      { labelAr: "الخشب", labelEn: "Wood", valueAr: "خشب زان", valueEn: "Beech wood" },
    ],
    fixDescription: (d) => removeLineContaining(stripEmoji(d), "220"),
    rotateIndexes: [1, 2, 3],
    primaryIndex: 1,
  },
  {
    slug: "salon-corner-set-1",
    titleAr: "صالون ركني بيج 7 مقاعد",
    titleEn: "Beige Corner Salon, 7 Seats",
    specs: [
      { labelAr: "القماش", labelEn: "Fabric", valueAr: "بيج", valueEn: "Beige" },
      { labelAr: "المكان", labelEn: "Fits", valueAr: "مناسب لصالة واسعة", valueEn: "Suits a large living room" },
    ],
    fixDescription: (d) => removePhrase(d, "حالة جيدة"),
    rotateIndexes: [1, 2, 3],
    primaryIndex: 2,
  },
  {
    slug: "office-chair-ergonomic-1",
    titleAr: "كرسي مكتب مريح",
    titleEn: "Ergonomic Office Chair",
    specs: [
      { labelAr: "الظهر", labelEn: "Back", valueAr: "شبك", valueEn: "Mesh" },
      { labelAr: "الراس", labelEn: "Headrest", valueAr: "مسند راس", valueEn: "Headrest" },
    ],
  },
  {
    slug: "bedroom-set-classic-2",
    titleAr: "غرفة نوم خشب زان",
    titleEn: "Beech Wood Bedroom Set",
    specs: [
      { labelAr: "الخزانة", labelEn: "Wardrobe", valueAr: "خزانة 6 أبواب", valueEn: "6-door wardrobe" },
      { labelAr: "التوصيل", labelEn: "Delivery", valueAr: "شامل التوصيل", valueEn: "Delivery included" },
    ],
  },
  {
    slug: "bedroom-set-turkish-1",
    titleAr: "غرفة نوم شباب بتختين",
    titleEn: "Twin-Bed Youth Bedroom Set",
    specs: [
      { labelAr: "العدد", labelEn: "Pieces", valueAr: "5 قطع", valueEn: "5 pieces" },
      { labelAr: "الخشب", labelEn: "Wood", valueAr: "زان ولاتيه", valueEn: "Beech and laminate" },
    ],
  },
  {
    slug: "office-desk-set-1",
    titleAr: "تخت مزدوج مع فرشة",
    titleEn: "Double Bed with Mattress",
    // Measurement conflict resolved by the site owner, 2026-12-24: the
    // description's 180x200 is correct, not the warranty card photo's
    // 200x120 (that card ships with the mattress line, not this bed).
    specs: [
      { labelAr: "القياس", labelEn: "Size", valueAr: "180 × 200 سم", valueEn: "180 × 200 cm" },
      { labelAr: "الفرشة", labelEn: "Mattress", valueAr: "Grand Sleep", valueEn: "Grand Sleep" },
    ],
    removeIndex: 1,
  },
];

async function rotateCcw90(url: string): Promise<Buffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  const input = Buffer.from(await res.arrayBuffer());
  // .rotate() with no args auto-orients from EXIF first; the explicit -90
  // then rotates 90° counterclockwise on top of that.
  return sharp(input).rotate().rotate(-90).jpeg({ quality: 92 }).toBuffer();
}

async function main() {
  console.log(apply ? "Running with --apply — this will write to the database and Blob storage." : "Dry run — no writes. Pass --apply to write.");
  if (!apply) await mkdir(ROTATED_DIR, { recursive: true });

  const db = getDb();
  const categoryRows = await db.select().from(categories);
  const categoryNameBySlug = new Map(categoryRows.map((c) => [c.slug, c.nameAr]));

  for (const fix of fixes) {
    const [row] = await db.select().from(products).where(eq(products.slug, fix.slug));
    if (!row) {
      console.error(`[skip] ${fix.slug}: not found.`);
      continue;
    }

    console.log(`\n===== ${fix.slug} =====`);
    if (row.titleAr !== fix.titleAr) log("title", `"${row.titleAr}" -> "${fix.titleAr}"`);
    if (row.titleEn !== fix.titleEn) log("title (en)", `"${row.titleEn}" -> "${fix.titleEn}"`);

    // Specs: the brief's new pair goes first; any existing specs this row
    // already has are kept afterward, skipping exact (labelAr) duplicates.
    const mergedSpecs: ProductSpec[] = [
      ...fix.specs,
      ...row.specs.filter((existing) => !fix.specs.some((s) => s.labelAr === existing.labelAr)),
    ];
    if (JSON.stringify(row.specs) !== JSON.stringify(mergedSpecs)) {
      log("specs", `${JSON.stringify(row.specs)} -> ${JSON.stringify(mergedSpecs)}`);
    }

    const newDescription = fix.fixDescription ? fix.fixDescription(row.descriptionAr) : row.descriptionAr;
    if (newDescription !== row.descriptionAr) {
      log("description", `\n--- before ---\n${row.descriptionAr}\n--- after ---\n${newDescription}`);
    }

    // Image ops: remove -> rotate -> reorder (primary first), all indexed
    // against the array at the start of this product's own pipeline.
    let images = [...row.images].sort((a, b) => a.order - b.order);
    if (fix.removeIndex != null) {
      const removed = images[fix.removeIndex];
      log("images", `removing index ${fix.removeIndex} (${removed?.url})`);
      images = images.filter((_, i) => i !== fix.removeIndex);
    }

    // Keyed by each image's ORIGINAL url (stable across the reorder below,
    // unlike an index) so the rotated buffer always finds the right image
    // regardless of where it ends up in the final order.
    const rotatedBuffersByUrl = new Map<string, Buffer>();
    if (fix.rotateIndexes) {
      for (const i of fix.rotateIndexes) {
        const img = images[i];
        if (!img) continue;
        log("images", `rotating index ${i} 90° CCW (${img.url})`);
        const buf = await rotateCcw90(img.url);
        rotatedBuffersByUrl.set(img.url, buf);
        if (!apply) {
          const outPath = path.join(ROTATED_DIR, `${fix.slug}-${i}.jpg`);
          await writeFile(outPath, buf);
          log("images", `saved rotated preview -> ${outPath}`);
        }
      }
    }

    if (fix.primaryIndex != null && fix.primaryIndex !== 0) {
      log("images", `making index ${fix.primaryIndex} the primary (order 0) image`);
      const [primary] = images.splice(fix.primaryIndex, 1);
      images = [primary, ...images];
    }

    const categoryNameAr = categoryNameBySlug.get(row.category) ?? "";
    const finalImages: ProductImage[] = images.map((img, i) => ({
      url: img.url,
      alt: generateDefaultAlt(fix.titleAr, categoryNameAr),
      order: i,
    }));

    if (apply) {
      // Upload rotated images to NEW Blob URLs (originals are never deleted
      // or overwritten) before saving the row, so finalImages' URLs are
      // correct for the rotated ones.
      for (const [originalUrl, buf] of rotatedBuffersByUrl) {
        const blob = await put(`products/${crypto.randomUUID()}-rotated.jpg`, buf, { access: "public" });
        const target = finalImages.find((im) => im.url === originalUrl);
        if (target) target.url = blob.url;
      }

      await db
        .update(products)
        .set({
          titleAr: fix.titleAr,
          titleEn: fix.titleEn,
          specs: mergedSpecs,
          descriptionAr: newDescription,
          images: finalImages,
          updatedAt: new Date(),
        })
        .where(eq(products.id, row.id));
      log("db", "updated.");
    } else {
      log("images", `final order would be: ${finalImages.map((im) => im.url).join(", ")}`);
    }
  }

  console.log(apply ? "\nDone." : "\nDry run complete — review the rotated previews, then re-run with --apply.");
}

main();
