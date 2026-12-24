import { eq } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { getDb } from "@/db";
import { contactNumbers } from "@/db/schema";
import { contactNumberSchema } from "@/lib/validation";
import { requireAdmin } from "@/lib/require-admin";
import { unsetOtherDefaults, unsetOtherStoreWhatsapp } from "../unset-other-defaults";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireAdmin();
  if (response) return response;

  const { id } = await params;
  const body = await request.json();
  const parsed = contactNumberSchema.partial().safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const db = getDb();
  const [existing] = await db.select().from(contactNumbers).where(eq(contactNumbers.id, id));
  if (!existing) return Response.json({ error: "Not found" }, { status: 404 });

  // The store WhatsApp/purchase number must support WhatsApp (brief §1.3).
  const willBeStoreWhatsapp = parsed.data.isStoreWhatsapp ?? existing.isStoreWhatsapp;
  if (parsed.data.supportsWhatsapp === false && willBeStoreWhatsapp) {
    return Response.json({ error: "رقم واتساب المتجر والشراء لازم يدعم واتساب" }, { status: 409 });
  }

  if (parsed.data.isDefault) await unsetOtherDefaults(db, id);
  if (parsed.data.isStoreWhatsapp) await unsetOtherStoreWhatsapp(db, id);
  const updateData = parsed.data.isStoreWhatsapp ? { ...parsed.data, supportsWhatsapp: true } : parsed.data;

  const [row] = await db
    .update(contactNumbers)
    .set({ ...updateData, updatedAt: new Date() })
    .where(eq(contactNumbers.id, id))
    .returning();

  if (!row) return Response.json({ error: "Not found" }, { status: 404 });
  revalidatePath("/", "layout");
  revalidateTag("contact-numbers", { expire: 0 });
  revalidateTag("business", { expire: 0 });
  return Response.json(row);
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireAdmin();
  if (response) return response;

  const { id } = await params;
  const db = getDb();

  const [target] = await db.select().from(contactNumbers).where(eq(contactNumbers.id, id));
  if (!target) return Response.json({ error: "Not found" }, { status: 404 });
  if (target.isDefault) {
    return Response.json(
      { error: "لا يمكن حذف الرقم الافتراضي — عيّن رقم آخر كافتراضي أولاً" },
      { status: 409 }
    );
  }
  if (target.isStoreWhatsapp) {
    return Response.json(
      { error: "لا يمكن حذف رقم واتساب المتجر والشراء — عيّن رقم آخر لهذا الدور أولاً" },
      { status: 409 }
    );
  }

  await db.delete(contactNumbers).where(eq(contactNumbers.id, id));
  revalidatePath("/", "layout");
  revalidateTag("contact-numbers", { expire: 0 });
  revalidateTag("business", { expire: 0 });
  return Response.json({ ok: true });
}
