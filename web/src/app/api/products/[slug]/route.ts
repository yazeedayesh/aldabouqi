import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { products } from "@/db/schema";

/**
 * Backs the store grid's inline detail panel (brief §2.2.f) — the panel
 * renders immediately from the listing product already in hand (images,
 * price, condition, specs); only the description is fetched lazily, on
 * open, from here. Published products only, and only the two fields the
 * panel actually needs — never a full row (that stays on the product's own
 * detail page via getCachedProductBySlug).
 */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const [row] = await getDb()
    .select({ descriptionAr: products.descriptionAr, descriptionEn: products.descriptionEn, visibility: products.visibility })
    .from(products)
    .where(eq(products.slug, slug));

  if (!row || row.visibility !== "published") {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  return Response.json({ descriptionAr: row.descriptionAr, descriptionEn: row.descriptionEn });
}
