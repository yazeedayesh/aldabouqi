// Store contact-number split (brief §1.2): adds contact_numbers.is_store_whatsapp,
// migrates the old store number into the new purchase/inquiry WhatsApp
// number, guarantees the main number is the only isDefault row, and clears
// any product-level contact override that now points at the wrong place.
//
// Safe to re-run. Defaults to dry-run (prints every planned change, writes
// nothing) — pass --apply to actually write. Intentionally does NOT use
// `drizzle-kit push`: the one schema change here (an additive, nullable-
// default column) is applied by this script's own ALTER TABLE, in the same
// --apply run as the data fixes, so there's one single "did it run" moment
// to confirm rather than a separate db:push step.
//
// Required order (brief §1.2, §6): run this with --apply against the real
// database BEFORE merging the branch that adds `isStoreWhatsapp` to
// src/db/schema.ts and starts reading it — the column must already exist
// when that code ships. Adding the column alone (dry-run or apply) never
// affects the currently-deployed code, which doesn't select it.
import { eq, sql } from "drizzle-orm";
import { getDb } from "../src/db";
import { contactNumbers, products } from "../src/db/schema";

const OLD_PHONE = "+962785818603";
const NEW_PHONE = "+962788484091";
const MAIN_PHONE = "+962796983994";
const NEW_LABEL = "واتساب المتجر والشراء";

const apply = process.argv.includes("--apply");

// Explicit column list, not db.select().from(contactNumbers) — the schema
// in this same commit declares is_store_whatsapp, but the live column may
// not exist yet (that's exactly what step 1 below creates), so every read
// here is scoped to columns that are already on the table either way.
const EXISTING_COLUMNS = {
  id: contactNumbers.id,
  label: contactNumbers.label,
  phoneE164: contactNumbers.phoneE164,
  supportsWhatsapp: contactNumbers.supportsWhatsapp,
  supportsCall: contactNumbers.supportsCall,
  isDefault: contactNumbers.isDefault,
  sortOrder: contactNumbers.sortOrder,
};

function log(step: string, message: string) {
  console.log(`[${step}]${apply ? "" : " (dry-run)"} ${message}`);
}

