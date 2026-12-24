import { asc } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { getDb } from "@/db";
import { contactNumbers } from "@/db/schema";
import { contactNumberSchema } from "@/lib/validation";
import { requireAdmin } from "@/lib/require-admin";
import { unsetOtherDefaults, unsetOtherStoreWhatsapp } from "./unset-other-defaults";

export async function GET() {
  const { response } = await requireAdmin();
  if (response) return response;

  const rows = await getDb().select().from(contactNumbers).orderBy(asc(contactNumbers.sortOrder));
  return Response.json(rows);
}

export async function POST(request: Request) {
  const { response } = await requireAdmin();
  if (response) return response;

  const body = await request.json();
  const parsed = contactNumberSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const db = getDb();
  if (parsed.data.isDefault) await unsetOtherDefaults(db);
  if (parsed.data.isStoreWhatsapp) await unsetOtherStoreWhatsapp(db);

  // The store WhatsApp/purchase number must support WhatsApp (brief §1.3) —
  // enforced here rather than rejecting the request, since the admin form
  // already disables that checkbox once this one is on.
  const values = parsed.data.isStoreWhatsapp ? { ...parsed.data, supportsWhatsapp: true } : parsed.data;
  const [row] = await db.insert(contactNumbers).values(values).returning();
  revalidatePath("/", "layout");
  revalidateTag("contact-numbers", { expire: 0 });
  revalidateTag("business", { expire: 0 });
  return Response.json(row, { status: 201 });
}