async function main() {
  const db = getDb();
  console.log(apply ? "Running with --apply — this will write to the database." : "Dry run — no writes. Pass --apply to write.");

  // Step 1: additive column.
  if (apply) {
    await db.execute(sql`ALTER TABLE contact_numbers ADD COLUMN IF NOT EXISTS is_store_whatsapp boolean NOT NULL DEFAULT false`);
    log("1", "Ensured contact_numbers.is_store_whatsapp exists.");
  } else {
    log("1", "Would run: ALTER TABLE contact_numbers ADD COLUMN IF NOT EXISTS is_store_whatsapp boolean NOT NULL DEFAULT false");
  }

  // Step 2: migrate the old store number into the new one, or ensure the
  // new one's flags are correct if it already exists on its own.
  const allNumbers = await db.select(EXISTING_COLUMNS).from(contactNumbers);
  const oldRow = allNumbers.find((n) => n.phoneE164 === OLD_PHONE);
  const newRow = allNumbers.find((n) => n.phoneE164 === NEW_PHONE);
  let storeRowId: string | undefined;

  if (oldRow) {
    log(
      "2",
      `${apply ? "Updating" : "Would update"} row ${oldRow.id} (${oldRow.label}, ${oldRow.phoneE164}) -> ` +
        `phoneE164: ${NEW_PHONE}, label: "${NEW_LABEL}", supportsWhatsapp: true, supportsCall: false, isDefault: false, isStoreWhatsapp: true`
    );
    storeRowId = oldRow.id;
    if (apply) {
      await db
        .update(contactNumbers)
        .set({
          phoneE164: NEW_PHONE,
          label: NEW_LABEL,
          supportsWhatsapp: true,
          supportsCall: false,
          isDefault: false,
          isStoreWhatsapp: true,
          updatedAt: new Date(),
        })
        .where(eq(contactNumbers.id, oldRow.id));
    }
  } else if (!newRow) {
    log("2", `No ${OLD_PHONE} or ${NEW_PHONE} row found — ${apply ? "inserting" : "would insert"} a new row for ${NEW_PHONE}.`);
    if (apply) {
      const [inserted] = await db
        .insert(contactNumbers)
        .values({
          label: NEW_LABEL,
          phoneE164: NEW_PHONE,
          supportsWhatsapp: true,
          supportsCall: false,
          isDefault: false,
          isStoreWhatsapp: true,
          sortOrder: allNumbers.length,
        })
        .returning({ id: contactNumbers.id });
      storeRowId = inserted?.id;
    }
  } else {
    log("2", `Row for ${NEW_PHONE} already exists (${newRow.id}) and no ${OLD_PHONE} row remains — ensuring its flags are correct.`);
    storeRowId = newRow.id;
    if (apply) {
      await db
        .update(contactNumbers)
        .set({ isStoreWhatsapp: true, supportsWhatsapp: true, isDefault: false, updatedAt: new Date() })
        .where(eq(contactNumbers.id, newRow.id));
    }
  }

  // Step 3: exactly one isDefault row, and it must be the main number.
  const mainRow = allNumbers.find((n) => n.phoneE164 === MAIN_PHONE);
  if (!mainRow) {
    console.error(`[3] WARNING: no contact_numbers row found for the main number ${MAIN_PHONE} — cannot guarantee it's the default.`);
  } else {
    const wrongDefaults = allNumbers.filter((n) => n.isDefault && n.id !== mainRow.id);
    for (const row of wrongDefaults) {
      log("3", `${apply ? "Unsetting" : "Would unset"} isDefault on ${row.id} (${row.label}, ${row.phoneE164}).`);
      if (apply) await db.update(contactNumbers).set({ isDefault: false, updatedAt: new Date() }).where(eq(contactNumbers.id, row.id));
    }
    if (!mainRow.isDefault) {
      log("3", `${apply ? "Setting" : "Would set"} isDefault on ${mainRow.id} (main number, ${mainRow.phoneE164}).`);
      if (apply) await db.update(contactNumbers).set({ isDefault: true, updatedAt: new Date() }).where(eq(contactNumbers.id, mainRow.id));
    } else {
      log("3", `${mainRow.phoneE164} is already the only isDefault row.`);
    }
  }

  // Step 4: print every product with a contact override, then clear
  // whatsappContactNumberId unconditionally and callContactNumberId only
  // when it points at the store row.
  const overriddenProducts = await db
    .select({
      id: products.id,
      slug: products.slug,
      titleAr: products.titleAr,
      whatsappContactNumberId: products.whatsappContactNumberId,
      callContactNumberId: products.callContactNumberId,
    })
    .from(products)
    .where(sql`${products.whatsappContactNumberId} IS NOT NULL OR ${products.callContactNumberId} IS NOT NULL`);

  console.log(`[4] ${overriddenProducts.length} product(s) with a contact-number override:`);
  for (const p of overriddenProducts) {
    console.log(`     - ${p.slug} (${p.titleAr}): whatsappContactNumberId=${p.whatsappContactNumberId ?? "-"} callContactNumberId=${p.callContactNumberId ?? "-"}`);
  }

  for (const p of overriddenProducts) {
    const clearWhatsapp = p.whatsappContactNumberId != null;
    const clearCall = p.callContactNumberId != null && p.callContactNumberId === storeRowId;
    if (!clearWhatsapp && !clearCall) continue;
    const fields = [clearWhatsapp && "whatsappContactNumberId", clearCall && "callContactNumberId"].filter(Boolean).join(", ");
    log("4", `${apply ? "Clearing" : "Would clear"} ${fields} on ${p.slug}.`);
    if (apply) {
      await db
        .update(products)
        .set({
          ...(clearWhatsapp ? { whatsappContactNumberId: null } : {}),
          ...(clearCall ? { callContactNumberId: null } : {}),
        })
        .where(eq(products.id, p.id));
    }
  }

  console.log(apply ? "Done." : "Dry run complete — re-run with --apply to write these changes.");
}

main();
